import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  OnDestroy,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { tngEscapeClaimed, tngUid } from '../overlay/overlay';
import { tngLockScroll, tngModalIsTop, tngModalPop, tngModalPush, tngTrapTab, tngUnlockScroll } from '../dialog/modal-utils';
import { TngIcon } from '../shell/icon';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';
import { LabelPart, tngMatchCommand, tngSplitLabel } from './command-match';

/** One entry of the command palette. */
export interface TngCommand {
  /** Unique id, reported back in `run` and kept in `recent`. */
  id: string;
  /** Text shown and searched. */
  label: string;
  /** Icon name from `tng-icon`, or an icon font class such as `bi bi-gear`. */
  icon?: string;
  /** Shortcut hint to display, for example `mod+shift+p` (`mod` shows as Ctrl or the Command key). A hint only; it is not bound. */
  shortcut?: string;
  /** Heading the command is listed under. */
  group?: string;
  /** Extra words that find the command although they are not in its label. */
  keywords?: string[];
  /** Shows the command greyed out; it is skipped by the keyboard and cannot run. */
  disabled?: boolean;
  /** Smaller muted text shown after the label; it is also searched while `filter` is on. */
  description?: string;
  /** Small tag shown at the end of the row, before the shortcut. */
  badge?: string;
  /** Anything the app wants to carry along; handed back untouched in `run`. */
  data?: unknown;
}

interface PaletteOption {
  index: number;
  command: TngCommand;
  parts: LabelPart[];
  keys: string[];
}
interface PaletteSection {
  key: string;
  label: string;
  options: PaletteOption[];
}

interface ParsedShortcut {
  key: string;
  mod: boolean;
  ctrl: boolean;
  meta: boolean;
  shift: boolean;
  alt: boolean;
}

function parseShortcut(spec: string): ParsedShortcut | null {
  const parts = spec
    .toLowerCase()
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;
  const s: ParsedShortcut = { key: '', mod: false, ctrl: false, meta: false, shift: false, alt: false };
  for (const p of parts) {
    if (p === 'mod') s.mod = true;
    else if (p === 'ctrl' || p === 'control') s.ctrl = true;
    else if (p === 'meta' || p === 'cmd' || p === 'command') s.meta = true;
    else if (p === 'shift') s.shift = true;
    else if (p === 'alt' || p === 'option') s.alt = true;
    else s.key = p;
  }
  return s.key ? s : null;
}

function shortcutMatches(s: ParsedShortcut, e: KeyboardEvent): boolean {
  if (e.key.toLowerCase() !== s.key) return false;
  if (e.shiftKey !== s.shift || e.altKey !== s.alt) return false;
  if (s.mod) return (e.ctrlKey || e.metaKey) && (!s.ctrl || e.ctrlKey) && (!s.meta || e.metaKey);
  return e.ctrlKey === s.ctrl && e.metaKey === s.meta;
}

/**
 * A modal command palette in the style of Ctrl+K: a search box above a grouped list of commands. Bind `[(open)]`,
 * pass `[commands]` and handle `(run)`. Typing filters and ranks (start of label, start of a word, anywhere, keywords,
 * then letters in order) and highlights the matched letters. Keyboard: ArrowUp and ArrowDown (wrapping), Home, End, Enter runs,
 * Escape closes. Focus is trapped while open and returns to the element that had it before.
 *
 * @example
 * ```html
 * <tng-command-palette [(open)]="open" [commands]="commands" shortcut="mod+j" (run)="onRun($event)" />
 * ```
 */
