import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { TngDialog } from '../dialog/dialog';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngHotkeyService } from '../hotkey/hotkey';
import { tngFormatStep, tngIsApplePlatform, tngIsModifierKey, tngMatchesStep, tngParseHotkey } from '../hotkey/hotkey-utils';
import { TngInputText } from '../input-text/input-text';
import { tngUid } from '../overlay/overlay';

/** One line of the cheat sheet. */
export interface TngShortcutEntry {
  /**
   * The keys: a combo such as `mod+k` (`mod` is Cmd on Apple platforms and Ctrl elsewhere), `ctrl+shift+p`, `?`, or a sequence
   * `g then h`. Text that is not a key combo (`Click`, `Drag`) is shown as it is.
   */
  keys: string;
  /** What the shortcut does. */
  description: string;
  /** Heading the shortcut is listed under. Entries without one go under the default group. */
  group?: string;
}

/** A line of the cheat sheet after the keys were turned into key caps. */
export interface TngShortcutRow {
  /** Key caps, one array per step of a sequence. */
  steps: string[][];
  /** What the shortcut does. */
  description: string;
  /** Group heading. */
  group: string;
  /** Lower-case text the search box looks in. */
  haystack: string;
}

const KEY_NAME = /^(.|escape|enter|tab|space|arrow(up|down|left|right)|backspace|delete|insert|home|end|pageup|pagedown|capslock|f([1-9]|1\d|2[0-4]))$/;

/** The key caps of one entry: parsed combos get platform symbols, anything else is split at `+` and shown as typed. */
export function tngShortcutCaps(keys: string, apple: boolean): string[][] {
  const steps = tngParseHotkey(keys, apple);
  if (steps.length && steps.every((s) => KEY_NAME.test(s.key))) return steps.map((s) => tngFormatStep(s, apple));
  return keys
    .split(/\s+then\s+/i)
    .map((part) => part.split('+').map((p) => p.trim()).filter(Boolean))
    .filter((p) => p.length);
}

/** Groups rows by heading in order of first appearance, keeping only those that match every word of `query`. */
export function tngShortcutGroups(rows: readonly TngShortcutRow[], query: string): { name: string; rows: TngShortcutRow[] }[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const map = new Map<string, TngShortcutRow[]>();
  for (const r of rows) {
    if (!words.every((w) => r.haystack.includes(w))) continue;
    const list = map.get(r.group);
    if (list) list.push(r);
    else map.set(r.group, [r]);
  }
  return [...map].map(([name, list]) => ({ name, rows: list }));
}

function isTyping(el: EventTarget | null): boolean {
  const e = el as HTMLElement | null;
  if (!e || !e.tagName) return false;
  if (e.tagName === 'INPUT') return !['button', 'checkbox', 'radio', 'submit', 'reset', 'image', 'file', 'range', 'color'].includes((e as HTMLInputElement).type);
  return e.tagName === 'TEXTAREA' || e.tagName === 'SELECT' || e.isContentEditable === true || e.getAttribute('contenteditable') === 'true';
}

/**
 * A keyboard shortcut cheat sheet in a dialog. It opens when the user presses a key (`?` by default, never while typing in a field), lists
 * the shortcuts you give it and, optionally, the ones registered with `tngHotkey` that have a description. Shortcuts are grouped, searchable
 * and drawn as key caps with Cmd or Ctrl matching the platform. The dialog traps focus, closes on Escape and returns focus to where it was.
 *
 * @example
 * ```html
 * <tng-shortcuts-dialog [(open)]="help" [shortcuts]="[
 *   { keys: 'mod+k', description: 'Search', group: 'Navigation' },
 *   { keys: 'g then h', description: 'Go home', group: 'Navigation' }
 * ]" [fromRegistry]="true" />
 * ```
 */
