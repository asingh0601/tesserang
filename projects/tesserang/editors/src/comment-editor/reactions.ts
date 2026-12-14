import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, TngPopover, tngText } from 'tesserang';

/** One emoji reaction on a message. */
export interface TngReaction {
  /** The emoji (or any short text) people reacted with. */
  emoji: string;
  /** How many people reacted with it. */
  count: number;
  /** True when the current user is one of them. */
  reacted?: boolean;
  /** Names of the people who reacted, when known (shown in the "who reacted" list). */
  users?: string[];
}

/** What the `reacted` and `failed` outputs carry. */
export interface TngReactionChange {
  /** The emoji that was toggled. */
  emoji: string;
  /** True when the user added their reaction, false when they removed it. */
  added: boolean;
  /** The error, on `failed` only. */
  error?: unknown;
}

/** The small built-in emoji set offered by the picker. */
export const TNG_REACTION_EMOJIS: readonly string[] = [
  '👍', '👎', '❤️', '😂', '😮', '😢',
  '🎉', '🚀', '👀', '🙏', '🔥', '✅',
  '👏', '🤔', '😍', '💯', '😅', '🙌',
  '😎', '🤝', '⭐', '💡', '❌', '👌',
];

/** Columns of the picker grid; arrow keys move by one or by this many. */
const PICK_COLUMNS = 6;

/**
 * Returns the reactions after the user adds or removes their own reaction with `emoji` (a new array; the input is not
 * changed). Counts never go below zero, a reaction with no people left disappears, and `users` is kept in step when it
 * is present. Adding a reaction the user already has, or removing one they do not have, changes nothing.
 */
export function tngReactApply(list: readonly TngReaction[], emoji: string, add: boolean, name?: string): TngReaction[] {
  const at = list.findIndex((r) => r.emoji === emoji);
  const cur = at >= 0 ? list[at] : undefined;
  if (add) {
    if (cur?.reacted) return [...list];
    const next: TngReaction = {
      emoji,
      count: safeCount(cur?.count) + 1,
      reacted: true,
      ...(cur?.users || name !== undefined ? { users: [...(cur?.users ?? []), ...(name !== undefined ? [name] : [])] } : {}),
    };
    return cur ? list.map((r, i) => (i === at ? next : r)) : [...list, next];
  }
  if (!cur?.reacted) return [...list];
  const count = Math.max(0, safeCount(cur.count) - 1);
  if (count === 0) return list.filter((_, i) => i !== at);
  const users = cur.users && name !== undefined ? removeOnce(cur.users, name) : cur.users;
  return list.map((r, i) => (i === at ? { ...r, count, reacted: false, ...(users ? { users } : {}) } : r));
}

function safeCount(n: number | undefined): number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function removeOnce(list: readonly string[], name: string): string[] {
  const i = list.lastIndexOf(name);
  return i < 0 ? [...list] : list.filter((_, k) => k !== i);
}

/**
 * An emoji reaction bar for a message: one chip per emoji with its count, a click toggles your own reaction
 * (`aria-pressed`), a "who reacted" list, and a picker with a small built-in emoji set (no network, arrow keys move
 * through the grid). A distinct-reaction limit applies. With `reactHandler` the change shows at once and is undone
 * when the handler throws. Changes are announced politely.
 *
 * @example
 * ```html
 * <tng-reactions [(reactions)]="reactions" currentUserName="Priya" [reactHandler]="save" [maxDistinct]="8" />
 * ```
 */
