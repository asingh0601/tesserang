import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';

export interface TngTreeTableNode<T = Record<string, any>> {
  data: T;
  children?: TngTreeTableNode<T>[];
  /** Initially expanded. */
  expanded?: boolean;
  selectable?: boolean;
}

export interface TngTreeTableColumn {
  /** Dotted path into `node.data`. */
  field: string;
  header: string;
  width?: string;
  align?: 'start' | 'center' | 'end';
  sortable?: boolean;
  /** Set to false to keep this column's width fixed while `resizableColumns` is on. */
  resizable?: boolean;
  /** Narrowest width in pixels this column can be resized to; defaults to the table's `minColumnWidth`. */
  minWidth?: number;
}

/** Emitted when the user changes a column's width (drag end, keyboard step or auto-fit). */
export interface TngTreeTableColumnResize {
  /** The resized column. */
  column: TngTreeTableColumn;
  /** The new width in pixels. */
  width: number;
  /** The width in pixels before this change. */
  previousWidth: number;
}

interface Row {
  node: TngTreeTableNode;
  level: number;
  pos: number;
  size: number;
  hasChildren: boolean;
  expanded: boolean;
}

/**
 * A table whose rows form a tree: the first column carries the expand toggle and indent. Supports
 * single or multiple selection, sortable columns (sorting within each level) and full keyboard
 * operation (arrows, Right and Left to expand and collapse, Home, End, Enter or Space to select).
 * Supply `<ng-template #cell let-node let-column="column" let-value="value">` to draw cells yourself.
 *
 * @example
 * ```html
 * <tng-tree-table
 *   [value]="tasks" [columns]="columns"
 *   resizableColumns [minColumnWidth]="70"
 *   (columnResize)="onResize($event)" />
 * ```
 */
