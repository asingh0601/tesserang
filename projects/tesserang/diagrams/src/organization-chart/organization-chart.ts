import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, TngTextPipe, tngText } from 'tesserang';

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
  /** Stable id used by `collapsedIds`. Without it the position in the tree (`0-1-2`) is the id. */
  id?: string;
}

/** Keyboard model of the chart: `chart` follows the picture, `tree` follows the standard tree widget keys. */
export type TngOrgKeyNav = 'chart' | 'tree';
/** When the mouse wheel zooms a zoomable chart: only with Ctrl (or a trackpad pinch), always, or never. */
export type TngOrgWheelZoom = 'ctrl' | 'always' | 'off';
/** Options of `exportImage`. */
export interface TngOrgExportOptions {
  /** Pixel ratio of a PNG (default 2). */
  scale?: number;
  /** Background colour of the image. Defaults to the page background. */
  background?: string;
}

interface Info {
  id: string;
  key: string;
  parent: TngOrgNode | null;
  prev: TngOrgNode | null;
  next: TngOrgNode | null;
  pos: number;
  size: number;
  level: number;
}

function buildInfos(roots: TngOrgNode[]): Map<TngOrgNode, Info> {
  const m = new Map<TngOrgNode, Info>();
  const walk = (list: TngOrgNode[], parent: TngOrgNode | null, prefix: string, level: number) =>
    list.forEach((n, i) => {
      const id = `${prefix}${i}`;
      m.set(n, { id, key: n.id ?? id, parent, prev: list[i - 1] ?? null, next: list[i + 1] ?? null, pos: i + 1, size: list.length, level });
      if (n.children) walk(n.children, n, `${id}-`, level + 1);
    });
  walk(roots, null, '', 1);
  return m;
}

let nextUid = 0;

/**
 * A top-down organisation chart with connector lines. Nodes can be selected (single or multiple) and
 * collapsed. The focusable element of every node is the `treeitem` itself (role, level, set size, position,
 * expanded and selected state), with a roving tab stop. Keyboard (`keyNav="chart"`, the default): Up goes to
 * the parent, Down to the first child (a collapsed node is expanded first), Left and Right move between
 * siblings; `keyNav="tree"` uses the standard tree keys instead (Up and Down through the visible nodes,
 * Right expands or enters, Left collapses or leaves). In both: Home and End, `*` expands the siblings,
 * Enter or Space selects, `+` and `-` expand and collapse (zoom when `zoomable`). Use
 * `<ng-template #node let-node>` to draw the node box yourself.
 *
 * @example
 * ```html
 * <tng-organization-chart [value]="org" selectionMode="single" [(selection)]="picked"
 *   showToolbar searchable keyNav="tree" ariaLabel="Company structure" />
 * ```
 */
