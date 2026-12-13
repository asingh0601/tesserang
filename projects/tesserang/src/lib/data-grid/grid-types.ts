import { Directive, inject, input, TemplateRef } from '@angular/core';

export type TngGridFilterType = 'text' | 'select' | 'boolean' | 'range';

export interface TngGridColumn<T = any> {
  /** Property path of the value, `a.b` reaches into nested objects. Also the column id. */
  field: string;
  header: string;
  /** CSS width such as `8rem` or `20%`. */
  width?: string;
  type?: 'text' | 'number' | 'date' | 'boolean';
  align?: 'start' | 'center' | 'end';
  /** Default true. */
  sortable?: boolean;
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
};

/** `<ng-template tngCell="status" let-value let-row="row">...</ng-template>` customises one column's cells. */
@Directive({ selector: 'ng-template[tngCell]' })
export class TngGridCell {
  readonly field = input.required<string>({ alias: 'tngCell' });
  readonly template = inject(TemplateRef<unknown>);
}
