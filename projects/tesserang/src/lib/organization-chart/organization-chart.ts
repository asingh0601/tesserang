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
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';

export interface TngOrgNode<T = unknown> {
  label: string;
  /** Second line, such as a job title. */
  subtitle?: string;
  data?: T;
  children?: TngOrgNode<T>[];
  /** `false` starts the node collapsed. */
  expanded?: boolean;
  selectable?: boolean;
  /** Extra class on the node box. */
  styleClass?: string;
}

interface Info {
  id: string;
  parent: TngOrgNode | null;
  prev: TngOrgNode | null;
  next: TngOrgNode | null;
}

/**
 * A top-down organisation chart with connector lines. Nodes can be selected (single or multiple) and
 * collapsed. Keyboard: arrows move (Up to the parent, Down to the first child, Left and Right between
 * siblings), Enter or Space selects, `+` / `-` expand and collapse. Use `<ng-template #node let-node>`
 * to draw the node box yourself.
 */
@Component({
  selector: 'tng-organization-chart',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-org' },
  template: `
    <ul class="tng-org__tree" role="tree" [attr.aria-label]="ariaLabel() || null" [attr.aria-multiselectable]="selectionMode() === 'multiple' ? 'true' : null">
      @for (root of value(); track $index) {
        <ng-container *ngTemplateOutlet="branch; context: { $implicit: root, level: 1 }" />
      }
    </ul>

    <ng-template #branch let-node let-level="level">
      <li
        class="tng-org__item"
        role="treeitem"
        [attr.aria-level]="level"
        [attr.aria-expanded]="hasChildren(node) ? isOpen(node) : null"
        [attr.aria-selected]="selectionMode() ? isSelected(node) : null"
      >
        <div class="tng-org__cell">
          <div
            class="tng-org__node"
            [class]="'tng-org__node ' + (node.styleClass ?? '')"
            [class.is-selectable]="canSelect(node)"
            [class.is-selected]="isSelected(node)"
            [attr.data-org]="info(node)?.id"
            [tabindex]="node === tabbable() ? 0 : -1"
            (click)="select(node)"
            (focus)="focusedNode.set(node)"
            (keydown)="onKey($event, node)"
          >
            @if (nodeTpl(); as t) {
              <ng-container *ngTemplateOutlet="t; context: { $implicit: node }" />
            } @else {
              <span class="tng-org__label">{{ node.label }}</span>
              @if (node.subtitle) {
                <span class="tng-org__sub">{{ node.subtitle }}</span>
              }
            }
          </div>
          @if (collapsible() && hasChildren(node)) {
            <button type="button" class="tng-org__toggle" tabindex="-1" [attr.aria-label]="(isOpen(node) ? collapseLabel() : expandLabel()) + ' ' + node.label" (click)="toggle(node); $event.stopPropagation()">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                @if (isOpen(node)) { <path d="M6 15l6-6 6 6" /> } @else { <path d="M6 9l6 6 6-6" /> }
              </svg>
            </button>
          }
        </div>
        @if (hasChildren(node) && isOpen(node)) {
          <ul class="tng-org__children" role="group">
            @for (c of node.children; track $index) {
              <ng-container *ngTemplateOutlet="branch; context: { $implicit: c, level: level + 1 }" />
            }
          </ul>
        }
      </li>
    </ng-template>
  `,
  styles: `
    .tng-org { display: block; overflow: auto; padding: 0.5rem; color: var(--tng-text); font-family: var(--tng-font); font-size: 0.875rem; }
    .tng-org__tree, .tng-org__children { display: flex; justify-content: center; margin: 0; padding: 0; list-style: none; width: max-content; min-width: 100%; }
    .tng-org__children { width: auto; min-width: 0; padding-top: 1.6rem; position: relative; }
    .tng-org__item { position: relative; display: flex; flex-direction: column; align-items: center; padding: 1.6rem 0.5rem 0; }
    .tng-org__tree > .tng-org__item { padding-top: 0; }
    /* Connectors: the rail across the siblings, a stem into each child, and a stem down from the parent. */
    .tng-org__children > .tng-org__item::before, .tng-org__children > .tng-org__item::after {
      content: ''; position: absolute; top: 0; width: 50%; height: 1.6rem; border-top: 2px solid var(--tng-border-strong);
    }
    .tng-org__children > .tng-org__item::before { right: 50%; }
    .tng-org__children > .tng-org__item::after { left: 50%; border-left: 2px solid var(--tng-border-strong); }
    .tng-org__children > .tng-org__item:first-child::before, .tng-org__children > .tng-org__item:last-child::after { border: 0; }
    .tng-org__children > .tng-org__item:last-child::before { border-right: 2px solid var(--tng-border-strong); border-top-right-radius: 8px; }
    .tng-org__children > .tng-org__item:first-child::after { border-top-left-radius: 8px; }
    .tng-org__children > .tng-org__item:only-child { padding-top: 0; }
    .tng-org__children > .tng-org__item:only-child::before, .tng-org__children > .tng-org__item:only-child::after { border: 0; }
    .tng-org__children::before { content: ''; position: absolute; top: 0; left: 50%; height: 1.6rem; border-left: 2px solid var(--tng-border-strong); }
    .tng-org__cell { position: relative; display: flex; flex-direction: column; align-items: center; }
    .tng-org__node {
      display: flex; flex-direction: column; align-items: center; gap: 0.1rem; min-width: 8rem; max-width: 14rem; padding: 0.6rem 0.9rem; text-align: center;
      border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
      transition: border-color var(--tng-transition), background var(--tng-transition);
    }
    .tng-org__node.is-selectable { cursor: pointer; }
    .tng-org__node.is-selectable:hover { border-color: var(--tng-border-strong); }
    .tng-org__node.is-selected { border-color: var(--tng-primary); background: color-mix(in srgb, var(--tng-primary) 12%, var(--tng-surface)); }
    .tng-org__node:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; box-shadow: 0 0 0 4px var(--tng-focus-ring); }
    .tng-org__label { font-weight: 700; }
    .tng-org__sub { color: var(--tng-text-muted); font-size: 0.78rem; }
    .tng-org__toggle {
      position: absolute; bottom: -0.65rem; z-index: 1; display: inline-flex; align-items: center; justify-content: center; width: 1.3rem; height: 1.3rem; padding: 0;
      border: 1px solid var(--tng-border-strong); border-radius: 50%; background: var(--tng-surface); color: var(--tng-text); cursor: pointer;
    }
    .tng-org__toggle:hover { background: var(--tng-surface-raised); }
    @media (prefers-reduced-motion: reduce) { .tng-org__node { transition: none; } }
  `,
})
export class TngOrganizationChart {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly value = input<TngOrgNode[]>([]);
  readonly selectionMode = input<'single' | 'multiple' | null>(null);
  /** The selected node (single) or nodes (multiple). */
  readonly selection = model<TngOrgNode | TngOrgNode[] | null>(null);
  readonly collapsible = input(true);
  readonly ariaLabel = input('');
  readonly expandLabel = input('Expand');
  readonly collapseLabel = input('Collapse');

