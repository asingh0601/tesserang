import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injectable,
  input,
  isDevMode,
  model,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { TngDialog } from '../dialog/dialog';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';
import {
  TNG_HOTKEY_SEQUENCE_WINDOW,
  TngHotkeyStep,
  tngFormatStep,
  tngHotkeyId,
  tngIsApplePlatform,
  tngIsModifierKey,
  tngMatchesStep,
  tngParseHotkey,
} from './hotkey-utils';

/** Options of {@link TngHotkeyService.register}. */
export interface TngHotkeyOptions {
  /** Only fire when the key press happens inside this element. Omit for a global shortcut. */
  scope?: HTMLElement | null;
  /** Call `preventDefault()` on the key event when the shortcut fires. Default true. */
  preventDefault?: boolean;
  /** Also fire while an input, textarea, select or editable element has focus. Default false. */
  allowInInputs?: boolean;
  /** Text shown in the cheat sheet. Shortcuts without one are not listed there. */
  description?: string;
  /** Heading the shortcut is listed under in the cheat sheet. */
  group?: string;
}

/** A registered shortcut as listed by {@link TngHotkeyService.shortcuts}. */
export interface TngShortcut {
  /** Unique number of the registration. */
  id: number;
  /** The combo as it was registered, for example `mod+s` or `g then h`. */
  combo: string;
  /** The parsed steps (more than one for a sequence). */
  steps: TngHotkeyStep[];
  /** The key caps to display, one array per step, with platform symbols. */
  keys: string[][];
  /** Description for the cheat sheet; may be empty. */
  description: string;
  /** Group heading; may be empty. */
  group: string;
  /** `global` or `element`. */
  scope: 'global' | 'element';
}

interface Registration {
  shortcut: TngShortcut;
  handler: (event: KeyboardEvent) => void;
  scopeEl: HTMLElement | null;
  preventDefault: boolean;
  allowInInputs: boolean;
  active: boolean;
}

interface Pending {
  regs: Registration[];
  pos: number;
}

function isEditable(el: EventTarget | null): boolean {
  if (!el || !(el as Element).tagName) return false;
  const e = el as HTMLElement;
  const tag = e.tagName;
  if (tag === 'INPUT') {
    const type = (e as HTMLInputElement).type;
    return !['button', 'checkbox', 'radio', 'submit', 'reset', 'image', 'file', 'range', 'color'].includes(type);
  }
  return tag === 'TEXTAREA' || tag === 'SELECT' || e.isContentEditable === true || e.getAttribute('contenteditable') === 'true';
}

/**
 * Keeps one `keydown` listener on the document and routes key presses to every registered shortcut.
 * Used by the `tngHotkey` directive; call `register` directly for shortcuts that are not tied to an element.
 *
 * @example
 * ```ts
 * private hotkeys = inject(TngHotkeyService);
 * const off = this.hotkeys.register('mod+k', () => this.search(), { description: 'Search', group: 'Navigation' });
 * ```
 */
@Injectable({ providedIn: 'root' })
export class TngHotkeyService {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly regs: Registration[] = [];
  private readonly list = signal<TngShortcut[]>([]);
  private readonly warned = new Set<string>();
  private pending: Pending | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private listening = false;
  private nextId = 1;
  private readonly onKeydown = (e: KeyboardEvent) => this.handleKeydown(e);