@Component({
  selector: 'tng-reactions',
  imports: [TngPopover],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './reactions.scss',
  host: { class: 'tng-rx' },
  template: `
    <div class="tng-rx__bar" role="group" [attr.aria-label]="tx().label">
      @for (r of reactions(); track r.emoji) {
        <button
          type="button"
          class="tng-rx__chip"
          [class.is-mine]="r.reacted"
          [class.is-pending]="pending().has(r.emoji)"
          [attr.aria-pressed]="!!r.reacted"
          [attr.aria-label]="chipName(r)"
          [attr.aria-disabled]="readonly() || pending().has(r.emoji) ? true : null"
          [attr.aria-busy]="pending().has(r.emoji) ? true : null"
          [attr.title]="namesText(r)"
          (click)="toggle(r.emoji)"
        >
          <span class="tng-rx__emoji" aria-hidden="true">{{ r.emoji }}</span>
          <span class="tng-rx__count" aria-hidden="true">{{ r.count }}</span>
        </button>
      }
      @if (!readonly()) {
        <button
          type="button"
          class="tng-rx__add"
          aria-haspopup="dialog"
          [attr.aria-label]="tx().add"
          [attr.title]="tx().add"
          (click)="openPicker($event)"
        >
          <span aria-hidden="true">☺+</span>
        </button>
      }
      @if (reactions().length) {
        <button type="button" class="tng-rx__who" aria-haspopup="dialog" (click)="who.toggle($event)">{{ tx().who }}</button>
      }
      @if (!reactions().length && readonly()) {
        <span class="tng-rx__none">{{ tx().none }}</span>
      }
    </div>

    <tng-popover #picker [ariaLabel]="tx().picker" placement="bottom-start" (shown)="focusPicker()">
      <div #grid class="tng-rx__grid" role="group" [attr.aria-label]="tx().picker" (keydown)="onGridKey($event)">
        @for (e of emojis(); track e; let i = $index) {
          <button
            type="button"
            class="tng-rx__pick"
            [attr.tabindex]="i === pickIndex() ? 0 : -1"
            [attr.aria-pressed]="isMine(e)"
            [attr.aria-label]="e"
            (click)="choose(e)"
            (focus)="pickIndex.set(i)"
          >
            {{ e }}
          </button>
        }
      </div>
    </tng-popover>

    <tng-popover #who [ariaLabel]="tx().who" placement="bottom-start" width="16rem">
      <div class="tng-rx__list">
        @for (r of reactions(); track r.emoji) {
          <section class="tng-rx__sec">
            <h4 class="tng-rx__sechead"><span aria-hidden="true">{{ r.emoji }}</span> <span>{{ r.count }}</span></h4>
            @if (r.users?.length) {
              <ul class="tng-rx__names">
                @for (n of shownNames(r); track $index) {
                  <li>{{ n }}</li>
                }
                @if (r.users!.length > maxNames()) {
                  <li class="tng-rx__more">{{ fill(tx().moreNames, r.users!.length - maxNames()) }}</li>
                }
              </ul>
            } @else {
              <p class="tng-rx__unknown">{{ fill(tx().people, r.count) }}</p>
            }
          </section>
        } @empty {
          <p class="tng-rx__unknown">{{ tx().none }}</p>
        }
      </div>
    </tng-popover>

    <p class="tng-rx__sr" role="status" aria-live="polite">{{ live() }}</p>
  `,
})
export class TngReactions {
  /** The reactions on the message. Two-way: the component writes a new array on every change. */
  readonly reactions = model<TngReaction[]>([]);
  /** Name stored in `users` when the current user reacts. */
  readonly currentUserName = input('You');
  /** Most different emojis one message may have; 0 means no limit. */
  readonly maxDistinct = input(12, { transform: numberAttribute });
  /** Most names listed per emoji in the "who reacted" list. */
  readonly maxNames = input(8, { transform: numberAttribute });
  /** The emojis offered by the picker; defaults to a built-in set of 24. */
  readonly emojis = input<readonly string[]>(TNG_REACTION_EMOJIS);
  /** Shows the bar without the picker, and chips cannot be toggled. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Saves a change: receives the emoji and whether it was added, returns a promise. When it rejects, the change is undone. */
  readonly reactHandler = input<((emoji: string, add: boolean) => Promise<unknown> | unknown) | null>(null);

