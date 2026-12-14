import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { TngI18n, tngText } from 'tesserang';
import { TNG_VIZ_PALETTE, tngObserveSize } from '../viz/viz-utils';
import {
  tngGraphArrow,
  tngGraphBounds,
  tngGraphBuild,
  tngGraphCenterOn,
  tngGraphCreateSim,
  tngGraphFit,
  tngGraphFormat,
  TngGraphForceOptions,
  tngGraphHit,
  tngGraphLinkWidth,
  tngGraphLoopPath,
  TngGraphLink,
  TngGraphModel,
  tngGraphNavigate,
  TngGraphNode,
  tngGraphReheat,
  tngGraphRunning,
  tngGraphSearch,
  tngGraphSeed,
  tngGraphSettle,
  tngGraphShapeOf,
  tngGraphShapePath,
  TngGraphShape,
  TngGraphSim,
  TngGraphSimLink,
  TngGraphSimNode,
  tngGraphTick,
  tngGraphToGraph,
  TngGraphView,
  tngGraphZoomAt,
} from './network-graph-logic';

/** What a node click or keyboard selection reports. */
export interface TngNetworkGraphNodeEvent {
  /** The node you passed in. */
  node: TngGraphNode;
  /** True when the node is selected after the action. */
  selected: boolean;
}

/** Where a dragged node ended up. */
export interface TngNetworkGraphMove {
  /** The node you passed in. */
  node: TngGraphNode;
  /** New x in graph units. */
  x: number;
  /** New y in graph units. */
  y: number;
}

/** All texts of the network graph; `{name}` is replaced by a value. */
export interface TngNetworkGraphTexts {
  /** Default accessible name. */
  label: string;
  /** Spoken summary; `{nodes}` and `{links}`. */
  summary: string;
  /** Spoken keyboard help. */
  help: string;
  /** Name of the group of buttons. */
  toolbar: string;
  /** Zoom in button. */
  zoomIn: string;
  /** Zoom out button. */
  zoomOut: string;
  /** Fit to view button. */
  fit: string;
  /** Name of the search box. */
  search: string;
  /** Placeholder of the search box. */
  searchPlaceholder: string;
  /** Spoken result count; `{n}`. */
  matches: string;
  /** Spoken text when the search finds nothing. */
  noMatches: string;
  /** Text of an empty graph. */
  empty: string;
  /** Name of the legend. */
  legend: string;
  /** Name of the minimap. */
  minimap: string;
  /** Hint shown when the wheel is used without Ctrl. */
  ctrlHint: string;
  /** Group part of a node description; `{group}`. */
  nodeGroup: string;
  /** Connection count; `{n}`. */
  connections: string;
  /** One connection. */
  connectionOne: string;
  /** No connection. */
  noConnections: string;
  /** Rest of a long list; `{n}`. */
  more: string;
  /** Word for a selected node. */
  selected: string;
  /** Word for a pinned node. */
  pinned: string;
  /** Spoken when no connected node lies in the arrow direction. */
  noNeighbour: string;
  /** Caption of the table of nodes. */
  tableCaption: string;
  /** Column title: node. */
  colNode: string;
  /** Column title: group. */
  colGroup: string;
  /** Column title: nodes it links to. */
  colOut: string;
  /** Column title: nodes that link to it. */
  colIn: string;
  /** Note when the table is cut; `{n}` and `{total}`. */
  tableTruncated: string;
}

/** English defaults of {@link TngNetworkGraphTexts}. */
export const TNG_NETWORK_GRAPH_TEXTS: Readonly<TngNetworkGraphTexts> = {
  label: 'Network graph',
  summary: 'Network graph with {nodes} nodes and {links} links.',
  help: 'Arrow keys move along links, Enter selects, plus and minus zoom, 0 fits the view, Page Up and Page Down visit every node, P pins a node, Alt with arrow keys pans.',
  toolbar: 'Graph controls',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit to view',
  search: 'Find a node',
  searchPlaceholder: 'Find a node',
  matches: 'Matches: {n}',
  noMatches: 'No matching node',
  empty: 'There is nothing to show.',
  legend: 'Groups',
  minimap: 'Overview of the graph',
  ctrlHint: 'Hold Ctrl and scroll to zoom',
  nodeGroup: 'group {group}',
  connections: '{n} connections',
  connectionOne: '1 connection',
  noConnections: 'no connections',
  more: 'and {n} more',
  selected: 'selected',
  pinned: 'pinned',
  noNeighbour: 'No connected node in that direction',
  tableCaption: 'Nodes and the nodes they connect to',
  colNode: 'Node',
  colGroup: 'Group',
  colOut: 'Links to',
  colIn: 'Linked from',
  tableTruncated: 'Showing the first {n} of {total} nodes.',
};

interface Colors {
  text: string;
  link: string;
  surface: string;
  primary: string;
  font: string;
  groups: string[];
  neutral: string;
}

interface Gesture {
  kind: 'node' | 'pan';
  index: number;
  sx: number;
  sy: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  moved: boolean;
  pointer: number;
}

const ZOOM_STEP = 1.4;

/**
 * A network of nodes and links laid out by a force simulation (or by the x and y you give). Nodes of one group share a colour
 * and a shape. Drag a node to pin it, drag the background to pan, pinch or Ctrl and scroll to zoom, click to select. Up to
 * `canvasThreshold` nodes it draws SVG, above that a canvas, with the same API. Keyboard: arrows walk along links, Enter selects,
 * + and - zoom, 0 fits. A hidden table lists every node with its neighbours for screen readers.
 *
 * @example
 * ```html
 * <tng-network-graph [nodes]="people" [links]="friendships" [(selected)]="picked" ariaLabel="Friendships" />
 * ```
 */