@Component({
  selector: 'tng-organization-chart',
  imports: [NgTemplateOutlet, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-org',
    '[class.tng-org--list]': 'listLayout()',
    '[class.tng-org--zoomable]': 'zoomable()',
    '[class.is-panning]': 'panning()',
  },
  template: `
    @if (showToolbar() || searchable()) {
      <div class="tng-org__bar" role="toolbar" [attr.aria-label]="toolbarLabel() | tngText: 'tng.organizationChart.toolbarLabel' : 'Chart tools'">
        @if (searchable()) {
          <input
            #search
            type="search"
            class="tng-org__search"
            autocomplete="off"
            [placeholder]="searchPlaceholder() | tngText: 'tng.organizationChart.searchPlaceholder' : 'Search people'"
            [attr.aria-label]="searchLabel() | tngText: 'tng.organizationChart.searchLabel' : 'Search the chart'"
            [value]="term()"
            (input)="onSearch($any($event.target).value)"
            (keydown)="onSearchKey($event)"
          />
          @if (term()) {
            <span class="tng-org__matches" aria-hidden="true">{{ matchText() }}</span>
          }
        }
        @if (showToolbar()) {
          @if (collapsible()) {
            <button type="button" class="tng-org__btn" (click)="expandAll()">{{ expandAllLabel() | tngText: 'tng.organizationChart.expandAllLabel' : 'Expand all' }}</button>
            <button type="button" class="tng-org__btn" (click)="collapseAll()">{{ collapseAllLabel() | tngText: 'tng.organizationChart.collapseAllLabel' : 'Collapse all' }}</button>
          }
          @if (zoomable()) {
            <button type="button" class="tng-org__btn tng-org__btn--icon" [attr.aria-label]="zoomOutLabel() | tngText: 'tng.organizationChart.zoomOutLabel' : 'Zoom out'" [title]="zoomOutLabel() | tngText: 'tng.organizationChart.zoomOutLabel' : 'Zoom out'" (click)="zoomOut()">&minus;</button>
            <button type="button" class="tng-org__btn tng-org__zoomval" [attr.aria-label]="zoomResetLabel() | tngText: 'tng.organizationChart.zoomResetLabel' : 'Reset zoom to 100%'" [title]="zoomResetLabel() | tngText: 'tng.organizationChart.zoomResetLabel' : 'Reset zoom to 100%'" (click)="resetZoom()">{{ zoomPercent() }}%</button>
            <button type="button" class="tng-org__btn tng-org__btn--icon" [attr.aria-label]="zoomInLabel() | tngText: 'tng.organizationChart.zoomInLabel' : 'Zoom in'" [title]="zoomInLabel() | tngText: 'tng.organizationChart.zoomInLabel' : 'Zoom in'" (click)="zoomIn()">+</button>
            <button type="button" class="tng-org__btn" (click)="fit()">{{ fitLabel() | tngText: 'tng.organizationChart.fitLabel' : 'Fit width' }}</button>
          }
        }
      </div>
    }
    <span class="tng-org__sr" role="status" aria-live="polite">{{ announcement() }}</span>

    <div #viewport class="tng-org__viewport">
      <div class="tng-org__scroll">
        <div #canvas class="tng-org__canvas" [style.zoom]="scale() === 1 ? null : scale()">
          <ul class="tng-org__tree" role="tree" [attr.aria-label]="ariaLabel() || null" [attr.aria-multiselectable]="selectionMode() === 'multiple' ? 'true' : null">
            @for (root of value(); track $index) {
              <ng-container *ngTemplateOutlet="branch; context: { $implicit: root }" />
            }
          </ul>
        </div>
      </div>
    </div>

    <ng-template #branch let-node>
      @let i = info(node)!;
      <li
        class="tng-org__item"
        role="treeitem"
        [attr.data-org]="i.id"
        [tabindex]="node === tabbable() ? 0 : -1"
        [attr.aria-level]="i.level"
        [attr.aria-setsize]="i.size"
        [attr.aria-posinset]="i.pos"
        [attr.aria-expanded]="hasChildren(node) ? isOpen(node) : null"
        [attr.aria-selected]="selectionMode() ? isSelected(node) : null"
        [attr.aria-labelledby]="uid + '-n' + i.id"
        [attr.aria-describedby]="showBadge(node) ? uid + '-b' + i.id : null"
        (focus)="focusedNode.set(node)"
        (keydown)="onKey($event, node)"
      >
        <div class="tng-org__cell">
          <div
            class="tng-org__node"
            [id]="uid + '-n' + i.id"
            [class]="'tng-org__node ' + (node.styleClass ?? '')"
            [class.is-selectable]="canSelect(node)"
            [class.is-selected]="isSelected(node)"
            [class.is-match]="isMatch(node)"
            [class.is-current]="node === currentMatch()"
            (click)="select(node)"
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
          @if (showBadge(node)) {
            <span class="tng-org__count" [id]="uid + '-b' + i.id">
              <span aria-hidden="true">+{{ hiddenCount(node) }}</span>
              <span class="tng-org__sr">{{ hiddenText(node) }}</span>
            </span>
          }
          @if (collapsible() && hasChildren(node)) {
            <button type="button" class="tng-org__toggle" tabindex="-1" [attr.aria-label]="(isOpen(node) ? collapseText() : expandText()) + ' ' + node.label" (click)="toggle(node); $event.stopPropagation()">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                @if (isOpen(node)) { <path d="M6 15l6-6 6 6" /> } @else { <path d="M6 9l6 6 6-6" /> }
              </svg>
            </button>
          }
        </div>
        @if (hasChildren(node) && isOpen(node)) {
          <ul class="tng-org__children" role="group">
            @for (c of node.children; track $index) {
              <ng-container *ngTemplateOutlet="branch; context: { $implicit: c }" />
            }
          </ul>
        }
      </li>
    </ng-template>
  `,
  styles: `
    .tng-org { display: flex; flex-direction: column; overflow: hidden; width: 100%; min-width: 0; box-sizing: border-box; color: var(--tng-text); font-family: var(--tng-font); font-size: 0.875rem; }
    .tng-org__viewport { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0.5rem; }
    .tng-org__scroll { display: flex; justify-content: center; width: max-content; min-width: 100%; }
    .tng-org__canvas { flex: none; }
    .tng-org__tree, .tng-org__children { display: flex; justify-content: center; margin: 0; padding: 0; list-style: none; width: max-content; }
    .tng-org__children { width: auto; padding-top: 1.6rem; position: relative; }
    .tng-org__item { position: relative; display: flex; flex-direction: column; align-items: center; padding: 1.6rem 0.5rem 0; outline: none; }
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
    .tng-org__item:focus-visible > .tng-org__cell > .tng-org__node { outline: 2px solid var(--tng-primary); outline-offset: 2px; box-shadow: 0 0 0 4px var(--tng-focus-ring); }
    .tng-org__node.is-match { border-color: var(--tng-warning); background: color-mix(in srgb, var(--tng-warning) 18%, var(--tng-surface)); }
    .tng-org__node.is-match.is-selected { border-color: var(--tng-primary); }
    .tng-org__node.is-current { box-shadow: 0 0 0 3px color-mix(in srgb, var(--tng-warning) 55%, transparent); }
    .tng-org__label { font-weight: 700; }
    .tng-org__sub { color: var(--tng-text-muted); font-size: 0.78rem; }
    .tng-org__toggle {
      position: absolute; bottom: -0.65rem; z-index: 1; display: inline-flex; align-items: center; justify-content: center; width: 1.3rem; height: 1.3rem; padding: 0;
      border: 1px solid var(--tng-border-strong); border-radius: 50%; background: var(--tng-surface); color: var(--tng-text); cursor: pointer;
    }
    .tng-org__toggle:hover { background: var(--tng-surface-raised); }
    .tng-org__count {
      position: absolute; top: -0.55rem; right: -0.55rem; z-index: 1; min-width: 1.3rem; padding: 0 0.35rem; border-radius: 999px; line-height: 1.3rem; text-align: center;
      font-size: 0.72rem; font-weight: 700; background: var(--tng-primary); color: var(--tng-primary-contrast, #fff); pointer-events: none;
    }
    .tng-org__sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
    .tng-org__bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; padding: 0.5rem 0.5rem 0; }
    .tng-org__search {
      flex: 1 1 10rem; max-width: 16rem; min-width: 0; padding: 0.35rem 0.6rem; font: inherit; color: var(--tng-text);
      border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius); background: var(--tng-surface);
    }
    .tng-org__search:focus-visible, .tng-org__btn:focus-visible, .tng-org__toggle:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    .tng-org__matches { color: var(--tng-text-muted); font-size: 0.8rem; }
    .tng-org__btn {
      padding: 0.3rem 0.65rem; font: inherit; color: var(--tng-text); cursor: pointer; line-height: 1.2;
      border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius); background: var(--tng-surface);
    }
    .tng-org__btn:hover { background: var(--tng-surface-raised); }
    .tng-org__btn--icon { min-width: 2rem; font-weight: 700; }
    .tng-org__zoomval { min-width: 3.4rem; font-variant-numeric: tabular-nums; }
    .tng-org--zoomable .tng-org__viewport { touch-action: pan-x pan-y; cursor: grab; }
    .tng-org--zoomable.is-panning .tng-org__viewport { cursor: grabbing; user-select: none; }
    .tng-org--zoomable .tng-org__node.is-selectable { cursor: pointer; }

    /* Vertical list layout (see layoutBelow): an indented outline instead of a wide chart. */
    .tng-org--list .tng-org__scroll { display: block; width: auto; min-width: 0; }
    .tng-org--list .tng-org__tree, .tng-org--list .tng-org__children { display: block; width: auto; min-width: 0; }
    .tng-org--list .tng-org__children { margin-left: 0.7rem; padding: 0 0 0 1.4rem; border-left: 2px solid var(--tng-border-strong); }
    .tng-org--list .tng-org__children::before { display: none; }
    .tng-org--list .tng-org__item, .tng-org--list .tng-org__children > .tng-org__item, .tng-org--list .tng-org__children > .tng-org__item:only-child {
      display: block; padding: 0.5rem 0 0;
    }
    .tng-org--list .tng-org__tree > .tng-org__item { padding-top: 0; }
    .tng-org--list .tng-org__children > .tng-org__item::before { display: none; }
    .tng-org--list .tng-org__children > .tng-org__item::after,
    .tng-org--list .tng-org__children > .tng-org__item:first-child::after,
    .tng-org--list .tng-org__children > .tng-org__item:last-child::after,
    .tng-org--list .tng-org__children > .tng-org__item:only-child::after {
      content: ''; position: absolute; top: 1.55rem; left: -1.4rem; width: 1.4rem; height: 0; border: 0; border-top: 2px solid var(--tng-border-strong); border-radius: 0;
    }
    .tng-org--list .tng-org__cell { flex-direction: row; align-items: center; justify-content: flex-start; gap: 0.5rem; }
    .tng-org--list .tng-org__node { align-items: flex-start; text-align: left; min-width: 0; max-width: 100%; flex: 0 1 auto; }
    .tng-org--list .tng-org__toggle { position: static; flex: none; }
    .tng-org--list .tng-org__count { position: static; flex: none; }

    @media print {
      .tng-org { overflow: visible; }
      .tng-org__viewport { overflow: visible; }
      .tng-org__bar, .tng-org__toggle, .tng-org__count { display: none; }
      .tng-org__canvas { zoom: 1 !important; }
      .tng-org__node { box-shadow: none; break-inside: avoid; }
    }
    @media (prefers-reduced-motion: reduce) { .tng-org__node { transition: none; } }
  `,
})
export class TngOrganizationChart {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');
  private readonly canvasRef = viewChild<ElementRef<HTMLElement>>('canvas');
  private readonly searchRef = viewChild<ElementRef<HTMLInputElement>>('search');

