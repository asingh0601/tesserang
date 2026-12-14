import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, model, numberAttribute, output, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngIcon } from '../shell/icon';

export interface TngPageEvent {
  first: number;
  rows: number;
  /** Zero based page index (the first page is 0). Use `pageNumber` for the 1-based number most REST APIs expect. */
  page: number;
  /** One based page number (the first page is 1). */
  pageNumber: number;
  pageCount: number;
}

/**
 * First, previous, page numbers, next, last, a rows-per-page picker and a "x to y of z" report.
 * Pages are counted from 0 in `page` (and `first` is a record index); `pageNumber` in the event is 1-based.
 * Set `cursor` for token paging (no total): only Previous and Next are drawn, driven by `hasPrevious` and `hasNext`.
 *
 * @example
 * ```html
 * <tng-paginator />
 * ```
 */
@Component({
  selector: 'tng-paginator',
  imports: [TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-paginator' },
  template: `
    @if (cursor()) {
      <nav class="tng-paginator__bar tng-paginator__bar--cursor" [attr.aria-label]="tx().label">
        <span class="tng-paginator__spacer"></span>
        <button type="button" class="tng-paginator__btn" [disabled]="!hasPrevious()" [attr.aria-label]="tx().prevLabel" (click)="previous.emit()"><tng-icon name="chevron-left" /></button>
        <button type="button" class="tng-paginator__btn" [disabled]="!hasNext()" [attr.aria-label]="tx().nextLabel" (click)="next.emit()"><tng-icon name="chevron-right" /></button>
      </nav>
    } @else if (visible()) {
      <nav class="tng-paginator__bar" [attr.aria-label]="tx().label">
        @if (showReport()) {
          <span class="tng-paginator__report">{{ report() }}</span>
        }
        <span class="tng-paginator__spacer"></span>
        @if (rowsPerPageOptions().length) {
          <select class="tng-paginator__rows" [attr.aria-label]="tx().rowsLabel" (change)="onRows($event)">
            @for (o of rowsPerPageOptions(); track o) {
              <option [value]="o" [selected]="o === rows()">{{ o }}</option>
            }
          </select>
        }
        <button type="button" class="tng-paginator__btn" [disabled]="isFirst()" [attr.aria-label]="tx().firstLabel" (click)="goTo(0)"><tng-icon name="chevrons-left" /></button>
        <button type="button" class="tng-paginator__btn" [disabled]="isFirst()" [attr.aria-label]="tx().prevLabel" (click)="goTo(currentPage() - 1)"><tng-icon name="chevron-left" /></button>
        @for (p of links(); track p) {
          <button
            type="button"
            class="tng-paginator__btn tng-paginator__page"
            [class.is-current]="p === currentPage()"
            [attr.aria-current]="p === currentPage() ? 'page' : null"
            [attr.aria-label]="tx().pageLabel + ' ' + (p + 1)"
            (click)="goTo(p)"
          >{{ p + 1 }}</button>
        }
        <button type="button" class="tng-paginator__btn" [disabled]="isLast()" [attr.aria-label]="tx().nextLabel" (click)="goTo(currentPage() + 1)"><tng-icon name="chevron-right" /></button>
        <button type="button" class="tng-paginator__btn" [disabled]="isLast()" [attr.aria-label]="tx().lastLabel" (click)="goTo(pageCount() - 1)"><tng-icon name="chevrons-right" /></button>
      </nav>
    }
  `,
  styles: `
    .tng-paginator {
      display: block;
      color: var(--tng-text);
      font-family: var(--tng-font);
      font-size: 0.85rem;
    }
    .tng-paginator__bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.35rem;
      padding: 0.6rem 0.75rem;
    }
    .tng-paginator__spacer {
      flex: 1;
    }
    .tng-paginator__report {
      color: var(--tng-text-muted);
    }
    .tng-paginator__btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 2rem;
      height: 2rem;
      padding: 0 0.4rem;
      border: 1px solid transparent;
      border-radius: var(--tng-radius-sm);
      background: transparent;
      color: var(--tng-text);
      font: inherit;
      cursor: pointer;
    }
    .tng-paginator__btn:hover:not(:disabled) {
      background: var(--tng-surface-raised);
    }
    .tng-paginator__btn:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .tng-paginator__btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .tng-paginator__page.is-current {
      background: var(--tng-primary);
      color: var(--tng-on-primary);
      font-weight: 600;
    }
    .tng-paginator__rows {
      height: 2rem;
      margin-right: 0.35rem;
      padding: 0 0.4rem;
      border: 1px solid var(--tng-border);
      border-radius: var(--tng-radius-sm);
      background: var(--tng-surface);
      color: var(--tng-text);
      font: inherit;
    }
  `,
})
export class TngPaginator {
  /** Total number of records being paged. */
  readonly totalRecords = input(0, { transform: numberAttribute });
  /** Two-way number of records per page (default 10). */
  readonly rows = model(10);
  /** Two-way index of the first record on the current page. */
  readonly first = model(0);
  /** Number of page links shown at once (default 5). */
  readonly pageLinks = input(5, { transform: numberAttribute });
  /** Choices for the rows-per-page dropdown; the dropdown is hidden when empty. */
  readonly rowsPerPageOptions = input<number[]>([]);
  /** Shows the "Showing x to y of z" report when true (default). */
  readonly showReport = input(true);
  /** Template with {first}, {last}, {total}, {page}, {pages}. */
  readonly reportTemplate = input('Showing {first} to {last} of {total}');
  /** Keeps the paginator visible when there is only one page when true (default). */
  readonly alwaysShow = input(true);

  /** Token or cursor paging: draws only Previous and Next, with no page numbers, report or total. */
  readonly cursor = input(false, { transform: booleanAttribute });
  /** In `cursor` mode: whether a previous page exists. */
  readonly hasPrevious = input(false, { transform: booleanAttribute });
  /** In `cursor` mode: whether a next page exists. */
  readonly hasNext = input(false, { transform: booleanAttribute });
  /** In `cursor` mode: emits when Previous is pressed. */
  readonly previous = output<void>();
  /** In `cursor` mode: emits when Next is pressed. */
  readonly next = output<void>();

  /** Accessible name of the pagination navigation. */
  readonly label = input('Pagination');
  /** Label of the rows-per-page dropdown. */
  readonly rowsLabel = input('Rows per page');
  /** Accessible label of the first page button. */
  readonly firstLabel = input('First page');
  /** Accessible label of the previous page button. */
  readonly prevLabel = input('Previous page');
  /** Accessible label of the next page button. */
  readonly nextLabel = input('Next page');
  /** Accessible label of the last page button. */
  readonly lastLabel = input('Last page');
  /** Accessible label prefix of each page link. */
  readonly pageLabel = input('Page');

  /** Emits the new page, first index and rows per page when the user changes the page or rows. */
  readonly pageChange = output<TngPageEvent>();

  private readonly i18n = inject(TngI18n);
  /** The built-in texts, translated unless the app passed its own. */
  protected readonly tx = computed(() => {
    const T = (key: string, value: string, fallback: string) => tngText(this.i18n, 'tng.paginator.' + key, value, fallback);
    return {
      label: T('label', this.label(), 'Pagination'),
      rowsLabel: T('rowsLabel', this.rowsLabel(), 'Rows per page'),
      firstLabel: T('firstLabel', this.firstLabel(), 'First page'),
      prevLabel: T('prevLabel', this.prevLabel(), 'Previous page'),
      nextLabel: T('nextLabel', this.nextLabel(), 'Next page'),
      lastLabel: T('lastLabel', this.lastLabel(), 'Last page'),
      pageLabel: T('pageLabel', this.pageLabel(), 'Page'),
      reportTemplate: T('reportTemplate', this.reportTemplate(), 'Showing {first} to {last} of {total}'),
    };
  });

  /** Total records, with NaN, infinite and negative values treated as zero. */
  private readonly total = computed(() => {
    const t = this.totalRecords();
    return Number.isFinite(t) && t > 0 ? t : 0;
  });
  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / Math.max(1, this.rows()))));
  protected readonly currentPage = computed(() => Math.min(this.pageCount() - 1, Math.floor(this.first() / Math.max(1, this.rows()))));
  protected readonly isFirst = computed(() => this.currentPage() === 0);
  protected readonly isLast = computed(() => this.currentPage() >= this.pageCount() - 1);
  protected readonly visible = computed(() => this.alwaysShow() || this.pageCount() > 1);

  protected readonly links = computed(() => {
    const count = this.pageCount();
    const wanted = Number.isFinite(this.pageLinks()) ? this.pageLinks() : 5;
    const size = Math.min(Math.max(1, wanted), count);
    let start = Math.max(0, this.currentPage() - Math.floor(size / 2));
    const end = Math.min(count - 1, start + size - 1);
    start = Math.max(0, end - size + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });

  protected readonly report = computed(() => {
    const total = this.total();
    const first = total === 0 ? 0 : this.currentPage() * this.rows() + 1;
    const last = Math.min((this.currentPage() + 1) * this.rows(), total);
    return this.tx().reportTemplate
      .replaceAll('{first}', String(first))
      .replaceAll('{last}', String(last))
      .replaceAll('{total}', String(total))
      .replaceAll('{page}', String(this.currentPage() + 1))
      .replaceAll('{pages}', String(this.pageCount()));
  });

  protected goTo(page: number): void {
    if (page < 0 || page >= this.pageCount()) return;
    this.emit(page, this.rows());
  }

  protected onRows(e: Event): void {
    const rows = Number((e.target as HTMLSelectElement).value);
    if (!rows) return;
    const page = Math.min(this.currentPage(), Math.max(0, Math.ceil(this.total() / rows) - 1));
    this.rows.set(rows);
    this.emit(page, rows);
  }

  private emit(page: number, rows: number): void {
    const first = page * rows;
    this.first.set(first);
    this.pageChange.emit({ first, rows, page, pageNumber: page + 1, pageCount: Math.max(1, Math.ceil(this.total() / rows)) });
  }
}
