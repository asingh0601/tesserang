import {
  ChangeDetectionStrategy,
  Component,
  computed,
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
  data?: unknown;
}

/**
* Search box with a result list. Give it `items` and it filters them itself; for server side
 * search set `[filter]="false"`, listen to `queryChange` and pass the results as `items`.
 * Press `/` or Ctrl+K anywhere to focus it; arrows move, Enter chooses, Escape closes.
 */
@Component({
  selector: 'tng-search',
  imports: [TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-search',
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown)': 'onGlobalKey($event)',
  },
  template: `
    <div class="tng-search__field">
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
        [attr.aria-label]="label()"
        [placeholder]="placeholder()"
        [value]="query()"
        (input)="onInput($event)"
        (focus)="focused.set(true)"
        (keydown)="onKey($event)"
      />
      @if (query()) {
        <button type="button" class="tng-search__clear" [attr.aria-label]="clearLabel()" (click)="clear()">
          <tng-icon name="x" />
        </button>
      }
    </div>
    @if (showList()) {
      <ul class="tng-search__list" role="listbox" [id]="listId">
        @for (r of results(); track r.label + (r.link ?? ''); let i = $index) {
          <li role="option" [id]="listId + '-' + i" [attr.aria-selected]="i === active()">
            <button type="button" class="tng-search__row" [class.is-active]="i === active()" (mousedown)="$event.preventDefault()" (click)="choose(r)" (mouseenter)="active.set(i)">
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
          <li class="tng-search__empty">{{ emptyLabel() }}</li>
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

  readonly items = input<TngSearchItem[]>([]);
  readonly query = model('');
  readonly placeholder = input('Search');
  readonly label = input('Search');
  readonly clearLabel = input('Clear search');
  readonly emptyLabel = input('No results');
  /** Filter `items` by the query here. Turn off when the server already filtered them. */
  readonly filter = input(true);
  readonly maxResults = input(8);
  readonly minChars = input(1);
  /** Open `link` with the router when a result is chosen. */
  readonly navigate = input(true);

  readonly selected = output<TngSearchItem>();

  protected readonly listId = `tng-search-list-${TngSearch.nextId++}`;
  protected readonly focused = signal(false);
  protected readonly active = signal(0);

  protected readonly results = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!this.filter()) return this.items().slice(0, this.maxResults());
    const words = q.split(/\s+/).filter(Boolean);
    const scored: { item: TngSearchItem; score: number }[] = [];
    for (const item of this.items()) {
      const label = item.label.toLowerCase();
      const hay = `${label} ${item.description ?? ''} ${item.keywords ?? ''} ${item.badge ?? ''}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) continue;
      scored.push({ item, score: label.startsWith(q) ? 0 : label.includes(q) ? 1 : 2 });
    }
    return scored.sort((a, b) => a.score - b.score).slice(0, this.maxResults()).map((s) => s.item);
  });

  protected readonly showList = computed(() => this.focused() && this.query().trim().length >= this.minChars());

  protected onInput(e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.query.set(v);
    this.active.set(0);
  }

  protected onKey(e: KeyboardEvent): void {
    const n = this.results().length;
    if (e.key === 'ArrowDown' && n) {
      e.preventDefault();
      this.active.update((i) => (i + 1) % n);
    } else if (e.key === 'ArrowUp' && n) {
      e.preventDefault();
      this.active.update((i) => (i - 1 + n) % n);
    } else if (e.key === 'Enter' && this.showList() && n) {
      e.preventDefault();
      this.choose(this.results()[this.active()]);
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
    this.selected.emit(item);
    if (this.navigate() && item.link && this.router) void this.router.navigateByUrl(item.link);
    this.focused.set(false);
    this.query.set('');
    this.box().nativeElement.blur();
  }
}
