import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';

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
 */
@Component({
  selector: 'tng-tree-table',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-treetable' },
  template: `
    <div class="tng-treetable__scroller">
      <table class="tng-treetable__table" role="treegrid" [attr.aria-label]="ariaLabel() || null" [attr.aria-multiselectable]="selectionMode() === 'multiple' ? 'true' : null">
        <thead>
          <tr>
            @for (c of columns(); track c.field) {
              <th
                scope="col"
                [style.width]="c.width || null"
                [style.text-align]="c.align || null"
                [attr.aria-sort]="c.sortable ? ariaSort(c) : null"
                [class.is-sortable]="c.sortable"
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
                        <button type="button" class="tng-treetable__toggle" tabindex="-1" [attr.aria-label]="(r.expanded ? collapseLabel() : expandLabel())" (click)="toggle(r.node); $event.stopPropagation()">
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
            <tr><td class="tng-treetable__empty" [attr.colspan]="columns().length">{{ emptyMessage() }}</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .tng-treetable { display: block; border: 1px solid var(--tng-border); border-radius: calc(var(--tng-radius) * 1.5); background: var(--tng-surface); color: var(--tng-text); font-family: var(--tng-font); overflow: hidden; }
    .tng-treetable__scroller { overflow: auto; }
    .tng-treetable__table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 0.9rem; }
    .tng-treetable__table th, .tng-treetable__table td { padding: 0.65rem 0.85rem; border-bottom: 1px solid var(--tng-border); text-align: left; vertical-align: middle; }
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
    .tng-treetable__empty { padding: 2rem; text-align: center; color: var(--tng-text-muted); }
    @media (prefers-reduced-motion: reduce) { .tng-treetable__row, .tng-treetable__toggle svg { transition: none; } }
  `,
})
export class TngTreeTable {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly value = input<TngTreeTableNode[]>([]);
  readonly columns = input<TngTreeTableColumn[]>([]);
  readonly selectionMode = input<'single' | 'multiple' | null>(null);
  readonly selection = model<TngTreeTableNode | TngTreeTableNode[] | null>(null);
  readonly ariaLabel = input('');
  readonly emptyMessage = input('No records');
  readonly expandLabel = input('Expand');
  readonly collapseLabel = input('Collapse');

  readonly nodeExpand = output<TngTreeTableNode>();
  readonly nodeCollapse = output<TngTreeTableNode>();
  readonly nodeSelect = output<TngTreeTableNode>();
  readonly nodeUnselect = output<TngTreeTableNode>();

  readonly cellTpl = contentChild<TemplateRef<unknown>>('cell');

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
    return path.split('.').reduce<any>((v, k) => (v == null ? v : v[k]), o);
  }

  protected valueOf(n: TngTreeTableNode, c: TngTreeTableColumn): unknown {
    return this.get(n.data, c.field);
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