@Component({
  selector: 'tng-tree-table',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-treetable', '[class.is-resizing]': 'resizing()' },
  template: `
    <div class="tng-treetable__scroller">
      <table class="tng-treetable__table" [class.is-fixed]="frozen()" [style.width.px]="frozen() ? totalWidth() : null" role="treegrid" [attr.aria-label]="ariaLabel() || null" [attr.aria-multiselectable]="selectionMode() === 'multiple' ? 'true' : null">
        <thead>
          <tr>
            @for (c of columns(); track c.field) {
              <th
                scope="col"
                [style.width]="widthOf(c)"
                [style.text-align]="c.align || null"
                [attr.aria-sort]="c.sortable ? ariaSort(c) : null"
                [class.is-sortable]="c.sortable"
                [class.is-resizable]="canResize(c)"
                [attr.data-field]="c.field"
                [attr.tabindex]="canResize(c) && !c.sortable ? 0 : null"
                [attr.aria-keyshortcuts]="canResize(c) ? 'Alt+ArrowLeft Alt+ArrowRight Alt+Home' : null"
                (keydown)="onHeaderKey($event, c)"
              >
                @if (c.sortable) {
                  <button type="button" class="tng-treetable__sort" (click)="sortBy(c)">
                    {{ c.header }}
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" [style.opacity]="sortField() === c.field ? 1 : 0.4">
                      @if (sortField() === c.field && sortOrder() === -1) { <path d="M6 9l6 6 6-6" /> } @else if (sortField() === c.field) { <path d="M6 15l6-6 6 6" /> } @else { <path d="M8 9l4-4 4 4M8 15l4 4 4-4" /> }
                    </svg>
                  </button>
                } @else {
                  {{ c.header }}
                }
                @if (canResize(c)) {
                  <span
                    class="tng-treetable__resizer"
                    aria-hidden="true"
                    (pointerdown)="startResize($event, c)"
                    (dblclick)="autoFit(c); $event.stopPropagation()"
                    (click)="$event.stopPropagation()"
                  ></span>
                }
              </th>
            }
          </tr>
        </thead>
        <tbody>
          @for (r of rows(); track r.node) {
            <tr
              class="tng-treetable__row"
              role="row"
              [class.is-selected]="isSelected(r.node)"
              [class.is-selectable]="canSelect(r.node)"
              [attr.data-tt]="$index"
              [attr.aria-level]="r.level + 1"
              [attr.aria-posinset]="r.pos"
              [attr.aria-setsize]="r.size"
              [attr.aria-expanded]="r.hasChildren ? r.expanded : null"
              [attr.aria-selected]="selectionMode() ? isSelected(r.node) : null"
              [tabindex]="r.node === tabbable() ? 0 : -1"
              (click)="select(r.node)"
              (focus)="focusedNode.set(r.node)"
              (keydown)="onKey($event, r, $index)"
            >
              @for (c of columns(); track c.field; let first = $first) {
                <td role="gridcell" [style.text-align]="c.align || null">
                  @if (first) {
                    <span class="tng-treetable__indent" [style.padding-left.rem]="r.level * 1.4">
                      @if (r.hasChildren) {
                        <button type="button" class="tng-treetable__toggle" tabindex="-1" [attr.aria-label]="(r.expanded ? collapseText() : expandText())" (click)="toggle(r.node); $event.stopPropagation()">
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" [class.is-open]="r.expanded"><path d="M9 6l6 6-6 6" /></svg>
                        </button>
                      } @else {
                        <span class="tng-treetable__toggle" aria-hidden="true"></span>
                      }
                    </span>
                  }
                  @if (cellTpl(); as t) {
                    <ng-container *ngTemplateOutlet="t; context: { $implicit: r.node, column: c, value: valueOf(r.node, c) }" />
                  } @else {
                    {{ valueOf(r.node, c) }}
                  }
                </td>
              }
            </tr>
          } @empty {
            <tr><td class="tng-treetable__empty" [attr.colspan]="columns().length">{{ emptyText() }}</td></tr>
          }
        </tbody>
      </table>
    </div>
    <span class="tng-treetable__live" role="status" aria-live="polite">{{ announcement() }}</span>
  `,
  styles: `
    .tng-treetable { display: block; border: 1px solid var(--tng-border); border-radius: calc(var(--tng-radius) * 1.5); background: var(--tng-surface); color: var(--tng-text); font-family: var(--tng-font); overflow: hidden; }
    .tng-treetable__scroller { overflow: auto; }
    .tng-treetable__table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 0.9rem; }
    .tng-treetable__table th, .tng-treetable__table td { box-sizing: border-box; padding: 0.65rem 0.85rem; border-bottom: 1px solid var(--tng-border); text-align: left; vertical-align: middle; }
    .tng-treetable__table thead th { background: var(--tng-surface-raised); color: var(--tng-text-muted); font-size: 0.78rem; font-weight: 600; letter-spacing: 0.02em; white-space: nowrap; }
    .tng-treetable__table tbody tr:last-child td { border-bottom: 0; }
    .tng-treetable__row { outline: none; transition: background var(--tng-transition); }
    .tng-treetable__row.is-selectable { cursor: pointer; }
    .tng-treetable__row:hover { background: color-mix(in srgb, var(--tng-text) 4%, var(--tng-surface)); }
    .tng-treetable__row.is-selected { background: color-mix(in srgb, var(--tng-primary) 13%, var(--tng-surface)); }
    .tng-treetable__row:focus-visible { box-shadow: inset 0 0 0 2px var(--tng-primary); }
    .tng-treetable__sort { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
    .tng-treetable__sort:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 3px; border-radius: 3px; }
    .tng-treetable__indent { display: inline-flex; align-items: center; vertical-align: middle; }
    .tng-treetable__toggle { display: inline-flex; align-items: center; justify-content: center; width: 1.5rem; height: 1.5rem; margin-right: 0.15rem; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--tng-text-muted); cursor: pointer; }
    button.tng-treetable__toggle:hover { background: color-mix(in srgb, var(--tng-text) 10%, transparent); color: var(--tng-text); }
    .tng-treetable__toggle svg { transition: transform var(--tng-transition); }
    .tng-treetable__toggle svg.is-open { transform: rotate(90deg); }
    .tng-treetable__table.is-fixed { table-layout: fixed; min-width: 100%; }
    .tng-treetable__table.is-fixed th, .tng-treetable__table.is-fixed td { overflow: hidden; text-overflow: ellipsis; }
    .tng-treetable__table.is-measuring { table-layout: auto; width: max-content !important; }
    .tng-treetable__table.is-measuring th, .tng-treetable__table.is-measuring td { width: auto !important; white-space: nowrap; }
    .tng-treetable__table th.is-resizable { position: relative; padding-right: 1.1rem; }
    .tng-treetable__table th.is-resizable:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: -2px; }
    .tng-treetable__resizer { position: absolute; top: 0; right: 0; bottom: 0; width: 0.75rem; cursor: col-resize; touch-action: none; user-select: none; }
    .tng-treetable__resizer::after { content: ''; position: absolute; top: 25%; bottom: 25%; right: 0.3rem; width: 2px; border-radius: 1px; background: var(--tng-border-strong); transition: background var(--tng-transition), top var(--tng-transition), bottom var(--tng-transition); }
    .tng-treetable__resizer:hover::after, .tng-treetable.is-resizing .tng-treetable__resizer::after { top: 10%; bottom: 10%; background: var(--tng-primary); }
    .tng-treetable.is-resizing { cursor: col-resize; user-select: none; }
    .tng-treetable__live { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    @media (pointer: coarse) { .tng-treetable__resizer { width: 1.25rem; } }
    .tng-treetable__empty { padding: 2rem; text-align: center; color: var(--tng-text-muted); }
    @media (prefers-reduced-motion: reduce) { .tng-treetable__row, .tng-treetable__toggle svg, .tng-treetable__resizer::after { transition: none; } }
  `,
})
export class TngTreeTable {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);
  protected readonly emptyText = computed(() => tngText(this.i18n, 'tng.treeTable.emptyMessage', this.emptyMessage(), 'No records'));
  protected readonly expandText = computed(() => tngText(this.i18n, 'tng.treeTable.expandLabel', this.expandLabel(), 'Expand'));
  protected readonly collapseText = computed(() => tngText(this.i18n, 'tng.treeTable.collapseLabel', this.collapseLabel(), 'Collapse'));

  /** The root nodes of the tree table. */
  readonly value = input<TngTreeTableNode[], TngTreeTableNode[] | null | undefined>([], { transform: (v) => v ?? [] });
  /** Column definitions: header, field and optional sizing. */
  readonly columns = input<TngTreeTableColumn[], TngTreeTableColumn[] | null | undefined>([], { transform: (v) => v ?? [] });
  /** Selection behaviour: single, multiple or null for none. */
  readonly selectionMode = input<'single' | 'multiple' | null>(null);
  /** The selected node, or array of nodes in multiple mode; supports two-way binding. */
  readonly selection = model<TngTreeTableNode | TngTreeTableNode[] | null>(null);
  /** Accessible name of the tree table. */
  readonly ariaLabel = input('');
  /** Text shown when there is nothing to display. */
  readonly emptyMessage = input('No records');
  /** Accessible name of the expand toggle. */
  readonly expandLabel = input('Expand');
  /** Accessible name of the collapse toggle. */
  readonly collapseLabel = input('Collapse');

  /** Lets the user resize columns: drag the handle on a header's edge, press Alt+Left or Alt+Right on a focused header, or double click the handle to auto-fit. */
  readonly resizableColumns = input(false, { transform: booleanAttribute });
  /** Narrowest width in pixels a column can be resized to (a column's own `minWidth` wins). */
  readonly minColumnWidth = input(60, { transform: numberAttribute });
  /** Pixels one Alt+Arrow press changes the width by (Shift multiplies it by five). */
  readonly resizeStep = input(10, { transform: numberAttribute });
  /** Announced after a keyboard resize or auto-fit; `{column}` and `{width}` (in pixels) are replaced. */
  readonly resizeLabel = input('{column} width {width} pixels');

  /** Emits the column and its new width in pixels after a drag ends, a keyboard step or an auto-fit. */
  readonly columnResize = output<TngTreeTableColumnResize>();

  /** Emits the node when the user expands it. */
  readonly nodeExpand = output<TngTreeTableNode>();
  /** Emits the node when the user collapses it. */
  readonly nodeCollapse = output<TngTreeTableNode>();
  /** Emits the node when it becomes selected. */
  readonly nodeSelect = output<TngTreeTableNode>();
  /** Emits the node when it is deselected. */
  readonly nodeUnselect = output<TngTreeTableNode>();

  /** Template for a cell. Context: `$implicit` is the node, `column` the column, `value` the cell value. */
  readonly cellTpl = contentChild<TemplateRef<unknown>>('cell');

  protected readonly widths = signal<Record<string, number>>({});
  protected readonly frozen = signal(false);
  protected readonly resizing = signal(false);
  protected readonly announcement = signal('');
  protected readonly totalWidth = computed(() => this.columns().reduce((sum, c) => sum + (this.widths()[c.field] ?? 0), 0));
  protected readonly sortField = signal('');
  protected readonly sortOrder = signal<1 | -1>(1);
  protected readonly focusedNode = linkedSignal<TngTreeTableNode[], TngTreeTableNode | null>({ source: this.value, computation: () => null });

  protected readonly open = linkedSignal<TngTreeTableNode[], Set<TngTreeTableNode>>({
    source: this.value,
    computation: (roots) => {
      const s = new Set<TngTreeTableNode>();
      const walk = (n: TngTreeTableNode) => {
        if (n.expanded) s.add(n);
        n.children?.forEach(walk);
      };
      roots.forEach(walk);
      return s;
    },
  });

  protected readonly rows = computed<Row[]>(() => {
    const out: Row[] = [];
    const field = this.sortField();
    const dir = this.sortOrder();
    const open = this.open();
    const order = (list: TngTreeTableNode[]) => {
      if (!field) return list;
      return [...list].sort((a, b) => {
        const x = this.get(a.data, field);
        const y = this.get(b.data, field);
        if (x == null && y == null) return 0;
        if (x == null) return 1;
        if (y == null) return -1;
        return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * dir;
      });
    };
    const walk = (list: TngTreeTableNode[], level: number) => {
      const sorted = order(list);
      sorted.forEach((n, i) => {
        const hasChildren = !!n.children?.length;
        const expanded = hasChildren && open.has(n);
        out.push({ node: n, level, pos: i + 1, size: sorted.length, hasChildren, expanded });
        if (expanded) walk(n.children!, level + 1);
      });
    };
    walk(this.value(), 0);
    return out;
  });

  protected readonly tabbable = computed(() => {
    const f = this.focusedNode();
    const rows = this.rows();
    return f && rows.some((r) => r.node === f) ? f : (rows[0]?.node ?? null);
  });

  private get(o: unknown, path: string): any {
    return path.split('.').reduce<any>((v, k) => (v == null || k === '__proto__' || k === 'constructor' || k === 'prototype' ? undefined : v[k]), o);
  }

  protected valueOf(n: TngTreeTableNode, c: TngTreeTableColumn): unknown {
    return this.get(n.data, c.field);
  }

  protected widthOf(c: TngTreeTableColumn): string | null {
    const w = this.widths()[c.field];
    return w ? `${w}px` : c.width || null;
  }

  protected canResize(c: TngTreeTableColumn): boolean {
    return this.resizableColumns() && c.resizable !== false;
  }

  private minOf(c: TngTreeTableColumn): number {
    return c.minWidth ?? this.minColumnWidth();
  }

  /** Fixes every column at its current width, so only the resized one changes. */
  private freeze(): void {
    if (this.frozen()) return;
    const w: Record<string, number> = {};
    this.el.nativeElement.querySelectorAll<HTMLElement>('thead th[data-field]').forEach((th) => (w[th.dataset['field']!] = Math.round(th.getBoundingClientRect().width)));
    this.widths.set(w);
    this.frozen.set(true);
  }

  /** The width a column has now: the frozen one, else (a column added after the freeze) the measured one. */
  private currentWidth(c: TngTreeTableColumn): number {
    const known = this.widths()[c.field];
    if (known !== undefined) return known;
    const th = Array.from(this.el.nativeElement.querySelectorAll<HTMLElement>('thead th[data-field]')).find((x) => x.dataset['field'] === c.field);
    return th ? Math.round(th.getBoundingClientRect().width) : 0;
  }

  private setWidth(c: TngTreeTableColumn, width: number): { width: number; previous: number } {
    const previous = this.currentWidth(c);
    const next = Number.isFinite(width) ? Math.max(this.minOf(c), Math.round(width)) : previous;
    this.widths.update((w) => ({ ...w, [c.field]: next }));
    return { width: next, previous };
  }

  protected startResize(e: PointerEvent, c: TngTreeTableColumn): void {
    if (e.button > 0) return;
    e.preventDefault();
    e.stopPropagation();
    this.freeze();
    const handle = e.currentTarget as HTMLElement;
    const dir = getComputedStyle(handle).direction === 'rtl' ? -1 : 1;
    const startX = e.clientX;
    const startW = this.currentWidth(c);
    handle.setPointerCapture?.(e.pointerId);
    this.resizing.set(true);
    const move = (ev: PointerEvent) => this.setWidth(c, startW + dir * (ev.clientX - startX));
    const end = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
      this.resizing.set(false);
      const width = this.widths()[c.field] ?? startW;
      if (width !== startW) this.columnResize.emit({ column: c, width, previousWidth: startW });
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  /** Sizes a column to its widest content. */
  autoFit(c: TngTreeTableColumn): void {
    if (!this.canResize(c)) return;
    this.freeze();
    const table = this.el.nativeElement.querySelector<HTMLElement>('table');
    const th = Array.from(this.el.nativeElement.querySelectorAll<HTMLElement>('thead th[data-field]')).find((x) => x.dataset['field'] === c.field);
    if (!table || !th) return;
    // let the table lay itself out on its content for a moment and read the natural width of this column
    table.classList.add('is-measuring');
    const natural = th.getBoundingClientRect().width;
    table.classList.remove('is-measuring');
    const r = this.setWidth(c, natural);
    this.columnResize.emit({ column: c, width: r.width, previousWidth: r.previous });
    this.announce(c, r.width);
  }

  protected onHeaderKey(e: KeyboardEvent, c: TngTreeTableColumn): void {
    if (!e.altKey || !this.canResize(c)) return;
    if (e.key === 'Home') {
      e.preventDefault();
      this.autoFit(c);
      return;
    }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    this.freeze();
    const rtl = getComputedStyle(this.el.nativeElement).direction === 'rtl';
    const step = this.resizeStep() * (e.shiftKey ? 5 : 1) * (e.key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1);
    const r = this.setWidth(c, this.currentWidth(c) + step);
    if (r.width !== r.previous) {
      this.columnResize.emit({ column: c, width: r.width, previousWidth: r.previous });
      this.announce(c, r.width);
    }
  }

  private announce(c: TngTreeTableColumn, width: number): void {
    this.announcement.set(tngText(this.i18n, 'tng.treeTable.resizeLabel', this.resizeLabel(), '{column} width {width} pixels', { column: c.header, width }));
  }

  protected ariaSort(c: TngTreeTableColumn): string {
    return this.sortField() === c.field ? (this.sortOrder() === 1 ? 'ascending' : 'descending') : 'none';
  }

  protected sortBy(c: TngTreeTableColumn): void {
    if (this.sortField() !== c.field) {
      this.sortField.set(c.field);
      this.sortOrder.set(1);
    } else if (this.sortOrder() === 1) this.sortOrder.set(-1);
    else this.sortField.set('');
  }

  protected canSelect(n: TngTreeTableNode): boolean {
    return !!this.selectionMode() && n.selectable !== false;
  }

  protected isSelected(n: TngTreeTableNode): boolean {
    const s = this.selection();
    return Array.isArray(s) ? s.includes(n) : s === n;
  }

  toggle(n: TngTreeTableNode, to?: boolean): void {
    const isOpen = this.open().has(n);
    const want = to ?? !isOpen;
    if (want === isOpen || !n.children?.length) return;
    this.open.update((s) => {
      const next = new Set(s);
      if (want) next.add(n);
      else next.delete(n);
      return next;
    });
    (want ? this.nodeExpand : this.nodeCollapse).emit(n);
  }

  protected select(n: TngTreeTableNode): void {
    if (!this.canSelect(n)) return;
    if (this.selectionMode() === 'multiple') {
      const cur = Array.isArray(this.selection()) ? (this.selection() as TngTreeTableNode[]) : [];
      if (cur.includes(n)) {
        this.selection.set(cur.filter((x) => x !== n));
        this.nodeUnselect.emit(n);
      } else {
        this.selection.set([...cur, n]);
        this.nodeSelect.emit(n);
      }
    } else if (this.selection() === n) {
      this.selection.set(null);
      this.nodeUnselect.emit(n);
    } else {
      this.selection.set(n);
      this.nodeSelect.emit(n);
    }
  }

  private focusRow(i: number): void {
    const r = this.rows()[i];
    if (!r) return;
    this.focusedNode.set(r.node);
    queueMicrotask(() => this.el.nativeElement.querySelector<HTMLElement>(`tr[data-tt="${i}"]`)?.focus());
  }

  protected onKey(e: KeyboardEvent, r: Row, i: number): void {
    if (e.target !== e.currentTarget) return; // keys typed in a custom cell (inputs, buttons) are theirs
    const rows = this.rows();
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); this.focusRow(Math.min(rows.length - 1, i + 1)); break;
      case 'ArrowUp': e.preventDefault(); this.focusRow(Math.max(0, i - 1)); break;
      case 'Home': e.preventDefault(); this.focusRow(0); break;
      case 'End': e.preventDefault(); this.focusRow(rows.length - 1); break;
      case 'ArrowRight':
        e.preventDefault();
        if (r.hasChildren && !r.expanded) this.toggle(r.node, true);
        else if (r.hasChildren) this.focusRow(i + 1);
        break;
      case 'ArrowLeft': {
        e.preventDefault();
        if (r.hasChildren && r.expanded) this.toggle(r.node, false);
        else for (let k = i - 1; k >= 0; k--) if (rows[k].level < r.level) { this.focusRow(k); break; }
        break;
      }
      case 'Enter':
      case ' ': e.preventDefault(); this.select(r.node); break;
    }
  }
}