@Component({
  selector: 'tng-network-graph',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './network-graph.scss',
  host: { class: 'tng-graph', '[class.tng-graph--phone]': 'size().w < 520' },
  template: `
    @let ver = version();
    @if (!model().nodes.length) {
      <p class="tng-graph__empty">{{ t().empty }}</p>
    } @else {
      <div class="tng-graph__stage" [style.height.px]="height()">
        <div
          #vp
          class="tng-graph__viewport"
          tabindex="0"
          role="group"
          aria-roledescription="network graph"
          [attr.aria-label]="(ariaLabel() || t().label) + '. ' + summary()"
          [attr.aria-describedby]="uid + '-help'"
          [attr.data-v]="ver"
          (pointerdown)="onDown($event)"
          (pointermove)="onMove($event)"
          (pointerup)="onUp($event)"
          (pointercancel)="onCancel($event)"
          (pointerleave)="onLeave($event)"
          (dblclick)="onDouble($event)"
          (keydown)="onKey($event)"
          (focus)="vpFocused.set(true)"
          (blur)="vpFocused.set(false)"
        >
          @if (useCanvas()) {
            <canvas #cv class="tng-graph__canvas" aria-hidden="true"></canvas>
          } @else {
            <svg class="tng-graph__svg" aria-hidden="true" focusable="false" [attr.width]="size().w" [attr.height]="size().h">
              <g [attr.transform]="'translate(' + view().x + ' ' + view().y + ') scale(' + view().k + ')'">
                @for (l of model().links; track l.index) {
                  @if (l.self) {
                    <path class="tng-graph__link tng-graph__loop" [class]="linkCls(l)" [attr.d]="loop(l)" vector-effect="non-scaling-stroke" [attr.stroke-width]="linkW(l)" />
                  } @else {
                    <line
                      class="tng-graph__link"
                      [class]="linkCls(l)"
                      vector-effect="non-scaling-stroke"
                      [attr.x1]="nodeAt(l.source).x"
                      [attr.y1]="nodeAt(l.source).y"
                      [attr.x2]="nodeAt(l.target).x"
                      [attr.y2]="nodeAt(l.target).y"
                      [attr.stroke-width]="linkW(l)"
                    />
                    @if (l.directed) {
                      <path class="tng-graph__arrow" [class]="linkCls(l)" [attr.d]="arrow(l)" />
                    }
                    @if (l.label && showLinkLabels() && view().k >= 1.2) {
                      <text class="tng-graph__linklabel" text-anchor="middle" [attr.x]="(nodeAt(l.source).x + nodeAt(l.target).x) / 2" [attr.y]="(nodeAt(l.source).y + nodeAt(l.target).y) / 2 - 3">{{ l.label }}</text>
                    }
                  }
                }
                @for (n of model().nodes; track n.id) {
                  <path
                    class="tng-graph__node"
                    [class]="nodeCls(n)"
                    vector-effect="non-scaling-stroke"
                    [attr.d]="shapeD(n)"
                    [attr.transform]="'translate(' + n.x + ' ' + n.y + ')'"
                    [style.fill]="fill(n)"
                  />
                  @if (labelOn(n)) {
                    <text class="tng-graph__label" text-anchor="middle" [attr.x]="n.x" [attr.y]="n.y + n.r + 12">{{ n.label }}</text>
                  }
                }
              </g>
            </svg>
          }
        </div>

        @if (showToolbar()) {
          <div class="tng-graph__bar" role="group" [attr.aria-label]="t().toolbar">
            @if (searchable()) {
              <input
                class="tng-graph__search"
                type="search"
                autocomplete="off"
                [attr.aria-label]="t().search"
                [placeholder]="t().searchPlaceholder"
                [value]="query()"
                (input)="onSearch($any($event.target).value)"
                (keydown.enter)="searchNext($event)"
                (keydown.escape)="clearSearch()"
              />
            }
            <button type="button" class="tng-graph__btn" [attr.aria-label]="t().zoomOut" [title]="t().zoomOut" (click)="zoomOut()">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
            </button>
            <button type="button" class="tng-graph__btn" [attr.aria-label]="t().zoomIn" [title]="t().zoomIn" (click)="zoomIn()">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
            </button>
            <button type="button" class="tng-graph__btn" [attr.aria-label]="t().fit" [title]="t().fit" (click)="fit()">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
            </button>
          </div>
        }

        @if (showLegend() && model().groups.length) {
          <ul class="tng-graph__legend" [attr.aria-label]="t().legend">
            @for (g of model().groups; track g; let i = $index) {
              <li>
                <svg viewBox="-10 -10 20 20" width="14" height="14" aria-hidden="true"><path [attr.d]="swatch(i)" [style.fill]="groupColor(i)" /></svg>
                <span>{{ g }}</span>
              </li>
            }
          </ul>
        }

        @if (showMinimap()) {
          <canvas #mm class="tng-graph__minimap" width="132" height="92" role="img" [attr.aria-label]="t().minimap" (pointerdown)="onMinimap($event)"></canvas>
        }

        @if (tip(); as p) {
          <div class="tng-graph__tip" aria-hidden="true" [style.left.px]="p.left" [style.top.px]="p.top">{{ p.text }}</div>
        }
        @if (hint()) {
          <div class="tng-graph__hint" aria-hidden="true">{{ t().ctrlHint }}</div>
        }
      </div>
      <span class="tng-graph__probe" aria-hidden="true" #probe></span>
      <p class="tng-graph__sr" [id]="uid + '-help'">{{ t().help }}</p>
      <div class="tng-graph__sr" role="status" aria-live="polite">{{ live() }}</div>
      <div class="tng-graph__tablebox" [class.tng-graph__sr]="!tableVisible()">
        <table class="tng-graph__table">
          <caption>{{ t().tableCaption }}</caption>
          <thead>
            <tr>
              <th scope="col">{{ t().colNode }}</th>
              <th scope="col">{{ t().colGroup }}</th>
              <th scope="col">{{ t().colOut }}</th>
              <th scope="col">{{ t().colIn }}</th>
            </tr>
          </thead>
          <tbody>
            @for (r of tableRows(); track r.id) {
              <tr>
                <th scope="row">{{ r.label }}</th>
                <td>{{ r.group }}</td>
                <td>{{ r.out }}</td>
                <td>{{ r.in }}</td>
              </tr>
            }
          </tbody>
        </table>
        @if (tableNote()) {
          <p>{{ tableNote() }}</p>
        }
      </div>
    }
  `,
})
export class TngNetworkGraph {
  private static nextId = 0;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly uid = `tng-graph-${TngNetworkGraph.nextId++}`;

