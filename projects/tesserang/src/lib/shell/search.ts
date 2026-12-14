import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { Router } from '@angular/router';
import { TngIcon } from './icon';
import { TngI18n, tngText } from '../i18n/i18n';

export interface TngSearchItem {
  label: string;
  description?: string;
  /** Router link opened when the result is chosen (when `navigate` is on). */
  link?: string;
  icon?: string;
  /** Extra words the entry answers to. */
  keywords?: string;
  /** Small tag shown at the end of the row. */
  badge?: string;
  /** Heading the result is listed under; consecutive results with the same group share one heading. */
  group?: string;
  /** The result is shown but cannot be chosen (default false). */
  disabled?: boolean;
  data?: unknown;
}

/**
* Search box with a result list. Give it `items` and it filters them itself; for server side
 * search set `[filter]="false"`, listen to `queryChange` and pass the results as `items`.
 * Press `/` or Ctrl+K anywhere to focus it; arrows move, Enter chooses, Escape closes.
 *
 * @example
 * ```html
 * <tng-search [items]="searchItems" />
 * ```
 */
@Component({
  selector: 'tng-search',
  imports: [TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-search',
    '[class.tng-search--expandable]': 'expandable()',
    '[class.tng-search--rest]': 'expandable() && !focused() && !query()',
    '[attr.aria-busy]': 'loading() || null',
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown)': 'onGlobalKey($event)',
  },
  template: `
    <div class="tng-search__field" (click)="box.focus()">
      <tng-icon name="search" />
      <input
        #box
        type="search"
        class="tng-search__input"
        role="combobox"
        autocomplete="off"
        [attr.aria-expanded]="showList()"
        aria-autocomplete="list"
        [attr.aria-controls]="listId"
        [attr.aria-activedescendant]="showList() ? listId + '-' + active() : null"
        [attr.aria-label]="labelText()"
        [placeholder]="placeholderText()"
        [value]="query()"
        (input)="onInput($event)"
        (focus)="focused.set(true)"
        (keydown)="onKey($event)"
      />
      @if (query()) {
        <button type="button" class="tng-search__clear" [attr.aria-label]="clearText()" (click)="clear()">
          <tng-icon name="x" />
        </button>
      }
    </div>
    @if (showList()) {
      <ul class="tng-search__list" role="listbox" [id]="listId">
        @for (r of results(); track r.label + (r.link ?? ''); let i = $index) {
          @if (r.group && r.group !== results()[i - 1]?.group) {
            <li class="tng-search__group" role="presentation">{{ r.group }}</li>
          }
          <li role="option" [id]="listId + '-' + i" [attr.aria-selected]="i === active()" [attr.aria-disabled]="r.disabled || null">
            <button type="button" class="tng-search__row" [class.is-active]="i === active()" [class.is-disabled]="r.disabled" [attr.tabindex]="r.disabled ? -1 : null" (mousedown)="$event.preventDefault()" (click)="choose(r)" (mouseenter)="onHover(i, r)">
              @if (r.icon) {
                <tng-icon [name]="r.icon" />
              }
              <span class="tng-search__text">
                <span class="tng-search__label">{{ r.label }}</span>
                @if (r.description) {
                  <span class="tng-search__desc">{{ r.description }}</span>
                }
              </span>
              @if (r.badge) {
                <span class="tng-search__badge">{{ r.badge }}</span>
              }
            </button>
          </li>
        } @empty {
          @if (loading()) {
            <li class="tng-search__empty tng-search__loading" role="status">{{ loadingText() }}</li>
          } @else {
            <li class="tng-search__empty">{{ emptyText() }}</li>
          }
        }
      </ul>
    }
  `,
  styles: `
    .tng-search {
      position: relative;
      width: 100%;
      max-width: 28rem;
    }
    .tng-search__field {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      height: 2.25rem;
      padding: 0 0.6rem;
      border: 1px solid var(--tng-border);
      border-radius: 999px;
      background: var(--tng-surface);
      color: var(--tng-text-muted);
      transition: border-color var(--tng-transition), box-shadow var(--tng-transition);
    }
    .tng-search__field:focus-within {
      border-color: var(--tng-primary);
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .tng-search__input {
      flex: 1;
      min-width: 0;
      height: 100%;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--tng-text);
      font: inherit;
      font-family: var(--tng-font);
      font-size: 0.875rem;
      outline: none;
      appearance: none;
    }
    .tng-search__input::-webkit-search-cancel-button {
      display: none;
    }
    .tng-search__clear {
      display: inline-flex;
      padding: 0;
      border: 0;
      background: none;
      color: var(--tng-text-muted);
      cursor: pointer;
    }
    .tng-search__list {
      position: absolute;
      top: calc(100% + 0.4rem);
      left: 0;
      right: 0;
      z-index: 60;
      margin: 0;
      padding: 0.25rem;
      max-height: 60vh;
      overflow-y: auto;
      list-style: none;
      border: 1px solid var(--tng-border);
      border-radius: var(--tng-radius);
      background: var(--tng-surface);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18);
    }
    .tng-search__row {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      width: 100%;
      padding: 0.5rem 0.65rem;
      border: 0;
      border-radius: var(--tng-radius-sm);
      background: none;
      color: var(--tng-text);
      font: inherit;
      font-family: var(--tng-font);
      text-align: left;
      cursor: pointer;
    }
    .tng-search__row.is-active {
      background: color-mix(in srgb, var(--tng-primary) 12%, transparent);
    }
    .tng-search__row.is-disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .tng-search__group {
      padding: 0.45rem 0.65rem 0.2rem;
      color: var(--tng-text-muted);
      font-size: 0.7rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .tng-search__text {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
    }
    .tng-search__label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 0.875rem;
    }
    .tng-search__desc {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--tng-text-muted);
      font-size: 0.75rem;
    }
    .tng-search__badge {
      padding: 0.05rem 0.5rem;
      border-radius: 999px;
      background: var(--tng-surface-raised);
      color: var(--tng-text-muted);
      font-size: 0.7rem;
    }
    .tng-search--expandable { width: 100%; max-width: 28rem; transition: max-width var(--tng-transition); }
    .tng-search--rest { max-width: 2.25rem; }
    .tng-search--rest .tng-search__field { justify-content: center; gap: 0; padding: 0; border-color: transparent; background: transparent; cursor: pointer; }
    .tng-search--rest .tng-search__input, .tng-search--rest .tng-search__clear { position: absolute; width: 1px; height: 1px; padding: 0; opacity: 0; pointer-events: none; }
    .tng-search__loading { color: var(--tng-text-muted); }
    /* on a phone the header leaves room for the icon only: the focused search opens as a full width bar over the header. */
    @media (max-width: 40rem) {
      /* resting: an icon sized tap target, so neighbouring header buttons never cover it */
      .tng-search:not(:focus-within) {
        flex: none;
        width: 2.25rem;
        min-width: 2.25rem;
      }
      .tng-search:not(:focus-within) .tng-search__field {
        justify-content: center;
        gap: 0;
        padding: 0;
        border-color: transparent;
        background: transparent;
        cursor: pointer;
      }
      .tng-search:not(:focus-within) .tng-search__input,
      .tng-search:not(:focus-within) .tng-search__clear {
        flex: none;
        width: 0;
        overflow: hidden;
        pointer-events: none;
      }
      .tng-search:focus-within {
        position: fixed;
        top: 0.5rem;
        left: 0.5rem;
        right: 0.5rem;
        z-index: 80;
        width: auto;
        max-width: none;
      }
      .tng-search:focus-within .tng-search__field {
        height: 2.5rem;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
      }
      .tng-search:focus-within .tng-search__input {
        font-size: 1rem;
      }
    }
    .tng-search__empty {
      padding: 0.75rem;
      color: var(--tng-text-muted);
      font-size: 0.85rem;
    }
  `,
})
export class TngSearch {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly router = inject(Router, { optional: true });
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  private static nextId = 0;