  protected readonly uid = `tng-org-${nextUid++}`;

  /** Root nodes of the chart tree. */
  readonly value = input<TngOrgNode[]>([]);
  /** Selection behavior: single, multiple, or null (default) for none. */
  readonly selectionMode = input<'single' | 'multiple' | null>(null);
  /** The selected node (single) or nodes (multiple). */
  readonly selection = model<TngOrgNode | TngOrgNode[] | null>(null);
  /** Allows nodes with children to be collapsed and expanded when true (default). */
  readonly collapsible = input(true);
  /** Accessible name of the chart. */
  readonly ariaLabel = input('');
  /** Accessible label of the expand button. */
  readonly expandLabel = input('Expand');
  /** Accessible label of the collapse button. */
  readonly collapseLabel = input('Collapse');

  /** Arrow-key model: `chart` (default, follows the picture) or `tree` (standard tree widget keys). */
  readonly keyNav = input<TngOrgKeyNav>('chart');
  /** Ids of the collapsed nodes (`node.id`, or the position `0-1-2` when a node has no id); two-way bindable. `null` derives it from `expanded: false`. */
  readonly collapsedIds = model<string[] | null>(null);
  /** Shows a bar with Expand all and Collapse all (and the zoom controls when `zoomable`). */
  readonly showToolbar = input(false, { transform: booleanAttribute });
  /** Shows a badge with the number of hidden nodes on a collapsed node (default true). */
  readonly showHiddenCount = input(true, { transform: booleanAttribute });
  /** Shows a search box that highlights matches, expands the path to them and jumps between them with Enter. */
  readonly searchable = input(false, { transform: booleanAttribute });
  /** Turns on zoom controls, Ctrl+wheel and pinch zoom, drag-to-pan with the mouse and the `+`, `-` and `0` keys. */
  readonly zoomable = input(false, { transform: booleanAttribute });
  /** Mouse wheel zoom of a zoomable chart: `ctrl` (default, the page still scrolls), `always` or `off`. */
  readonly wheelZoom = input<TngOrgWheelZoom>('ctrl');
  /** Zoom factor of a zoomable (or `fitWidth`) chart; two-way bindable. */
  readonly zoom = model(1);
  /** Smallest zoom factor the user can reach. */
  readonly minZoom = input(0.25);
  /** Largest zoom factor the user can reach. */
  readonly maxZoom = input(2);
  /** Step of the zoom buttons and keys. */
  readonly zoomStep = input(0.1);
  /** Scales the chart down to fit the available width (never up) and keeps fitting when the size changes. */
  readonly fitWidth = input(false, { transform: booleanAttribute });
  /** Below this host width in pixels the chart becomes an indented vertical list. 0 (default) never changes the layout. */
  readonly layoutBelow = input(0);