@Component({
  selector: 'tng-command-palette',
  imports: [TngIcon, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './command-palette.scss',
  host: { class: 'tng-command-palette-host', '(document:keydown.escape)': 'onEscape($event)' },
  template: `
    @if (open()) {
      <div #mask class="tng-cmdk__mask" (pointerdown)="onMask($event)" (keydown)="onKeydown($event)">
        <div #box class="tng-cmdk" role="dialog" aria-modal="true" [attr.aria-label]="labelText()">
          <div class="tng-cmdk__search">
            <svg class="tng-cmdk__glass" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M4 11a7 7 0 1014 0 7 7 0 10-14 0M20 20l-4-4" />
            </svg>
            <input
              #input
              class="tng-cmdk__input"
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-autocomplete="list"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              [attr.aria-label]="labelText()"
              [attr.aria-controls]="listId"
              [attr.aria-activedescendant]="activeDomId()"
              [placeholder]="placeholderText()"
              [value]="query()"
              (input)="onInput($event)"
            />
            <kbd class="tng-cmdk__esc" aria-hidden="true">Esc</kbd>
          </div>
          <div #list class="tng-cmdk__list" role="listbox" [id]="listId" [attr.aria-label]="labelText()" [hidden]="count() === 0">
            @for (section of sections(); track section.key) {
              <div class="tng-cmdk__section" role="group" [attr.aria-labelledby]="section.label ? groupId(section) : null">
                @if (section.label) {
                  <div class="tng-cmdk__group" role="presentation" [id]="groupId(section)">{{ section.label }}</div>
                }
                @for (opt of section.options; track opt.index) {
                  <div
                    class="tng-cmdk__option"
                    role="option"
                    [id]="optionId(opt.index)"
                    [class.is-active]="opt.index === activeIndex()"
                    [class.is-disabled]="opt.command.disabled"
                    [attr.aria-selected]="opt.index === activeIndex()"
                    [attr.aria-disabled]="opt.command.disabled ? 'true' : null"
                    (mousedown)="$event.preventDefault()"
                    (mousemove)="hover(opt)"
                    (click)="choose(opt)"
                  >
                    @if (opt.command.icon) {
                      <tng-icon class="tng-cmdk__icon" [name]="opt.command.icon" />
                    }
                    <span class="tng-cmdk__label" [class.tng-cmdk__label--with-desc]="!!opt.command.description">
                      @for (part of opt.parts; track $index) {
                        @if (part.hit) {<mark>{{ part.text }}</mark>} @else {<span>{{ part.text }}</span>}
                      }
                    </span>
                    @if (opt.command.description) {
                      <span class="tng-cmdk__desc">{{ opt.command.description }}</span>
                    }
                    @if (opt.command.badge) {
                      <span class="tng-cmdk__badge">{{ opt.command.badge }}</span>
                    }
                    @if (opt.keys.length) {
                      <span class="tng-cmdk__keys" aria-hidden="true">
                        @for (k of opt.keys; track $index) {
                          <kbd>{{ k }}</kbd>
                        }
                      </span>
                    }
                  </div>
                }
              </div>
            }
          </div>
          @if (count() === 0) {
            <div class="tng-cmdk__empty">{{ emptyText() | tngText: 'tng.commandPalette.emptyText' : 'No matching commands' }}</div>
          }
          <div class="tng-cmdk__sr" role="status" aria-live="polite">{{ status() }}</div>
        </div>
      </div>
    }
  `,
})
export class TngCommandPalette implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly i18n = inject(TngI18n);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Whether the palette is open. Two-way bindable. */
  readonly open = model(false);
  /** The commands to offer. */
  readonly commands = input<TngCommand[]>([]);
  /** Global key that toggles the palette, for example `mod+k` (Ctrl or Command) or `ctrl+shift+p`. Empty disables the listener. */
  readonly shortcut = input('mod+k');
  /** Placeholder of the search box. */
  readonly placeholder = input('Type a command or search…');
  /** Accessible name of the palette and its list. */
  readonly label = input('Command palette');
  /** Text shown when nothing matches. */
  readonly emptyText = input('No matching commands');
  /** Filter `commands` by the search text here (default true). Turn off when the server already filtered them: listen to `query` and pass the results as `commands`. */
  readonly filter = input(true, { transform: booleanAttribute });
  /** Heading of the recent commands section. */
  readonly recentLabel = input('Recent');
  /** Announced to screen readers after filtering; `{n}` is replaced by the number of commands. */
  readonly resultsText = input('{n} commands available');
  /** How many recently run commands to list above the rest while the search box is empty. 0 turns recents off. */
  readonly maxRecent = input(0, { transform: numberAttribute });
  /** Ids of the recently run commands, newest first. Two-way bindable so an app can save and restore them. */
  readonly recent = model<string[]>([]);

  /** Emits the search text each time the user types in the search box, for example to load commands from a server. */
  readonly query$ = output<string>({ alias: 'query' });
  /** Emits the command the user chose, after the palette has closed. */
  readonly run = output<TngCommand>();
  /** Emits after the palette has opened and the search box has focus. */
  readonly opened = output<void>();
  /** Emits after the palette has closed. */
  readonly closed = output<void>();

  protected readonly listId = tngUid('tng-cmdk-list');
  private readonly uid = tngUid('tng-cmdk');
  protected readonly query = signal('');
  private readonly rawActive = signal(0);

  private readonly maskRef = viewChild<ElementRef<HTMLElement>>('mask');
  private readonly inputRef = viewChild<ElementRef<HTMLInputElement>>('input');
  private readonly listRef = viewChild<ElementRef<HTMLElement>>('list');
  private readonly isMac = this.browser && /mac|iphone|ipad/i.test(this.doc.defaultView?.navigator?.platform ?? '');

  private active = false;
  private opener: HTMLElement | null = null;
  private maskEl: HTMLElement | null = null;

  protected readonly sections = computed<PaletteSection[]>(() => this.buildSections());
  protected readonly options = computed(() => this.sections().flatMap((s) => s.options));
  protected readonly count = computed(() => this.options().length);
  /** Index of the highlighted option: the one navigated to, else the first that is not disabled. */
  protected readonly activeIndex = computed(() => {
    const opts = this.options();
    const i = this.rawActive();
    if (opts[i] && !opts[i].command.disabled) return i;
    return opts.findIndex((o) => !o.command.disabled);
  });
  protected readonly activeDomId = computed(() => (this.activeIndex() >= 0 ? this.optionId(this.activeIndex()) : null));
  protected readonly status = computed(() =>
    tngText(this.i18n, 'tng.commandPalette.resultsText', this.resultsText(), '{n} commands available').replace('{n}', String(this.count())),
  );
  protected readonly labelText = computed(() => tngText(this.i18n, 'tng.commandPalette.label', this.label(), 'Command palette'));
  protected readonly placeholderText = computed(() => tngText(this.i18n, 'tng.commandPalette.placeholder', this.placeholder(), 'Type a command or search…'));

  constructor() {
    effect(() => {
      const o = this.open();
      untracked(() => (o ? this.onOpen() : this.teardown()));
    });
    effect((onCleanup) => {
      const spec = parseShortcut(this.shortcut());
      if (!spec || !this.browser) return;
      const handler = (e: KeyboardEvent) => {
        if (e.repeat || e.isComposing || !shortcutMatches(spec, e)) return;
        e.preventDefault();
        this.open.update((v) => !v);
      };
      this.doc.addEventListener('keydown', handler);
      onCleanup(() => this.doc.removeEventListener('keydown', handler));
    });
    effect(() => {
      const i = this.activeIndex();
      const list = this.listRef()?.nativeElement;
      if (!list || i < 0) return;
      const el = this.doc.getElementById(this.optionId(i));
      if (el && list.contains(el)) {
        const top = el.offsetTop;
        const bottom = top + el.offsetHeight;
        // include the group heading above the first option so it stays visible
        const prev = el.previousElementSibling as HTMLElement | null;
        const from = prev?.classList.contains('tng-cmdk__group') ? prev.offsetTop : top;
        if (from < list.scrollTop) list.scrollTop = from;
        else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
      }
    });
  }

  /** Closes the palette. */
  close(): void {
    this.open.set(false);
    this.teardown();
  }

  protected groupId(section: PaletteSection): string {
    return `${this.uid}-g-${section.key}`;
  }

  protected optionId(i: number): string {
    return `${this.uid}-o-${i}`;
  }

  private buildSections(): PaletteSection[] {
    const q = this.query().trim();
    const all = (this.commands() ?? []).filter((c) => !!c);
    const sections: PaletteSection[] = [];
    let index = 0;
    const make = (command: TngCommand, indices: number[]): PaletteOption => ({
      index: index++,
      command,
      parts: tngSplitLabel(command.label, indices),
      keys: this.keysOf(command.shortcut),
    });

    if (!this.filter() && q) {
      const groups = new Map<string, TngCommand[]>();
      for (const c of all) {
        const g = c.group ?? '';
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g)!.push(c);
      }
      let k = 0;
      for (const [g, list] of groups) sections.push({ key: `c${k++}`, label: g, options: list.map((c) => make(c, [])) });
      return sections;
    }

    if (!q) {
      const max = this.maxRecent();
      if (max > 0) {
        const byId = new Map(all.map((c) => [c.id, c]));
        const recents = this.recent()
          .map((id) => byId.get(id))
          .filter((c): c is TngCommand => !!c)
          .slice(0, max);
        if (recents.length) sections.push({ key: 'recent', label: tngText(this.i18n, 'tng.commandPalette.recentLabel', this.recentLabel(), 'Recent'), options: recents.map((c) => make(c, [])) });
      }
      const groups = new Map<string, TngCommand[]>();
      for (const c of all) {
        const g = c.group ?? '';
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g)!.push(c);
      }
      let n = 0;
      for (const [g, list] of groups) sections.push({ key: `c${n++}`, label: g, options: list.map((c) => make(c, [])) });
      return sections;
    }

    const groups = new Map<string, { best: number; items: { c: TngCommand; score: number; indices: number[] }[] }>();
    for (const c of all) {
      const m = tngMatchCommand(q, c.description ? { ...c, keywords: [...(c.keywords ?? []), c.description] } : c);
      if (!m) continue;
      const g = c.group ?? '';
      const entry = groups.get(g) ?? { best: -Infinity, items: [] };
      entry.best = Math.max(entry.best, m.score);
      entry.items.push({ c, score: m.score, indices: m.indices });
      groups.set(g, entry);
    }
    const ordered = [...groups.entries()].sort((a, b) => b[1].best - a[1].best);
    let n = 0;
    for (const [g, e] of ordered) {
      e.items.sort((a, b) => b.score - a.score);
      sections.push({ key: `c${n++}`, label: g, options: e.items.map((i) => make(i.c, i.indices)) });
    }
    return sections;
  }

  /** Splits `mod+shift+p` into keycap texts; `mod` is the Command key on Apple platforms and Ctrl elsewhere. */
  private keysOf(spec: string | undefined): string[] {
    if (!spec) return [];
    return spec
      .split('+')
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => {
        const k = p.toLowerCase();
        if (k === 'mod') return this.isMac ? '⌘' : 'Ctrl';
        if (k === 'meta' || k === 'cmd' || k === 'command') return this.isMac ? '⌘' : 'Win';
        if (k === 'alt' || k === 'option') return this.isMac ? '⌥' : 'Alt';
        if (k === 'shift') return this.isMac ? '⇧' : 'Shift';
        if (k === 'ctrl' || k === 'control') return 'Ctrl';
        return k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1);
      });
  }

  private onOpen(): void {
    if (this.active || !this.browser) return;
    this.active = true;
    this.opener = this.doc.activeElement as HTMLElement | null;
    this.query.set('');
    this.rawActive.set(0);
    tngLockScroll(this.doc);
    tngModalPush(this);
    afterNextRender(
      () => {
        const mask = this.maskRef()?.nativeElement;
        if (!this.active || !mask) return;
        this.maskEl = mask;
        this.doc.body.appendChild(mask);
        this.inputRef()?.nativeElement.focus();
        this.opened.emit();
      },
      { injector: this.injector },
    );
  }

  private teardown(): void {
    if (!this.active) return;
    this.active = false;
    this.maskEl?.remove();
    this.maskEl = null;
    tngModalPop(this);
    tngUnlockScroll(this.doc);
    const o = this.opener;
    this.opener = null;
    if (o && this.doc.contains(o)) o.focus();
    this.closed.emit();
  }

  ngOnDestroy(): void {
    if (this.active) {
      this.active = false;
      this.maskEl?.remove();
      tngModalPop(this);
      tngUnlockScroll(this.doc);
    }
  }

  protected onEscape(e: Event): void {
    if (tngEscapeClaimed(e)) return;
    if (this.open() && tngModalIsTop(this)) this.close();
  }

  protected onMask(e: PointerEvent): void {
    if (e.target === this.maskRef()?.nativeElement) this.close();
  }

  protected onInput(e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.query.set(v);
    this.rawActive.set(-1);
    this.query$.emit(v);
  }

  protected hover(opt: PaletteOption): void {
    if (!opt.command.disabled && this.activeIndex() !== opt.index) this.rawActive.set(opt.index);
  }

  protected choose(opt: PaletteOption): void {
    if (opt.command.disabled) return;
    const max = this.maxRecent();
    if (max > 0) this.recent.set([opt.command.id, ...this.recent().filter((id) => id !== opt.command.id)].slice(0, max));
    this.close();
    this.run.emit(opt.command);
  }

  private move(step: 1 | -1): void {
    const opts = this.options();
    const enabled = opts.filter((o) => !o.command.disabled);
    if (enabled.length === 0) return;
    const at = enabled.findIndex((o) => o.index === this.activeIndex());
    const next = enabled[(at + step + enabled.length) % enabled.length];
    this.rawActive.set(next.index);
  }

  protected onKeydown(e: KeyboardEvent): void {
    const box = this.maskRef()?.nativeElement;
    if (box) tngTrapTab(e, box);
    if (e.isComposing) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.move(1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.move(-1);
        break;
      case 'Home':
      case 'End': {
        e.preventDefault();
        const enabled = this.options().filter((o) => !o.command.disabled);
        const t = e.key === 'Home' ? enabled[0] : enabled[enabled.length - 1];
        if (t) this.rawActive.set(t.index);
        break;
      }
      case 'Enter': {
        e.preventDefault();
        const o = this.options()[this.activeIndex()];
        if (o) this.choose(o);
        break;
      }
    }
  }
}