  /** True on macOS and iOS, where `mod` means Cmd. */
  readonly apple = tngIsApplePlatform();
  /** Every registered shortcut, in registration order. */
  readonly shortcuts = computed(() => this.list());

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.stopListening();
      clearTimeout(this.timer);
    });
  }

  /**
   * Registers a shortcut and returns a function that removes it. `combo` is `mod+s`, `ctrl+shift+p` or a sequence such as `g then h`.
   * Returns a no-op function when the combo is invalid.
   */
  register(combo: string, handler: (event: KeyboardEvent) => void, options: TngHotkeyOptions = {}): () => void {
    const steps = tngParseHotkey(combo, this.apple);
    if (!steps.length) {
      if (isDevMode()) console.warn(`[tngHotkey] Cannot parse the shortcut "${combo}".`);
      return () => undefined;
    }
    const reg: Registration = {
      shortcut: {
        id: this.nextId++,
        combo,
        steps,
        keys: steps.map((s) => tngFormatStep(s, this.apple)),
        description: options.description ?? '',
        group: options.group ?? '',
        scope: options.scope ? 'element' : 'global',
      },
      handler,
      scopeEl: options.scope ?? null,
      preventDefault: options.preventDefault ?? true,
      allowInInputs: options.allowInInputs ?? false,
      active: true,
    };
    this.checkConflicts(reg);
    this.regs.push(reg);
    this.list.set(this.regs.map((r) => r.shortcut));
    this.startListening();
    return () => this.unregister(reg);
  }

  /** Feeds one key event through the matcher. Public so tests and custom event sources can drive it. */
  handleKeydown(event: KeyboardEvent): void {
    if (event.isComposing || tngIsModifierKey(event)) return;
    const target = event.target;
    const inField = isEditable(target);
    const eligible = (r: Registration) =>
      r.active && (!inField || r.allowInInputs) && (!r.scopeEl || (target instanceof Node && r.scopeEl.contains(target)));

    if (this.pending) {
      const { regs, pos } = this.pending;
      const hit = regs.filter((r) => eligible(r) && tngMatchesStep(event, r.shortcut.steps[pos]));
      this.clearPending();
      if (hit.length) {
        const done = hit.filter((r) => r.shortcut.steps.length === pos + 1);
        const more = hit.filter((r) => r.shortcut.steps.length > pos + 1);
        for (const r of done) this.fire(r, event);
        if (more.length) {
          this.startPending(more, pos + 1);
          if (!done.length) this.preventIfAny(more, event);
        }
        return;
      }
    }

    const hits = this.regs.filter((r) => eligible(r) && tngMatchesStep(event, r.shortcut.steps[0]));
    if (!hits.length) return;
    const singles = hits.filter((r) => r.shortcut.steps.length === 1);
    const multi = hits.filter((r) => r.shortcut.steps.length > 1);
    for (const r of singles) this.fire(r, event);
    if (multi.length) {
      this.startPending(multi, 1);
      if (!singles.length) this.preventIfAny(multi, event);
    }
  }

  private preventIfAny(regs: Registration[], event: KeyboardEvent): void {
    if (regs.some((r) => r.preventDefault)) event.preventDefault();
  }

  private fire(reg: Registration, event: KeyboardEvent): void {
    if (reg.preventDefault) event.preventDefault();
    reg.handler(event);
  }

  private startPending(regs: Registration[], pos: number): void {
    this.pending = { regs, pos };
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.clearPending(), TNG_HOTKEY_SEQUENCE_WINDOW);
  }

  private clearPending(): void {
    this.pending = null;
    clearTimeout(this.timer);
  }

  private unregister(reg: Registration): void {
    const i = this.regs.indexOf(reg);
    if (i < 0) return;
    reg.active = false;
    this.regs.splice(i, 1);
    this.list.set(this.regs.map((r) => r.shortcut));
    if (this.pending) this.pending = { ...this.pending, regs: this.pending.regs.filter((r) => r.active) };
    if (!this.regs.length) {
      this.clearPending();
      this.stopListening();
    }
  }

  private startListening(): void {
    if (this.listening || !this.browser) return;
    this.doc.addEventListener('keydown', this.onKeydown);
    this.listening = true;
  }

  private stopListening(): void {
    if (!this.listening) return;
    this.doc.removeEventListener('keydown', this.onKeydown);
    this.listening = false;
  }

  /** Warns once per combo in development when two shortcuts could fire together. Silent in production. */
  private checkConflicts(reg: Registration): void {
    if (!isDevMode()) return;
    const id = tngHotkeyId(reg.shortcut.steps);
    for (const other of this.regs) {
      const overlap = !reg.scopeEl || !other.scopeEl || reg.scopeEl === other.scopeEl;
      if (!overlap) continue;
      const oid = tngHotkeyId(other.shortcut.steps);
      const clash = id === oid || id.startsWith(oid + '>') || oid.startsWith(id + '>');
      if (!clash) continue;
      const key = [id, oid].sort().join('|');
      if (this.warned.has(key)) continue;
      this.warned.add(key);
      console.warn(
        `[tngHotkey] Shortcut conflict: "${reg.shortcut.combo}" and "${other.shortcut.combo}" can fire on the same key press.`,
      );
    }
  }
}

/**
 * Runs `triggered` when a keyboard shortcut is pressed: `<button tngHotkey="mod+s" (triggered)="save()">`.
 * The value is a combo such as `mod+s` (`mod` is Cmd on Apple platforms, Ctrl elsewhere), `ctrl+shift+p`, `?`,
 * or a sequence such as `g then h` (the next key must come within one second).
 *
 * @example
 * ```html
 * <input tngInputText [(ngModel)]="note"
 *   tngHotkey="ctrl+enter" allowInInputs description="Send the note" (triggered)="send()" />
 * ```
 */
