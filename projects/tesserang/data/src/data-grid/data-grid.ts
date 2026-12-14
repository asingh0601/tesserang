import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  contentChild,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { Router } from '@angular/router';
import { TngContextMenu, TngIcon, TngI18n, tngSafeHref, tngText, type TngMenuItem } from 'tesserang';
import { TngPopup } from 'tesserang';
import { TngPageEvent, TngPaginator } from 'tesserang';
import {
  TNG_GRID_LABELS,
  TngGridAggregate,
  TngGridCell,
  TngGridCellEdit,
  TngGridColumn,
  TngGridColumnState,
  TngGridState,
  TngGridFilters,
  TngGridLabels,
  TngGridLazyEvent,
  TngGridPivot,
  TngGridRowDetail,
  TngGridSelectAllEvent,
  TngGridSort,
} from './grid-types';

let nextGridId = 0;

/** One rendered body line: a group header or a data row. */
interface GridItem<T> {
  kind: 'group' | 'row';
  key: unknown;
  /** Index of the data row in the current page (rows only). */
  ri: number;
  row?: T;
  /** Internal key of the group (group headers only). */
  gkey?: string;
  level?: number;
  label?: string;
  count?: number;
  collapsed?: boolean;
  aggs?: AggCell[];
}

interface AggCell {
  field: string;
  cls: string;
  label: string;
  text: string;
}

function aggregateOf(values: readonly unknown[], kind: TngGridAggregate): unknown {
  const present = values.filter((v) => !empty(v));
  if (kind === 'count') return present.length;
  if (!present.length) return null;
  if (kind === 'min' || kind === 'max') {
    return present.reduce((best, v) => ((kind === 'min' ? compare(v, best) < 0 : compare(v, best) > 0) ? v : best));
  }
  const nums = present.map((v) => (v instanceof Date ? v.getTime() : Number(v))).filter((n) => Number.isFinite(n));
  if (!nums.length) return null;
  const sum = nums.reduce((a, b) => a + b, 0);
  return kind === 'sum' ? sum : sum / nums.length;
}

