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
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TngIcon } from '../shell/icon';
import { TngTextPipe } from '../i18n/i18n';

export interface TngTreeNode<T = unknown> {
  label: string;
  /** Stable id, optional. Selection compares node objects, not keys. */
  key?: string;
  /** A `tng-icon` name. */
  icon?: string;
  data?: T;
  children?: TngTreeNode<T>[];
  /** Initially expanded. */
  expanded?: boolean;
  /** `false` keeps the node from being selected (it can still expand). */
  selectable?: boolean;
  disabled?: boolean;
}

export type TngTreeSelectionMode = 'single' | 'multiple' | 'checkbox';

interface Row {
  node: TngTreeNode;
  id: string;
  level: number;
  pos: number;
  size: number;
  hasChildren: boolean;
  expanded: boolean;
}

/**
 * A tree with expand and collapse, single, multiple or checkbox selection and keyboard navigation
 * (arrows, Home, End, Enter or Space, `*` expands siblings).
 * Supply `<ng-template #node let-node>` to render a node's content yourself.
 *
 * @example
 * ```html
 * <tng-tree #tree [value]="nodes" selectionMode="single" [(selection)]="selected" ariaLabel="Project files" />
 * ```
 */
@Component({
  selector: 'tng-tree',
  imports: [NgTemplateOutlet, TngIcon, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './tree.scss',
  host: { class: 'tng-tree-host' },
  template: `
    <div
      class="tng-tree"
      role="tree"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-multiselectable]="selectionMode() === 'multiple' || selectionMode() === 'checkbox' ? 'true' : null"
    >
      @for (r of rows(); track r.id) {
        <div
          class="tng-tree__row"
          role="treeitem"
          [class.tng-tree__row--selected]="selectionMode() !== 'checkbox' && isSelected(r.node)"
          [class.tng-disabled]="r.node.disabled"
          [attr.data-tng-id]="r.id"
          [attr.aria-level]="r.level + 1"
          [attr.aria-setsize]="r.size"
          [attr.aria-posinset]="r.pos"
          [attr.aria-expanded]="r.hasChildren ? r.expanded : null"
          [attr.aria-selected]="selectionMode() && selectionMode() !== 'checkbox' ? isSelected(r.node) : null"
          [attr.aria-checked]="selectionMode() === 'checkbox' ? (isPartial(r.node) ? 'mixed' : isSelected(r.node)) : null"
          [attr.aria-disabled]="r.node.disabled || null"
          [tabindex]="r.node === tabbable() ? 0 : -1"
          [style.padding-left.rem]="0.35 + r.level * 1.4"
          (click)="onRowClick($event, r)"
          (keydown)="onKey($event, r)"
          (focus)="focusedNode.set(r.node)"
        >
          @if (r.hasChildren) {
            <span class="tng-tree__toggle" aria-hidden="true" (click)="toggle(r.node); $event.stopPropagation()">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" [class.tng-tree__chevron--open]="r.expanded"><path d="M9 6l6 6-6 6" /></svg>
            </span>
          } @else {
            <span class="tng-tree__toggle" aria-hidden="true"></span>
          }
          @if (selectionMode() === 'checkbox') {
            <span
              class="tng-tree__check"
              [class.tng-tree__check--on]="isSelected(r.node)"
              [class.tng-tree__check--mixed]="isPartial(r.node)"
              aria-hidden="true"
            >
              @if (isSelected(r.node)) {
                <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
              } @else if (isPartial(r.node)) {
                <svg viewBox="0 0 16 16"><path d="M4 8h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
              }
            </span>
          }
          @if (nodeTemplate(); as tpl) {
            <ng-container *ngTemplateOutlet="tpl; context: { $implicit: r.node, level: r.level }" />
          } @else {
            @if (r.node.icon) {
              <tng-icon class="tng-tree__icon" [name]="r.node.icon" />
            }
            <span class="tng-tree__label">{{ r.node.label }}</span>
          }
        </div>
      } @empty {
        <div class="tng-tree__empty">{{ emptyMessage() | tngText: 'tng.tree.emptyMessage' : 'No items' }}</div>
      }
    </div>
  `,
})
export class TngTree {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The tree nodes to display. */
  readonly value = input<TngTreeNode[]>([]);
  /** Selection behaviour: single, multiple, checkbox or null for none (default). */
  readonly selectionMode = input<TngTreeSelectionMode | null>(null);
  /** The selected node (single), or the selected nodes (multiple and checkbox). */
  readonly selection = model<TngTreeNode | TngTreeNode[] | null>(null);
  /** Accessible name of the tree. */
  readonly ariaLabel = input<string>();
  /** Text shown when there is nothing to display. */
  readonly emptyMessage = input('No items');

  /** Emits the node when the user expands it. */
  readonly nodeExpand = output<TngTreeNode>();
  /** Emits the node when the user collapses it. */
  readonly nodeCollapse = output<TngTreeNode>();
  /** Emits the node when it becomes selected. */
  readonly nodeSelect = output<TngTreeNode>();
  /** Emits the node when it is deselected. */
  readonly nodeUnselect = output<TngTreeNode>();

  /** Template for each node's label. Context: `$implicit` is the node, `level` its depth. */
  readonly nodeTemplate = contentChild<TemplateRef<unknown>>('node');

  protected readonly focusedNode = linkedSignal<TngTreeNode[], TngTreeNode | null>({
    source: this.value,
    computation: () => null,
  });
  private readonly expandedSet = linkedSignal(() => {
    const set = new Set<TngTreeNode>();
    const seen = new Set<TngTreeNode>(); // guards against cyclic input
    const walk = (list: TngTreeNode[]) =>
      list.forEach((n) => {
        if (seen.has(n)) return;
        seen.add(n);
        if (n.expanded && n.children?.length) set.add(n);
        if (n.children) walk(n.children);
      });
    walk(this.value() ?? []);
    return set;
  });

  private readonly ids = new WeakMap<TngTreeNode, string>();
  private counter = 0;
  private idOf(n: TngTreeNode): string {
    let id = this.ids.get(n);
    if (!id) this.ids.set(n, (id = `n${++this.counter}`));
    return id;
  }

  private readonly parents = computed(() => {
    const map = new Map<TngTreeNode, TngTreeNode | null>();
    const walk = (list: TngTreeNode[], parent: TngTreeNode | null) =>
      list.forEach((n) => {
        if (map.has(n)) return; // cyclic or shared node: keep the first parent
        map.set(n, parent);
        if (n.children) walk(n.children, n);
      });
    walk(this.value() ?? [], null);
    return map;
  });

  protected readonly rows = computed<Row[]>(() => {
    const out: Row[] = [];
    const exp = this.expandedSet();
    const seen = new Set<TngTreeNode>(); // a node shown twice (or a cycle) is skipped the second time
    const walk = (list: TngTreeNode[], level: number) =>
      list.forEach((node, i) => {
        if (seen.has(node)) return;
        seen.add(node);
        const hasChildren = !!node.children?.length;
        const expanded = hasChildren && exp.has(node);
        out.push({ node, id: this.idOf(node), level, pos: i + 1, size: list.length, hasChildren, expanded });
        if (expanded) walk(node.children!, level + 1);
      });
    walk(this.value() ?? [], 0);
    return out;
  });

  protected readonly tabbable = computed(() => {
    const f = this.focusedNode();
    const rows = this.rows();
    return (f && rows.some((r) => r.node === f) ? f : rows[0]?.node) ?? null;
  });

  private readonly selectedSet = computed(() => {
    const s = this.selection();
    return new Set<TngTreeNode>(Array.isArray(s) ? s : s ? [s] : []);
  });

  protected isSelected(n: TngTreeNode): boolean {
    return this.selectedSet().has(n);
  }

  protected isPartial(n: TngTreeNode): boolean {
    if (this.selectionMode() !== 'checkbox' || this.selectedSet().has(n)) return false;
    const set = this.selectedSet();
    const seen = new Set<TngTreeNode>();
    const any = (list: TngTreeNode[]): boolean =>
      list.some((c) => {
        if (seen.has(c)) return false;
        seen.add(c);
        return set.has(c) || (c.children ? any(c.children) : false);
      });
    return !!n.children && any(n.children);
  }

  // ---- expansion ----

  expand(n: TngTreeNode): void {
    if (!n.children?.length || this.expandedSet().has(n)) return;
    this.expandedSet.update((s) => new Set(s).add(n));
    this.nodeExpand.emit(n);
  }

  collapse(n: TngTreeNode): void {
    if (!this.expandedSet().has(n)) return;
    this.expandedSet.update((s) => {
      const c = new Set(s);
      c.delete(n);
      return c;
    });
    this.nodeCollapse.emit(n);
  }

  toggle(n: TngTreeNode): void {
    if (this.expandedSet().has(n)) this.collapse(n);
    else this.expand(n);
  }

  expandAll(): void {
    const set = new Set<TngTreeNode>();
    const walk = (list: TngTreeNode[]) =>
      list.forEach((n) => {
        if (set.has(n)) return;
        if (n.children?.length) set.add(n);
        if (n.children) walk(n.children);
      });
    walk(this.value() ?? []);
    this.expandedSet.set(set);
  }

  collapseAll(): void {
    this.expandedSet.set(new Set());
  }

  // ---- selection ----

  private select(n: TngTreeNode): void {
    const mode = this.selectionMode();
    if (!mode || n.selectable === false || n.disabled) return;
    if (mode === 'single') {
      if (this.selectedSet().has(n)) return;
      this.selection.set(n);
      this.nodeSelect.emit(n);
    } else if (mode === 'multiple') {
      const on = !this.selectedSet().has(n);
      const cur = [...this.selectedSet()];
      this.selection.set(on ? [...cur, n] : cur.filter((x) => x !== n));
      (on ? this.nodeSelect : this.nodeUnselect).emit(n);
    } else {
      const on = !(this.selectedSet().has(n));
      const set = new Set(this.selectedSet());
      const done = new Set<TngTreeNode>();
      const apply = (x: TngTreeNode) => {
        if (done.has(x)) return;
        done.add(x);
        if (x.disabled || x.selectable === false) return;
        if (on) set.add(x);
        else set.delete(x);
        x.children?.forEach(apply);
      };
      apply(n);
      const parents = this.parents();
      const climbed = new Set<TngTreeNode>();
      for (let p = parents.get(n) ?? null; p && !climbed.has(p); p = parents.get(p) ?? null) {
        climbed.add(p);
        const all = p.children!.every((c) => c.selectable === false || c.disabled || set.has(c));
        if (all) set.add(p);
        else set.delete(p);
      }
      this.selection.set([...set]);
      (on ? this.nodeSelect : this.nodeUnselect).emit(n);
    }
  }

  // ---- interaction ----

  protected onRowClick(e: MouseEvent, r: Row): void {
    if (r.node.disabled) return;
    this.focusedNode.set(r.node);
    if (this.selectionMode()) this.select(r.node);
    else if (r.hasChildren) this.toggle(r.node);
    e.stopPropagation();
  }

  private focusRow(n: TngTreeNode | undefined): void {
    if (!n) return;
    this.focusedNode.set(n);
    this.el.nativeElement.querySelector<HTMLElement>(`[data-tng-id="${this.idOf(n)}"]`)?.focus();
  }

  protected onKey(e: KeyboardEvent, r: Row): void {
    if (e.target !== e.currentTarget) return;
    const rows = this.rows();
    const i = rows.findIndex((x) => x.node === r.node);
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        return this.focusRow(rows[i + 1]?.node);
      case 'ArrowUp':
        e.preventDefault();
        return this.focusRow(rows[i - 1]?.node);
      case 'Home':
        e.preventDefault();
        return this.focusRow(rows[0]?.node);
      case 'End':
        e.preventDefault();
        return this.focusRow(rows[rows.length - 1]?.node);
      case 'ArrowRight':
        e.preventDefault();
        if (r.hasChildren && !r.expanded) this.expand(r.node);
        else if (r.hasChildren) this.focusRow(rows[i + 1]?.node);
        return;
      case 'ArrowLeft':
        e.preventDefault();
        if (r.hasChildren && r.expanded) this.collapse(r.node);
        else this.focusRow(this.parents().get(r.node) ?? undefined);
        return;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (r.node.disabled) return;
        if (this.selectionMode()) this.select(r.node);
        else if (r.hasChildren) this.toggle(r.node);
        return;
      case '*': {
        e.preventDefault();
        const parent = this.parents().get(r.node);
        (parent ? parent.children! : (this.value() ?? [])).forEach((n) => this.expand(n));
        return;
      }
    }
  }
}