  /** Accessible name of the reaction bar. */
  readonly label = input('Reactions');
  /** Label of the add reaction button. */
  readonly addLabel = input('Add reaction');
  /** Label of the button that opens the "who reacted" list. */
  readonly whoLabel = input('Who reacted');
  /** Accessible name of the emoji picker. */
  readonly pickerLabel = input('Choose a reaction');
  /** Text shown when a read-only message has no reactions. */
  readonly noReactionsLabel = input('No reactions yet');
  /** Name of a chip; `{emoji}` and `{count}` are replaced. */
  readonly chipLabel = input('{emoji}, {count}');
  /** Name of a chip you reacted with; `{emoji}` and `{count}` are replaced. */
  readonly chipMineLabel = input('{emoji}, {count}, including you');
  /** Text for names beyond the cap; `{count}` is replaced. */
  readonly moreNamesLabel = input('and {count} more');
  /** Text when the names are not known; `{count}` is replaced. */
  readonly peopleLabel = input('{count} people');
  /** Screen reader text after you added a reaction; `{emoji}` is replaced. */
  readonly addedLabel = input('You reacted with {emoji}');
  /** Screen reader text after you removed a reaction; `{emoji}` is replaced. */
  readonly removedLabel = input('You removed your {emoji} reaction');
  /** Screen reader text when saving failed and the change was undone; `{emoji}` is replaced. */
  readonly failedLabel = input('Could not save your {emoji} reaction. It was restored.');
  /** Screen reader text when the limit of different reactions is reached. */
  readonly limitLabel = input('This message already has the most different reactions allowed.');

  /** Emits after the user added or removed their reaction (and it was saved, when a handler is set). */
  readonly reacted = output<TngReactionChange>();
  /** Emits when the handler failed and the change was undone. */
  readonly failed = output<TngReactionChange>();

  private readonly i18n = inject(TngI18n);
  protected readonly tx = computed(() => {
    const i = this.i18n;
    return {
      label: tngText(i, 'tng.reactions.label', this.label(), 'Reactions'),
      add: tngText(i, 'tng.reactions.addLabel', this.addLabel(), 'Add reaction'),
      who: tngText(i, 'tng.reactions.whoLabel', this.whoLabel(), 'Who reacted'),
      picker: tngText(i, 'tng.reactions.pickerLabel', this.pickerLabel(), 'Choose a reaction'),
      none: tngText(i, 'tng.reactions.noReactionsLabel', this.noReactionsLabel(), 'No reactions yet'),
      chip: tngText(i, 'tng.reactions.chipLabel', this.chipLabel(), '{emoji}, {count}'),
      chipMine: tngText(i, 'tng.reactions.chipMineLabel', this.chipMineLabel(), '{emoji}, {count}, including you'),
      moreNames: tngText(i, 'tng.reactions.moreNamesLabel', this.moreNamesLabel(), 'and {count} more'),
      people: tngText(i, 'tng.reactions.peopleLabel', this.peopleLabel(), '{count} people'),
      added: tngText(i, 'tng.reactions.addedLabel', this.addedLabel(), 'You reacted with {emoji}'),
      removed: tngText(i, 'tng.reactions.removedLabel', this.removedLabel(), 'You removed your {emoji} reaction'),
      failed: tngText(i, 'tng.reactions.failedLabel', this.failedLabel(), 'Could not save your {emoji} reaction. It was restored.'),
      limit: tngText(i, 'tng.reactions.limitLabel', this.limitLabel(), 'This message already has the most different reactions allowed.'),
    };
  });
  protected readonly pending = signal<ReadonlySet<string>>(new Set());
  protected readonly live = signal('');
  protected readonly pickIndex = signal(0);
  private readonly grid = viewChild<ElementRef<HTMLElement>>('grid');
  private readonly picker = viewChild.required<TngPopover>('picker');
  private readonly mine = computed(() => new Set(this.reactions().filter((r) => r.reacted).map((r) => r.emoji)));

  protected isMine(e: string): boolean {
    return this.mine().has(e);
  }

  protected chipName(r: TngReaction): string {
    return (r.reacted ? this.tx().chipMine : this.tx().chip).replace('{emoji}', r.emoji).replace('{count}', String(r.count));
  }