  /** Items that can be searched and shown as results. */
  readonly items = input<TngSearchItem[]>([]);
  /** Two-way search text. */
  readonly query = model('');
  /** Placeholder of the search input. */
  readonly placeholder = input('Search');
  /** Accessible name of the search input. */
  readonly label = input('Search');
  /** Accessible label of the button that clears the search text. */
  readonly clearLabel = input('Clear search');
  /** Text shown when nothing matches the query. */
  readonly emptyLabel = input('No results');
  /** Filter `items` by the query here. Turn off when the server already filtered them. */
  readonly filter = input(true);
  /** Maximum number of results shown (default 8). */
  readonly maxResults = input(8);
  /** Minimum number of characters before results appear (default 1). */
  readonly minChars = input(1);
  /** Open `link` with the router when a result is chosen. */
  readonly navigate = input(true);
  /** Rests as a search icon and opens to the full box when focused (or while it holds text). */
  readonly expandable = input(false, { transform: booleanAttribute });
  /** Shows "Searching..." instead of "No results" while server side results are on their way. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Label shown while `loading`. */
  readonly loadingLabel = input('Searching...');
  /** Emits when the box gets focus. */
  readonly opened = output<void>();
  /** Emits when the box loses focus and its list closes. */
  readonly closed = output<void>();