  /** The nodes. Give each a unique `id`; `group`, `size`, `label` and `x`/`y` are optional. */
  readonly nodes = input<TngGraphNode[]>([]);
  /** The links, by node id. Links to unknown nodes are ignored. */
  readonly links = input<TngGraphLink[]>([]);
  /** Draws arrow heads on links that do not set `directed` themselves. */
  readonly directed = input(false);
  /** `force` lays nodes out with the simulation; `static` uses the x and y of the nodes (nodes without them are placed on a spiral). */
  readonly layout = input<'force' | 'static'>('force');
  /** `auto` draws SVG up to `canvasThreshold` nodes and a canvas above; or force one of them. */
  readonly renderer = input<'auto' | 'svg' | 'canvas'>('auto');
  /** Number of nodes above which `auto` switches from SVG to canvas. */
  readonly canvasThreshold = input(400, { transform: numberAttribute });
  /** Distance a link tries to reach, in graph units. */
  readonly linkDistance = input(42, { transform: numberAttribute });
  /** How hard nodes push each other away. */
  readonly repulsion = input(70, { transform: numberAttribute });
  /** Pull of every node towards the centre. */
  readonly gravity = input(0.04, { transform: numberAttribute });
  /** Set to false to place nodes at once instead of animating the layout (reduced motion does this on its own). */
  readonly animate = input(true);
  /** Whether a click selects one node, several, or none. */
  readonly selectionMode = input<'none' | 'single' | 'multiple'>('single');
  /** Ids of the selected nodes. */
  readonly selected = model<string[]>([]);
  /** `ctrl` zooms with Ctrl and scroll (and pinch), so the page still scrolls; `always` zooms with every wheel turn; `off` never. */
  readonly wheelZoom = input<'ctrl' | 'always' | 'off'>('ctrl');
  /** Smallest zoom factor. */
  readonly minZoom = input(0.05, { transform: numberAttribute });
  /** Largest zoom factor. */
  readonly maxZoom = input(8, { transform: numberAttribute });
  /** When node names are drawn: `auto` for small graphs and when zoomed in, always, or only for the hovered node. */
  readonly labels = input<'auto' | 'always' | 'never'>('auto');
  /** Draws the label of a link when the graph is zoomed in (SVG only). */
  readonly showLinkLabels = input(true);
  /** Shows the zoom buttons and the search box. */
  readonly showToolbar = input(true);
  /** Shows the search box in the toolbar. */
  readonly searchable = input(true);
  /** Shows the list of groups with their colour and shape. */
  readonly showLegend = input(true);
  /** Shows a small overview map of the whole graph. */
  readonly showMinimap = input(false);
  /** Shows the table of nodes on screen instead of only for screen readers. */
  readonly tableVisible = input(false);
  /** Largest number of rows of the table of nodes. */
  readonly tableLimit = input(300, { transform: numberAttribute });
  /** Height of the graph in pixels. */
  readonly height = input(420, { transform: numberAttribute });
  /** Accessible name of the graph. */
  readonly ariaLabel = input('');
  /** Colours of the groups, in order; defaults to the theme's visualisation palette. */
  readonly palette = input<readonly string[]>(TNG_VIZ_PALETTE);
  /** Overrides any of the texts, for translation. */
  readonly texts = input<Partial<TngNetworkGraphTexts>>({});

  /** Fires when a node is clicked or selected with Enter. */
  readonly nodeClick = output<TngNetworkGraphNodeEvent>();
  /** Fires when the user lets go of a dragged node, which is then pinned. */
  readonly nodeMove = output<TngNetworkGraphMove>();
  /** Fires when the layout has cooled down and stopped. */
  readonly layoutEnd = output<void>();

  private readonly vp = viewChild<ElementRef<HTMLElement>>('vp');
  private readonly cv = viewChild<ElementRef<HTMLCanvasElement>>('cv');
  private readonly mm = viewChild<ElementRef<HTMLCanvasElement>>('mm');
  private readonly probe = viewChild<ElementRef<HTMLElement>>('probe');

  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngNetworkGraphTexts>(() => {
    const user = this.texts();
    const out = { ...TNG_NETWORK_GRAPH_TEXTS } as Record<string, string>;
    for (const k of Object.keys(TNG_NETWORK_GRAPH_TEXTS) as (keyof TngNetworkGraphTexts)[]) {
      out[k] = tngText(this.i18n, 'tng.networkGraph.texts.' + k, user[k], TNG_NETWORK_GRAPH_TEXTS[k]);
    }
    return out as unknown as TngNetworkGraphTexts;
  });
  protected readonly model = computed<TngGraphModel>(() => tngGraphBuild(this.nodes(), this.links(), this.directed()));
  protected readonly useCanvas = computed(() => {
    const r = this.renderer();
    return r === 'canvas' || (r === 'auto' && this.model().nodes.length > this.canvasThreshold());
  });
  protected readonly view = signal<TngGraphView>({ x: 300, y: 210, k: 1 });
  protected readonly size = signal({ w: 600, h: 420 });
  protected readonly version = signal(0);
  protected readonly hover = signal(-1);
  protected readonly focusIdx = signal(-1);
  protected readonly vpFocused = signal(false);
  protected readonly query = signal('');
  protected readonly live = signal('');
  protected readonly hint = signal(false);
  protected readonly summary = computed(() => tngGraphFormat(this.t().summary, { nodes: this.model().nodes.length, links: this.model().links.length }));

  private readonly selIds = computed(() => new Set(this.selected()));
  private readonly matches = computed(() => tngGraphSearch(this.model(), this.query()));
  private readonly matchSet = computed(() => new Set(this.matches()));
  private readonly hlIndex = computed(() => (this.hover() >= 0 ? this.hover() : this.vpFocused() ? this.focusIdx() : -1));
  private readonly hlSet = computed(() => {
    const i = this.hlIndex();
    const m = this.model();
    if (i < 0 || i >= m.nodes.length) return null;
    return new Set<number>([i, ...m.neighbors[i]]);
  });