@Directive({ selector: '[tngHotkey]', exportAs: 'tngHotkey' })
export class TngHotkey {
  private readonly service = inject(TngHotkeyService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The shortcut, for example `mod+s`, `ctrl+shift+p` or `g then h`. */
  readonly combo = input.required<string>({ alias: 'tngHotkey' });
  /** `global` listens on the whole page; `element` only when the key press happens inside the host element. */
  readonly scope = input<'global' | 'element'>('global');
  /** Call `preventDefault()` on the key event (stops the browser's own Ctrl+S, for example). */
  readonly preventDefault = input(true, { transform: booleanAttribute });
  /** Also fire while the user types in an input, textarea, select or editable element. */
  readonly allowInInputs = input(false, { transform: booleanAttribute });
  /** Text for the cheat sheet. Shortcuts without a description are not listed there. */
  readonly description = input('');
  /** Group heading in the cheat sheet. */
  readonly group = input('');
  /** Turns the shortcut off. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Emits the keyboard event when the shortcut is pressed. */
  readonly triggered = output<KeyboardEvent>();

  constructor() {
    effect((onCleanup) => {
      const combo = this.combo();
      const scope = this.scope();
      const preventDefault = this.preventDefault();
      const allowInInputs = this.allowInInputs();
      const description = this.description();
      const group = this.group();
      if (this.disabled() || !combo) return;
      const off = untracked(() =>
        this.service.register(combo, (e) => this.triggered.emit(e), {
          scope: scope === 'element' ? this.host.nativeElement : null,
          preventDefault,
          allowInInputs,
          description,
          group,
        }),
      );
      onCleanup(off);
    });
  }
}

/**
 * A dialog that lists every registered shortcut with a description, grouped, with key caps. It opens when the user presses `?`
 * (change it with `trigger`). Bind `[(visible)]` to open it from a button too.
 *
 * @example
 * ```html
 * <tng-hotkey-cheatsheet [(visible)]="sheet" />
 * ```
 */
@Component({
  selector: 'tng-hotkey-cheatsheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngDialog, TngTextPipe],
  styleUrl: './hotkey-cheatsheet.scss',
  host: { class: 'tng-hotkey-cheatsheet' },
  template: `
    <tng-dialog [(visible)]="visible" [header]="header() | tngText: 'tng.hotkeyCheatsheet.header' : 'Keyboard shortcuts'" [closeLabel]="closeLabel() | tngText: 'tng.hotkeyCheatsheet.closeLabel' : 'Close'" width="34rem" dismissableMask>
      @if (groups().length) {
        @for (g of groups(); track g.name) {
          <section class="tng-hotkeys__group">
            <h3 class="tng-hotkeys__heading">{{ g.name }}</h3>
            <ul class="tng-hotkeys__list">
              @for (s of g.items; track s.id) {
                <li class="tng-hotkeys__row">
                  <span class="tng-hotkeys__desc">{{ s.description }}</span>
                  <span class="tng-hotkeys__keys">
                    @for (step of s.keys; track $index) {
                      @if ($index > 0) {
                        <span class="tng-hotkeys__then">{{ thenLabel() | tngText: 'tng.hotkeyCheatsheet.thenLabel' : 'then' }}</span>
                      }
                      <span class="tng-hotkeys__combo">
                        @for (k of step; track $index) {
                          <kbd class="tng-kbd">{{ k }}</kbd>
                        }
                      </span>
                    }
                  </span>
                </li>
              }
            </ul>
          </section>
        }
      } @else {
        <p class="tng-hotkeys__empty">{{ emptyText() | tngText: 'tng.hotkeyCheatsheet.emptyText' : 'No keyboard shortcuts are registered on this page.' }}</p>
      }
    </tng-dialog>
  `,
})
export class TngHotkeyCheatsheet {
  private readonly service = inject(TngHotkeyService);
  private readonly i18n = inject(TngI18n);

  /** Whether the cheat sheet is open. Two-way bindable. */
  readonly visible = model(false);
  /** The key that opens it. Empty turns the shortcut off. */
  readonly trigger = input('?');
  /** Dialog title. */
  readonly header = input('Keyboard shortcuts');
  /** Text when no shortcut has a description. */
  readonly emptyText = input('No keyboard shortcuts are registered on this page.');
  /** Heading for shortcuts that have no group. */
  readonly defaultGroup = input('General');
  /** Word between the steps of a sequence such as `g then h`. */
  readonly thenLabel = input('then');
  /** Description of the trigger key itself in the list. */
  readonly triggerDescription = input('Show keyboard shortcuts');
  /** Group of the trigger key itself in the list. */
  readonly triggerGroup = input('Help');
  /** Accessible label of the close button. */
  readonly closeLabel = input('Close');

  /** Emits when the user opened the cheat sheet with the trigger key. */
  readonly triggered = output<KeyboardEvent>();

  protected readonly groups = computed(() => {
    const fallback = tngText(this.i18n, 'tng.hotkeyCheatsheet.defaultGroup', this.defaultGroup(), 'General');
    const map = new Map<string, TngShortcut[]>();
    for (const s of this.service.shortcuts()) {
      if (!s.description) continue;
      const name = s.group || fallback;
      const items = map.get(name);
      if (items) items.push(s);
      else map.set(name, [s]);
    }
    return [...map].map(([name, items]) => ({ name, items }));
  });

  constructor() {
    effect((onCleanup) => {
      const trigger = this.trigger();
      const description = tngText(this.i18n, 'tng.hotkeyCheatsheet.triggerDescription', this.triggerDescription(), 'Show keyboard shortcuts');
      const group = tngText(this.i18n, 'tng.hotkeyCheatsheet.triggerGroup', this.triggerGroup(), 'Help');
      if (!trigger) return;
      const off = untracked(() =>
        this.service.register(
          trigger,
          (e) => {
            this.visible.set(true);
            this.triggered.emit(e);
          },
          { description, group },
        ),
      );
      onCleanup(off);
    });
  }
}