  readonly nodeSelect = output<TngOrgNode>();
  readonly nodeUnselect = output<TngOrgNode>();
  readonly nodeExpand = output<TngOrgNode>();
  readonly nodeCollapse = output<TngOrgNode>();

  readonly nodeTpl = contentChild<TemplateRef<unknown>>('node');

  /** Nodes the user (or `expanded: false`) has collapsed. */
  protected readonly closed = linkedSignal<TngOrgNode[], Set<TngOrgNode>>({
    source: this.value,
    computation: (roots) => {
      const s = new Set<TngOrgNode>();
      const walk = (n: TngOrgNode) => {
        if (n.expanded === false) s.add(n);
        n.children?.forEach(walk);
      };
      roots.forEach(walk);
      return s;
    },
  });

  protected readonly focusedNode = linkedSignal<TngOrgNode[], TngOrgNode | null>({ source: this.value, computation: () => null });
  protected readonly tabbable = computed(() => this.focusedNode() ?? this.value()[0] ?? null);

  private readonly infos = computed(() => {
    const m = new Map<TngOrgNode, Info>();
    const walk = (list: TngOrgNode[], parent: TngOrgNode | null, prefix: string) =>
      list.forEach((n, i) => {
        m.set(n, { id: `${prefix}${i}`, parent, prev: list[i - 1] ?? null, next: list[i + 1] ?? null });
        if (n.children) walk(n.children, n, `${prefix}${i}-`);
      });
    walk(this.value(), null, '');
    return m;
  });

  protected info(n: TngOrgNode): Info | undefined {
    return this.infos().get(n);
  }

  protected hasChildren(n: TngOrgNode): boolean {
    return !!n.children?.length;
  }

  protected isOpen(n: TngOrgNode): boolean {
    return !this.closed().has(n);
  }

  protected canSelect(n: TngOrgNode): boolean {
    return !!this.selectionMode() && n.selectable !== false;
  }

  protected isSelected(n: TngOrgNode): boolean {
    const s = this.selection();
    return Array.isArray(s) ? s.includes(n) : s === n;
  }

  protected toggle(n: TngOrgNode, open = !this.isOpen(n)): void {
    if (open === this.isOpen(n) || !this.hasChildren(n)) return;
    this.closed.update((c) => {
      const next = new Set(c);
      if (open) next.delete(n);
      else next.add(n);
      return next;
    });
    (open ? this.nodeExpand : this.nodeCollapse).emit(n);
  }

  protected select(n: TngOrgNode): void {
    if (!this.canSelect(n)) return;
    if (this.selectionMode() === 'multiple') {
      const cur = Array.isArray(this.selection()) ? (this.selection() as TngOrgNode[]) : [];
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

  private focusNode(n: TngOrgNode | null): void {
    const id = n ? this.info(n)?.id : null;
    if (!n || id === undefined) return;
    this.focusedNode.set(n);
    queueMicrotask(() => this.el.nativeElement.querySelector<HTMLElement>(`[data-org="${id}"]`)?.focus());
  }

  protected onKey(e: KeyboardEvent, n: TngOrgNode): void {
    const i = this.info(n);
    if (!i) return;
    switch (e.key) {
      case 'Enter':
      case ' ': e.preventDefault(); this.select(n); break;
      case 'ArrowUp': e.preventDefault(); this.focusNode(i.parent); break;
      case 'ArrowDown': e.preventDefault(); if (this.hasChildren(n) && this.isOpen(n)) this.focusNode(n.children![0]); break;
      case 'ArrowLeft': e.preventDefault(); this.focusNode(i.prev); break;
      case 'ArrowRight': e.preventDefault(); this.focusNode(i.next); break;
      case '+': case '=': if (this.collapsible()) this.toggle(n, true); break;
      case '-': if (this.collapsible()) this.toggle(n, false); break;
    }
  }
}
