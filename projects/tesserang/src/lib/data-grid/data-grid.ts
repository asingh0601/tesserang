import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngIcon } from '../shell/icon';
import { TngPopup } from '../shell/popup';
import { TngPageEvent, TngPaginator } from '../paginator/paginator';
import {
  TNG_GRID_LABELS,
  TngGridCell,
  TngGridColumn,
  TngGridFilters,
  TngGridLabels,
  TngGridLazyEvent,
  TngGridSort,
} from './grid-types';

function resolve(row: unknown, path: string): unknown {
  let cur: unknown = row;
  for (const key of path.split('.')) {
    if (cur === null || cur === undefined) return undefined;
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}

function empty(v: unknown): boolean {
  return v === null || v === undefined || v === '';
}

function compare(a: unknown, b: unknown): number {
  if (empty(a) && empty(b)) return 0;
  if (empty(a)) return -1;
  if (empty(b)) return 1;
  if (typeof a === 'string' && typeof b === 'string') return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return (a as number) < (b as number) ? -1 : (a as number) > (b as number) ? 1 : 0;
}

/**
 * A data grid: sorting (shift-click for several columns), column and global filters, paging or
 * virtual scrolling, row selection, column resizing and hiding, and CSV export. Works on the data
 * you pass in, or in `lazy` mode asks you for each page through `(lazyLoad)`.
 */
@Component({
  selector: 'tng-data-grid',
  imports: [NgTemplateOutlet, TngIcon, TngPopup, TngPaginator],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './data-grid.scss',
  host: { class: 'tng-grid-host' },
  template: `
    <div class="tng-grid" [class.tng-grid--compact]="density() === 'compact'" [class.tng-grid--striped]="striped()" [class.tng-grid--hover]="hover()" [class.tng-grid--virtual]="virtual()">
      @if (showToolbar()) {
        <div class="tng-grid__toolbar">
          @if (globalSearch()) {
            <label class="tng-grid__search">
              <tng-icon name="search" />
              <input type="search" [attr.aria-label]="text().search" [placeholder]="text().search" [value]="search()" (input)="onSearch($event)" />
            </label>
          }
          <ng-content select="[toolbar]" />
          <span class="tng-grid__spacer"></span>
          @if (selection().length) {
            <span class="tng-grid__selected">{{ selectedText() }}</span>
          }
          @if (activeFilterCount()) {
            <button type="button" class="tng-iconbtn" (click)="clearFilters()">{{ text().clearFilters }}</button>
          }
          @if (columnChooser()) {
            <tng-popup #cc>
              <button trigger type="button" class="tng-iconbtn" aria-haspopup="true" [attr.aria-expanded]="cc.open()" [attr.aria-label]="text().columns" [title]="text().columns">
                <tng-icon name="columns" />
              </button>
              <ul class="tng-menu">
                @for (c of columns(); track c.field) {
                  <li>
                    <label class="tng-menu__item">
                      <input type="checkbox" class="tng-grid__check" [checked]="!hiddenSet().has(c.field)" (change)="toggleColumn(c.field)" />
                      <span>{{ c.header }}</span>
                    </label>
                  </li>
                }
              </ul>
            </tng-popup>
          }
          @if (exportable()) {
            <button type="button" class="tng-iconbtn" [attr.aria-label]="text().export" [title]="text().export" (click)="exportCsv()">
              <tng-icon name="download" />
            </button>
          }
        </div>
      }

      <div #scroller class="tng-grid__scroller" [style.max-height]="height() || null" [style.height]="virtual() ? height() : null" (scroll)="onScroll()">
        <table class="tng-grid__table" [class.is-fixed]="frozen()" [style.width.px]="frozen() ? tableWidth() : null" [attr.aria-label]="label() || null" [attr.aria-rowcount]="total()">
          <colgroup>
            @if (selectable()) {
              <col class="tng-grid__col-sel" />
            }
            @for (c of visibleColumns(); track c.field) {
              <col [style.width]="widthOf(c)" />
            }
          </colgroup>
          <thead>
            <tr>
              @if (selectable()) {
                <th class="tng-grid__sel" scope="col">
                  @if (selectionMode() === 'multiple') {
                    <input type="checkbox" class="tng-grid__check" [attr.aria-label]="text().selectAll" [checked]="allSelected()" [indeterminate]="someSelected()" (change)="toggleAll()" />
                  }
                </th>
              }
              @for (c of visibleColumns(); track c.field) {
                <th
                  scope="col"
                  [attr.data-field]="c.field"
                  [class.is-sortable]="sortable(c)"
                  [class.is-sorted]="sortIndex(c) >= 0"
                  [class]="alignClass(c)"
                  [attr.aria-sort]="ariaSort(c)"
                  [attr.tabindex]="sortable(c) ? 0 : null"
                  (click)="sortBy(c, $event)"
                  (keydown.enter)="sortBy(c, $event)"
                  (keydown.space)="sortBy(c, $event); $event.preventDefault()"
                >
                  <span class="tng-grid__head">
                    <span class="tng-grid__head-text">{{ c.header }}</span>
                    @if (sortable(c)) {
                      <span class="tng-grid__sort">
                        <tng-icon [name]="sortIcon(c)" />
                        @if (sort().length > 1 && sortIndex(c) >= 0) {
                          <sup>{{ sortIndex(c) + 1 }}</sup>
                        }
                      </span>
                    }
                  </span>
                  @if (resizable() && c.resizable !== false) {
                    <span class="tng-grid__resizer" role="separator" aria-orientation="vertical" (click)="$event.stopPropagation()" (pointerdown)="startResize($event, c)"></span>
                  }
                </th>
              }
            </tr>
            @if (hasFilters()) {
              <tr class="tng-grid__filters">
                @if (selectable()) {
                  <th></th>
                }
                @for (c of visibleColumns(); track c.field) {
                  <th>
                    @switch (c.filter) {
                      @case ('text') {
                        <input class="tng-grid__filter" type="text" [attr.aria-label]="text().filter + ' ' + c.header" [placeholder]="text().filter" [value]="textFilter(c)" (input)="setFilter(c, $any($event.target).value)" />
                      }
                      @case ('select') {
                        <select class="tng-grid__filter" [attr.aria-label]="text().filter + ' ' + c.header" (change)="setFilter(c, $any($event.target).value)">
                          <option value="">{{ text().all }}</option>
                          @for (o of optionsFor(c); track o.value) {
                            <option [value]="o.value" [selected]="textFilter(c) === '' + o.value">{{ o.label }}</option>
                          }
                        </select>
                      }
                      @case ('boolean') {
                        <select class="tng-grid__filter" [attr.aria-label]="text().filter + ' ' + c.header" (change)="setFilter(c, $any($event.target).value)">
                          <option value="">{{ text().all }}</option>
                          <option value="true" [selected]="textFilter(c) === 'true'">{{ text().yes }}</option>
                          <option value="false" [selected]="textFilter(c) === 'false'">{{ text().no }}</option>
                        </select>
                      }
                      @case ('range') {
                        <span class="tng-grid__range">
                          <input class="tng-grid__filter" type="number" [attr.aria-label]="text().min + ' ' + c.header" [placeholder]="text().min" [value]="rangeValue(c, 'min')" (input)="setRange(c, 'min', $any($event.target).value)" />
                          <input class="tng-grid__filter" type="number" [attr.aria-label]="text().max + ' ' + c.header" [placeholder]="text().max" [value]="rangeValue(c, 'max')" (input)="setRange(c, 'max', $any($event.target).value)" />
                        </span>
                      }
                    }
                  </th>
                }
              </tr>
            }
          </thead>
          <tbody>
            @if (virtual() && topSpace() > 0) {
              <tr class="tng-grid__spacer-row" aria-hidden="true"><td [attr.colspan]="colCount()" [style.height.px]="topSpace()"></td></tr>
            }
            @for (row of windowRows(); track row) {
              <tr [class.is-selected]="isSelected(row)" [attr.aria-selected]="selectable() ? isSelected(row) : null" (click)="onRowClick(row)">
                @if (selectable()) {
                  <td class="tng-grid__sel" (click)="$event.stopPropagation()">
                    <input type="checkbox" class="tng-grid__check" [attr.aria-label]="text().selectRow" [checked]="isSelected(row)" (change)="toggleRow(row)" />
                  </td>
                }
                @for (c of visibleColumns(); track c.field) {
                  <td [class]="cellClass(c)">
                    @if (templateFor(c.field); as t) {
                      <ng-container *ngTemplateOutlet="t; context: { $implicit: valueOf(row, c), row: row, column: c }" />
                    } @else if (c.type === 'boolean') {
                      <tng-icon [name]="valueOf(row, c) ? 'check' : undefined" />
                    } @else {
                      {{ display(row, c) }}
                    }
                  </td>
                }
              </tr>
            } @empty {
              @if (!loading()) {
                <tr class="tng-grid__empty"><td [attr.colspan]="colCount()">{{ text().empty }}</td></tr>
              }
            }
            @if (virtual() && bottomSpace() > 0) {
              <tr class="tng-grid__spacer-row" aria-hidden="true"><td [attr.colspan]="colCount()" [style.height.px]="bottomSpace()"></td></tr>
            }
          </tbody>
        </table>
        @if (loading()) {
          <div class="tng-grid__mask" role="status" aria-live="polite">
            <span class="tng-grid__spinner" [attr.aria-label]="text().loading"></span>
          </div>
        }
      </div>

      @if (paginate()) {
        <tng-paginator
          [totalRecords]="total()"
          [rows]="rows()"
          [first]="firstShown()"
          [rowsPerPageOptions]="rowsPerPageOptions()"
          (pageChange)="onPage($event)"
        />
      }
    </div>
  `,
})
export class TngDataGrid<T extends object = any> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');

  // ---- data ----
  readonly data = input<readonly T[]>([]);
  readonly columns = input.required<readonly TngGridColumn<T>[]>();
  /** Accessible name of the table. */
  readonly label = input<string>();
  /** A property whose value identifies a row (for selection); defaults to the row object. */
  readonly dataKey = input<string>();

  // ---- look ----
  readonly density = input<'comfortable' | 'compact'>('comfortable');
  readonly striped = input(false, { transform: booleanAttribute });
  readonly hover = input(true, { transform: booleanAttribute });
  /** Max height of the table area (a CSS length). Makes the header stick while rows scroll. */
  readonly height = input<string>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly labels = input<Partial<TngGridLabels>>({});

  // ---- features ----
  readonly globalSearch = input(false, { transform: booleanAttribute });
  readonly columnChooser = input(false, { transform: booleanAttribute });
  readonly exportable = input(false, { transform: booleanAttribute });
  /** Show the toolbar even when no built in tool is on, for content projected into [toolbar]. */
  readonly toolbar = input(false, { transform: booleanAttribute });
  readonly resizable = input(false, { transform: booleanAttribute });

  // ---- paging ----
  readonly paginator = input(true, { transform: booleanAttribute });
  readonly rows = model(10);
  readonly first = model(0);
  readonly rowsPerPageOptions = input<number[]>([10, 25, 50, 100]);
  /** Render only the rows in view: for thousands of rows. Needs `height`; replaces paging. */
  readonly virtual = input(false, { transform: booleanAttribute });
  readonly rowHeight = input(44, { transform: numberAttribute });

  // ---- selection ----
  readonly selectionMode = input<'none' | 'single' | 'multiple'>('none');
  readonly selection = model<T[]>([]);

  // ---- sorting and filtering ----
  readonly sort = model<TngGridSort[]>([]);
  readonly filters = model<TngGridFilters>({});
  readonly search = model('');

  // ---- server side ----
  /** Sorting, filtering and paging are done by you: react to `lazyLoad` and set `totalRecords`. */
  readonly lazy = input(false, { transform: booleanAttribute });
  readonly totalRecords = input(0, { transform: numberAttribute });

  readonly lazyLoad = output<TngGridLazyEvent>();
  readonly rowClick = output<T>();

  private readonly cells = contentChildren(TngGridCell);
  private readonly hidden = signal<Set<string> | null>(null);
  private readonly widths = signal<Record<string, number>>({});
  protected readonly frozen = signal(false);
  private readonly scrollTop = signal(0);
  private readonly viewport = signal(400);
  private lazyTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly text = computed<TngGridLabels>(() => ({ ...TNG_GRID_LABELS, ...this.labels() }));
  protected readonly selectable = computed(() => this.selectionMode() !== 'none');
  protected readonly showToolbar = computed(() => this.globalSearch() || this.columnChooser() || this.exportable() || this.selection().length > 0 || this.activeFilterCount() > 0 || this.toolbar());
  protected readonly paginate = computed(() => this.paginator() && !this.virtual());

  protected readonly hiddenSet = computed(() => this.hidden() ?? new Set(this.columns().filter((c) => c.hidden).map((c) => c.field)));
  protected readonly visibleColumns = computed(() => this.columns().filter((c) => !this.hiddenSet().has(c.field)));
  protected readonly colCount = computed(() => this.visibleColumns().length + (this.selectable() ? 1 : 0));
  protected readonly hasFilters = computed(() => this.visibleColumns().some((c) => !!c.filter));
  protected readonly tableWidth = computed(() => {
    const w = this.widths();
    return this.visibleColumns().reduce((sum, c) => sum + (w[c.field] ?? 120), this.selectable() ? 44 : 0);
  });

  protected readonly activeFilterCount = computed(() => {
    const f = this.filters();
    return Object.keys(f).filter((k) => {
      const v = f[k] as unknown;
      if (v && typeof v === 'object') return !empty((v as { min?: unknown }).min) || !empty((v as { max?: unknown }).max);
      return !empty(v);
    }).length + (this.search() ? 1 : 0);
  });

  private readonly filtered = computed<readonly T[]>(() => {
    const data = this.data();
    if (this.lazy()) return data;
    const f = this.filters();
    const cols = this.columns();
    const q = this.search().trim().toLowerCase();
    const visible = this.visibleColumns();
    return data.filter((row) => {
      if (q && !visible.some((c) => this.display(row, c).toLowerCase().includes(q))) return false;
      for (const c of cols) {
        const fv = f[c.field] as unknown;
        if (fv === undefined || fv === null || fv === '') continue;
        const v = this.valueOf(row, c);
        switch (c.filter) {
          case 'text':
            if (!this.display(row, c).toLowerCase().includes(String(fv).toLowerCase())) return false;
            break;
          case 'select':
            if (String(v) !== String(fv)) return false;
            break;
          case 'boolean':
            if (String(!!v) !== String(fv)) return false;
            break;
          case 'range': {
            const { min, max } = fv as { min?: number; max?: number };
            const n = Number(v);
            if (!empty(min) && !(n >= Number(min))) return false;
            if (!empty(max) && !(n <= Number(max))) return false;
            break;
          }
        }
      }
      return true;
    });
  });

  private readonly sorted = computed<readonly T[]>(() => {
    const data = this.filtered();
    const s = this.sort();
    if (this.lazy() || !s.length) return data;
    const cols = new Map(this.columns().map((c) => [c.field, c]));
    return [...data].sort((a, b) => {
      for (const { field, order } of s) {
        const c = cols.get(field);
        const get = (r: T) => (c?.sortValue ? c.sortValue(r) : resolve(r, field));
        const r = compare(get(a), get(b));
        if (r !== 0) return r * order;
      }
      return 0;
    });
  });

  protected readonly total = computed(() => (this.lazy() ? this.totalRecords() : this.sorted().length));

  /** First row actually shown: pulled back when the data shrank below the current page. */
  protected readonly firstShown = computed(() => {
    const rows = Math.max(1, this.rows());
    const total = this.total();
    if (total === 0) return 0;
    return Math.min(this.first(), Math.floor((total - 1) / rows) * rows);
  });

  protected readonly pageRows = computed<readonly T[]>(() => {
    const data = this.sorted();
    if (this.lazy() || !this.paginate()) return data;
    const start = this.firstShown();
    return data.slice(start, start + Math.max(1, this.rows()));
  });

  // virtual window
  private readonly windowRange = computed(() => {
    const n = this.pageRows().length;
    if (!this.virtual()) return { start: 0, end: n };
    const h = this.rowHeight();
    const over = 6;
    const start = Math.max(0, Math.floor(this.scrollTop() / h) - over);
    const end = Math.min(n, Math.ceil((this.scrollTop() + this.viewport()) / h) + over);
    return { start, end };
  });
  protected readonly windowRows = computed<readonly T[]>(() => {
    const { start, end } = this.windowRange();
    return this.virtual() ? this.pageRows().slice(start, end) : this.pageRows();
  });
  protected readonly topSpace = computed(() => this.windowRange().start * this.rowHeight());
  protected readonly bottomSpace = computed(() => Math.max(0, (this.pageRows().length - this.windowRange().end) * this.rowHeight()));

  protected readonly selectedKeys = computed(() => new Set(this.selection().map((r) => this.keyOf(r))));
  protected readonly allSelected = computed(() => {
    const rows = this.pageRows();
    return rows.length > 0 && rows.every((r) => this.selectedKeys().has(this.keyOf(r)));
  });
  protected readonly someSelected = computed(() => !this.allSelected() && this.pageRows().some((r) => this.selectedKeys().has(this.keyOf(r))));
  protected readonly selectedText = computed(() => this.text().selected.replace('{n}', String(this.selection().length)));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.lazyTimer && clearTimeout(this.lazyTimer));
    afterNextRender(() => {
      if (this.lazy()) this.emitLazy();
      this.measure();
    });
  }

  // ---- cells ----
  protected templateFor(field: string): TemplateRef<unknown> | null {
    return this.cells().find((c) => c.field() === field)?.template ?? null;
  }

  protected valueOf(row: T, c: TngGridColumn<T>): unknown {
    return resolve(row, c.field);
  }

  protected display(row: T, c: TngGridColumn<T>): string {
    const v = this.valueOf(row, c);
    if (c.format) return c.format(v, row);
    if (empty(v)) return '';
    if (c.type === 'number' && typeof v === 'number') return v.toLocaleString();
    if (c.type === 'date') {
      const d = v instanceof Date ? v : new Date(v as string);
      return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString();
    }
    if (c.type === 'boolean') return v ? 'Yes' : 'No';
    return String(v);
  }

  protected alignClass(c: TngGridColumn<T>): string {
    const a = c.align ?? (c.type === 'number' ? 'end' : 'start');
    return `tng-align-${a} ${c.class ?? ''}`;
  }

  protected cellClass(c: TngGridColumn<T>): string {
    return this.alignClass(c);
  }

  protected widthOf(c: TngGridColumn<T>): string | null {
    const w = this.widths()[c.field];
    return w ? `${w}px` : (c.width ?? null);
  }

  // ---- sorting ----
  protected sortable(c: TngGridColumn<T>): boolean {
    return c.sortable !== false;
  }

  protected sortIndex(c: TngGridColumn<T>): number {
    return this.sort().findIndex((s) => s.field === c.field);
  }

  protected sortIcon(c: TngGridColumn<T>): string {
    const s = this.sort()[this.sortIndex(c)];
    return !s ? 'sort' : s.order === 1 ? 'arrow-up' : 'arrow-down';
  }

  protected ariaSort(c: TngGridColumn<T>): string | null {
    if (!this.sortable(c)) return null;
    const s = this.sort()[this.sortIndex(c)];
    return !s ? 'none' : s.order === 1 ? 'ascending' : 'descending';
  }

  protected sortBy(c: TngGridColumn<T>, e: Event): void {
    if (!this.sortable(c)) return;
    const multi = (e as MouseEvent).shiftKey === true;
    const cur = this.sort();
    const i = this.sortIndex(c);
    const next: TngGridSort[] = multi ? [...cur] : [];
    if (i < 0) {
      next.push({ field: c.field, order: 1 });
    } else if (cur[i].order === 1) {
      multi ? (next[i] = { field: c.field, order: -1 }) : next.push({ field: c.field, order: -1 });
    } else if (multi) {
      next.splice(i, 1); // third click on a multi sort column removes it
    }
    this.sort.set(next);
    this.first.set(0);
    this.afterChange();
  }

  // ---- filtering ----
  protected textFilter(c: TngGridColumn<T>): string {
    const v = this.filters()[c.field];
    return empty(v) ? '' : String(v);
  }

  protected rangeValue(c: TngGridColumn<T>, which: 'min' | 'max'): string {
    const v = this.filters()[c.field] as { min?: unknown; max?: unknown } | undefined;
    const x = v?.[which];
    return empty(x) ? '' : String(x);
  }

  protected setFilter(c: TngGridColumn<T>, value: string): void {
    this.filters.update((f) => ({ ...f, [c.field]: value }));
    this.first.set(0);
    this.afterChange(true);
  }

  protected setRange(c: TngGridColumn<T>, which: 'min' | 'max', value: string): void {
    this.filters.update((f) => ({ ...f, [c.field]: { ...((f[c.field] as object) ?? {}), [which]: value === '' ? undefined : Number(value) } }));
    this.first.set(0);
    this.afterChange(true);
  }

  protected onSearch(e: Event): void {
    this.search.set((e.target as HTMLInputElement).value);
    this.first.set(0);
    this.afterChange(true);
  }

  clearFilters(): void {
    this.filters.set({});
    this.search.set('');
    this.first.set(0);
    this.afterChange();
  }

  protected optionsFor(c: TngGridColumn<T>): { value: unknown; label: string }[] {
    if (c.options) return c.options;
    const seen = new Map<string, string>();
    for (const row of this.data()) {
      const v = this.valueOf(row, c);
      if (!empty(v)) seen.set(String(v), this.display(row, c));
    }
    return [...seen].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
  }

  // ---- paging ----
  protected onPage(e: TngPageEvent): void {
    this.first.set(e.first);
    this.rows.set(e.rows);
    this.afterChange();
  }

  // ---- selection ----
  private keyOf(row: T): unknown {
    const k = this.dataKey();
    return k ? resolve(row, k) : row;
  }

  protected isSelected(row: T): boolean {
    return this.selectedKeys().has(this.keyOf(row));
  }

  protected toggleRow(row: T): void {
    const key = this.keyOf(row);
    if (this.selectionMode() === 'single') {
      this.selection.set(this.isSelected(row) ? [] : [row]);
    } else {
      this.selection.update((sel) => (this.isSelected(row) ? sel.filter((r) => this.keyOf(r) !== key) : [...sel, row]));
    }
  }

  protected toggleAll(): void {
    const rows = this.pageRows();
    const keys = new Set(rows.map((r) => this.keyOf(r)));
    if (this.allSelected()) this.selection.update((sel) => sel.filter((r) => !keys.has(this.keyOf(r))));
    else this.selection.update((sel) => [...sel, ...rows.filter((r) => !this.selectedKeys().has(this.keyOf(r)))]);
  }

  protected onRowClick(row: T): void {
    this.rowClick.emit(row);
    if (this.selectionMode() === 'single') this.toggleRow(row);
  }

  // ---- columns ----
  protected toggleColumn(field: string): void {
    const set = new Set(this.hiddenSet());
    if (set.has(field)) set.delete(field);
    else set.add(field);
    this.hidden.set(set);
    this.frozen.set(false);
    this.widths.set({});
  }

  protected startResize(e: PointerEvent, c: TngGridColumn<T>): void {
    e.preventDefault();
    e.stopPropagation();
    const handle = e.currentTarget as HTMLElement;
    const root = this.host.nativeElement;
    if (!this.frozen()) {
      // freeze every column at its current width so only the dragged one moves
      const w: Record<string, number> = {};
      root.querySelectorAll<HTMLElement>('thead tr:first-child th[data-field]').forEach((th) => (w[th.dataset['field']!] = th.offsetWidth));
      this.widths.set(w);
      this.frozen.set(true);
    }
    const startX = e.clientX;
    const startW = this.widths()[c.field] ?? handle.parentElement!.offsetWidth;
    handle.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => this.widths.update((w) => ({ ...w, [c.field]: Math.max(60, startW + ev.clientX - startX) }));
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  }

  // ---- virtual scroll ----
  protected onScroll(): void {
    if (!this.virtual()) return;
    const el = this.scroller().nativeElement;
    this.scrollTop.set(el.scrollTop);
    this.viewport.set(el.clientHeight);
  }

  private measure(): void {
    if (this.virtual()) this.viewport.set(this.scroller().nativeElement.clientHeight || 400);
  }

  // ---- lazy ----
  private afterChange(debounce = false): void {
    if (!this.lazy()) return;
    if (this.lazyTimer) clearTimeout(this.lazyTimer);
    if (debounce) this.lazyTimer = setTimeout(() => this.emitLazy(), 300);
    else this.emitLazy();
  }

  private emitLazy(): void {
    this.lazyLoad.emit({ first: this.first(), rows: this.rows(), sort: this.sort(), filters: this.filters(), search: this.search() });
  }

  // ---- export ----
  /** The filtered and sorted rows (all pages) as CSV text. */
  toCsv(): string {
    const cols = this.visibleColumns();
    const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
    const lines = [cols.map((c) => esc(c.header)).join(',')];
    for (const row of this.sorted()) lines.push(cols.map((c) => esc(this.display(row, c))).join(','));
    return lines.join('\n');
  }

  exportCsv(fileName = 'export.csv'): void {
    const url = URL.createObjectURL(new Blob([`﻿${this.toCsv()}`], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }
}
