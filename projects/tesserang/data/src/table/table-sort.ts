import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, model, ViewEncapsulation } from '@angular/core';

/** Direction of a table sort. */
export type TngTableSortDirection = 'asc' | 'desc';

/** The sort state shared by the sortable headers of one table: which field, and in which direction. */
export interface TngTableSort {
  /** The field (the value of `tngSortable`) the table is sorted by. */
  field: string;
  /** Ascending or descending. */
  direction: TngTableSortDirection;
}

/**
 * A sortable header cell for a plain `tngTable`. Put `tngSortable="field"` on a `<th>`: the cell becomes a button with an arrow, sets `aria-sort`, and
 * works with Enter and Space. All the headers of one table share one two-way `[(sort)]` value; the table's own rows are yours to sort (the cell only reports the choice).
 * Clicking an unsorted column sorts it ascending, clicking it again flips the direction (with `clearable` a third click removes the sort).
 *
 * @example
 * ```html
 * <table tngTable>
 *   <thead><tr>
 *     <th tngSortable="name" [(sort)]="sort">Name</th>
 *     <th tngSortable="created" [(sort)]="sort" class="tng-cell-num">Created</th>
 *   </tr></thead>
 * </table>
 * ```
 */
@Component({
  selector: 'th[tngSortable]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-th-sortable',
    '[class.tng-th--asc]': "direction() === 'asc'",
    '[class.tng-th--desc]': "direction() === 'desc'",
    '[attr.aria-sort]': 'ariaSort()',
  },
  template: `
    <button type="button" class="tng-th-sort" (click)="toggle()">
      <span class="tng-th-sort__label"><ng-content /></span>
      <svg class="tng-th-sort__icon" viewBox="0 0 12 16" width="10" height="14" aria-hidden="true" focusable="false">
        <path class="tng-th-sort__up" d="M6 1.5 10 6.5H2z" />
        <path class="tng-th-sort__down" d="M6 14.5 2 9.5h8z" />
      </svg>
    </button>
  `,
  styles: `
    .tng-th-sortable { padding: 0 !important; }
    .tng-th-sort {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      width: 100%;
      padding: var(--tng-table-cell-padding, 0.8rem 1rem);
      border: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      letter-spacing: inherit;
      text-transform: inherit;
      text-align: inherit;
      cursor: pointer;
      white-space: nowrap;
    }
    .tng-th-sort:hover { color: var(--tng-text); }
    .tng-th-sort:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: -2px; border-radius: var(--tng-radius-sm); }
    .tng-th-sortable.tng-cell-num .tng-th-sort,
    .tng-th-sortable.tng-align-end .tng-th-sort { justify-content: flex-end; }
    .tng-th-sortable.tng-align-center .tng-th-sort { justify-content: center; }
    .tng-th-sort__icon { flex: none; fill: currentColor; opacity: 0.3; }
    .tng-th-sort__icon path { opacity: 1; }
    .tng-th--asc .tng-th-sort__icon,
    .tng-th--desc .tng-th-sort__icon { opacity: 1; color: var(--tng-primary); }
    .tng-th--asc .tng-th-sort__down,
    .tng-th--desc .tng-th-sort__up { opacity: 0.25; }
    .tng-th--asc, .tng-th--desc { color: var(--tng-text); }
    :root[data-tng-mode='dark'] .tng-th--asc .tng-th-sort__icon,
    :root[data-tng-mode='dark'] .tng-th--desc .tng-th-sort__icon { color: color-mix(in srgb, var(--tng-primary) 62%, white); }
    @media (prefers-color-scheme: dark) {
      :root[data-tng-mode='system'] .tng-th--asc .tng-th-sort__icon,
      :root[data-tng-mode='system'] .tng-th--desc .tng-th-sort__icon { color: color-mix(in srgb, var(--tng-primary) 62%, white); }
    }
  `,
})
export class TngSortableHeader {
  /** The field this header sorts by; it is written to `sort().field` when the header is used. */
  readonly field = input.required<string>({ alias: 'tngSortable' });
  /** The sort shared by all headers of the table (two-way): `{ field, direction }`, or null for none. */
  readonly sort = model<TngTableSort | null>(null);
  /** Adds a third click that removes the sort again. Defaults to `false` (ascending and descending only). */
  readonly clearable = input(false, { transform: booleanAttribute });

  /** The direction of this header, or null when the table is sorted by another field (or not at all). */
  protected readonly direction = computed<TngTableSortDirection | null>(() => {
    const s = this.sort();
    return s && s.field === this.field() ? s.direction : null;
  });
  protected readonly ariaSort = computed(() => {
    const d = this.direction();
    return d === 'asc' ? 'ascending' : d === 'desc' ? 'descending' : 'none';
  });

  protected toggle(): void {
    const d = this.direction();
    if (d === null) this.sort.set({ field: this.field(), direction: 'asc' });
    else if (d === 'asc') this.sort.set({ field: this.field(), direction: 'desc' });
    else this.sort.set(this.clearable() ? null : { field: this.field(), direction: 'asc' });
  }
}
