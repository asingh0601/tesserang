import { ChangeDetectionStrategy, Component, computed, input, model, numberAttribute, output, ViewEncapsulation } from '@angular/core';
import { TngIcon } from '../shell/icon';

export interface TngPageEvent {
  first: number;
  rows: number;
  page: number;
  pageCount: number;
}

/** First, previous, page numbers, next, last, a rows-per-page picker and a "x to y of z" report. */
@Component({
  selector: 'tng-paginator',
  imports: [TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-paginator' },
  template: `
    @if (visible()) {
      <nav class="tng-paginator__bar" [attr.aria-label]="label()">
        @if (showReport()) {
          <span class="tng-paginator__report">{{ report() }}</span>
        }
        <span class="tng-paginator__spacer"></span>
        @if (rowsPerPageOptions().length) {
          <select class="tng-paginator__rows" [attr.aria-label]="rowsLabel()" (change)="onRows($event)">
            @for (o of rowsPerPageOptions(); track o) {
              <option [value]="o" [selected]="o === rows()">{{ o }}</option>
            }
          </select>
        }
        <button type="button" class="tng-paginator__btn" [disabled]="isFirst()" [attr.aria-label]="firstLabel()" (click)="goTo(0)"><tng-icon name="chevrons-left" /></button>
        <button type="button" class="tng-paginator__btn" [disabled]="isFirst()" [attr.aria-label]="prevLabel()" (click)="goTo(currentPage() - 1)"><tng-icon name="chevron-left" /></button>
        @for (p of links(); track p) {
          <button
            type="button"
            class="tng-paginator__btn tng-paginator__page"
            [class.is-current]="p === currentPage()"
            [attr.aria-current]="p === currentPage() ? 'page' : null"
            [attr.aria-label]="pageLabel() + ' ' + (p + 1)"
            (click)="goTo(p)"
          >{{ p + 1 }}</button>
        }
        <button type="button" class="tng-paginator__btn" [disabled]="isLast()" [attr.aria-label]="nextLabel()" (click)="goTo(currentPage() + 1)"><tng-icon name="chevron-right" /></button>
        <button type="button" class="tng-paginator__btn" [disabled]="isLast()" [attr.aria-label]="lastLabel()" (click)="goTo(pageCount() - 1)"><tng-icon name="chevrons-right" /></button>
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
  readonly totalRecords = input(0, { transform: numberAttribute });
  readonly rows = model(10);
  readonly first = model(0);
  readonly pageLinks = input(5, { transform: numberAttribute });
  readonly rowsPerPageOptions = input<number[]>([]);
  readonly showReport = input(true);
  /** Template with {first}, {last}, {total}, {page}, {pages}. */
  readonly reportTemplate = input('Showing {first} to {last} of {total}');
  readonly alwaysShow = input(true);

  readonly label = input('Pagination');
  readonly rowsLabel = input('Rows per page');
  readonly firstLabel = input('First page');
  readonly prevLabel = input('Previous page');
  readonly nextLabel = input('Next page');
  readonly lastLabel = input('Last page');
  readonly pageLabel = input('Page');

  readonly pageChange = output<TngPageEvent>();

  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.totalRecords() / Math.max(1, this.rows()))));
  protected readonly currentPage = computed(() => Math.min(this.pageCount() - 1, Math.floor(this.first() / Math.max(1, this.rows()))));
  protected readonly isFirst = computed(() => this.currentPage() === 0);
  protected readonly isLast = computed(() => this.currentPage() >= this.pageCount() - 1);
  protected readonly visible = computed(() => this.alwaysShow() || this.pageCount() > 1);

  protected readonly links = computed(() => {
    const count = this.pageCount();
    const size = Math.min(Math.max(1, this.pageLinks()), count);
    let start = Math.max(0, this.currentPage() - Math.floor(size / 2));
    const end = Math.min(count - 1, start + size - 1);
    start = Math.max(0, end - size + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });

  protected readonly report = computed(() => {
    const total = this.totalRecords();
    const first = total === 0 ? 0 : this.currentPage() * this.rows() + 1;
    const last = Math.min((this.currentPage() + 1) * this.rows(), total);
    return this.reportTemplate()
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
    const page = Math.min(this.currentPage(), Math.max(0, Math.ceil(this.totalRecords() / rows) - 1));
    this.rows.set(rows);
    this.emit(page, rows);
  }

  private emit(page: number, rows: number): void {
    const first = page * rows;
    this.first.set(first);
    this.pageChange.emit({ first, rows, page, pageCount: Math.max(1, Math.ceil(this.totalRecords() / rows)) });
  }
}
