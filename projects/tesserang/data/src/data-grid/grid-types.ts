import { Directive, inject, input, TemplateRef } from '@angular/core';

export type TngGridFilterType = 'text' | 'select' | 'boolean' | 'range';

/** How a column's values are combined in group headers, the footer row and the pivot view. */
export type TngGridAggregate = 'sum' | 'avg' | 'min' | 'max' | 'count';

/** The cell editor of a column: makes its cells editable. */
export type TngGridEditor = 'text' | 'number' | 'select' | 'boolean' | 'date';

export interface TngGridColumn<T = any> {
  /** Property path of the value, `a.b` reaches into nested objects. Also the column id. */
  field: string;
  header: string;
  /** CSS width such as `8rem` or `20%`. */
  width?: string;
  /** `actions` is a column of buttons or a menu (draw it with a `tngCell` template): it is right aligned, never sortable and not exported. */
  type?: 'text' | 'number' | 'date' | 'boolean' | 'actions';
  align?: 'start' | 'center' | 'end';
  /** Default true. */
  sortable?: boolean;
  /** Keeps the column at the left (`start`, use it on the first column) or right (`end`) edge while the grid scrolls sideways. Ignored in the stacked card layout. */
  sticky?: 'start' | 'end';
  /** Hides the column while the grid is narrower than this many pixels (the column chooser still lists it). */
  hideBelow?: number;
  /** Adds a filter control under the header. */
  filter?: TngGridFilterType;
  /** Fixed choices for a `select` filter; otherwise they are taken from the data. */
  options?: { value: unknown; label: string }[];
  resizable?: boolean;
  hidden?: boolean;
  /** Turns the value into the text that is shown, filtered, sorted (unless sortValue) and exported. */
  format?: (value: unknown, row: T) => string;
  /** The value used for sorting when it differs from `field`. */
  sortValue?: (row: T) => unknown;
  class?: string;
  /** Combines the column's values in group headers and the footer row. */
  aggregate?: TngGridAggregate;
  /** Makes the cells editable with this editor (double click, Enter or F2 on a cell). A `select` editor uses `options`. */
  editor?: TngGridEditor;
  /** Checks an edited value: return an error message to reject it, or nothing to accept it. */
  validate?: (value: unknown, row: T) => string | null | undefined | void;
}

/** Emitted when the user commits an edit. The grid never changes the row: apply the change to your own data. */
export interface TngGridCellEdit<T = any> {
  /** The row as it was before the edit (the same object you passed in). */
  row: T;
  /** The edited column's field. */
  field: string;
  /** The value before the edit. */
  oldValue: unknown;
  /** The new, already parsed value (a number for a number editor, a Date if the old value was a Date). */
  value: unknown;
}

/** Layout of the read-only pivot (cross-tab) view. */
export interface TngGridPivot {
  /** Fields that make the row headings, outermost first. */
  rows: string[];
  /** Field whose distinct values make the column headings. */
  columns: string;
  /** Field that is aggregated in the cells. */
  value: string;
  /** How values are combined (default sum). */
  aggregate?: TngGridAggregate;
}

/** The column order and visibility the chooser keeps (and stores under `stateKey`). */
export interface TngGridColumnState {
  /** Field names in display order. */
  order: string[];
  /** Field names that are hidden. */
  hidden: string[];
}

/** Everything the user can adjust in a grid, as one JSON-safe object (see `getState()` and `setState()`). */
export interface TngGridState {
  filters: Record<string, unknown>;
  sort: { field: string; order: 1 | -1 }[];
  /** Column order and hidden columns; null keeps the column definitions' defaults. */
  columns: TngGridColumnState | null;
  groupBy: string[];
  search: string;
}

export interface TngGridSort {
  field: string;
  order: 1 | -1;
}

export type TngGridFilters = Record<string, unknown>;

/** What a lazy grid asks the server for. */
export interface TngGridLazyEvent {
  first: number;
  rows: number;
  sort: TngGridSort[];
  filters: TngGridFilters;
  search: string;
}