@Component({
  selector: 'tng-shortcuts-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngDialog, TngInputText],
  styleUrl: './shortcuts-dialog.scss',
  host: { class: 'tng-shortcuts-host', '(document:keydown)': 'onDocumentKey($event)' },
  template: `
    <tng-dialog [(visible)]="open" [header]="tx().header" [closeLabel]="tx().closeLabel" [width]="width()" [dismissableMask]="true">
      <div class="tng-shortcuts">
        <label class="tng-shortcuts__sr" [for]="id + '-q'">{{ tx().searchLabel }}</label>
        <input
          tngInputText
          fluid
          type="search"
          autocomplete="off"
          spellcheck="false"
          class="tng-shortcuts__search"
          [id]="id + '-q'"
          [placeholder]="tx().searchPlaceholder"
          [value]="query()"
          (input)="query.set($any($event.target).value)"
        />
        <p class="tng-shortcuts__sr" role="status" aria-live="polite" aria-atomic="true">{{ status() }}</p>
        @for (g of groups(); track g.name) {
          <section class="tng-shortcuts__group" [attr.aria-labelledby]="id + '-g-' + $index">
            <h3 class="tng-shortcuts__heading" [id]="id + '-g-' + $index">{{ g.name }}</h3>
            <ul class="tng-shortcuts__list">
              @for (r of g.rows; track $index) {
                <li class="tng-shortcuts__row">
                  <span class="tng-shortcuts__desc">{{ r.description }}</span>
                  <span class="tng-shortcuts__keys">
                    @for (step of r.steps; track $index) {
                      @if ($index > 0) {
                        <span class="tng-shortcuts__then">{{ tx().thenLabel }}</span>
                      }
                      <span class="tng-shortcuts__combo">
                        @for (cap of step; track $index) {
                          <kbd class="tng-shortcuts__kbd">{{ cap }}</kbd>
                        }
                      </span>
                    }
                  </span>
                </li>
              }
            </ul>
          </section>
        } @empty {
          <p class="tng-shortcuts__empty">{{ query() ? tx().emptyText : tx().noShortcutsText }}</p>
        }
      </div>
    </tng-dialog>
  `,
})
export class TngShortcutsDialog {
  private readonly registry = inject(TngHotkeyService);
  protected readonly id = tngUid('tng-shortcuts');

  /** Whether the dialog is open. Two-way bindable. */
  readonly open = model(false);
  /** The shortcuts to list. */
  readonly shortcuts = input<readonly TngShortcutEntry[]>([]);
  /** Also lists the shortcuts registered with `tngHotkey` or `TngHotkeyService` that have a description. */
  readonly fromRegistry = input(false);
  /** The key that opens the dialog (a combo such as `?` or `mod+/`). Empty turns it off. */
  readonly trigger = input('?');
  /** Lists the trigger key itself too. */
  readonly showTrigger = input(true);
  /** Which key symbols to draw: `auto` follows the device, `mac` shows Cmd, Option and Shift symbols, `windows` shows Ctrl, Alt and Shift. */
  readonly platform = input<'auto' | 'mac' | 'windows'>('auto');
  /** Dialog title. */
  readonly header = input('Keyboard shortcuts');
  /** Width of the dialog (a CSS length). */
  readonly width = input('38rem');
  /** Accessible label of the search box. */
  readonly searchLabel = input('Search shortcuts');
  /** Placeholder of the search box. */
  readonly searchPlaceholder = input('Search shortcuts');
  /** Text when the search finds nothing. */
  readonly emptyText = input('No shortcuts match your search.');
  /** Text when there are no shortcuts at all. */
  readonly noShortcutsText = input('No keyboard shortcuts are available on this page.');
  /** Spoken count of what is shown; `{count}` is the number of shortcuts. */
  readonly resultsText = input('{count} shortcuts shown');
  /** Heading for shortcuts that have no group. */
  readonly defaultGroup = input('General');
  /** Word between the steps of a sequence such as `g then h`. */
  readonly thenLabel = input('then');
  /** Description of the trigger key in the list. */
  readonly triggerDescription = input('Show keyboard shortcuts');
  /** Group of the trigger key in the list. */
  readonly triggerGroup = input('Help');
  /** Accessible label of the close button. */
  readonly closeLabel = input('Close');