  /** Label of the toolbar. */
  readonly toolbarLabel = input('Chart tools');
  /** Label of the Expand all button. */
  readonly expandAllLabel = input('Expand all');
  /** Label of the Collapse all button. */
  readonly collapseAllLabel = input('Collapse all');
  /** Label of the zoom in button. */
  readonly zoomInLabel = input('Zoom in');
  /** Label of the zoom out button. */
  readonly zoomOutLabel = input('Zoom out');
  /** Label of the button showing the zoom percentage; it resets the zoom to 100%. */
  readonly zoomResetLabel = input('Reset zoom to 100%');
  /** Label of the fit to width button. */
  readonly fitLabel = input('Fit width');
  /** Accessible name of the search box. */
  readonly searchLabel = input('Search the chart');
  /** Placeholder of the search box. */
  readonly searchPlaceholder = input('Search people');
  /** Text for the match count; `{count}` is replaced by the number. */
  readonly matchesLabel = input('{count} matches');
  /** Text announced when the search finds nothing. */
  readonly noMatchesLabel = input('No matches');
  /** Screen reader text of the hidden-nodes badge; `{count}` is replaced by the number. */
  readonly hiddenLabel = input('{count} hidden');

  /** Emits the node when the user selects it. */
  readonly nodeSelect = output<TngOrgNode>();
  /** Emits the node when the user unselects it. */
  readonly nodeUnselect = output<TngOrgNode>();
  /** Emits the node when the user expands it. */
  readonly nodeExpand = output<TngOrgNode>();
  /** Emits the node when the user collapses it. */
  readonly nodeCollapse = output<TngOrgNode>();

  /** Template for each node box. Context: `$implicit` is the node. */
  readonly nodeTpl = contentChild<TemplateRef<unknown>>('node');

  private readonly i18n = inject(TngI18n);
  protected readonly expandText = computed(() => tngText(this.i18n, 'tng.organizationChart.expandLabel', this.expandLabel(), 'Expand'));
  protected readonly collapseText = computed(() => tngText(this.i18n, 'tng.organizationChart.collapseLabel', this.collapseLabel(), 'Collapse'));