/** What `selectAllRequested` carries: the whole set the user asked to select, described by the same state `lazyLoad` gets, so the server can resolve it. */
export interface TngGridSelectAllEvent {
  /** Number of rows in the whole set (`totalRecords` in lazy mode). */
  total: number;
  sort: TngGridSort[];
  filters: TngGridFilters;
  search: string;
}

export interface TngGridLabels {
  search: string;
  empty: string;
  loading: string;
  /** {n} is replaced by the count. */
  selected: string;
  columns: string;
  export: string;
  selectAll: string;
  selectRow: string;
  filter: string;
  min: string;
  max: string;
  all: string;
  yes: string;
  no: string;
  clearFilters: string;
  reset: string;
  moveUp: string;
  moveDown: string;
  /** {column}, {n} and {total} are replaced. */
  moved: string;
  columnOrder: string;
  expandRow: string;
  collapseRow: string;
  expandGroup: string;
  collapseGroup: string;
  /** {n} is replaced by the number of rows in the group. */
  groupCount: string;
  total: string;
  sum: string;
  avg: string;
  count: string;
  /** {column} is replaced. */
  editing: string;
  /** {column} is replaced. */
  saved: string;
  cancelled: string;
  invalidNumber: string;
  invalidDate: string;
  /** {n} is replaced by the number of rows on the page. */
  pageSelected: string;
  /** {total} is replaced by the size of the whole set. */
  selectAllOffer: string;
  /** {total} is replaced by the size of the whole set. */
  allRowsSelected: string;
  clearSelection: string;
  rowMenuLabel: string;
}

export const TNG_GRID_LABELS: TngGridLabels = {
  search: 'Search',
  empty: 'No records found',
  loading: 'Loading',
  selected: '{n} selected',
  columns: 'Columns',
  export: 'Export CSV',
  selectAll: 'Select all rows',
  selectRow: 'Select row',
  filter: 'Filter',
  min: 'Min',
  max: 'Max',
  all: 'All',
  yes: 'Yes',
  no: 'No',
  clearFilters: 'Clear filters',
  reset: 'Reset columns',
  moveUp: 'Move up',
  moveDown: 'Move down',
  moved: '{column} moved to position {n} of {total}',
  columnOrder: 'Column order and visibility',
  expandRow: 'Expand row',
  collapseRow: 'Collapse row',
  expandGroup: 'Expand group',
  collapseGroup: 'Collapse group',
  groupCount: '{n} rows',
  total: 'Total',
  sum: 'Sum',
  avg: 'Avg',
  count: 'Count',
  editing: 'Editing {column}. Press Enter to save, Escape to cancel.',
  saved: '{column} saved.',
  cancelled: 'Edit cancelled.',
  invalidNumber: 'Enter a valid number',
  invalidDate: 'Enter a valid date',
  pageSelected: 'All {n} rows on this page are selected.',
  selectAllOffer: 'Select all {total} rows',
  allRowsSelected: 'All {total} rows are selected.',
  clearSelection: 'Clear selection',
  rowMenuLabel: 'Row menu',
};

/**
 * `<ng-template tngCell="status" let-value let-row="row">...</ng-template>` customises one column's cells.
 *
 * @example
 * ```html
 * <ng-template tngCell="active" let-value>
 *   <span class="pill">{{ value ? 'Active' : 'Inactive' }}</span>
 * </ng-template>
 * ```
 */
@Directive({ selector: 'ng-template[tngCell]' })
export class TngGridCell {
  /** Field name of the column this template renders. */
  readonly field = input.required<string>({ alias: 'tngCell' });
  readonly template = inject(TemplateRef<unknown>);
}

/**
 * `<ng-template tngRowDetail let-row>...</ng-template>` is the same slot as `<ng-template #rowDetail let-row>`: the content of an expanded row.
 *
 * @example
 * ```html
 * <tng-data-grid [data]="rows" [columns]="columns">
 *   <ng-template tngRowDetail let-row><p>{{ row.notes }}</p></ng-template>
 * </tng-data-grid>
 * ```
 */
@Directive({ selector: 'ng-template[tngRowDetail]' })
export class TngGridRowDetail {
  readonly template = inject(TemplateRef<unknown>);
}