  /** Emits the item when the user picks a result. */
  readonly selected = output<TngSearchItem>();

  private readonly i18n = inject(TngI18n);
  protected readonly placeholderText = computed(() => tngText(this.i18n, 'tng.search.placeholder', this.placeholder(), 'Search'));
  protected readonly labelText = computed(() => tngText(this.i18n, 'tng.search.label', this.label(), 'Search'));
  protected readonly clearText = computed(() => tngText(this.i18n, 'tng.search.clearLabel', this.clearLabel(), 'Clear search'));
  protected readonly emptyText = computed(() => tngText(this.i18n, 'tng.search.emptyLabel', this.emptyLabel(), 'No results'));
  protected readonly listId = `tng-search-list-${TngSearch.nextId++}`;
  protected readonly loadingText = computed(() => tngText(this.i18n, 'tng.search.loadingLabel', this.loadingLabel(), 'Searching...'));
  protected readonly focused = signal(false);
  private wasFocused = false;
  private readonly announce = effect(() => {
    const now = this.focused();
    if (now === this.wasFocused) return;
    this.wasFocused = now;
    if (now) this.opened.emit();
    else this.closed.emit();
  });
  protected readonly active = signal(0);

  protected readonly results = computed(() => {
    const q = (this.query() ?? '').trim().toLowerCase();
    const all = this.items() ?? [];
    if (!this.filter()) return all.slice(0, this.maxResults());
    // a trailing plural s is ignored, so 'bells' finds 'bell'
    const words = q.split(/\s+/).filter(Boolean).map((w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w));
    const scored: { item: TngSearchItem; score: number }[] = [];
    for (const item of all) {
      const label = (item.label ?? '').toLowerCase();
      const hay = `${label} ${item.description ?? ''} ${item.keywords ?? ''} ${item.badge ?? ''}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) continue;
      scored.push({ item, score: label.startsWith(q) ? 0 : label.includes(q) ? 1 : 2 });
    }
    return scored.sort((a, b) => a.score - b.score).slice(0, this.maxResults()).map((s) => s.item);
  });

  protected readonly showList = computed(() => this.focused() && (this.query() ?? '').trim().length >= this.minChars());

  protected onInput(e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.query.set(v);
    this.active.set(Math.max(0, this.results().findIndex((r) => !r.disabled)));
  }

  protected onHover(i: number, item: TngSearchItem): void {
    if (!item.disabled) this.active.set(i);
  }

  /** Next row that is not disabled, moving by `dir` and wrapping; stays put when every row is disabled. */
  private stepActive(from: number, dir: 1 | -1): number {
    const list = this.results();
    const n = list.length;
    for (let k = 1; k <= n; k++) {
      const i = (((from + dir * k) % n) + n) % n;
      if (!list[i].disabled) return i;
    }
    return from;
  }

  protected onKey(e: KeyboardEvent): void {
    const n = this.results().length;
    if (e.key === 'ArrowDown' && n) {
      e.preventDefault();
      this.active.update((i) => this.stepActive(i, 1));
    } else if (e.key === 'ArrowUp' && n) {
      e.preventDefault();
      this.active.update((i) => this.stepActive(i, -1));
    } else if (e.key === 'Enter' && this.showList() && n) {
      e.preventDefault();
      // the list can shrink under the highlight (new server results), so fall back to the first row
      this.choose(this.results()[this.active()] ?? this.results()[0]);
    } else if (e.key === 'Escape') {
      this.focused.set(false);
      this.box().nativeElement.blur();
    }
  }

  protected onGlobalKey(e: KeyboardEvent): void {
    const t = e.target as HTMLElement | null;
    const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
      e.preventDefault();
      this.box().nativeElement.focus();
    }
  }

  protected onDocumentClick(e: Event): void {
    if (this.focused() && !this.host.nativeElement.contains(e.target as Node)) this.focused.set(false);
  }

  protected clear(): void {
    this.query.set('');
    this.box().nativeElement.focus();
  }

  protected choose(item: TngSearchItem): void {
    if (item.disabled) return;
    this.selected.emit(item);
    if (this.navigate() && item.link && this.router) void this.router.navigateByUrl(item.link);
    this.focused.set(false);
    this.query.set('');
    this.box().nativeElement.blur();
  }
}