  private readonly infos = computed(() => buildInfos(this.value()));

  /** Keys of the collapsed nodes. */
  protected readonly closedIds = linkedSignal<{ v: TngOrgNode[]; ids: string[] | null }, Set<string>>({
    source: () => ({ v: this.value(), ids: this.collapsedIds() }),
    computation: (src, prev) => {
      if (src.ids && (!prev || prev.source.ids !== src.ids || prev.source.v === src.v)) return new Set(src.ids);
      const s = new Set<string>();
      buildInfos(src.v).forEach((i, n) => {
        if (n.expanded === false) s.add(i.key);
      });
      return s;
    },
  });

  protected readonly focusedNode = linkedSignal<TngOrgNode[], TngOrgNode | null>({ source: this.value, computation: () => null });

  /** Nodes on screen, in reading order (children of a collapsed node left out). */
  private readonly visible = computed(() => {
    const out: TngOrgNode[] = [];
    const closed = this.closedIds();
    const infos = this.infos();
    const walk = (list: TngOrgNode[]) =>
      list.forEach((n) => {
        out.push(n);
        if (n.children?.length && !closed.has(infos.get(n)!.key)) walk(n.children);
      });
    walk(this.value());
    return out;
  });

  private readonly everyNode = computed(() => [...this.infos().keys()]);

  protected readonly tabbable = computed(() => {
    const f = this.focusedNode();
    // the focused node must still be on screen (no collapsed ancestor), else the chart would have no tab stop
    if (f && this.visible().includes(f)) return f;
    return this.value()[0] ?? null;
  });

  private readonly descendantCount = computed(() => {
    const m = new Map<TngOrgNode, number>();
    const count = (n: TngOrgNode): number => {
      const c = (n.children ?? []).reduce((a, x) => a + 1 + count(x), 0);
      m.set(n, c);
      return c;
    };
    this.value().forEach(count);
    return m;
  });

  // search
  protected readonly term = signal('');
  private readonly matchIndex = signal(-1);
  private readonly matches = computed(() => {
    const t = this.term().trim().toLowerCase();
    if (!t) return [] as TngOrgNode[];
    return this.everyNode().filter((n) => `${n.label} ${n.subtitle ?? ''}`.toLowerCase().includes(t));
  });
  private readonly matchSet = computed(() => new Set(this.matches()));
  protected readonly currentMatch = computed(() => this.matches()[this.matchIndex()] ?? null);
  protected readonly matchText = computed(() => {
    const n = this.matches().length;
    return n
      ? tngText(this.i18n, 'tng.organizationChart.matchesLabel', this.matchesLabel(), '{count} matches', { count: n })
      : tngText(this.i18n, 'tng.organizationChart.noMatchesLabel', this.noMatchesLabel(), 'No matches');
  });
  protected readonly announcement = computed(() => (this.term().trim() ? this.matchText() : ''));