function toDateInput(v: unknown): string {
  if (empty(v)) return '';
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  const d = v instanceof Date ? v : new Date(v as string);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function sameValue(a: unknown, b: unknown): boolean {
  if (empty(a) && empty(b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  return a === b;
}

function resolve(row: unknown, path: string): unknown {
  let cur: unknown = row;
  for (const key of path.split('.')) {
    if (cur === null || cur === undefined) return undefined;
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') return undefined;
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
  if (typeof a !== typeof b || a instanceof Date || b instanceof Date) {
    // mixed types: numbers before dates before strings, otherwise compare as text
    const ta = a instanceof Date ? a.getTime() : a;
    const tb = b instanceof Date ? b.getTime() : b;
    if (typeof ta === 'number' && typeof tb === 'number') return ta - tb;
    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
  }
  return (a as number) < (b as number) ? -1 : (a as number) > (b as number) ? 1 : 0;
}

/**
 * A data grid: sorting (shift-click for several columns), column and global filters, paging or
 * virtual scrolling, row selection, column resizing and hiding, and CSV export. Works on the data
 * you pass in, or in `lazy` mode asks you for each page through `(lazyLoad)`.
 *
 * @example
 * ```html
 * <tng-data-grid [data]="people" [columns]="columns" [groupBy]="['role', 'city']"
 *   [(collapsedGroups)]="collapsed" footer />
 * ```
 */
@Component({
  selector: 'tng-data-grid',
  imports: [NgTemplateOutlet, TngContextMenu, TngIcon, TngPopup, TngPaginator],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './data-grid.scss',
  host: { class: 'tng-grid-host' },
  template: `
    <div class="tng-grid" [class.tng-grid--compact]="density() === 'compact'" [class.tng-grid--striped]="striped()" [class.tng-grid--hover]="hover()" [class.tng-grid--virtual]="virtual()" [class.tng-grid--stacked]="stacked()">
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
          @if (selection().length || allRowsSelected()) {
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
              <div class="tng-grid__chooser" role="group" [attr.aria-label]="text().columnOrder">
                <ul class="tng-grid__chooser-list">
                  @for (c of orderedColumns(); track c.field; let i = $index; let n = $count) {
                    <li
                      class="tng-grid__chooser-item"
                      [class.is-over]="dragOver() === i && dragFrom() !== i"
                      [class.is-dragging]="dragFrom() === i"
                      draggable="true"
                      (dragstart)="onDragStart($event, i)"
                      (dragover)="onDragOver($event, i)"
                      (drop)="onDrop($event, i)"
                      (dragend)="onDragEnd()"
                    >
                      <span class="tng-grid__grip" aria-hidden="true">⋮⋮</span>
                      <label class="tng-grid__chooser-label">
                        <input type="checkbox" class="tng-grid__check" [checked]="!hiddenSet().has(c.field)" (change)="toggleColumn(c.field)" />
                        <span>{{ c.header }}</span>
                      </label>
                      <button type="button" class="tng-grid__mv" data-move="up" [attr.data-f]="c.field" [disabled]="i === 0" [attr.aria-label]="text().moveUp + ': ' + c.header" [title]="text().moveUp" (click)="moveColumn(c.field, -1)">
                        <tng-icon name="arrow-up" />
                      </button>
                      <button type="button" class="tng-grid__mv" data-move="down" [attr.data-f]="c.field" [disabled]="i === n - 1" [attr.aria-label]="text().moveDown + ': ' + c.header" [title]="text().moveDown" (click)="moveColumn(c.field, 1)">
                        <tng-icon name="arrow-down" />
                      </button>
                    </li>
                  }
                </ul>
                <div class="tng-grid__chooser-foot">
                  <button type="button" class="tng-grid__link" (click)="resetColumns()">{{ text().reset }}</button>
                </div>
              </div>
            </tng-popup>
          }
          @if (exportable()) {
            <button type="button" class="tng-iconbtn" [attr.aria-label]="text().export" [title]="text().export" (click)="exportCsv()">
              <tng-icon name="download" />
            </button>
          }
        </div>
      }

      <div class="tng-grid__sr" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
      @if (selectAllBar(); as bar) {
        <div class="tng-grid__selectbar" role="status">
          <span>{{ bar === 'all' ? allSelectedText() : pageSelectedText() }}</span>
          @if (bar === 'all') {
            <button type="button" class="tng-grid__link" (click)="clearAllSelection()">{{ text().clearSelection }}</button>
          } @else {
            <button type="button" class="tng-grid__link" (click)="requestSelectAll()">{{ selectAllOfferText() }}</button>
          }
        </div>
      }
      <div #scroller class="tng-grid__scroller" [style.max-height]="height() || null" [style.height]="virtual() ? height() : null" (scroll)="onScroll()">
        <table class="tng-grid__table" [class.is-fixed]="frozen()" [style.min-width.px]="frozen() ? tableWidth() : null" [attr.aria-label]="label() || null" [attr.aria-rowcount]="pivotModel() ? pivotModel()!.rows.length + 1 : total()" [attr.role]="editableGrid() ? 'grid' : null">
          @if (pivotModel(); as pv) {
            <thead>
              <tr>
                @for (h of pv.rowHeaders; track $index) {
                  <th scope="col">{{ h }}</th>
                }
                @for (k of pv.colKeys; track k) {
                  <th scope="col" class="tng-align-end">{{ k }}</th>
                }
                <th scope="col" class="tng-align-end tng-grid__pivot-total">{{ text().total }}</th>
              </tr>
            </thead>
            <tbody>
              @for (r of pv.rows; track r.key) {
                <tr>
                  @for (k of r.keys; track $index; let i = $index) {
                    <th scope="row" [class.is-repeat]="r.repeat[i]">{{ k }}</th>
                  }
                  @for (cell of r.cells; track $index) {
                    <td class="tng-align-end">{{ cell }}</td>
                  }
                  <td class="tng-align-end tng-grid__pivot-total">{{ r.total }}</td>
                </tr>
              } @empty {
                <tr class="tng-grid__empty"><td [attr.colspan]="pv.rowHeaders.length + pv.colKeys.length + 1">{{ text().empty }}</td></tr>
              }
            </tbody>
            <tfoot>
              <tr class="tng-grid__footer">
                <th scope="row" [attr.colspan]="pv.rowHeaders.length">{{ text().total }}</th>
                @for (cell of pv.totals.cells; track $index) {
                  <td class="tng-align-end">{{ cell }}</td>
                }
                <td class="tng-align-end tng-grid__pivot-total">{{ pv.totals.total }}</td>
              </tr>
            </tfoot>
          } @else {
          <colgroup>
            @if (expandable()) {
              <col class="tng-grid__col-exp" />
            }
            @if (selectable()) {
              <col class="tng-grid__col-sel" />
            }
            @for (c of visibleColumns(); track c.field) {
              <col [style.width]="widthOf(c)" />
            }
          </colgroup>
          <thead>
            <tr>
              @if (expandable()) {
                <th class="tng-grid__exp" scope="col"><span class="tng-grid__sr">{{ text().expandRow }}</span></th>
              }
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
                @if (expandable()) {
                  <th></th>
                }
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
            @for (it of windowItems(); track it.key) {
              @if (it.kind === 'group') {
                <tr class="tng-grid__group" [attr.aria-level]="it.level! + 1">
                  <td [attr.colspan]="labelSpan()" [style.padding-inline-start.rem]="1 + it.level! * 1.25">
                    <button type="button" class="tng-grid__toggle" [attr.aria-expanded]="!it.collapsed" [attr.aria-label]="(it.collapsed ? text().expandGroup : text().collapseGroup) + ': ' + it.label" (click)="toggleGroup(it.gkey!)">
                      <tng-icon [name]="it.collapsed ? 'chevron-right' : 'chevron-down'" />
                      <span class="tng-grid__group-label">{{ it.label }}</span>
                      <span class="tng-grid__group-count">{{ groupCountText(it.count!) }}</span>
                    </button>
                  </td>
                  @for (a of it.aggs; track a.field) {
                    <td [class]="a.cls">
                      @if (a.text) {
                        <span class="tng-grid__agg-label">{{ a.label }}</span> {{ a.text }}
                      }
                    </td>
                  }
                </tr>
              } @else {
                @let row = it.row!;
                <tr [class]="rowCls(row, it.ri)" [class.is-selected]="isSelected(row)" [class.is-expanded]="isExpanded(row)" [class.is-link]="!!rowLink()" [class.is-clickable]="expandOnRowClick() && canExpand(row)" [attr.aria-selected]="selectable() ? isSelected(row) : null" [attr.tabindex]="rowLink() ? 0 : null" (click)="onRowClick(row, $event)" (keydown.enter)="onRowKey(row, $event)" (contextmenu)="onRowContext(row, it.ri, $event)">
                  @if (expandable()) {
                    <td class="tng-grid__exp" (click)="$event.stopPropagation()">
                      @if (canExpand(row)) {
                        <button type="button" class="tng-grid__toggle tng-grid__toggle--row" [attr.aria-expanded]="isExpanded(row)" [attr.aria-controls]="isExpanded(row) ? detailId(it.ri) : null" [attr.aria-label]="isExpanded(row) ? text().collapseRow : text().expandRow" (click)="toggleExpand(row)">
                          <tng-icon [name]="isExpanded(row) ? 'chevron-down' : 'chevron-right'" />
                        </button>
                      }
                    </td>
                  }
                  @if (selectable()) {
                    <td class="tng-grid__sel" (click)="$event.stopPropagation()">
                      <input type="checkbox" class="tng-grid__check" [attr.aria-label]="text().selectRow" [checked]="isSelected(row)" [disabled]="!canSelect(row)" (change)="toggleRow(row)" />
                    </td>
                  }
                  @if (stacked() && stackRowTpl(); as st) {
                    <td class="tng-grid__stackcell" [attr.colspan]="colCount() - (expandable() ? 1 : 0) - (selectable() ? 1 : 0)">
                      <ng-container *ngTemplateOutlet="st; context: { $implicit: row, row: row, index: it.ri }" />
                    </td>
                  } @else {
                  @for (c of visibleColumns(); track c.field) {
                    <td
                      [class]="cellClass(c)"
                      [class.is-editable]="!!c.editor"
                      [class.is-editing]="isEditing(row, c)"
                      [attr.data-label]="stacked() ? c.header : null"
                      [attr.data-ri]="editableGrid() ? it.ri : null"
                      [attr.data-f]="editableGrid() ? c.field : null"
                      [attr.tabindex]="cellTab(it.ri, c)"
                      (focus)="onCellFocus(it.ri, c)"
                      (dblclick)="startEdit(row, c, it.ri)"
                      (keydown)="onCellKey($event, row, c, it.ri)"
                      (focusout)="onCellFocusOut($event, row, c)"
                    >
                      @if (isEditing(row, c)) {
                        @switch (c.editor) {
                          @case ('select') {
                            <select class="tng-grid__editor" [attr.aria-label]="c.header" [attr.aria-invalid]="editError() ? true : null" [attr.aria-describedby]="editError() ? errorId : null" (change)="draft = $any($event.target).value">
                              @for (o of editOptions(c); track o.value) {
                                <option [value]="o.value" [selected]="'' + o.value === editing()!.initial">{{ o.label }}</option>
                              }
                            </select>
                          }
                          @case ('boolean') {
                            <input type="checkbox" class="tng-grid__editor tng-grid__check" [attr.aria-label]="c.header" [checked]="!!editing()!.initial" (change)="draft = $any($event.target).checked" />
                          }
                          @case ('number') {
                            <input type="number" class="tng-grid__editor" [attr.aria-label]="c.header" [attr.aria-invalid]="editError() ? true : null" [attr.aria-describedby]="editError() ? errorId : null" [value]="editing()!.initial" (input)="draft = $any($event.target).value" />
                          }
                          @case ('date') {
                            <input type="date" class="tng-grid__editor" [attr.aria-label]="c.header" [attr.aria-invalid]="editError() ? true : null" [attr.aria-describedby]="editError() ? errorId : null" [value]="editing()!.initial" (input)="draft = $any($event.target).value" />
                          }
                          @default {
                            <input type="text" class="tng-grid__editor" [attr.aria-label]="c.header" [attr.aria-invalid]="editError() ? true : null" [attr.aria-describedby]="editError() ? errorId : null" [value]="editing()!.initial" (input)="draft = $any($event.target).value" />
                          }
                        }
                        @if (editError(); as err) {
                          <span class="tng-grid__error" role="alert" [id]="errorId">{{ err }}</span>
                        }
                      } @else if (templateFor(c.field); as t) {
                        <ng-container *ngTemplateOutlet="t; context: { $implicit: valueOf(row, c), row: row, column: c }" />
                      } @else if (c.type === 'boolean') {
                        <tng-icon [name]="valueOf(row, c) ? 'check' : undefined" />
                      } @else {
                        {{ display(row, c) }}
                      }
                    </td>
                  }
                  }
                </tr>
                @if (expandable() && isExpanded(row) && detailTemplate(); as dt) {
                  <tr class="tng-grid__detail" [id]="detailId(it.ri)">
                    <td [attr.colspan]="colCount()">
                      <ng-container *ngTemplateOutlet="dt; context: { $implicit: row, row: row }" />
                    </td>
                  </tr>
                }
              }
            } @empty {
              @if (!loading()) {
                <tr class="tng-grid__empty">
                  <td [attr.colspan]="colCount()">
                    @if (emptyTpl(); as et) {
                      <ng-container *ngTemplateOutlet="et" />
                    } @else {
                      {{ text().empty }}
                    }
                  </td>
                </tr>
              } @else if (loadingRows() > 0) {
                @for (n of skeletonRows(); track n) {
                  <tr class="tng-grid__skeleton" aria-hidden="true">
                    @if (expandable()) {
                      <td class="tng-grid__exp"></td>
                    }
                    @if (selectable()) {
                      <td class="tng-grid__sel"></td>
                    }
                    @for (c of visibleColumns(); track c.field) {
                      <td [class]="alignClass(c)"><span class="tng-grid__skel"></span></td>
                    }
                  </tr>
                }
              }
            }
            @if (virtual() && bottomSpace() > 0) {
              <tr class="tng-grid__spacer-row" aria-hidden="true"><td [attr.colspan]="colCount()" [style.height.px]="bottomSpace()"></td></tr>
            }
          </tbody>
          @if (footer() && hasAgg()) {
            <tfoot>
              <tr class="tng-grid__footer">
                <td [attr.colspan]="labelSpan()"><strong>{{ text().total }}</strong></td>
                @for (a of footerCells(); track a.field) {
                  <td [class]="a.cls">
                    @if (a.text) {
                      <span class="tng-grid__agg-label">{{ a.label }}</span> {{ a.text }}
                    }
                  </td>
                }
              </tr>
            </tfoot>
          }
          }
        </table>
        @if (loading() && !skeletonShown()) {
          <div class="tng-grid__mask" role="status" aria-live="polite">
            <span class="tng-grid__spinner" [attr.aria-label]="text().loading"></span>
          </div>
        }
      </div>

      @if (paginator() === true && paginate() && !pivotModel()) {
        <tng-paginator
          [totalRecords]="total()"
          [rows]="rows()"
          [first]="firstShown()"
          [rowsPerPageOptions]="rowsPerPageOptions()"
          (pageChange)="onPage($event)"
        />
      }
      @if (rowMenu()) {
        <tng-context-menu #rowCtx [items]="ctxItems()" [disabled]="true" [longPress]="0" [ariaLabel]="text().rowMenuLabel" (itemSelected)="onRowMenuItem($event)" />
      }
    </div>
  `,
})
export class TngDataGrid<T extends object = any> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');

  // ---- data ----
  /** The rows to display. */
  readonly data = input<readonly T[], readonly T[] | null | undefined>([], { transform: (v) => v ?? [] });
  /** The column definitions. */
  readonly columns = input.required<readonly TngGridColumn<T>[]>();
  /** Accessible name of the table. */
  readonly label = input<string>();
  /** A property whose value identifies a row (for selection); defaults to the row object. */
  readonly dataKey = input<string>();

  // ---- look ----
  /** Row spacing: comfortable (default) or compact. */
  readonly density = input<'comfortable' | 'compact'>('comfortable');
  /** Shades every second row. */
  readonly striped = input(false, { transform: booleanAttribute });
  /** Highlights the row under the pointer. */
  readonly hover = input(true, { transform: booleanAttribute });
  /** Width in pixels below which each row shows as a card with the column header as a label per cell; 0 (default) keeps the table layout. Ignored with `virtual`. */
  readonly stackBelow = input(0, { transform: numberAttribute });
  /** Max height of the table area (a CSS length). Makes the header stick while rows scroll. */
  readonly height = input<string>();
  /** Shows a loading overlay on the table. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Overrides for the built in texts, for translation. */
  readonly labels = input<Partial<TngGridLabels>>({});

  // ---- features ----
  /** Shows a search box that filters all columns. */
  readonly globalSearch = input(false, { transform: booleanAttribute });
  /** Shows a menu to show or hide columns, reorder them (drag or Up/Down buttons) and reset them. */
  readonly columnChooser = input(false, { transform: booleanAttribute });
  /** Shows a button that exports the rows to CSV. */
  readonly exportable = input(false, { transform: booleanAttribute });
  /** Show the toolbar even when no built in tool is on, for content projected into [toolbar]. */
  readonly toolbar = input(false, { transform: booleanAttribute });
  /** Lets the user drag column borders to resize them. */
  readonly resizable = input(false, { transform: booleanAttribute });
  /** Key under which the column order and visibility are kept in localStorage; nothing is stored without it. */
  readonly stateKey = input<string>();

  // ---- grouping, footer, pivot ----
  /** Fields to group the rows by, outermost first; each group gets a collapsible header row (two-way). */
  readonly groupBy = model<readonly string[]>([]);
  /** Internal keys of the collapsed groups (two-way). */
  readonly collapsedGroups = model<string[]>([]);
  /** Shows a footer row with the grand aggregate of every column that has an `aggregate`. */
  readonly footer = input(false, { transform: booleanAttribute });
  /** Shows a read-only cross-tab instead of the rows: row fields, a column field, a value field and how to aggregate it. */
  readonly pivot = input<TngGridPivot | null>(null);

  // ---- row expansion ----
  /** The expanded rows (two-way). Needs a `#rowDetail` template. */
  readonly expandedRows = model<T[]>([]);

  // ---- paging ----
  /** Shows the paging controls. `true` (default) draws the built-in paginator under the grid, `false` shows every row, and `'external'` pages the rows but draws no paginator, so you can place your own `tng-paginator` anywhere and bind it with `[(first)]`, `[(rows)]` and `rowCount()`. */
  readonly paginator = input<boolean | 'external', boolean | 'external' | string | null | undefined>(true, {
    transform: (v) => (v === 'external' ? 'external' : booleanAttribute(v)),
  });
  /** Number of rows per page (two-way). */
  readonly rows = model(10);
  /** Index of the first row on the current page (two-way). */
  readonly first = model(0);
  /** Page sizes offered in the paging controls. */
  readonly rowsPerPageOptions = input<number[]>([10, 25, 50, 100]);
  /** Render only the rows in view: for thousands of rows. Needs `height`; replaces paging. */
  readonly virtual = input(false, { transform: booleanAttribute });
  /** Row height in pixels, used by virtual scrolling. */
  readonly rowHeight = input(44, { transform: numberAttribute });

  // ---- selection ----
  /** Row selection: none (default), single or multiple. */
  readonly selectionMode = input<'none' | 'single' | 'multiple'>('none');
  /** The selected rows (two-way). */
  readonly selection = model<T[]>([]);

  // ---- sorting and filtering ----
  /** The active sort order (two-way). */
  readonly sort = model<TngGridSort[]>([]);
  /** The active column filters (two-way). */
  readonly filters = model<TngGridFilters>({});
  /** The global search text (two-way). */
  readonly search = model('');

  // ---- server side ----
  /** Sorting, filtering and paging are done by you: react to `lazyLoad` and set `totalRecords`. */
  readonly lazy = input(false, { transform: booleanAttribute });
  /** Total number of rows on the server, used in lazy mode. */
  readonly totalRecords = input(0, { transform: numberAttribute });

  /** Number of skeleton rows drawn while `loading` is on and there are no rows yet (instead of the empty message); 0 (default) draws none, only the overlay. */
  readonly loadingRows = input(0, { transform: numberAttribute });
  /** Totals to show in the footer row instead of the ones computed from the loaded rows: an object keyed by column field (numbers are formatted like the column, strings are shown as they are). For `lazy` grids, where the loaded page is not the whole set. Needs `footer`. */
  readonly totals = input<Readonly<Record<string, unknown>> | null | undefined>();
  /** Decides per row whether it can be expanded (the chevron is left out for the others): `(row) => boolean`. Needs a `#rowDetail` template; without it every row can. */
  readonly rowExpandable = input<((row: T) => boolean) | null | undefined>();
  /** Expands or collapses a row when the user clicks anywhere on it (not on a link, button or input inside it). Needs a `#rowDetail` template. Defaults to `false`. */
  readonly expandOnRowClick = input(false, { transform: booleanAttribute });
  /** Decides per row whether its checkbox can be used (`(row) => boolean`); other rows cannot be selected and are skipped by select all. */
  readonly rowSelectable = input<((row: T) => boolean) | null | undefined>();
  /** Makes each row a link: `(row) => string | any[] | null`. A click or Enter on the row opens it (a string through the router for a relative path, the browser for http and https; an array as router commands; Ctrl or Cmd click opens a new tab). Null leaves that row inert. */
  readonly rowLink = input<((row: T) => string | readonly unknown[] | null | undefined) | null | undefined>();
  /**
   * Where "select all" reaches (needs `selectionMode="multiple"`). `page` (default): the header checkbox selects the rows of the current page only. `all`: once the page is selected and
   * the whole set is larger (`total`, or `totalRecords` when `lazy`), a bar offers "Select all N rows"; pressing it sets `allRowsSelected` and emits `selectAllRequested`, and you (or your server) decide
   * which rows that means, because a lazy grid never has them all.
   */
  readonly selectAllScope = input<'page' | 'all'>('page');
  /**
   * True while the user has asked for the whole set (two-way). The grid sets it on "Select all N rows" and clears it when the selection is edited by hand, the filters or the search change, or "Clear selection"
   * is pressed. `selection` still holds only the rows that are loaded; apply this flag with the filter state of `selectAllRequested` when you act on the selection.
   */
  readonly allRowsSelected = model(false);
  /** Emits when the user chooses "Select all N rows" (`selectAllScope="all"`), with the set size and the sort, filters and search that define it, so a server can resolve the rows. */
  readonly selectAllRequested = output<TngGridSelectAllEvent>();
  /**
   * Builds the right click menu of a row: `(row, index) => TngMenuItem[]`. The menu opens at the pointer on `contextmenu` (right click, or the menu key on a focused row); an empty list leaves the browser's own menu.
   * Give items a `command` that closes over the row, or handle `rowMenuSelected`. It is not reachable by touch or keyboard alone, so keep the same actions in an `actions` column too.
   */
  readonly rowMenu = input<((row: T, index: number) => readonly TngMenuItem[] | null | undefined) | null | undefined>();
  /** Emits the chosen item of a row menu and its row (for items without a `command`). */
  readonly rowMenuSelected = output<{ row: T; item: TngMenuItem }>();
  /** Content shown when there are no rows, instead of the built-in message: `<ng-template #empty>` (an icon, a sentence and a button, for example). */
  protected readonly emptyTpl = contentChild('empty', { read: TemplateRef });

  /** Emits the sort, filter and paging state when lazy data must be loaded. */
  readonly lazyLoad = output<TngGridLazyEvent>();
  /** Emits the row when the user clicks it. */
  readonly rowClick = output<T>();
  /** Emits when the user commits a cell edit; the grid never changes the row, apply the change to your data. */
  readonly cellEdit = output<TngGridCellEdit<T>>();
  /** Emits the column order and hidden columns after the user changes them. */
  readonly columnStateChange = output<TngGridColumnState>();

  private readonly cells = contentChildren(TngGridCell);
  /** Content of an expanded row: `<ng-template #rowDetail let-row>`. */
  readonly rowDetail = contentChild('rowDetail', { read: TemplateRef });
  private readonly rowDetailDirective = contentChild(TngGridRowDetail);
  /** Draws each row as one block while the grid is stacked (see `stackBelow`): `<ng-template #stackRow let-row let-index="index">`. Without it the cells are stacked with their labels. */
  protected readonly stackRowTpl = contentChild('stackRow', { read: TemplateRef });
  /** Extra classes per row, for state: a function `(row, index) => string | string[] | Record<string, boolean>`. */
  readonly rowClass = input<((row: T, index: number) => string | string[] | Record<string, boolean> | null | undefined) | null | undefined>();
  protected rowCls(row: T, index: number): string {
    const fn = this.rowClass();
    const v = fn ? fn(row, index) : null;
    if (!v) return '';
    if (typeof v === 'string') return v;
    if (Array.isArray(v)) return v.filter(Boolean).join(' ');
    return Object.keys(v).filter((k) => v[k]).join(' ');
  }
  private readonly injector = inject(Injector);
  private readonly router = inject(Router, { optional: true });
  private readonly doc = inject(DOCUMENT);
  private readonly uid = ++nextGridId;
  protected readonly errorId = `tng-grid-err-${this.uid}`;
  private readonly hidden = signal<Set<string> | null>(null);
  private readonly order = signal<string[] | null>(null);
  protected readonly announcement = signal('');
  protected readonly dragFrom = signal(-1);
  protected readonly dragOver = signal(-1);
  protected readonly editing = signal<{ key: unknown; ri: number; field: string; error: string | null; initial: unknown } | null>(null);
  protected readonly editError = computed(() => this.editing()?.error ?? null);
  private readonly active = signal<{ ri: number; f: string } | null>(null);
  /** The value being typed in the open editor; read when the edit is committed. */
  protected draft: unknown = '';
  private readonly widths = signal<Record<string, number>>({});
  protected readonly frozen = signal(false);
  private readonly scrollTop = signal(0);
  private readonly viewport = signal(400);
  private readonly hostWidth = signal(0);
  /** True when the grid is narrower than `stackBelow`, so rows show as cards. */
  protected readonly stacked = computed(() => this.stackBelow() > 0 && !this.virtual() && !this.pivotModel() && this.hostWidth() > 0 && this.hostWidth() < this.stackBelow());
  private lazyTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly i18n = inject(TngI18n);
  protected readonly text = computed<TngGridLabels>(() => {
    const user = this.labels();
    const out = { ...TNG_GRID_LABELS } as Record<string, string>;
    for (const k of Object.keys(TNG_GRID_LABELS) as (keyof TngGridLabels)[]) {
      out[k] = tngText(this.i18n, `tng.dataGrid.labels.${k}`, user[k], TNG_GRID_LABELS[k]);
    }
    return out as unknown as TngGridLabels;
  });
  protected readonly selectable = computed(() => this.selectionMode() !== 'none');
  protected readonly showToolbar = computed(() => this.globalSearch() || this.columnChooser() || this.exportable() || this.selection().length > 0 || this.activeFilterCount() > 0 || this.toolbar());
  protected readonly skeletonRows = computed(() => Array.from({ length: Math.min(25, Math.max(0, this.loadingRows())) }, (_, i) => i));
  /** True while the skeleton rows stand in for rows that have not arrived. */
  protected readonly skeletonShown = computed(() => this.loading() && this.loadingRows() > 0 && this.windowItems().length === 0 && !this.pivotModel());
  protected readonly paginate = computed(() => this.paginator() && !this.virtual());

  protected readonly hiddenSet = computed(() => this.hidden() ?? new Set(this.columns().filter((c) => c.hidden).map((c) => c.field)));
  /** All columns in the order the user arranged them. */
  protected readonly orderedColumns = computed(() => {
    const cols = this.columns();
    const order = this.order();
    if (!order) return cols;
    const byField = new Map(cols.map((c) => [c.field, c]));
    const placed = order.map((f) => byField.get(f)).filter((c): c is TngGridColumn<T> => !!c);
    const seen = new Set(placed.map((c) => c.field));
    return [...placed, ...cols.filter((c) => !seen.has(c.field))];
  });
  protected readonly visibleColumns = computed(() => {
    const w = this.hostWidth();
    return this.orderedColumns().filter((c) => !this.hiddenSet().has(c.field) && !(c.hideBelow && w > 0 && w < c.hideBelow));
  });
  protected readonly detailTemplate = computed<TemplateRef<unknown> | null>(() => this.rowDetail() ?? this.rowDetailDirective()?.template ?? null);
  protected readonly expandable = computed(() => !!this.detailTemplate() && !this.virtual() && !this.pivot());
  protected readonly editableGrid = computed(() => !this.pivot() && this.columns().some((c) => !!c.editor));
  private readonly extraCols = computed(() => (this.selectable() ? 1 : 0) + (this.expandable() ? 1 : 0));
  protected readonly colCount = computed(() => this.visibleColumns().length + this.extraCols());
  private readonly groupFields = computed(() => (this.pivot() ? [] : this.groupBy().filter((f) => !!f)));
  /** Number of visible columns the label cell of a group header or footer spans; -1 when no column aggregates. */
  private readonly aggStart = computed(() => {
    const t = this.totals();
    const i = this.visibleColumns().findIndex((c) => !!c.aggregate || (!!t && c.field in t));
    return i < 0 ? -1 : Math.max(1, i);
  });
  protected readonly hasAgg = computed(() => this.aggStart() >= 0);
  protected readonly labelSpan = computed(() => (this.hasAgg() ? this.extraCols() + this.aggStart() : this.colCount()));
  protected readonly hasFilters = computed(() => this.visibleColumns().some((c) => !!c.filter));
  protected readonly tableWidth = computed(() => {
    const w = this.widths();
    return this.visibleColumns().reduce((sum, c) => sum + (w[c.field] ?? 120), this.extraCols() * 44);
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
    const gf = this.groupFields();
    const s = gf.length ? [...gf.map((field) => ({ field, order: this.sort().find((x) => x.field === field)?.order ?? (1 as const) })), ...this.sort().filter((x) => !gf.includes(x.field))] : this.sort();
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
  /** Number of rows after filtering and searching, before paging: the `totalRecords` of an external paginator. */
  readonly rowCount = computed(() => this.total());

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

  // body lines: group headers and rows
  private readonly groupIndex = computed(() => {
    const gf = this.groupFields();
    const map = new Map<string, T[]>();
    if (!gf.length) return map;
    for (const row of this.sorted()) {
      for (const k of this.pathKeys(row, gf)) {
        const list = map.get(k);
        if (list) list.push(row);
        else map.set(k, [row]);
      }
    }
    return map;
  });

  protected readonly items = computed<readonly GridItem<T>[]>(() => {
    const rows = this.pageRows();
    const gf = this.groupFields();
    if (!gf.length) return rows.map((row, ri) => ({ kind: 'row', key: this.keyOf(row), ri, row }));
    const index = this.groupIndex();
    const collapsed = new Set(this.collapsedGroups());
    const cols = this.columns();
    const out: GridItem<T>[] = [];
    let prev: string[] = [];
    rows.forEach((row, ri) => {
      const keys = this.pathKeys(row, gf);
      let hidden = false;
      for (let l = 0; l < gf.length; l++) {
        if (keys[l] !== prev[l]) {
          const col = cols.find((c) => c.field === gf[l]);
          const text = col ? this.display(row, col) : String(resolve(row, gf[l]) ?? '');
          const members = index.get(keys[l]) ?? [row];
          out.push({
            kind: 'group',
            key: `\u0000g${keys[l]}`,
            ri,
            gkey: keys[l],
            level: l,
            label: `${col?.header ?? gf[l]}: ${text}`,
            count: members.length,
            collapsed: collapsed.has(keys[l]),
            aggs: this.aggCells(members),
          });
        }
        if (collapsed.has(keys[l])) {
          hidden = true;
          break;
        }
      }
      prev = keys;
      if (!hidden) out.push({ kind: 'row', key: this.keyOf(row), ri, row });
    });
    return out;
  });

  protected readonly footerCells = computed(() => (this.footer() && this.hasAgg() ? this.aggCells(this.sorted(), this.totals()) : []));

  // virtual window
  private readonly windowRange = computed(() => {
    const n = this.items().length;
    if (!this.virtual()) return { start: 0, end: n };
    const h = this.rowHeight();
    const over = 6;
    const start = Math.max(0, Math.floor(this.scrollTop() / h) - over);
    const end = Math.min(n, Math.ceil((this.scrollTop() + this.viewport()) / h) + over);
    return { start, end };
  });
  protected readonly windowItems = computed<readonly GridItem<T>[]>(() => {
    const { start, end } = this.windowRange();
    return this.virtual() ? this.items().slice(start, end) : this.items();
  });
  protected readonly topSpace = computed(() => this.windowRange().start * this.rowHeight());
  protected readonly bottomSpace = computed(() => Math.max(0, (this.items().length - this.windowRange().end) * this.rowHeight()));

  // pivot
  protected readonly pivotModel = computed(() => {
    const p = this.pivot();
    if (!p || !p.rows?.length || !p.columns || !p.value) return null;
    const kind = p.aggregate ?? 'sum';
    const cols = this.columns();
    const colDef = (f: string) => cols.find((c) => c.field === f);
    const valueCol = colDef(p.value);
    const label = (f: string) => colDef(f)?.header ?? f;
    const show = (f: string, v: unknown) => {
      const c = colDef(f);
      if (empty(v)) return tngText(this.i18n, 'tng.dataGrid.emptyValue', undefined, '(empty)');
      if (c?.type === 'boolean') return v ? this.text().yes : this.text().no;
      if (c?.type === 'date') {
        const d = v instanceof Date ? v : new Date(v as string);
        return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString();
      }
      return String(v);
    };
    const fmt = (v: unknown) => this.fmtAgg(valueCol, kind, v);
    const rowMap = new Map<string, { keys: unknown[]; byCol: Map<string, unknown[]>; all: unknown[] }>();
    const colMap = new Map<string, unknown>();
    const colAll = new Map<string, unknown[]>();
    const grand: unknown[] = [];
    for (const row of this.filtered()) {
      const keys = p.rows.map((f) => resolve(row, f));
      const rk = keys.map(String).join('\u001f');
      const cv = resolve(row, p.columns);
      const ck = String(cv);
      const v = resolve(row, p.value);
      let r = rowMap.get(rk);
      if (!r) rowMap.set(rk, (r = { keys, byCol: new Map(), all: [] }));
      if (!colMap.has(ck)) colMap.set(ck, cv);
      (r.byCol.get(ck) ?? r.byCol.set(ck, []).get(ck)!).push(v);
      r.all.push(v);
      (colAll.get(ck) ?? colAll.set(ck, []).get(ck)!).push(v);
      grand.push(v);
    }
    const colKeys = [...colMap].sort((a, b) => compare(a[1], b[1])).map(([k]) => k);
    const rows = [...rowMap.values()].sort((a, b) => {
      for (let i = 0; i < p.rows.length; i++) {
        const r = compare(a.keys[i], b.keys[i]);
        if (r !== 0) return r;
      }
      return 0;
    });
    const cell = (vals: unknown[] | undefined) => (vals?.length ? fmt(aggregateOf(vals, kind)) : '');
    return {
      rowHeaders: p.rows.map(label),
      colKeys: colKeys.map((k) => show(p.columns, colMap.get(k))),
      rows: rows.map((r, idx) => ({
        key: r.keys.map(String).join('\u001f'),
        keys: r.keys.map((v, i) => show(p.rows[i], v)),
        repeat: r.keys.map((_, i) => idx > 0 && r.keys.slice(0, i + 1).every((v, j) => String(v) === String(rows[idx - 1].keys[j]))),
        cells: colKeys.map((k) => cell(r.byCol.get(k))),
        total: cell(r.all),
      })),
      totals: { cells: colKeys.map((k) => cell(colAll.get(k))), total: cell(grand) },
    };
  });

  protected readonly selectedKeys = computed(() => new Set(this.selection().map((r) => this.keyOf(r))));
  protected canSelect(row: T): boolean {
    const f = this.rowSelectable();
    return f ? !!f(row) : true;
  }

  protected canExpand(row: T): boolean {
    const f = this.rowExpandable();
    return f ? !!f(row) : true;
  }

  protected readonly allSelected = computed(() => {
    const rows = this.pageRows().filter((r) => this.canSelect(r));
    return rows.length > 0 && rows.every((r) => this.selectedKeys().has(this.keyOf(r)));
  });
  protected readonly someSelected = computed(() => !this.allSelected() && this.pageRows().filter((r) => this.canSelect(r)).some((r) => this.selectedKeys().has(this.keyOf(r))));
  protected readonly selectedText = computed(() =>
    this.allRowsSelected() ? this.allSelectedText() : this.text().selected.replace('{n}', String(this.selection().length)),
  );
  protected readonly allSelectedText = computed(() => this.text().allRowsSelected.replace('{total}', String(this.total())));
  protected readonly pageSelectedText = computed(() => this.text().pageSelected.replace('{n}', String(this.pageRows().filter((r) => this.canSelect(r)).length)));
  protected readonly selectAllOfferText = computed(() => this.text().selectAllOffer.replace('{total}', String(this.total())));
  /** `'all'` while the whole set is chosen, `'offer'` when the page is selected and the set is larger, else null. */
  protected readonly selectAllBar = computed<'all' | 'offer' | null>(() => {
    if (this.selectionMode() !== 'multiple' || this.selectAllScope() !== 'all') return null;
    if (this.allRowsSelected()) return 'all';
    return this.allSelected() && this.total() > this.pageRows().length ? 'offer' : null;
  });
  private lastSetKey: string | null = null;

  protected requestSelectAll(): void {
    this.allRowsSelected.set(true);
    this.selectAllRequested.emit({ total: this.total(), sort: this.sort(), filters: this.filters(), search: this.search() });
  }

  protected clearAllSelection(): void {
    this.allRowsSelected.set(false);
    this.selection.set([]);
  }

  // ---- row menu ----
  private readonly rowCtx = viewChild<TngContextMenu>('rowCtx');
  protected readonly ctxItems = signal<TngMenuItem[]>([]);
  private ctxRow: T | null = null;

  protected onRowContext(row: T, index: number, e: MouseEvent): void {
    const items = this.rowMenu()?.(row, index);
    if (!items?.some((i) => !i.separator && i.visible !== false)) return;
    e.preventDefault();
    this.ctxRow = row;
    this.ctxItems.set([...items]);
    afterNextRender(() => this.rowCtx()?.show(e), { injector: this.injector });
  }

  protected onRowMenuItem(item: TngMenuItem): void {
    if (this.ctxRow !== null) this.rowMenuSelected.emit({ row: this.ctxRow, item });
  }

  constructor() {
    effect(() => {
      const key = JSON.stringify([this.filters(), this.search()]);
      untracked(() => {
        if (this.lastSetKey !== null && this.lastSetKey !== key) this.allRowsSelected.set(false);
        this.lastSetKey = key;
      });
    });
    this.destroyRef.onDestroy(() => this.lazyTimer && clearTimeout(this.lazyTimer));
    effect(() => {
      const key = this.stateKey();
      if (key) untracked(() => this.loadState(key));
    });
    afterNextRender(() => {
      if (this.lazy()) this.emitLazy();
      this.measure();
    });
    afterNextRender(() => {
      const el = this.host.nativeElement;
      this.hostWidth.set(el.clientWidth);
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver(() => this.hostWidth.set(el.clientWidth));
      ro.observe(el);
      this.destroyRef.onDestroy(() => ro.disconnect());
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
    if (c.type === 'boolean') return v ? tngText(this.i18n, 'tng.dataGrid.labels.yes', undefined, 'Yes') : tngText(this.i18n, 'tng.dataGrid.labels.no', undefined, 'No');
    return String(v);
  }

  protected alignClass(c: TngGridColumn<T>): string {
    const a = c.align ?? (c.type === 'number' || c.type === 'actions' ? 'end' : 'start');
    const extra = (c.type === 'actions' ? ' tng-grid__actions' : '') + (c.sticky ? ` tng-grid__sticky-${c.sticky}` : '');
    return `tng-align-${a} ${c.class ?? ''}${extra}`;
  }

  protected cellClass(c: TngGridColumn<T>): string {
    return this.alignClass(c);
  }

  protected widthOf(c: TngGridColumn<T>): string | null {
    const w = this.widths()[c.field];
    // Once columns are frozen the last one stays automatic, so it takes up the slack when the columns add up to less than the grid.
    // The table's min-width still holds the sum, so widening any column (that one included) makes the grid scroll sideways.
    if (w && this.frozen()) {
      const cols = this.visibleColumns();
      if (cols.length > 1 && cols[cols.length - 1] === c) return null;
    }
    return w ? `${w}px` : (c.width ?? null);
  }

  // ---- sorting ----
  protected sortable(c: TngGridColumn<T>): boolean {
    return c.sortable !== false && c.type !== 'actions';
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
    if (!this.canSelect(row)) return;
    this.allRowsSelected.set(false);
    const key = this.keyOf(row);
    if (this.selectionMode() === 'single') {
      this.selection.set(this.isSelected(row) ? [] : [row]);
    } else {
      this.selection.update((sel) => (this.isSelected(row) ? sel.filter((r) => this.keyOf(r) !== key) : [...sel, row]));
    }
  }

  protected toggleAll(): void {
    this.allRowsSelected.set(false);
    const rows = this.pageRows().filter((r) => this.canSelect(r));
    const keys = new Set(rows.map((r) => this.keyOf(r)));
    if (this.allSelected()) this.selection.update((sel) => sel.filter((r) => !keys.has(this.keyOf(r))));
    else this.selection.update((sel) => [...sel, ...rows.filter((r) => !this.selectedKeys().has(this.keyOf(r)))]);
  }

  protected onRowClick(row: T, e?: MouseEvent): void {
    if (this.editing()) return;
    this.rowClick.emit(row);
    if (this.selectionMode() === 'single') this.toggleRow(row);
    const inner = e?.target instanceof Element ? e.target.closest('a[href], button, input, select, textarea, label, [role="button"], [role="link"], [role="menuitem"]') : null;
    const onControl = !!inner && e?.currentTarget instanceof Element && e.currentTarget.contains(inner);
    if (onControl) return;
    if (this.expandOnRowClick() && this.expandable() && this.canExpand(row)) this.toggleExpand(row);
    if (this.rowLink()) this.followLink(row, e);
  }

  protected onRowKey(row: T, e: Event): void {
    if (!this.rowLink() || e.target !== e.currentTarget) return;
    e.preventDefault();
    this.followLink(row, e as KeyboardEvent);
  }

  private followLink(row: T, e?: MouseEvent | KeyboardEvent): void {
    const link = this.rowLink()?.(row);
    if (link === null || link === undefined || link === '') return;
    const win = this.doc.defaultView;
    const newTab = !!e && (e.ctrlKey || e.metaKey);
    if (typeof link === 'string') {
      const safe = tngSafeHref(link);
      if (!safe) return;
      const absolute = /^[a-z][a-z0-9+.-]*:/i.test(safe) || safe.startsWith('//');
      if (newTab) {
        win?.open(safe, '_blank', 'noopener');
      } else if (!absolute && this.router) {
        void this.router.navigateByUrl(safe);
      } else {
        win?.location.assign(safe);
      }
      return;
    }
    if (this.router) {
      if (newTab) win?.open(this.router.serializeUrl(this.router.createUrlTree(link as unknown[])), '_blank', 'noopener');
      else void this.router.navigate(link as unknown[]);
    }
  }

  // ---- columns ----
  protected toggleColumn(field: string): void {
    const set = new Set(this.hiddenSet());
    if (set.has(field)) set.delete(field);
    else set.add(field);
    this.hidden.set(set);
    this.frozen.set(false);
    this.widths.set({});
    this.saveState();
  }

  /** Moves a column one step up (-1) or down (1) in the chooser order. */
  protected moveColumn(field: string, dir: -1 | 1): void {
    const list = this.orderedColumns().map((c) => c.field);
    const i = list.indexOf(field);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    this.placeColumn(i, j);
    this.focusMoveButton(field, dir);
  }

  private placeColumn(from: number, to: number): void {
    const list = this.orderedColumns().map((c) => c.field);
    const [f] = list.splice(from, 1);
    list.splice(to, 0, f);
    this.order.set(list);
    this.frozen.set(false);
    this.widths.set({});
    this.saveState();
    const header = this.columns().find((c) => c.field === f)?.header ?? f;
    this.say(this.text().moved.replace('{column}', header).replace('{n}', String(to + 1)).replace('{total}', String(list.length)));
  }

  private focusMoveButton(field: string, dir: -1 | 1): void {
    afterNextRender(
      () => {
        const sel = `button[data-move="${dir < 0 ? 'up' : 'down'}"]`;
        const btns = [...this.host.nativeElement.querySelectorAll<HTMLButtonElement>(sel)];
        let target = btns.find((b) => b.dataset['f'] === field);
        // the end of the list disables the button that was pressed: keep focus on its sibling
        if (!target || target.disabled) {
          const other = this.host.nativeElement.querySelectorAll<HTMLButtonElement>(`button[data-move="${dir < 0 ? 'down' : 'up'}"]`);
          target = [...other].find((b) => b.dataset['f'] === field);
        }
        target?.focus();
      },
      { injector: this.injector },
    );
  }

  protected onDragStart(e: DragEvent, i: number): void {
    this.dragFrom.set(i);
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(i));
    }
  }

  protected onDragOver(e: DragEvent, i: number): void {
    if (this.dragFrom() < 0) return;
    e.preventDefault();
    if (this.dragOver() !== i) this.dragOver.set(i);
  }

  protected onDrop(e: DragEvent, i: number): void {
    e.preventDefault();
    const from = this.dragFrom();
    this.onDragEnd();
    if (from >= 0 && from !== i) this.placeColumn(from, i);
  }

  protected onDragEnd(): void {
    this.dragFrom.set(-1);
    this.dragOver.set(-1);
  }

  /** Restores the column order and visibility given by the column definitions and forgets the stored state. */
  resetColumns(): void {
    this.order.set(null);
    this.hidden.set(null);
    this.frozen.set(false);
    this.widths.set({});
    const key = this.stateKey();
    if (key) {
      try {
        localStorage.removeItem(key);
      } catch {
        /* storage is unavailable (private mode, SSR): nothing to forget */
      }
    }
    this.columnStateChange.emit(this.currentState());
  }

  /** The user-adjustable state of the grid: filters, sort, columns (order and visibility), grouping and search. A plain JSON-safe object. */
  getState(): TngGridState {
    return {
      filters: { ...this.filters() },
      sort: this.sort().map((s) => ({ ...s })),
      columns: this.currentState(),
      groupBy: [...this.groupBy()],
      search: this.search(),
    };
  }

  /** Applies a state taken from `getState()` (missing parts reset to their defaults) and returns to the first page. */
  setState(state: Partial<TngGridState> | null | undefined): void {
    // a state may come from storage or a server in an older shape: keep what is well formed and drop the rest
    const s: Partial<TngGridState> = state && typeof state === 'object' ? state : {};
    const filters: Record<string, unknown> = {};
    if (s.filters && typeof s.filters === 'object' && !Array.isArray(s.filters)) {
      for (const k of Object.keys(s.filters)) if (k !== '__proto__') filters[k] = (s.filters as Record<string, unknown>)[k];
    }
    this.filters.set(filters);
    this.sort.set(
      (Array.isArray(s.sort) ? s.sort : [])
        .filter((x) => !!x && typeof x === 'object' && typeof x.field === 'string')
        .map((x) => ({ field: x.field, order: x.order === -1 ? -1 : 1 }) as { field: string; order: 1 | -1 }),
    );
    this.search.set(typeof s.search === 'string' ? s.search : '');
    this.groupBy.set(Array.isArray(s.groupBy) ? s.groupBy.filter((g) => typeof g === 'string') : []);
    const cols = s.columns && typeof s.columns === 'object' ? s.columns : null;
    const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
    this.order.set(cols && strings(cols.order) ? [...cols.order] : null);
    this.hidden.set(cols && strings(cols.hidden) ? new Set(cols.hidden) : null);
    this.frozen.set(false);
    this.widths.set({});
    this.first.set(0);
    this.columnStateChange.emit(this.currentState());
  }

  private currentState(): TngGridColumnState {
    return { order: this.orderedColumns().map((c) => c.field), hidden: [...this.hiddenSet()] };
  }

  private saveState(): void {
    const state = this.currentState();
    const key = this.stateKey();
    if (key) {
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {
        /* storage is unavailable or full: the choice just lasts for this visit */
      }
    }
    this.columnStateChange.emit(state);
  }

  private loadState(key: string): void {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const st = JSON.parse(raw) as Partial<TngGridColumnState>;
      const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
      if (strings(st.order)) this.order.set(st.order);
      if (strings(st.hidden)) this.hidden.set(new Set(st.hidden));
    } catch {
      /* no storage or unreadable value: keep the defaults */
    }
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

  // ---- groups, aggregates ----
  private pathKeys(row: T, fields: readonly string[]): string[] {
    let k = '';
    return fields.map((f) => (k += `\u001f${f}=${String(resolve(row, f))}`));
  }

  protected toggleGroup(gkey: string): void {
    this.collapsedGroups.update((c) => (c.includes(gkey) ? c.filter((x) => x !== gkey) : [...c, gkey]));
  }

  protected groupCountText(n: number): string {
    return this.text().groupCount.replace('{n}', String(n));
  }

  /** Aggregate cells for the visible columns after the label cell. */
  private aggCells(rows: readonly T[], totals?: Readonly<Record<string, unknown>> | null): AggCell[] {
    const start = this.aggStart();
    if (start < 0) return [];
    return this.visibleColumns()
      .slice(start)
      .map((c) => {
        if (totals && c.field in totals) {
          const v = totals[c.field];
          const text = empty(v) ? '' : typeof v === 'string' ? v : this.fmtAgg(c, c.aggregate ?? 'sum', v);
          return { field: c.field, cls: this.alignClass(c), label: '', text };
        }
        const kind = c.aggregate;
        const text = kind ? this.fmtAgg(c, kind, aggregateOf(rows.map((r) => resolve(r, c.field)), kind)) : '';
        return { field: c.field, cls: this.alignClass(c), label: kind ? this.text()[kind] : '', text };
      });
  }

  /** Formats an aggregated value like the column's cells; a column `format` receives no row for aggregates. */
  private fmtAgg(c: TngGridColumn<T> | undefined, kind: TngGridAggregate, v: unknown): string {
    if (empty(v)) return '';
    if (kind === 'count') return Number(v).toLocaleString();
    if (c?.format) {
      try {
        return c.format(v, undefined as unknown as T);
      } catch {
        /* the format needs a row: fall back to the plain value */
      }
    }
    if (c?.type === 'date' && (kind === 'min' || kind === 'max')) {
      const d = v instanceof Date ? v : new Date(v as string);
      return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString();
    }
    if (typeof v === 'number') return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
    return String(v);
  }

  // ---- row expansion ----
  protected isExpanded(row: T): boolean {
    const key = this.keyOf(row);
    return this.expandedRows().some((r) => this.keyOf(r) === key);
  }

  protected toggleExpand(row: T): void {
    if (!this.canExpand(row)) return;
    const key = this.keyOf(row);
    this.expandedRows.update((rows) => (this.isExpanded(row) ? rows.filter((r) => this.keyOf(r) !== key) : [...rows, row]));
  }

  protected detailId(ri: number): string {
    return `tng-grid-detail-${this.uid}-${ri}`;
  }

  // ---- cell focus and editing ----
  private say(msg: string): void {
    this.announcement.set(msg);
  }

  protected editOptions(c: TngGridColumn<T>): { value: unknown; label: string }[] {
    return this.optionsFor(c);
  }

  /** Roving tabindex of a cell: only the active cell is a tab stop. */
  protected cellTab(ri: number, c: TngGridColumn<T>): number | null {
    if (!this.editableGrid()) return null;
    const a = this.active();
    const cols = this.visibleColumns();
    const rows = this.pageRows();
    if (a && a.ri < rows.length && cols.some((x) => x.field === a.f)) return a.ri === ri && a.f === c.field ? 0 : -1;
    const first = this.items().find((i) => i.kind === 'row')?.ri ?? 0;
    return ri === first && c.field === cols[0]?.field ? 0 : -1;
  }

  protected onCellFocus(ri: number, c: TngGridColumn<T>): void {
    if (this.editableGrid()) this.active.set({ ri, f: c.field });
  }

  protected isEditing(row: T, c: TngGridColumn<T>): boolean {
    const e = this.editing();
    return !!e && e.field === c.field && e.key === this.keyOf(row);
  }

  private findCell(ri: number, field: string): HTMLElement | null {
    for (const td of this.host.nativeElement.querySelectorAll<HTMLElement>(`td[data-ri="${ri}"]`)) if (td.dataset['f'] === field) return td;
    return null;
  }

  private focusCell(ri: number, field: string): void {
    afterNextRender(() => this.findCell(ri, field)?.focus(), { injector: this.injector });
  }

  private focusEditor(ri: number, field: string): void {
    afterNextRender(
      () => {
        const el = this.findCell(ri, field)?.querySelector<HTMLInputElement | HTMLSelectElement>('.tng-grid__editor');
        el?.focus();
        if (el instanceof HTMLInputElement && (el.type === 'text' || el.type === 'number')) el.select();
      },
      { injector: this.injector },
    );
  }

  protected startEdit(row: T, c: TngGridColumn<T>, ri: number): void {
    if (!c.editor || this.isEditing(row, c)) return;
    const v = resolve(row, c.field);
    const initial = c.editor === 'boolean' ? !!v : c.editor === 'date' ? toDateInput(v) : empty(v) ? '' : String(v);
    this.draft = initial;
    this.editing.set({ key: this.keyOf(row), ri, field: c.field, error: null, initial });
    this.active.set({ ri, f: c.field });
    this.say(this.text().editing.replace('{column}', c.header));
    this.focusEditor(ri, c.field);
  }

  private parseDraft(c: TngGridColumn<T>, old: unknown): { value?: unknown; error?: string } {
    const d = this.draft;
    switch (c.editor) {
      case 'boolean':
        return { value: !!d };
      case 'number': {
        const s = String(d ?? '').trim();
        if (s === '') return { value: null };
        const n = Number(s);
        return Number.isFinite(n) ? { value: n } : { error: this.text().invalidNumber };
      }
      case 'date': {
        const s = String(d ?? '');
        if (!s) return { value: null };
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
        if (!m) return { error: this.text().invalidDate };
        return { value: old instanceof Date ? new Date(+m[1], +m[2] - 1, +m[3]) : s };
      }
      case 'select': {
        const o = this.editOptions(c).find((x) => String(x.value) === String(d));
        return { value: o ? o.value : d };
      }
      default:
        return { value: String(d ?? '') };
    }
  }

  /** Validates and ends the open edit. Returns false when the value is invalid (the editor stays open). */
  private commitEdit(): boolean {
    const e = this.editing();
    if (!e) return true;
    const row = this.pageRows().find((r) => this.keyOf(r) === e.key);
    const c = this.columns().find((x) => x.field === e.field);
    if (!row || !c) {
      this.editing.set(null);
      return true;
    }
    const old = resolve(row, c.field);
    const parsed = this.parseDraft(c, old);
    const error = parsed.error ?? c.validate?.(parsed.value, row) ?? null;
    if (error) {
      this.editing.set({ ...e, error });
      this.say(`${c.header}: ${error}`);
      return false;
    }
    this.editing.set(null);
    if (!sameValue(old, parsed.value)) {
      this.cellEdit.emit({ row, field: c.field, oldValue: old, value: parsed.value });
      this.say(this.text().saved.replace('{column}', c.header));
    }
    return true;
  }

  private cancelEdit(): void {
    if (!this.editing()) return;
    this.editing.set(null);
    this.say(this.text().cancelled);
  }

  protected onCellFocusOut(e: FocusEvent, row: T, c: TngGridColumn<T>): void {
    if (!this.isEditing(row, c)) return;
    const td = e.currentTarget as HTMLElement;
    if (e.relatedTarget && td.contains(e.relatedTarget as Node)) return;
    // focus left the cell: keep a valid value, drop an invalid one
    if (!this.commitEdit()) this.cancelEdit();
  }

  private nextEditable(ri: number, c: TngGridColumn<T>, dir: -1 | 1): { row: T; c: TngGridColumn<T>; ri: number } | null {
    const cols = this.visibleColumns();
    const rows = this.pageRows();
    let ci = cols.findIndex((x) => x.field === c.field);
    let r = ri;
    for (;;) {
      ci += dir;
      if (ci >= cols.length) {
        ci = 0;
        r++;
      } else if (ci < 0) {
        ci = cols.length - 1;
        r--;
      }
      if (r < 0 || r >= rows.length) return null;
      if (cols[ci].editor && this.findCell(r, cols[ci].field)) return { row: rows[r], c: cols[ci], ri: r };
    }
  }

  protected onCellKey(e: KeyboardEvent, row: T, c: TngGridColumn<T>, ri: number): void {
    if (this.isEditing(row, c)) {
      if (e.isComposing) return;
      switch (e.key) {
        case 'Enter':
          e.preventDefault();
          if (this.commitEdit()) this.focusCell(ri, c.field);
          break;
        case 'Escape':
          e.preventDefault();
          e.stopPropagation();
          this.cancelEdit();
          this.focusCell(ri, c.field);
          break;
        case 'Tab': {
          e.preventDefault();
          if (!this.commitEdit()) break;
          const next = this.nextEditable(ri, c, e.shiftKey ? -1 : 1);
          if (next) this.startEdit(next.row, next.c, next.ri);
          else this.focusCell(ri, c.field);
          break;
        }
      }
      return;
    }
    if (!this.editableGrid() || e.target !== e.currentTarget) return;
    const cols = this.visibleColumns();
    const ci = cols.findIndex((x) => x.field === c.field);
    switch (e.key) {
      case 'Enter':
      case 'F2':
        if (c.editor) {
          e.preventDefault();
          this.startEdit(row, c, ri);
        }
        break;
      case 'ArrowDown':
        e.preventDefault();
        this.moveFocus(ri, ci, 1, 0);
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.moveFocus(ri, ci, -1, 0);
        break;
      case 'ArrowRight':
        e.preventDefault();
        this.moveFocus(ri, ci, 0, 1);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        this.moveFocus(ri, ci, 0, -1);
        break;
      case 'Home':
        e.preventDefault();
        this.findCell(ri, cols[0].field)?.focus();
        break;
      case 'End':
        e.preventDefault();
        this.findCell(ri, cols[cols.length - 1].field)?.focus();
        break;
    }
  }

  private moveFocus(ri: number, ci: number, dr: number, dc: number): void {
    const cols = this.visibleColumns();
    const nc = ci + dc;
    if (nc < 0 || nc >= cols.length) return;
    let r = ri + dr;
    const n = this.pageRows().length;
    // skip rows that are not rendered (collapsed groups)
    while (r >= 0 && r < n) {
      const td = this.findCell(r, cols[nc].field);
      if (td) {
        td.focus();
        return;
      }
      if (dr === 0) return;
      r += dr;
    }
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
    const cols = this.visibleColumns().filter((c) => c.type !== 'actions');
    const pv = this.pivotModel();
    // Neutralise spreadsheet formula injection: cells starting with = + - @ tab or CR get a leading apostrophe.
    const esc = (raw: string) => {
      let s = raw;
      if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?[\d,]+(\.\d+)?$/.test(s)) s = `'${s}`;
      return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    };
    if (pv) {
      const head = [...pv.rowHeaders, ...pv.colKeys, this.text().total];
      const body = pv.rows.map((r) => [...r.keys, ...r.cells, r.total]);
      body.push([this.text().total, ...pv.rowHeaders.slice(1).map(() => ''), ...pv.totals.cells, pv.totals.total]);
      return [head, ...body].map((l) => l.map(esc).join(',')).join('\n');
    }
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
