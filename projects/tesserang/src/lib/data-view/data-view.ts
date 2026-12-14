import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, contentChild, input, model, numberAttribute, output, TemplateRef, ViewEncapsulation } from '@angular/core';
import { TngTextPipe } from '../i18n/i18n';
import { TngPageEvent, TngPaginator } from '../paginator/paginator';

/**
 * Shows a collection as a list or as a grid of cards, with a layout toggle, sorting by a field and a
 * paginator. Draw the items with `<ng-template #listItem let-item>` and `<ng-template #gridItem let-item>`
 * (a missing one falls back to the other). Project `[header]` and `[footer]` content if needed.
 * For server paging set `lazy`, `totalRecords` and `loading` and react to `(pageChange)`; give an empty state with `<ng-template #empty>`.
 *
 * @example
 * ```html
 * <tng-data-view [value]="products" [rows]="4" sortField="name">
 *   <div header>Products</div>
 *   <ng-template #listItem let-p>{{ p.name }} {{ p.price }}</ng-template>
 *   <ng-template #gridItem let-p><div class="card">{{ p.name }}</div></ng-template>
 * </tng-data-view>
 * ```
 */
@Component({
  selector: 'tng-data-view',
  imports: [NgTemplateOutlet, TngPaginator, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-dataview' },
  template: `
    <div class="tng-dataview__head">
      <div class="tng-dataview__header"><ng-content select="[header]" /></div>
      @if (showLayoutToggle()) {
        <div class="tng-dataview__toggle" role="group" [attr.aria-label]="layoutLabel() | tngText: 'tng.dataView.layoutLabel' : 'Layout'">
          <button type="button" class="tng-dataview__lbtn" [class.is-active]="layout() === 'list'" [attr.aria-pressed]="layout() === 'list'" [attr.aria-label]="listLabel() | tngText: 'tng.dataView.listLabel' : 'List view'" [title]="listLabel() | tngText: 'tng.dataView.listLabel' : 'List view'" (click)="layout.set('list')">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>
          </button>
          <button type="button" class="tng-dataview__lbtn" [class.is-active]="layout() === 'grid'" [attr.aria-pressed]="layout() === 'grid'" [attr.aria-label]="gridLabel() | tngText: 'tng.dataView.gridLabel' : 'Grid view'" [title]="gridLabel() | tngText: 'tng.dataView.gridLabel' : 'Grid view'" (click)="layout.set('grid')">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /></svg>
          </button>
        </div>
      }
    </div>

    <div class="tng-dataview__body" [class.is-grid]="layout() === 'grid'" [class.is-loading]="loading()" [style.--tng-dv-min]="gridMinWidth()" [attr.role]="'list'" [attr.aria-label]="ariaLabel() || null" [attr.aria-busy]="loading() ? 'true' : null">
      @if (loading() && !page().length) {
        @for (n of skeletonItems(); track n) {
          <div class="tng-dataview__item tng-dataview__item--skeleton" aria-hidden="true">
            <span class="tng-dataview__skel tng-dataview__skel--lg"></span>
            <span class="tng-dataview__skel"></span>
            <span class="tng-dataview__skel tng-dataview__skel--sm"></span>
          </div>
        }
      } @else {
        @for (it of page(); track trackBy() ? it[trackBy()] : $index; let i = $index) {
          <div class="tng-dataview__item" role="listitem" [class]="itemClasses(it, pageStart() + i)">
            @if (layout() === 'grid' ? (gridTpl() ?? listTpl()) : (listTpl() ?? gridTpl()); as t) {
              <ng-container *ngTemplateOutlet="t; context: { $implicit: it, index: pageStart() + i }" />
            }
          </div>
        } @empty {
          @if (emptyTpl(); as et) {
            <div class="tng-dataview__empty"><ng-container *ngTemplateOutlet="et" /></div>
          } @else {
            <div class="tng-dataview__empty">{{ emptyMessage() | tngText: 'tng.dataView.emptyMessage' : 'No items to show' }}</div>
          }
        }
      }
    </div>

    @if (paginator() && rows() > 0) {
      <tng-paginator class="tng-dataview__pager" [totalRecords]="totalCount()" [(rows)]="rows" [(first)]="first" [rowsPerPageOptions]="rowsPerPageOptions()" [alwaysShow]="false" (pageChange)="pageChange.emit($event)" />
    }
    <div class="tng-dataview__footer"><ng-content select="[footer]" /></div>
  `,
  styles: `
    .tng-dataview { display: block; color: var(--tng-text); font-family: var(--tng-font); border: 1px solid var(--tng-border); border-radius: calc(var(--tng-radius) * 1.5); background: var(--tng-surface); overflow: hidden; }
    .tng-dataview__head { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.6rem 0.85rem; border-bottom: 1px solid var(--tng-border); background: var(--tng-surface-raised); }
    .tng-dataview__header { flex: 1; min-width: 0; }
    .tng-dataview__toggle { display: inline-flex; flex: none; border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); overflow: hidden; }
    .tng-dataview__lbtn { display: inline-flex; align-items: center; justify-content: center; width: 2.3rem; height: 2.1rem; padding: 0; border: 0; background: var(--tng-surface); color: var(--tng-text-muted); cursor: pointer; }
    .tng-dataview__lbtn + .tng-dataview__lbtn { border-left: 1px solid var(--tng-border); }
    .tng-dataview__lbtn.is-active { background: var(--tng-primary); color: var(--tng-on-primary); }
    .tng-dataview__lbtn:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: -3px; }
    .tng-dataview__body { display: flex; flex-direction: column; }
    .tng-dataview__body:not(.is-grid) > .tng-dataview__item { padding: 0.9rem 1rem; border-bottom: 1px solid var(--tng-border); }
    .tng-dataview__body:not(.is-grid) > .tng-dataview__item:last-child { border-bottom: 0; }
    .tng-dataview__body.is-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--tng-dv-min, 14rem)), 1fr)); gap: 1rem; padding: 1rem; }
    .tng-dataview__body.is-grid > .tng-dataview__item { min-width: 0; }
    .tng-dataview__body.is-loading { opacity: 0.6; transition: opacity var(--tng-transition, 0.15s ease); }
    .tng-dataview__item--skeleton { display: flex; flex-direction: column; gap: 0.5rem; }
    .tng-dataview__skel { display: block; height: 0.8rem; width: 70%; border-radius: 999px; background: linear-gradient(90deg, var(--tng-surface-raised) 25%, color-mix(in srgb, var(--tng-text) 9%, var(--tng-surface-raised)) 50%, var(--tng-surface-raised) 75%); background-size: 200% 100%; animation: tng-dv-shimmer 1.3s linear infinite; }
    .tng-dataview__skel--lg { height: 1.1rem; width: 45%; }
    .tng-dataview__skel--sm { width: 30%; }
    @keyframes tng-dv-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
    @media (prefers-reduced-motion: reduce) { .tng-dataview__skel { animation: none; } .tng-dataview__body.is-loading { transition: none; } }
    .tng-dataview__empty { padding: 2rem 1rem; text-align: center; color: var(--tng-text-muted); grid-column: 1 / -1; }
    .tng-dataview__pager { border-top: 1px solid var(--tng-border); }
    .tng-dataview__footer:empty { display: none; }
    .tng-dataview__footer { padding: 0.6rem 0.85rem; border-top: 1px solid var(--tng-border); background: var(--tng-surface-raised); }
    .tng-dataview__header:empty { display: none; }
  `,
})
export class TngDataView {
  /** The items to display. */
  readonly value = input<any[]>([]);
  /** `list` or `grid`. Two way bindable. */
  readonly layout = model<'list' | 'grid'>('list');
  /** Number of items per page (two-way). */
  readonly rows = model(6);
  /** Index of the first item on the current page (two-way). */
  readonly first = model(0);
  /** Shows the paging controls. */
  readonly paginator = input(true);
  /** Page sizes offered in the paging controls. */
  readonly rowsPerPageOptions = input<number[]>([]);
  /** Dotted path of the field to sort by. */
  readonly sortField = input('');
  /** 1 ascending, -1 descending. */
  readonly sortOrder = input(1, { transform: numberAttribute });
  /** Field that identifies an item, for stable rendering. */
  readonly trackBy = input('');
  /** Shows the buttons that switch between list and grid layout. */
  readonly showLayoutToggle = input(true);
  /** The minimum card width in grid layout. */
  readonly gridMinWidth = input('14rem');
  /** Text shown when there is nothing to list. */
  readonly emptyMessage = input('No items to show');
  /** The server decides the page: the view shows `value` as it is (no client sorting or slicing) and pages by `totalRecords`; react to `pageChange`. Defaults to `false`. */
  readonly lazy = input(false, { transform: booleanAttribute });
  /** Total number of items on the server, for the paginator in `lazy` mode. */
  readonly totalRecords = input(0, { transform: numberAttribute });
  /** Shows skeleton items (and dims the current items) while a page loads, and sets `aria-busy`. Defaults to `false`. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Number of skeleton items to draw while loading an empty view; 0 (default) uses `rows`. */
  readonly skeletonRows = input(0, { transform: numberAttribute });
  /** Extra classes for each item's wrapper, for state or a stripe: a string, or a function `(item, index) => string | string[] | Record<string, boolean>`. */
  readonly itemClass = input<string | ((item: any, index: number) => string | string[] | Record<string, boolean> | null | undefined) | null | undefined>();
  /** Emits the page (`first`, `rows`, `page`, `pageNumber`) when the user changes page or page size; load the data in `lazy` mode. */
  readonly pageChange = output<TngPageEvent>();
  /** Accessible name of the view. */
  readonly ariaLabel = input('');
  /** Accessible name of the layout toggle group. */
  readonly layoutLabel = input('Layout');
  /** Accessible text of the list layout button. */
  readonly listLabel = input('List view');
  /** Accessible text of the grid layout button. */
  readonly gridLabel = input('Grid view');

  /** Template for each item in list layout. Context: `$implicit` is the item, `index` its position overall. */
  readonly listTpl = contentChild<TemplateRef<unknown>>('listItem');
  /** Content shown when there is nothing to list, instead of `emptyMessage`: `<ng-template #empty>`. */
  readonly emptyTpl = contentChild<TemplateRef<unknown>>('empty');
  /** Template for each item in grid layout. Context: `$implicit` is the item, `index` its position overall. */
  readonly gridTpl = contentChild<TemplateRef<unknown>>('gridItem');

  protected readonly totalCount = computed(() => (this.lazy() ? this.totalRecords() : this.sorted().length));

  protected readonly skeletonItems = computed(() => Array.from({ length: Math.min(12, Math.max(1, this.skeletonRows() || this.rows())) }, (_, i) => i));

  protected itemClasses(item: unknown, index: number): string {
    const c = this.itemClass();
    const v = typeof c === 'function' ? c(item, index) : c;
    if (!v) return 'tng-dataview__item';
    const extra = typeof v === 'string' ? v : Array.isArray(v) ? v.filter(Boolean).join(' ') : Object.keys(v).filter((k) => v[k]).join(' ');
    return `tng-dataview__item ${extra}`.trim();
  }

  protected readonly sorted = computed(() => {
    const field = this.sortField();
    const list = this.value();
    if (!field || this.lazy()) return list;
    const dir = this.sortOrder() < 0 ? -1 : 1;
    const get = (o: unknown) => field.split('.').reduce<any>((v, k) => (v == null ? v : v[k]), o);
    return [...list].sort((a, b) => {
      const x = get(a);
      const y = get(b);
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * dir;
    });
  });

  /** Index of the first shown item; `first`, pulled back to the last page when the list shrank below it. */
  protected readonly pageStart = computed(() => {
    const rows = this.rows();
    if (!(this.paginator() && rows > 0)) return 0;
    if (this.lazy()) return Math.max(0, this.first());
    const len = this.sorted().length;
    return Math.max(0, Math.min(this.first(), Math.max(0, Math.floor((len - 1) / rows) * rows)));
  });

  protected readonly page = computed(() => {
    const list = this.sorted();
    if (this.lazy() || !(this.paginator() && this.rows() > 0)) return list;
    const start = this.pageStart();
    return list.slice(start, start + this.rows());
  });
}