  // zoom, pan and layout
  protected readonly hostWidth = signal(0);
  protected readonly panning = signal(false);
  protected readonly listLayout = computed(() => this.layoutBelow() > 0 && this.hostWidth() > 0 && this.hostWidth() < this.layoutBelow());
  protected readonly scale = computed(() => ((this.zoomable() || this.fitWidth()) && !this.listLayout() ? this.zoom() : 1));
  protected readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));

  constructor() {
    // Keep `collapsedIds` in step with the internal state (also after the user clicks).
    effect(() => {
      const s = this.closedIds();
      untracked(() => {
        const cur = this.collapsedIds();
        if (!cur || cur.length !== s.size || cur.some((k) => !s.has(k))) this.collapsedIds.set([...s]);
      });
    });

    // Re-fit when the content or the width changes.
    effect(() => {
      if (!this.fitWidth()) return;
      this.value();
      this.closedIds();
      this.hostWidth();
      this.listLayout();
      untracked(() => afterNextRender(() => this.fit(), { injector: this.injector }));
    });

    afterNextRender(() => {
      const host = this.el.nativeElement;
      const vp = this.viewport()!.nativeElement;
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver((es) => this.hostWidth.set(Math.round(es[0].contentRect.width)));
        ro.observe(host);
        this.destroyRef.onDestroy(() => ro.disconnect());
      } else {
        this.hostWidth.set(host.clientWidth);
      }

      const wheel = (e: WheelEvent) => {
        const mode = this.wheelZoom();
        if (!this.zoomable() || mode === 'off' || (mode === 'ctrl' && !(e.ctrlKey || e.metaKey))) return;
        e.preventDefault();
        this.setZoom(this.zoom() + (e.deltaY < 0 ? 1 : -1) * this.zoomStep(), e.clientX, e.clientY);
      };
      vp.addEventListener('wheel', wheel, { passive: false });

      // pinch (two fingers); one finger scrolls natively
      let startDist = 0;
      let startZoom = 1;
      const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
      const ts = (e: TouchEvent) => {
        if (this.zoomable() && e.touches.length === 2) {
          startDist = dist(e.touches);
          startZoom = this.zoom();
        } else startDist = 0;
      };
      const tm = (e: TouchEvent) => {
        if (!this.zoomable() || e.touches.length !== 2 || !startDist) return;
        this.setZoom(startZoom * (dist(e.touches) / startDist), (e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2);
      };
      vp.addEventListener('touchstart', ts, { passive: true });
      vp.addEventListener('touchmove', tm, { passive: true });

      // drag to pan with a mouse or pen
      let lastX = 0;
      let lastY = 0;
      let pid = -1;
      const down = (e: PointerEvent) => {
        if (!this.zoomable() || e.pointerType === 'touch' || e.button !== 0) return;
        if ((e.target as HTMLElement).closest('.tng-org__node, button, input')) return;
        pid = e.pointerId;
        lastX = e.clientX;
        lastY = e.clientY;
        vp.setPointerCapture(pid);
        this.panning.set(true);
      };
      const move = (e: PointerEvent) => {
        if (e.pointerId !== pid) return;
        vp.scrollLeft -= e.clientX - lastX;
        vp.scrollTop -= e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
      };
      const up = (e: PointerEvent) => {
        if (e.pointerId !== pid) return;
        pid = -1;
        this.panning.set(false);
      };
      vp.addEventListener('pointerdown', down);
      vp.addEventListener('pointermove', move);
      vp.addEventListener('pointerup', up);
      vp.addEventListener('pointercancel', up);
      this.destroyRef.onDestroy(() => {
        vp.removeEventListener('wheel', wheel);
        vp.removeEventListener('touchstart', ts);
        vp.removeEventListener('touchmove', tm);
        vp.removeEventListener('pointerdown', down);
        vp.removeEventListener('pointermove', move);
        vp.removeEventListener('pointerup', up);
        vp.removeEventListener('pointercancel', up);
      });
    });
  }

  protected info(n: TngOrgNode): Info | undefined {
    return this.infos().get(n);
  }

  protected hasChildren(n: TngOrgNode): boolean {
    return !!n.children?.length;
  }

  protected isOpen(n: TngOrgNode): boolean {
    const i = this.infos().get(n);
    return !i || !this.closedIds().has(i.key);
  }

  protected canSelect(n: TngOrgNode): boolean {
    return !!this.selectionMode() && n.selectable !== false;
  }

  protected isSelected(n: TngOrgNode): boolean {
    const s = this.selection();
    return Array.isArray(s) ? s.includes(n) : s === n;
  }

  protected isMatch(n: TngOrgNode): boolean {
    return this.matchSet().has(n);
  }

  protected hiddenCount(n: TngOrgNode): number {
    return this.descendantCount().get(n) ?? 0;
  }

  protected showBadge(n: TngOrgNode): boolean {
    return this.showHiddenCount() && this.hasChildren(n) && !this.isOpen(n);
  }

  protected hiddenText(n: TngOrgNode): string {
    return tngText(this.i18n, 'tng.organizationChart.hiddenLabel', this.hiddenLabel(), '{count} hidden', { count: this.hiddenCount(n) });
  }

  /** Expands or collapses one node (`open` omitted toggles it) and emits `nodeExpand` or `nodeCollapse`. */
  protected toggle(n: TngOrgNode, open = !this.isOpen(n)): void {
    const i = this.infos().get(n);
    if (!i || open === this.isOpen(n) || !this.hasChildren(n)) return;
    this.closedIds.update((c) => {
      const next = new Set(c);
      if (open) next.delete(i.key);
      else next.add(i.key);
      return next;
    });
    (open ? this.nodeExpand : this.nodeCollapse).emit(n);
  }

  /** Expands every node and emits `nodeExpand` for each node that was collapsed. */
  expandAll(): void {
    const changed = this.everyNode().filter((n) => this.hasChildren(n) && !this.isOpen(n));
    this.closedIds.set(new Set());
    changed.forEach((n) => this.nodeExpand.emit(n));
  }

  /** Collapses every node that has children and emits `nodeCollapse` for each node that was open. */
  collapseAll(): void {
    const withKids = this.everyNode().filter((n) => this.hasChildren(n));
    const changed = withKids.filter((n) => this.isOpen(n));
    this.closedIds.set(new Set(withKids.map((n) => this.infos().get(n)!.key)));
    changed.forEach((n) => this.nodeCollapse.emit(n));
    const f = this.focusedNode();
    if (f && !this.visible().includes(f) && this.el.nativeElement.contains(document.activeElement)) this.focusNode(this.value()[0] ?? null);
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
    if (!n || id === undefined || id === null) return;
    this.focusedNode.set(n);
    const find = () => this.el.nativeElement.querySelector<HTMLElement>(`[data-org="${id}"]`);
    const now = find();
    if (now) now.focus();
    else afterNextRender(() => find()?.focus(), { injector: this.injector });
  }

  private expandSiblings(n: TngOrgNode): void {
    const p = this.info(n)?.parent;
    (p ? p.children! : this.value()).forEach((s) => this.toggle(s, true));
  }

  protected onKey(e: KeyboardEvent, n: TngOrgNode): void {
    if (e.target !== e.currentTarget || e.ctrlKey || e.metaKey || e.altKey) return;
    const i = this.info(n);
    if (!i) return;
    const tree = this.keyNav() === 'tree';
    const kids = this.hasChildren(n);
    const open = kids && this.isOpen(n);
    const vis = this.visible();
    const at = vis.indexOf(n);
    switch (e.key) {
      case 'Enter':
      case ' ': e.preventDefault(); this.select(n); break;
      case 'ArrowUp':
        e.preventDefault();
        if (e.shiftKey) { if (this.collapsible()) this.toggle(n, false); }
        else this.focusNode(tree ? (vis[at - 1] ?? null) : i.parent);
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (e.shiftKey) { if (this.collapsible()) this.toggle(n, true); }
        else if (tree) this.focusNode(vis[at + 1] ?? null);
        else if (open) this.focusNode(n.children![0]);
        else if (kids && this.collapsible()) this.toggle(n, true);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (!tree) this.focusNode(i.prev);
        else if (open && this.collapsible()) this.toggle(n, false);
        else this.focusNode(i.parent);
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (!tree) this.focusNode(i.next);
        else if (kids && !open) { if (this.collapsible()) this.toggle(n, true); }
        else if (open) this.focusNode(n.children![0]);
        break;
      case 'Home': e.preventDefault(); this.focusNode(vis[0] ?? null); break;
      case 'End': e.preventDefault(); this.focusNode(vis[vis.length - 1] ?? null); break;
      case '*': e.preventDefault(); if (this.collapsible()) this.expandSiblings(n); break;
      case 'Escape': if (this.searchable()) { e.preventDefault(); this.searchRef()?.nativeElement.focus(); } break;
      case 'F3': if (this.searchable()) { e.preventDefault(); this.goToMatch(e.shiftKey ? -1 : 1); } break;
      case '+':
      case '=':
        if (this.zoomable()) { e.preventDefault(); this.zoomIn(); } else if (this.collapsible()) this.toggle(n, true);
        break;
      case '-':
        if (this.zoomable()) { e.preventDefault(); this.zoomOut(); } else if (this.collapsible()) this.toggle(n, false);
        break;
      case '0': if (this.zoomable()) { e.preventDefault(); this.resetZoom(); } break;
    }
  }

  // ---- search

  protected onSearch(v: string): void {
    this.term.set(v);
    this.matchIndex.set(-1);
    const ms = this.matches();
    if (!ms.length) return;
    // open every collapsed ancestor of a match
    const infos = this.infos();
    const open = new Set(this.closedIds());
    ms.forEach((m) => {
      for (let p = infos.get(m)?.parent ?? null; p; p = infos.get(p)?.parent ?? null) open.delete(infos.get(p)!.key);
    });
    if (open.size !== this.closedIds().size) this.closedIds.set(open);
  }

  protected onSearchKey(e: KeyboardEvent): void {
    if (e.key === 'Enter') {
      e.preventDefault();
      this.goToMatch(e.shiftKey ? -1 : 1);
    } else if (e.key === 'Escape' && this.term()) {
      e.preventDefault();
      this.onSearch('');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.focusNode(this.tabbable());
    }
  }

  /** Moves focus to the next (`1`) or previous (`-1`) search match, opening the path to it. */
  goToMatch(dir: 1 | -1 = 1): void {
    const ms = this.matches();
    if (!ms.length) return;
    const cur = this.matchIndex();
    const idx = cur < 0 ? (dir > 0 ? 0 : ms.length - 1) : (cur + dir + ms.length) % ms.length;
    this.matchIndex.set(idx);
    const m = ms[idx];
    const infos = this.infos();
    const closed = new Set(this.closedIds());
    for (let p = infos.get(m)?.parent ?? null; p; p = infos.get(p)?.parent ?? null) closed.delete(infos.get(p)!.key);
    if (closed.size !== this.closedIds().size) this.closedIds.set(closed);
    this.focusNode(m);
  }

  // ---- zoom

  /** Zooms in by `zoomStep`. */
  zoomIn(): void {
    this.setZoom(this.zoom() + this.zoomStep());
  }

  /** Zooms out by `zoomStep`. */
  zoomOut(): void {
    this.setZoom(this.zoom() - this.zoomStep());
  }

  /** Sets the zoom back to 100%. */
  resetZoom(): void {
    this.setZoom(1);
  }

  private setZoom(v: number, cx?: number, cy?: number): void {
    const z = Math.round(Math.min(this.maxZoom(), Math.max(this.minZoom(), v)) * 100) / 100;
    if (z === this.zoom()) return;
    const vp = this.viewport()?.nativeElement;
    if (vp && cx !== undefined && cy !== undefined) {
      // keep the point under the pointer where it is
      const r = vp.getBoundingClientRect();
      const px = cx - r.left;
      const py = cy - r.top;
      const fx = (vp.scrollLeft + px) / (vp.scrollWidth || 1);
      const fy = (vp.scrollTop + py) / (vp.scrollHeight || 1);
      this.zoom.set(z);
      afterNextRender(() => {
        vp.scrollLeft = fx * vp.scrollWidth - px;
        vp.scrollTop = fy * vp.scrollHeight - py;
      }, { injector: this.injector });
    } else this.zoom.set(z);
  }

  /** Scales the chart so that its full width fits the available width (never larger than 100%). */
  fit(): void {
    const vp = this.viewport()?.nativeElement;
    const cv = this.canvasRef()?.nativeElement;
    if (!vp || !cv || this.listLayout()) return;
    const cs = getComputedStyle(vp);
    const avail = vp.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const natural = cv.getBoundingClientRect().width / (this.scale() || 1);
    if (natural <= 0 || avail <= 0) return;
    const z = Math.max(0.1, Math.min(1, Math.floor((avail / natural) * 100) / 100));
    if (z !== this.zoom()) this.zoom.set(z);
  }

  // ---- export

  /**
   * Draws the chart into an image and resolves with the blob: `svg` (a vector image that embeds the boxes as
   * HTML in a foreignObject, so open it in a browser, not in every editor) or `png`. Styles are copied from
   * the page, images in custom node templates must be same-origin or data URLs to appear.
   *
   * @example
   * ```ts
   * const blob = await chart.exportImage('png');
   * ```
   */
  async exportImage(format: 'svg' | 'png' = 'svg', options: TngOrgExportOptions = {}): Promise<Blob> {
    const cv = this.canvasRef()?.nativeElement;
    if (!cv || typeof document === 'undefined') throw new Error('The chart is not rendered.');
    const previous = cv.style.zoom;
    cv.style.zoom = '1';
    let xhtml = '';
    let w = 0;
    let h = 0;
    try {
      const r = cv.getBoundingClientRect();
      w = Math.ceil(r.width);
      h = Math.ceil(r.height);
      const clone = this.cloneStyled(cv);
      clone.style.setProperty('background', options.background ?? this.pageBackground());
      xhtml = new XMLSerializer().serializeToString(clone);
    } finally {
      cv.style.zoom = previous;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><foreignObject x="0" y="0" width="${w}" height="${h}">${xhtml}</foreignObject></svg>`;
    if (format === 'svg') return new Blob([svg], { type: 'image/svg+xml' });
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    const k = options.scale ?? 2;
    const c = document.createElement('canvas');
    c.width = w * k;
    c.height = h * k;
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('PNG export failed.'))), 'image/png'));
  }

  /** Exports the chart with `exportImage` and downloads it as `filename` plus the extension. */
  async downloadImage(filename = 'organization-chart', format: 'svg' | 'png' = 'png', options: TngOrgExportOptions = {}): Promise<void> {
    const blob = await this.exportImage(format, options);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${filename}.${format}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href));
  }

  private pageBackground(): string {
    for (let e: HTMLElement | null = this.el.nativeElement; e; e = e.parentElement) {
      const c = getComputedStyle(e).backgroundColor;
      if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c;
    }
    return '#ffffff';
  }

  /** Deep copy of an element with every computed style written inline (and the connector pseudo-elements as real spans). */
  private cloneStyled(src: HTMLElement): HTMLElement {
    const clone = src.cloneNode(true) as HTMLElement;
    const from = [src, ...Array.from(src.querySelectorAll<HTMLElement>('*'))];
    const to = [clone, ...Array.from(clone.querySelectorAll<HTMLElement>('*'))];
    const copy = (cs: CSSStyleDeclaration, target: CSSStyleDeclaration) => {
      for (let k = 0; k < cs.length; k++) {
        const p = cs[k];
        if (p !== 'zoom' && p !== 'content') target.setProperty(p, cs.getPropertyValue(p), cs.getPropertyPriority(p));
      }
    };
    from.forEach((el, idx) => {
      const t = to[idx];
      copy(getComputedStyle(el), t.style);
      t.removeAttribute('tabindex');
      t.removeAttribute('id');
      for (const pseudo of ['::before', '::after'] as const) {
        const ps = getComputedStyle(el, pseudo);
        if (ps.content === 'none' || ps.content === 'normal') continue;
        const span = document.createElement('span');
        copy(ps, span.style);
        if (pseudo === '::before') t.insertBefore(span, t.firstChild);
        else t.appendChild(span);
      }
    });
    return clone;
  }
}