  /** Rows of the table of nodes. */
  protected readonly tableRows = computed(() => {
    const m = this.model();
    const out: Set<number>[] = m.nodes.map(() => new Set<number>());
    const inn: Set<number>[] = m.nodes.map(() => new Set<number>());
    for (const l of m.links) {
      if (l.self) continue;
      out[l.source].add(l.target);
      if (l.directed) inn[l.target].add(l.source);
      else out[l.target].add(l.source);
    }
    const t = this.t();
    const list = (s: Set<number>): string => {
      const names = [...s].map((j) => m.nodes[j].label);
      const head = names.slice(0, 12).join(', ');
      return names.length > 12 ? `${head}, ${tngGraphFormat(t.more, { n: names.length - 12 })}` : head;
    };
    return m.nodes.slice(0, Math.max(0, this.tableLimit())).map((n) => ({ id: n.id, label: n.label, group: n.group, out: list(out[n.index]), in: list(inn[n.index]) }));
  });
  protected readonly tableNote = computed(() => {
    const total = this.model().nodes.length;
    const n = Math.min(total, Math.max(0, this.tableLimit()));
    return total > n ? tngGraphFormat(this.t().tableTruncated, { n, total }) : '';
  });

  protected readonly tip = computed(() => {
    this.version();
    const n = this.model().nodes[this.hover()];
    if (!n) return null;
    const v = this.view();
    const w = this.size().w;
    const sx = n.x * v.k + v.x;
    const sy = n.y * v.k + v.y;
    const text = n.group ? `${n.label} (${n.group})` : n.label;
    const half = Math.min(text.length * 3.6 + 10, w / 2);
    return { left: Math.max(half, Math.min(w - half, sx)), top: Math.max(26, sy - n.r * v.k - 8), text };
  });

  private sim: TngGraphSim | null = null;
  private lastModel: TngGraphModel | null = null;
  private raf = 0;
  private dirty = true;
  private autoFit = true;
  private reduced = false;
  private gesture: Gesture | null = null;
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private pinch: { d: number } | null = null;
  private searchCursor = -1;
  private hintTimer: ReturnType<typeof setTimeout> | null = null;
  private colors: Colors | null = null;
  private readonly paths = new Map<string, Path2D>();
  private readonly pathStrings = new Map<string, string>();

  constructor() {
    // (re)start the layout whenever the data or the force settings change
    effect(() => {
      const m = this.model();
      const layout = this.layout();
      const opts: Partial<TngGraphForceOptions> = { linkDistance: this.linkDistance(), repulsion: this.repulsion(), gravity: this.gravity() };
      untracked(() => this.restart(m, layout, opts));
    });
    // everything the canvas shows: redraw
    effect(() => {
      this.view();
      this.hover();
      this.focusIdx();
      this.vpFocused();
      this.selected();
      this.query();
      this.useCanvas();
      this.cv();
      this.mm();
      this.labels();
      this.palette();
      untracked(() => {
        this.colors = null;
        this.markDirty();
      });
    });

    afterNextRender(() => {
      const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
      this.reduced = !!mq?.matches;
      const onMq = (): void => {
        this.reduced = !!mq?.matches;
      };
      mq?.addEventListener('change', onMq);
      const dark = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
      const onTheme = (): void => {
        this.colors = null;
        this.markDirty();
      };
      dark?.addEventListener('change', onTheme);
      const mo = typeof MutationObserver === 'function' ? new MutationObserver(onTheme) : null;
      mo?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tng-mode', 'class'] });
      this.destroyRef.onDestroy(() => {
        mq?.removeEventListener('change', onMq);
        dark?.removeEventListener('change', onTheme);
        mo?.disconnect();
      });
      // the layout started before the motion preference was known
      if (this.reduced && this.sim && tngGraphRunning(this.sim) && this.model().nodes.length <= 600) {
        tngGraphSettle(this.sim);
        this.fitView();
        this.markDirty();
        this.layoutEnd.emit();
      }
    });

    // size of the viewport; it only exists when there are nodes, so look for it whenever it appears
    let observed: HTMLElement | null = null;
    effect(() => {
      const el = this.vp()?.nativeElement ?? null;
      if (!el || el === observed || !this.browser) return;
      observed = el;
      untracked(() => {
        tngObserveSize(el, this.destroyRef, (w, h) => {
          if (w <= 0 || h <= 0) return;
          this.size.set({ w: Math.round(w), h: Math.round(h) });
          if (this.autoFit) this.fitView();
          this.markDirty();
        });
        // the wheel listener must not be passive so that Ctrl + wheel can be kept from zooming the whole page
        const wheel = (e: WheelEvent): void => this.onWheel(e);
        el.addEventListener('wheel', wheel, { passive: false });
        this.destroyRef.onDestroy(() => el.removeEventListener('wheel', wheel));
      });
    });

    this.destroyRef.onDestroy(() => {
      if (this.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.raf);
      if (this.hintTimer) clearTimeout(this.hintTimer);
    });
  }

  // ---------- public methods ----------

  /** Zooms and pans so that the whole graph is visible. */
  fit(): void {
    this.autoFit = true;
    this.fitView();
  }

  /** Zooms in one step around the middle of the graph. */
  zoomIn(): void {
    this.zoomBy(ZOOM_STEP);
  }

  /** Zooms out one step around the middle of the graph. */
  zoomOut(): void {
    this.zoomBy(1 / ZOOM_STEP);
  }

  /** Centres the view on the node with this id, zooms in if needed and moves the keyboard position to it; returns false for an unknown id. */
  focusNode(id: string): boolean {
    const i = this.model().byId.get(id);
    if (i === undefined) return false;
    this.autoFit = false;
    const n = this.model().nodes[i];
    const s = this.size();
    const v = this.view();
    this.view.set(tngGraphCenterOn({ ...v, k: Math.max(v.k, Math.min(1.2, this.maxZoom())) }, n.x, n.y, s.w, s.h));
    this.focusIdx.set(i);
    this.announce(this.describe(i));
    return true;
  }