  protected namesText(r: TngReaction): string | null {
    return r.users?.length ? this.shownNames(r).join(', ') + (r.users.length > this.maxNames() ? ', ' + this.fill(this.tx().moreNames, r.users.length - this.maxNames()) : '') : null;
  }

  protected shownNames(r: TngReaction): string[] {
    return (r.users ?? []).slice(0, Math.max(1, this.maxNames()));
  }

  protected fill(pattern: string, n: number): string {
    return pattern.replace('{count}', String(n));
  }

  /** Adds or removes the current user's reaction. Safe to call while a save for the same emoji is running (it is ignored). */
  protected async toggle(emoji: string): Promise<void> {
    if (this.readonly() || this.pending().has(emoji) || !emoji) return;
    const cur = this.reactions();
    const existing = cur.find((r) => r.emoji === emoji);
    const add = !existing?.reacted;
    const max = this.maxDistinct();
    if (add && !existing && max > 0 && cur.length >= max) {
      this.live.set(this.tx().limit);
      return;
    }
    const name = this.currentUserName();
    this.reactions.set(tngReactApply(cur, emoji, add, name));
    const original = existing;
    const handler = this.reactHandler();
    if (!handler) return this.done(emoji, add);
    this.setPending(emoji, true);
    try {
      await handler(emoji, add);
    } catch (error) {
      this.restore(emoji, original);
      this.live.set(this.tx().failed.replace('{emoji}', emoji));
      this.setPending(emoji, false);
      this.failed.emit({ emoji, added: add, error });
      return;
    }
    this.setPending(emoji, false);
    this.done(emoji, add);
  }

  /** Puts one emoji back to how it was before an optimistic change. */
  private restore(emoji: string, original: TngReaction | undefined): void {
    const list = this.reactions();
    const has = list.some((r) => r.emoji === emoji);
    this.reactions.set(!original ? list.filter((r) => r.emoji !== emoji) : has ? list.map((r) => (r.emoji === emoji ? original : r)) : [...list, original]);
  }

  private done(emoji: string, added: boolean): void {
    this.live.set((added ? this.tx().added : this.tx().removed).replace('{emoji}', emoji));
    this.reacted.emit({ emoji, added });
  }

  private setPending(emoji: string, on: boolean): void {
    this.pending.update((s) => {
      const n = new Set(s);
      if (on) n.add(emoji);
      else n.delete(emoji);
      return n;
    });
  }

  protected openPicker(e: Event): void {
    const first = this.emojis().findIndex((x) => this.mine().has(x));
    this.pickIndex.set(first >= 0 ? first : 0);
    this.picker().toggle(e);
  }

  protected focusPicker(): void {
    setTimeout(() => this.grid()?.nativeElement.querySelectorAll<HTMLElement>('.tng-rx__pick')[this.pickIndex()]?.focus(), 0);
  }

  protected choose(emoji: string): void {
    this.picker().hide();
    void this.toggle(emoji);
  }

  /** Arrow keys, Home and End move through the picker grid. */
  protected onGridKey(e: KeyboardEvent): void {
    const n = this.emojis().length;
    const i = this.pickIndex();
    let next = i;
    switch (e.key) {
      case 'ArrowRight': next = Math.min(n - 1, i + 1); break;
      case 'ArrowLeft': next = Math.max(0, i - 1); break;
      case 'ArrowDown': next = i + PICK_COLUMNS < n ? i + PICK_COLUMNS : i; break;
      case 'ArrowUp': next = i - PICK_COLUMNS >= 0 ? i - PICK_COLUMNS : i; break;
      case 'Home': next = e.ctrlKey ? 0 : i - (i % PICK_COLUMNS); break;
      case 'End': next = e.ctrlKey ? n - 1 : Math.min(n - 1, i - (i % PICK_COLUMNS) + PICK_COLUMNS - 1); break;
      default: return;
    }
    e.preventDefault();
    this.pickIndex.set(next);
    this.grid()?.nativeElement.querySelectorAll<HTMLElement>('.tng-rx__pick')[next]?.focus();
  }
}