  protected readonly query = signal('');

  private readonly i18n = inject(TngI18n);
  /** The built-in texts, translated unless the app passed its own. */
  protected readonly tx = computed(() => {
    const T = (key: string, value: string, fallback: string, params?: Record<string, string | number>) =>
      tngText(this.i18n, 'tng.shortcutsDialog.' + key, value, fallback, params);
    return {
      header: T('header', this.header(), 'Keyboard shortcuts'),
      searchLabel: T('searchLabel', this.searchLabel(), 'Search shortcuts'),
      searchPlaceholder: T('searchPlaceholder', this.searchPlaceholder(), 'Search shortcuts'),
      emptyText: T('emptyText', this.emptyText(), 'No shortcuts match your search.'),
      noShortcutsText: T('noShortcutsText', this.noShortcutsText(), 'No keyboard shortcuts are available on this page.'),
      resultsText: T('resultsText', this.resultsText(), '{count} shortcuts shown'),
      defaultGroup: T('defaultGroup', this.defaultGroup(), 'General'),
      thenLabel: T('thenLabel', this.thenLabel(), 'then'),
      triggerDescription: T('triggerDescription', this.triggerDescription(), 'Show keyboard shortcuts'),
      triggerGroup: T('triggerGroup', this.triggerGroup(), 'Help'),
      closeLabel: T('closeLabel', this.closeLabel(), 'Close'),
    };
  });

  private readonly apple = computed(() => {
    const p = this.platform();
    return p === 'mac' ? true : p === 'windows' ? false : tngIsApplePlatform();
  });

  private readonly rows = computed<TngShortcutRow[]>(() => {
    const apple = this.apple();
    const fallback = this.tx().defaultGroup;
    const out: TngShortcutRow[] = [];
    const seen = new Set<string>();
    const add = (steps: string[][], description: string, group: string) => {
      if (!steps.length || !description) return;
      const k = steps.map((s) => s.join('+')).join('>') + '|' + description;
      if (seen.has(k)) return;
      seen.add(k);
      const caps = steps.map((s) => s.join(' ')).join(' ');
      out.push({ steps, description, group: group || fallback, haystack: `${description} ${group || fallback} ${caps}`.toLowerCase() });
    };
    for (const s of this.shortcuts()) add(tngShortcutCaps(s.keys, apple), s.description, s.group ?? '');
    if (this.fromRegistry()) {
      for (const s of this.registry.shortcuts()) add(s.steps.map((st) => tngFormatStep(st, apple)), s.description, s.group);
    }
    const trigger = this.trigger();
    if (trigger && this.showTrigger()) add(tngShortcutCaps(trigger, apple), this.tx().triggerDescription, this.tx().triggerGroup);
    return out;
  });

  protected readonly groups = computed(() => tngShortcutGroups(this.rows(), this.query()));
  protected readonly status = computed(() => this.tx().resultsText.replace('{count}', String(this.groups().reduce((n, g) => n + g.rows.length, 0))));

  constructor() {
    // start every visit with an empty search
    effect(() => {
      if (!this.open()) untracked(() => this.query.set(''));
    });
  }

  /** Opens the dialog when the trigger key is pressed anywhere except in a text field. */
  protected onDocumentKey(e: KeyboardEvent): void {
    const trigger = this.trigger();
    if (!trigger || this.open() || e.defaultPrevented || e.isComposing || tngIsModifierKey(e) || isTyping(e.target)) return;
    const steps = tngParseHotkey(trigger, this.apple());
    if (steps.length !== 1 || !tngMatchesStep(e, steps[0])) return;
    e.preventDefault();
    this.open.set(true);
  }
}