  /** Heats the layout up again so that nodes move into a better place after you changed something. */
  reheat(): void {
    if (this.sim) {
      tngGraphReheat(this.sim, 0.7);
      this.markDirty();
    }
  }

  // ---------- layout ----------

  private restart(m: TngGraphModel, layout: 'force' | 'static', opts: Partial<TngGraphForceOptions>): void {
    const prev = new Map<string, { x: number; y: number }>();
    if (this.lastModel) for (const n of this.lastModel.nodes) prev.set(n.id, { x: n.x, y: n.y });
    this.lastModel = m;
    this.sim = null;
    if (layout === 'static') {
      tngGraphSeed(m, (opts.linkDistance ?? 42) * 0.7);
    } else {
      tngGraphSeed(m, (opts.linkDistance ?? 42) * 0.7, prev);
      const sim = tngGraphCreateSim(m, opts);
      const known = m.nodes.filter((n) => prev.has(n.id)).length;
      sim.alpha = known === 0 ? 1 : known === m.nodes.length ? 0.35 : 0.7;
      this.sim = sim;
    }
    this.autoFit = true;
    if (!this.browser) return;
    if (this.sim && (!this.animate() || (this.reduced && m.nodes.length <= 600))) {
      tngGraphSettle(this.sim);
      this.layoutEnd.emit();
    }
    this.fitView();
    this.markDirty();
  }

  private markDirty(): void {
    this.dirty = true;
    if (this.raf || !this.browser || typeof requestAnimationFrame !== 'function') return;
    this.raf = requestAnimationFrame(() => this.frame());
  }

  private frame(): void {
    this.raf = 0;
    const sim = this.sim;
    let finished = false;
    let ran = false;
    if (sim && tngGraphRunning(sim)) {
      const t0 = performance.now();
      const budget = sim.model.nodes.length > 1000 ? 9 : 6;
      let ticks = 0;
      do {
        if (!tngGraphTick(sim)) {
          finished = true;
          break;
        }
        ticks++;
      } while (ticks < 6 && performance.now() - t0 < budget);
      ran = ticks > 0;
      if (!tngGraphRunning(sim)) finished = true;
      if (this.autoFit && (finished || sim.ticks % 6 === 0)) this.fitView();
    }
    // with reduced motion nothing is drawn while the layout settles, only the end result
    const quiet = this.reduced && ran && !finished && !this.gesture;
    if ((this.dirty || ran) && !quiet) {
      this.dirty = false;
      this.render();
    }
    if (finished) this.layoutEnd.emit();
    if ((ran && !finished) || (this.dirty && !quiet)) this.raf = requestAnimationFrame(() => this.frame());
  }

  private render(): void {
    if (this.useCanvas()) this.draw();
    this.version.update((v) => v + 1);
    this.drawMinimap();
  }

  // ---------- view ----------

  private fitView(): void {
    const s = this.size();
    const b = tngGraphBounds(this.model().nodes);
    this.view.set(tngGraphFit(b, s.w, s.h, 30, this.minZoom(), Math.min(2, this.maxZoom())));
  }

  private zoomBy(factor: number, px?: number, py?: number): void {
    this.autoFit = false;
    const s = this.size();
    this.view.update((v) => tngGraphZoomAt(v, factor, px ?? s.w / 2, py ?? s.h / 2, this.minZoom(), this.maxZoom()));
  }

  private local(e: { clientX: number; clientY: number }): { x: number; y: number } {
    const r = this.vp()?.nativeElement.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  }

  private hitAt(sx: number, sy: number): number {
    const g = tngGraphToGraph(this.view(), sx, sy);
    return tngGraphHit(this.model().nodes, g.x, g.y, 3 / this.view().k);
  }

  // ---------- pointer ----------

  protected onWheel(e: WheelEvent): void {
    const mode = this.wheelZoom();
    if (mode === 'off') return;
    if (mode === 'ctrl' && !e.ctrlKey && !e.metaKey) {
      this.hint.set(true);
      if (this.hintTimer) clearTimeout(this.hintTimer);
      this.hintTimer = setTimeout(() => this.hint.set(false), 1400);
      return;
    }
    e.preventDefault();
    const p = this.local(e);
    const unit = e.deltaMode === 1 ? 0.05 : e.deltaMode === 2 ? 1 : 0.0022;
    this.zoomBy(Math.exp(-e.deltaY * unit * (e.ctrlKey ? 2 : 1)), p.x, p.y);
  }

  protected onDown(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try {
      this.vp()?.nativeElement.setPointerCapture?.(e.pointerId);
    } catch {
      // the pointer is already gone; dragging still works while it stays over the graph
    }
    const p = this.local(e);
    this.pointers.set(e.pointerId, p);
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
      this.gesture = null;
      return;
    }
    const hit = this.hitAt(p.x, p.y);
    const v = this.view();
    const n = hit >= 0 ? this.model().nodes[hit] : null;
    const g = tngGraphToGraph(v, p.x, p.y);
    this.gesture = { kind: n ? 'node' : 'pan', index: hit, sx: p.x, sy: p.y, ox: n ? n.x - g.x : 0, oy: n ? n.y - g.y : 0, vx: v.x, vy: v.y, moved: false, pointer: e.pointerId };
  }

  protected onMove(e: PointerEvent): void {
    const p = this.local(e);
    if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, p);
    if (this.pinch && this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      this.zoomBy(d / this.pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      this.pinch.d = d;
      return;
    }
    const g = this.gesture;
    if (g && g.pointer === e.pointerId) {
      if (!g.moved && Math.hypot(p.x - g.sx, p.y - g.sy) > 4) g.moved = true;
      if (!g.moved) return;
      if (g.kind === 'pan') {
        this.autoFit = false;
        this.view.update((v) => ({ ...v, x: g.vx + p.x - g.sx, y: g.vy + p.y - g.sy }));
      } else {
        const n = this.model().nodes[g.index];
        const q = tngGraphToGraph(this.view(), p.x, p.y);
        n.x = q.x + g.ox;
        n.y = q.y + g.oy;
        n.vx = 0;
        n.vy = 0;
        n.fixed = true;
        if (this.sim) {
          this.sim.alphaTarget = 0.25;
          tngGraphReheat(this.sim, 0.25);
        }
        this.hover.set(g.index);
        this.markDirty();
      }
      return;
    }
    if (e.pointerType === 'mouse' && e.buttons === 0) this.hover.set(this.hitAt(p.x, p.y));
  }

  protected onUp(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    try {
      this.vp()?.nativeElement.releasePointerCapture?.(e.pointerId);
    } catch {
      // not captured
    }
    if (this.pinch) {
      if (this.pointers.size < 2) this.pinch = null;
      this.gesture = null;
      return;
    }
    const g = this.gesture;
    if (!g || g.pointer !== e.pointerId) return;
    this.gesture = null;
    if (this.sim) this.sim.alphaTarget = 0;
    if (g.kind === 'node') {
      const n = this.model().nodes[g.index];
      if (g.moved) {
        this.nodeMove.emit({ node: n.source, x: n.x, y: n.y });
        this.announce(`${n.label}, ${this.t().pinned}`);
      } else {
        this.focusIdx.set(g.index);
        this.toggle(g.index, true);
      }
    } else if (!g.moved && this.selected().length && this.selectionMode() !== 'none') {
      this.selected.set([]);
    }
    this.markDirty();
  }

  protected onCancel(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinch = null;
    if (this.gesture?.pointer === e.pointerId) {
      this.gesture = null;
      if (this.sim) this.sim.alphaTarget = 0;
    }
  }

  protected onLeave(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && !this.gesture) this.hover.set(-1);
  }

  protected onDouble(e: MouseEvent): void {
    const p = this.local(e);
    const i = this.hitAt(p.x, p.y);
    if (i >= 0) this.togglePin(i);
    else this.fit();
  }

  protected onMinimap(e: PointerEvent): void {
    const c = this.mm()?.nativeElement;
    const b = tngGraphBounds(this.model().nodes);
    if (!c || !b) return;
    const r = c.getBoundingClientRect();
    const sc = this.miniScale(b, c.width, c.height);
    const gx = ((e.clientX - r.left) * (c.width / r.width) - sc.ox) / sc.s + b.minX;
    const gy = ((e.clientY - r.top) * (c.height / r.height) - sc.oy) / sc.s + b.minY;
    this.autoFit = false;
    const s = this.size();
    this.view.update((v) => tngGraphCenterOn(v, gx, gy, s.w, s.h));
  }

  // ---------- selection, focus, keyboard ----------

  private toggle(i: number, fromPointer: boolean): void {
    const n = this.model().nodes[i];
    if (!n) return;
    const mode = this.selectionMode();
    let now = false;
    if (mode !== 'none') {
      const cur = this.selected();
      const has = cur.includes(n.id);
      now = !has;
      if (mode === 'single') this.selected.set(has ? [] : [n.id]);
      else this.selected.set(has ? cur.filter((x) => x !== n.id) : [...cur, n.id]);
    }
    this.nodeClick.emit({ node: n.source, selected: now });
    if (!fromPointer || mode !== 'none') this.announce(this.describe(i));
  }

  private togglePin(i: number): void {
    const n = this.model().nodes[i];
    if (!n) return;
    n.fixed = !n.fixed;
    if (!n.fixed && this.sim) tngGraphReheat(this.sim, 0.3);
    this.announce(this.describe(i));
    this.markDirty();
  }

  private moveFocus(i: number): void {
    const n = this.model().nodes[i];
    if (!n) return;
    this.focusIdx.set(i);
    const v = this.view();
    const s = this.size();
    const sx = n.x * v.k + v.x;
    const sy = n.y * v.k + v.y;
    if (sx < 24 || sy < 24 || sx > s.w - 24 || sy > s.h - 24) this.view.set(tngGraphCenterOn(v, n.x, n.y, s.w, s.h));
    this.announce(this.describe(i));
  }

  private describe(i: number): string {
    const m = this.model();
    const n = m.nodes[i];
    const t = this.t();
    const names = m.neighbors[i].map((j) => m.nodes[j].label);
    const parts = [n.label];
    if (n.group) parts.push(tngGraphFormat(t.nodeGroup, { group: n.group }));
    parts.push(names.length === 0 ? t.noConnections : names.length === 1 ? t.connectionOne : tngGraphFormat(t.connections, { n: names.length }));
    let text = parts.join(', ');
    if (names.length) text += ': ' + names.slice(0, 5).join(', ') + (names.length > 5 ? ', ' + tngGraphFormat(t.more, { n: names.length - 5 }) : '');
    if (this.selIds().has(n.id)) text += `, ${t.selected}`;
    if (n.fixed) text += `, ${t.pinned}`;
    return text;
  }

  private announce(text: string): void {
    // a trailing space makes the same sentence announce again
    this.live.set(this.live() === text ? text + ' ' : text);
  }

  protected onKey(e: KeyboardEvent): void {
    if (e.target !== this.vp()?.nativeElement || e.ctrlKey || e.metaKey) return;
    const m = this.model();
    const count = m.nodes.length;
    if (!count) return;
    const cur = this.focusIdx();
    const start = (): number => {
      const sel = this.selected()[0];
      return (sel === undefined ? undefined : m.byId.get(sel)) ?? 0;
    };
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const dir = arrows[e.key];
    if (dir) {
      e.preventDefault();
      if (e.altKey) {
        this.autoFit = false;
        this.view.update((v) => ({ ...v, x: v.x - dir[0] * 60, y: v.y - dir[1] * 60 }));
      } else if (cur < 0) this.moveFocus(start());
      else {
        const j = tngGraphNavigate(m, cur, dir[0], dir[1]);
        if (j >= 0) this.moveFocus(j);
        else this.announce(this.t().noNeighbour);
      }
      return;
    }
    switch (e.key) {
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (cur >= 0) this.toggle(cur, false);
        else this.moveFocus(start());
        break;
      case '+':
      case '=':
        e.preventDefault();
        this.zoomIn();
        break;
      case '-':
      case '_':
        e.preventDefault();
        this.zoomOut();
        break;
      case '0':
        e.preventDefault();
        this.fit();
        break;
      case 'Home':
        e.preventDefault();
        this.moveFocus(0);
        break;
      case 'End':
        e.preventDefault();
        this.moveFocus(count - 1);
        break;
      case 'PageDown':
        e.preventDefault();
        this.moveFocus(cur < 0 ? 0 : (cur + 1) % count);
        break;
      case 'PageUp':
        e.preventDefault();
        this.moveFocus(cur < 0 ? count - 1 : (cur - 1 + count) % count);
        break;
      case 'p':
      case 'P':
        if (cur >= 0) this.togglePin(cur);
        break;
      case 'Escape':
        if (this.selected().length) {
          e.preventDefault();
          this.selected.set([]);
        } else this.focusIdx.set(-1);
        break;
    }
  }

  // ---------- search ----------

  protected onSearch(value: string): void {
    this.query.set(value);
    this.searchCursor = -1;
    const n = tngGraphSearch(this.model(), value).length;
    if (value.trim()) this.announce(n ? tngGraphFormat(this.t().matches, { n }) : this.t().noMatches);
  }

  protected searchNext(e: Event): void {
    e.preventDefault();
    const list = this.matches();
    if (!list.length) return;
    this.searchCursor = (this.searchCursor + 1) % list.length;
    this.focusNode(this.model().nodes[list[this.searchCursor]].id);
  }

  protected clearSearch(): void {
    this.query.set('');
    this.searchCursor = -1;
  }

  // ---------- template helpers ----------

  protected nodeAt(i: number): TngGraphSimNode {
    return this.model().nodes[i];
  }

  protected groupColor(gi: number): string {
    const p = this.palette();
    return gi < 0 || !p.length ? 'var(--tng-primary)' : p[gi % p.length];
  }

  protected fill(n: TngGraphSimNode): string {
    return this.groupColor(n.groupIndex);
  }

  protected swatch(gi: number): string {
    return tngGraphShapePath(tngGraphShapeOf(gi), 7);
  }

  protected shapeD(n: TngGraphSimNode): string {
    const shape = tngGraphShapeOf(n.groupIndex);
    const key = `${shape}|${n.r}`;
    let d = this.pathStrings.get(key);
    if (!d) {
      d = tngGraphShapePath(shape, n.r);
      this.pathStrings.set(key, d);
    }
    return d;
  }

  protected nodeCls(n: TngGraphSimNode): string {
    const set = this.hlSet();
    let c = 'tng-graph__node';
    if (set && !set.has(n.index)) c += ' is-dim';
    if (this.selIds().has(n.id)) c += ' is-selected';
    if (n.fixed) c += ' is-pinned';
    if (this.query() && this.matchSet().has(n.index)) c += ' is-match';
    if (this.vpFocused() && this.focusIdx() === n.index) c += ' is-focus';
    return c;
  }

  protected linkCls(l: TngGraphSimLink): string {
    const h = this.hlIndex();
    if (h < 0) return '';
    return l.source === h || l.target === h ? 'is-hl' : 'is-dim';
  }

  protected linkW(l: TngGraphSimLink): number {
    return tngGraphLinkWidth(l.weight, this.model().weightRange);
  }

  protected loop(l: TngGraphSimLink): string {
    const n = this.nodeAt(l.source);
    return tngGraphLoopPath(n.x, n.y, n.r);
  }

  protected arrow(l: TngGraphSimLink): string {
    const a = this.nodeAt(l.source);
    const b = this.nodeAt(l.target);
    return tngGraphArrow(a.x, a.y, b.x, b.y, b.r).path;
  }

  protected labelOn(n: TngGraphSimNode): boolean {
    const mode = this.labels();
    const set = this.hlSet();
    if (this.hlIndex() === n.index || this.selIds().has(n.id) || (this.query() && this.matchSet().has(n.index))) return true;
    if (mode === 'never') return false;
    if (set && set.has(n.index) && set.size <= 14) return true;
    if (mode === 'always') return true;
    return this.model().nodes.length <= 40 || this.view().k >= 1.8;
  }

  // ---------- canvas ----------

  private palette_(): Colors {
    if (this.colors) return this.colors;
    const cs = getComputedStyle(this.host.nativeElement);
    const read = (name: string, fallback: string): string => cs.getPropertyValue(name).trim() || fallback;
    const probe = this.probe()?.nativeElement;
    const resolve = (css: string): string => {
      if (!probe) return css;
      probe.style.color = '';
      probe.style.color = css;
      return getComputedStyle(probe).color || css;
    };
    this.colors = {
      text: resolve(read('--tng-text', '#0f172a')),
      link: resolve(read('--tng-border-strong', '#94a3b8')),
      surface: resolve(read('--tng-surface', '#ffffff')),
      primary: resolve(read('--tng-primary', '#2563eb')),
      font: cs.fontFamily || 'sans-serif',
      groups: this.palette().map(resolve),
      neutral: resolve('var(--tng-primary)'),
    };
    return this.colors;
  }

  private unit(shape: TngGraphShape): Path2D {
    let p = this.paths.get(shape);
    if (!p) {
      p = new Path2D(tngGraphShapePath(shape, 1));
      this.paths.set(shape, p);
    }
    return p;
  }

  private nodeColor(n: TngGraphSimNode, c: Colors): string {
    return n.groupIndex < 0 || !c.groups.length ? c.neutral : (c.groups[n.groupIndex % c.groups.length] ?? c.neutral);
  }

  private draw(): void {
    const canvas = this.cv()?.nativeElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { w, h } = this.size();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const c = this.palette_();
    const m = this.model();
    const v = this.view();
    const hl = this.hlIndex();
    const set = this.hlSet();
    const sel = this.selIds();
    const k = v.k;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * k, 0, 0, dpr * k, v.x * dpr, v.y * dpr);

    // links: bucket by thickness and highlight state, then one stroke per bucket
    const buckets: number[][] = Array.from({ length: 8 }, () => []);
    for (const l of m.links) {
      if (l.self) continue;
      const wb = Math.max(0, Math.min(3, Math.round(tngGraphLinkWidth(l.weight, m.weightRange) - 1)));
      const state = hl >= 0 && (l.source === hl || l.target === hl) ? 1 : 0;
      buckets[state * 4 + wb].push(l.index);
    }
    ctx.lineCap = 'round';
    for (let b = 0; b < 8; b++) {
      if (!buckets[b].length) continue;
      const highlighted = b >= 4;
      ctx.beginPath();
      for (const li of buckets[b]) {
        const l = m.links[li];
        const s = m.nodes[l.source];
        const t = m.nodes[l.target];
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(t.x, t.y);
      }
      ctx.lineWidth = (1 + (b % 4)) / k;
      ctx.strokeStyle = highlighted ? c.primary : c.link;
      ctx.globalAlpha = hl >= 0 && !highlighted ? 0.14 : highlighted ? 1 : 0.75;
      ctx.stroke();
    }
    // arrow heads and loops of links to the same node
    for (const state of [0, 1]) {
      ctx.globalAlpha = hl >= 0 && state === 0 ? 0.2 : 1;
      ctx.fillStyle = state ? c.primary : c.link;
      ctx.strokeStyle = state ? c.primary : c.link;
      ctx.lineWidth = 1.5 / k;
      ctx.beginPath();
      for (const l of m.links) {
        if ((hl >= 0 && (l.source === hl || l.target === hl) ? 1 : 0) !== state) continue;
        if (l.self) {
          const n = m.nodes[l.source];
          ctx.stroke(new Path2D(tngGraphLoopPath(n.x, n.y, n.r)));
        } else if (l.directed) {
          const a = tngGraphArrow(m.nodes[l.source].x, m.nodes[l.source].y, m.nodes[l.target].x, m.nodes[l.target].y, m.nodes[l.target].r);
          ctx.moveTo(a.tipX, a.tipY);
          ctx.lineTo(a.ax, a.ay);
          ctx.lineTo(a.bx, a.by);
          ctx.closePath();
        }
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // nodes
    const matches = this.matchSet();
    const searching = !!this.query().trim();
    const focus = this.vpFocused() ? this.focusIdx() : -1;
    for (const n of m.nodes) {
      const dim = !!set && !set.has(n.index);
      ctx.globalAlpha = dim ? 0.2 : 1;
      ctx.setTransform(dpr * k * n.r, 0, 0, dpr * k * n.r, (v.x + n.x * k) * dpr, (v.y + n.y * k) * dpr);
      const path = this.unit(tngGraphShapeOf(n.groupIndex));
      ctx.fillStyle = this.nodeColor(n, c);
      ctx.fill(path);
      ctx.lineWidth = 1.5 / (k * n.r);
      ctx.strokeStyle = c.surface;
      ctx.stroke(path);
      if (sel.has(n.id) || (searching && matches.has(n.index))) {
        ctx.lineWidth = 3 / (k * n.r);
        ctx.strokeStyle = c.text;
        ctx.beginPath();
        ctx.arc(0, 0, 1.45, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (n.fixed) {
        ctx.fillStyle = c.text;
        ctx.beginPath();
        ctx.arc(0.8, -0.8, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (focus === n.index) {
        ctx.lineWidth = 2.5 / (k * n.r);
        ctx.strokeStyle = c.primary;
        ctx.setLineDash([0.5, 0.35]);
        ctx.beginPath();
        ctx.arc(0, 0, 1.75, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.globalAlpha = 1;

    // labels in screen space
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `12px ${c.font}`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const n of m.nodes) {
      if (!this.labelOn(n)) continue;
      const sx = n.x * k + v.x;
      const sy = n.y * k + v.y + n.r * k + 13;
      if (sx < -40 || sy < -10 || sx > w + 40 || sy > h + 20) continue;
      ctx.globalAlpha = set && !set.has(n.index) ? 0.3 : 1;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = c.surface;
      ctx.strokeText(n.label, sx, sy);
      ctx.fillStyle = c.text;
      ctx.fillText(n.label, sx, sy);
    }
    ctx.globalAlpha = 1;
  }

  private miniScale(b: { minX: number; minY: number; maxX: number; maxY: number }, w: number, h: number): { s: number; ox: number; oy: number } {
    const bw = Math.max(1, b.maxX - b.minX);
    const bh = Math.max(1, b.maxY - b.minY);
    const s = Math.min((w - 8) / bw, (h - 8) / bh);
    return { s, ox: (w - bw * s) / 2, oy: (h - bh * s) / 2 };
  }

  private drawMinimap(): void {
    const canvas = this.mm()?.nativeElement;
    const ctx = canvas?.getContext('2d');
    const b = tngGraphBounds(this.model().nodes);
    if (!canvas || !ctx || !b) return;
    const c = this.palette_();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sc = this.miniScale(b, canvas.width, canvas.height);
    const px = (x: number): number => (x - b.minX) * sc.s + sc.ox;
    const py = (y: number): number => (y - b.minY) * sc.s + sc.oy;
    for (const n of this.model().nodes) {
      ctx.fillStyle = this.nodeColor(n, c);
      ctx.fillRect(px(n.x) - 1, py(n.y) - 1, 2.5, 2.5);
    }
    const v = this.view();
    const s = this.size();
    const tl = tngGraphToGraph(v, 0, 0);
    const br = tngGraphToGraph(v, s.w, s.h);
    ctx.strokeStyle = c.primary;
    ctx.lineWidth = 1.5;
    const x0 = Math.max(0, px(tl.x));
    const y0 = Math.max(0, py(tl.y));
    const x1 = Math.min(canvas.width, px(br.x));
    const y1 = Math.min(canvas.height, py(br.y));
    if (x1 > x0 && y1 > y0) ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  }
}
