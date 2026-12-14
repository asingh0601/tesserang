import { DOCUMENT, NgClass, NgTemplateOutlet } from '@angular/common';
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
import { TngI18n, TngIcon, tngText } from 'tesserang';
import {
  TngFlowConnection,
  TngFlowConnectionValidator,
  TngFlowDirection,
  TngFlowEdge,
  TngFlowEdgeType,
  TngFlowHistory,
  TngFlowNode,
  TngFlowPort,
  TngFlowViewport,
  tngFlowBounds,
  tngFlowBoxSelect,
  tngFlowEdgeEnds,
  tngFlowEdgePath,
  tngFlowFit,
  tngFlowNodeSize,
  tngFlowPortFraction,
  tngFlowPortPosition,
  tngFlowPorts,
  tngFlowValidateConnection,
  tngFlowZoomAt,
  tngLayoutFlow,
} from './flow-geometry';

/** The texts of the editor. `{0}`, `{1}` and `{2}` are replaced by names or numbers. */
export interface TngFlowLabels {
  canvas: string;
  node: string;
  zoomIn: string;
  zoomOut: string;
  fitView: string;
  lock: string;
  unlock: string;
  undo: string;
  redo: string;
  minimap: string;
  nodesSelected: string;
  edgeSelected: string;
  selectionCleared: string;
  moved: string;
  deleted: string;
  connected: string;
  connectStart: string;
  connectTarget: string;
  connectNone: string;
  connectCancel: string;
  connectRefused: string;
  duplicated: string;
  undone: string;
  redone: string;
  locked: string;
  unlocked: string;
  selected: string;
}

/** The English texts. */
export const TNG_FLOW_LABELS: TngFlowLabels = {
  canvas: 'Flow diagram',
  node: 'node',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fitView: 'Fit view',
  lock: 'Lock editing',
  unlock: 'Unlock editing',
  undo: 'Undo',
  redo: 'Redo',
  minimap: 'Mini-map',
  nodesSelected: '{0} selected',
  edgeSelected: 'Connection from {0} to {1} selected',
  selectionCleared: 'Selection cleared',
  moved: '{0} moved to {1}, {2}',
  deleted: '{0} deleted',
  connected: 'Connected {0} to {1}',
  connectStart: 'Connecting from {0}. Press Tab to choose a target, Enter to connect, Escape to cancel.',
  connectTarget: 'Target {0}. Press Enter to connect, Tab for the next, Escape to cancel.',
  connectNone: 'No node can be connected to {0}.',
  connectCancel: 'Connection cancelled.',
  connectRefused: 'These cannot be connected.',
  duplicated: '{0} duplicated',
  undone: 'Undone',
  redone: 'Redone',
  locked: 'Editing locked',
  unlocked: 'Editing unlocked',
  selected: 'selected',
};

/** What a custom `#node` template receives. */
export interface TngFlowNodeContext {
  /** The node. */
  $implicit: TngFlowNode;
  /** Whether the node is selected. */
  selected: boolean;
}

/** What `selectionChange` emits. */
export interface TngFlowSelection {
  /** Ids of the selected nodes. */
  nodes: string[];
  /** Ids of the selected edges. */
  edges: string[];
}

interface Snapshot {
  nodes: TngFlowNode[];
  edges: TngFlowEdge[];
}

interface NodeView {
  node: TngFlowNode;
  width: number;
  height: number;
  inputs: { port: TngFlowPort; top: number }[];
  outputs: { port: TngFlowPort; top: number }[];
}

interface EdgeView {
  edge: TngFlowEdge;
  d: string;
  lx: number;
  ly: number;
}

interface EdgeCache {
  edge: TngFlowEdge;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  type: string;
  view: EdgeView;
}

interface Preview {
  d: string;
  valid: boolean;
}

interface Hover {
  nodeId: string;
  portId: string;
  side: 'input' | 'output';
  valid: boolean;
}

type Gesture =
  | { kind: 'pan'; id: number; sx: number; sy: number; vp: TngFlowViewport; moved: boolean; clearOnTap: boolean }
  | {
      kind: 'drag';
      id: number;
      sx: number;
      sy: number;
      origins: Map<string, { x: number; y: number }>;
      before: Snapshot;
      moved: boolean;
      nodeId: string;
      tapSelect: boolean;
    }
  | { kind: 'box'; id: number; start: { x: number; y: number }; additive: boolean; base: Set<string> }
  | { kind: 'connect'; id: number; side: 'input' | 'output'; nodeId: string; portId: string; anchor: { x: number; y: number } }
  | { kind: 'pinch'; dist: number; mid: { x: number; y: number }; vp: TngFlowViewport };

interface KbConnect {
  source: string;
  candidates: { nodeId: string; portId: string; sourcePort: string }[];
  index: number;
}

let nextUid = 0;
const NO_CLASSES: Record<string, boolean> = {};

function fmt(text: string, ...args: (string | number)[]): string {
  return text.replace(/\{(\d)\}/g, (_, i) => String(args[+i] ?? ''));
}

function sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}

/**
 * A node and edge diagram editor: nodes are HTML, edges are SVG, nothing else is needed.
 * Drag the background to pan, Ctrl and wheel or pinch to zoom, drag nodes to move them, drag from an output port to an input
 * port to connect. Shift and drag on the background selects with a box; Ctrl or Shift click adds to the selection.
 * Keyboard: Tab to a node, arrows move it, Space toggles its selection, Enter starts a connection (Tab picks the target,
 * Enter confirms, Escape cancels), E selects the next connection of the node, Delete removes the selection, Ctrl+Z and
 * Ctrl+Y undo and redo, Ctrl+D duplicates, Ctrl+C and Ctrl+V copy and paste, Ctrl+A selects all, plus and minus zoom.
 *
 * @example
 * ```html
 * <tng-flow-editor #flow [(nodes)]="nodes" [edges]="edges" [readonly]="true" [minimap]="true" />
 * ```
 */
@Component({
  selector: 'tng-flow-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgClass, NgTemplateOutlet, TngIcon],
  host: {
    class: 'tng-flow',
    '[class.tng-flow--readonly]': 'readonly()',
    '[class.tng-flow--locked]': 'locked()',
  },
  templateUrl: './flow-editor.html',
  styleUrl: './flow-editor.scss',
})
export class TngFlowEditor {
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly canvasRef = viewChild<ElementRef<HTMLElement>>('canvas');
  private readonly minimapRef = viewChild<ElementRef<SVGSVGElement>>('minimapSvg');

  /** The nodes. Two-way: `[(nodes)]` keeps your array in step with drags, deletes and pastes (each change is a new array). */
  readonly nodes = model<TngFlowNode[]>([]);
  /** The edges. Two-way, like `nodes`. */
  readonly edges = model<TngFlowEdge[]>([]);
  /** Pan and zoom. Two-way. */
  readonly viewport = model<TngFlowViewport>({ x: 0, y: 0, zoom: 1 });
  /** Locks editing from the controls panel (moving, connecting, deleting); panning, zooming and selecting still work. Two-way. */
  readonly locked = model(false);
  /** Shows the diagram only: no moving, connecting, deleting or undo; panning, zooming and selecting still work. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Snap size in diagram units for moving nodes (0 turns snapping off). Arrow keys move by this size (10 when off). */
  readonly grid = input(0, { transform: numberAttribute });
  /** Shows the mini-map. */
  readonly minimap = input(false, { transform: booleanAttribute });
  /** Shows the controls panel (zoom, fit, lock, undo and redo). */
  readonly controls = input(true, { transform: booleanAttribute });
  /** Canvas background pattern. */
  readonly background = input<'dots' | 'grid' | 'none'>('dots');
  /** Smallest zoom. */
  readonly minZoom = input(0.2, { transform: numberAttribute });
  /** Largest zoom. */
  readonly maxZoom = input(2, { transform: numberAttribute });
  /** Your own connection check. Return `false` to refuse; self loops and duplicate edges are always refused. */
  readonly isValidConnection = input<TngFlowConnectionValidator | null>(null);
  /** The shape of edges made by connecting and of edges without a `type`. */
  readonly defaultEdgeType = input<TngFlowEdgeType>('bezier');
  /** How many steps undo remembers. */
  readonly historyLimit = input(100, { transform: numberAttribute });
  /** Fits the diagram into view once it is first shown. */
  readonly fitOnInit = input(true, { transform: booleanAttribute });
  /** Accessible name of the canvas. */
  readonly ariaLabel = input<string>('');
  /** Texts, merged over the English defaults (for translation). */
  readonly labels = input<Partial<TngFlowLabels>>({});

  /** Emits the connection a user made (the edge is added for you). */
  readonly connect = output<TngFlowConnection>();
  /** Emits the node a user clicked or tapped (not at the end of a drag). */
  readonly nodeClick = output<TngFlowNode>();
  /** Emits the edge a user clicked. */
  readonly edgeClick = output<TngFlowEdge>();
  /** Emits the ids of the selected nodes and edges whenever the selection changes. */
  readonly selectionChange = output<TngFlowSelection>();

  /** Template for a node's content: `<ng-template #node let-node let-selected="selected">`. Ports stay drawn by the editor. */
  readonly nodeTpl = contentChild<TemplateRef<TngFlowNodeContext>>('node');

  protected readonly uid = `tng-flow-${nextUid++}`;
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly selectedNodes = signal<ReadonlySet<string>>(new Set());
  protected readonly selectedEdges = signal<ReadonlySet<string>>(new Set());
  protected readonly preview = signal<Preview | null>(null);
  protected readonly hover = signal<Hover | null>(null);
  protected readonly boxRect = signal<{ x: number; y: number; width: number; height: number } | null>(null);
  protected readonly kbConnect = signal<KbConnect | null>(null);
  protected readonly live = signal('');
  protected readonly panning = signal(false);
  protected readonly spaceDown = signal(false);
  /** Whether undo has a step to go back to. */
  readonly canUndo = signal(false);
  /** Whether redo has a step to go forward to. */
  readonly canRedo = signal(false);

  private readonly i18n = inject(TngI18n);
  protected readonly text = computed<TngFlowLabels>(() => {
    const mine = this.labels();
    const out = { ...TNG_FLOW_LABELS };
    for (const k of Object.keys(TNG_FLOW_LABELS) as (keyof TngFlowLabels)[]) {
      out[k] = tngText(this.i18n, `tng.flowEditor.labels.${k}`, mine[k], TNG_FLOW_LABELS[k]);
    }
    return out;
  });
  protected readonly editable = computed(() => !this.readonly() && !this.locked());

  private history = new TngFlowHistory<Snapshot>(100);
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private gesture: Gesture | null = null;
  private rect: DOMRect | null = null;
  private clipboard: Snapshot | null = null;
  private pasteCount = 0;
  private lastKeyMove = 0;
  private fitted = false;
  private readonly nodeViewCache = new WeakMap<TngFlowNode, NodeView>();
  private edgeCache = new Map<string, EdgeCache>();

  protected readonly nodeViews = computed<NodeView[]>(() =>
    this.nodes().map((node) => {
      let v = this.nodeViewCache.get(node);
      if (!v) {
        const { width, height } = tngFlowNodeSize(node);
        const p = tngFlowPorts(node);
        v = {
          node,
          width,
          height,
          inputs: p.inputs.map((port, i) => ({ port, top: tngFlowPortFraction(i, p.inputs.length) * 100 })),
          outputs: p.outputs.map((port, i) => ({ port, top: tngFlowPortFraction(i, p.outputs.length) * 100 })),
        };
        this.nodeViewCache.set(node, v);
      }
      return v;
    }),
  );

  private readonly nodeMap = computed(() => new Map(this.nodes().map((n) => [n.id, n] as const)));

  protected readonly edgeViews = computed<EdgeView[]>(() => {
    const map = this.nodeMap();
    const fallback = this.defaultEdgeType();
    const next = new Map<string, EdgeCache>();
    const out: EdgeView[] = [];
    for (const edge of this.edges()) {
      const ends = tngFlowEdgeEnds(edge, map);
      if (!ends) continue;
      const type = edge.type ?? fallback;
      const old = this.edgeCache.get(edge.id);
      if (old && old.edge === edge && old.sx === ends.sx && old.sy === ends.sy && old.tx === ends.tx && old.ty === ends.ty && old.type === type) {
        next.set(edge.id, old);
        out.push(old.view);
        continue;
      }
      const p = tngFlowEdgePath(ends.sx, ends.sy, ends.tx, ends.ty, type);
      const view: EdgeView = { edge, d: p.d, lx: p.lx, ly: p.ly };
      next.set(edge.id, { edge, ...ends, type, view });
      out.push(view);
    }
    this.edgeCache = next;
    return out;
  });

  protected readonly worldTransform = computed(() => {
    const v = this.viewport();
    return `translate(${v.x}px, ${v.y}px) scale(${v.zoom})`;
  });

  protected readonly canvasVars = computed(() => {
    const v = this.viewport();
    let s = (this.grid() > 0 ? this.grid() : 22) * v.zoom;
    while (s < 12) s *= 2;
    return { size: s, x: v.x, y: v.y, hit: 18 / v.zoom };
  });

  protected readonly minimapView = computed(() => {
    const v = this.viewport();
    const size = this.size();
    const b = tngFlowBounds(this.nodes()) ?? { x: 0, y: 0, width: 200, height: 120 };
    const vx = -v.x / v.zoom;
    const vy = -v.y / v.zoom;
    const vw = Math.max(1, size.width) / v.zoom;
    const vh = Math.max(1, size.height) / v.zoom;
    const x1 = Math.min(b.x, vx);
    const y1 = Math.min(b.y, vy);
    const x2 = Math.max(b.x + b.width, vx + vw);
    const y2 = Math.max(b.y + b.height, vy + vh);
    const padX = (x2 - x1) * 0.06;
    const padY = (y2 - y1) * 0.06;
    const ux = x1 - padX;
    const uy = y1 - padY;
    const uw = x2 - x1 + padX * 2;
    const uh = y2 - y1 + padY * 2;
    return { ux, uy, uw, uh, vx, vy, vw, vh, box: `${ux} ${uy} ${uw} ${uh}` };
  });

  constructor() {
    effect(() => {
      const limit = this.historyLimit();
      untracked(() => {
        this.history = new TngFlowHistory<Snapshot>(limit);
        this.syncHistory();
      });
    });

    // Drop selected ids that no longer exist (the app replaced the arrays, or undo removed them).
    effect(() => {
      const ids = new Set(this.nodes().map((n) => n.id));
      const eids = new Set(this.edges().map((e) => e.id));
      untracked(() => {
        const sn = this.selectedNodes();
        const se = this.selectedEdges();
        const nn = [...sn].filter((i) => ids.has(i));
        const ee = [...se].filter((i) => eids.has(i));
        if (nn.length !== sn.size || ee.length !== se.size) this.setSelection(nn, ee, false);
      });
    });

    // Fit the diagram into view once there are nodes and a measured canvas.
    effect(() => {
      const size = this.size();
      const count = this.nodes().length;
      if (this.fitted || !this.fitOnInit() || !count || size.width <= 0) return;
      untracked(() => {
        this.fitted = true;
        this.fitView();
      });
    });

    afterNextRender(() => {
      const canvas = this.canvasRef()?.nativeElement;
      if (!canvas) return;
      const measure = () => this.size.set({ width: canvas.clientWidth, height: canvas.clientHeight });
      measure();
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(measure);
        ro.observe(canvas);
        this.destroyRef.onDestroy(() => ro.disconnect());
      }
      const onWheel = (e: WheelEvent) => {
        if (!(e.ctrlKey || e.metaKey)) return;
        e.preventDefault();
        const r = canvas.getBoundingClientRect();
        const f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.002));
        const v = this.viewport();
        this.viewport.set(tngFlowZoomAt(v, e.clientX - r.left, e.clientY - r.top, v.zoom * f, this.minZoom(), this.maxZoom()));
      };
      canvas.addEventListener('wheel', onWheel, { passive: false });
      this.destroyRef.onDestroy(() => canvas.removeEventListener('wheel', onWheel));
    });
  }

  // ---------------------------------------------------------------- public methods

  /** Zooms in by one step around the centre. */
  zoomIn(): void {
    this.zoomBy(1.25);
  }

  /** Zooms out by one step around the centre. */
  zoomOut(): void {
    this.zoomBy(0.8);
  }

  /** Pans and zooms so that every node is visible. */
  fitView(): void {
    this.viewport.set(tngFlowFit(tngFlowBounds(this.nodes()), this.size(), 40, this.minZoom(), this.maxZoom()));
  }

  /** Steps back one change. */
  undo(): void {
    if (!this.editable()) return;
    const s = this.history.undo(this.snapshot());
    if (!s) return;
    this.nodes.set(s.nodes);
    this.edges.set(s.edges);
    this.syncHistory();
    this.say(this.text().undone);
  }

  /** Steps forward one change. */
  redo(): void {
    if (!this.editable()) return;
    const s = this.history.redo(this.snapshot());
    if (!s) return;
    this.nodes.set(s.nodes);
    this.edges.set(s.edges);
    this.syncHistory();
    this.say(this.text().redone);
  }

  /** Selects every node. */
  selectAll(): void {
    this.setSelection(this.nodes().map((n) => n.id), []);
  }

  /** Clears the selection. */
  clearSelection(): void {
    this.setSelection([], []);
  }

  /** Deletes the selected nodes and edges, and the edges of deleted nodes. */
  deleteSelection(): void {
    if (!this.editable()) return;
    const sn = this.selectedNodes();
    const se = this.selectedEdges();
    if (!sn.size && !se.size) return;
    const before = this.snapshot();
    const edges = before.edges.filter((e) => !se.has(e.id) && !sn.has(e.source) && !sn.has(e.target));
    const nodes = before.nodes.filter((n) => !sn.has(n.id));
    this.commit(before);
    this.nodes.set(nodes);
    this.edges.set(edges);
    const count = sn.size + before.edges.length - edges.length;
    this.setSelection([], [], false);
    this.say(fmt(this.text().deleted, count));
  }

  /** Copies the selected nodes (and the edges between them) and adds the copies, selected, offset a little. */
  duplicateSelection(): void {
    if (!this.editable()) return;
    const copy = this.copyOf(this.selectedNodes());
    if (copy) this.insert(copy, 1);
  }

  /** Copies the selection to the editor's own clipboard. */
  copySelection(): void {
    const copy = this.copyOf(this.selectedNodes());
    if (copy) {
      this.clipboard = copy;
      this.pasteCount = 0;
    }
  }

  /** Pastes the copied nodes, offset a little more each time. */
  paste(): void {
    if (!this.editable() || !this.clipboard) return;
    this.insert(this.clipboard, ++this.pasteCount);
  }

  /** Arranges all nodes with the layered layout and fits them into view. */
  autoLayout(direction: TngFlowDirection = 'LR'): void {
    if (!this.editable()) return;
    const before = this.snapshot();
    this.commit(before);
    this.nodes.set(tngLayoutFlow(before.nodes, before.edges, { direction }));
    queueMicrotask(() => this.fitView());
  }

  // ---------------------------------------------------------------- helpers used by the template

  protected isSelected(id: string): boolean {
    return this.selectedNodes().has(id);
  }

  protected nodeAria(n: TngFlowNode): string {
    return (n.label || n.id) + (this.selectedNodes().has(n.id) ? ', ' + this.text().selected : '');
  }

  protected portClass(nodeId: string, portId: string, side: 'input' | 'output'): Record<string, boolean> {
    const h = this.hover();
    const g = this.gesture;
    if (!h && g?.kind !== 'connect') return NO_CLASSES;
    return {
      'tng-flow__port--valid': !!h && h.nodeId === nodeId && h.portId === portId && h.side === side && h.valid,
      'tng-flow__port--invalid': !!h && h.nodeId === nodeId && h.portId === portId && h.side === side && !h.valid,
      'tng-flow__port--active': !!g && g.kind === 'connect' && g.nodeId === nodeId && g.portId === portId && g.side === side,
    };
  }

  protected edgeLabelOf(e: TngFlowEdge): string {
    return fmt(this.text().edgeSelected, this.nameOf(e.source), this.nameOf(e.target));
  }

  protected markerEnd(selected: boolean): string {
    return `url(#${this.uid}-arrow${selected ? '-sel' : ''})`;
  }

  protected zoomPercent(): number {
    return Math.round(this.viewport().zoom * 100);
  }

  protected toggleLock(): void {
    this.locked.update((v) => !v);
    this.say(this.locked() ? this.text().locked : this.text().unlocked);
  }

  // ---------------------------------------------------------------- pointer handling

  protected onPointerDown(e: PointerEvent): void {
    if (e.button === 2) return;
    const target = e.target as HTMLElement;
    if (target.closest('.tng-flow__panel')) return;
    const canvas = this.canvasRef()!.nativeElement;
    this.rect = canvas.getBoundingClientRect();
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      canvas.setPointerCapture?.(e.pointerId);
    } catch {
      // Capture is only a convenience.
    }
    if (this.pointers.size === 2) {
      this.startPinch();
      return;
    }
    if (this.pointers.size > 2) return;
    if (this.kbConnect()) this.cancelKbConnect(false);

    const forcePan = this.spaceDown() || e.button === 1;
    const portEl = target.closest<HTMLElement>('[data-port]');
    const nodeEl = target.closest<HTMLElement>('[data-node]');
    const edgeEl = target.closest<HTMLElement>('[data-edge]');
    const mod = e.ctrlKey || e.metaKey || e.shiftKey;

    if (!forcePan && portEl && this.editable()) {
      const nodeId = portEl.dataset['nodeId']!;
      const side = portEl.dataset['side'] as 'input' | 'output';
      const portId = portEl.dataset['portId']!;
      const node = this.nodeMap().get(nodeId);
      const anchor = node && tngFlowPortPosition(node, side, portId);
      if (anchor) {
        this.gesture = { kind: 'connect', id: e.pointerId, side, nodeId, portId, anchor };
        e.preventDefault();
        return;
      }
    }
    if (!forcePan && nodeEl && !this.isInteractive(target, nodeEl)) {
      this.pointerOnNode(e, nodeEl, mod);
      return;
    }
    if (!forcePan && edgeEl) {
      const id = edgeEl.dataset['edge']!;
      const view = this.edges().find((x) => x.id === id);
      const cur = this.selectedEdges();
      if (mod) {
        const next = new Set(cur);
        if (!next.delete(id)) next.add(id);
        this.setSelection(this.selectedNodes(), next);
      } else this.setSelection([], [id]);
      if (view) this.edgeClick.emit(view);
      canvas.focus({ preventScroll: true });
      return;
    }
    if (!forcePan && e.shiftKey) {
      const start = this.toWorld(e.clientX, e.clientY);
      this.gesture = { kind: 'box', id: e.pointerId, start, additive: e.ctrlKey || e.metaKey, base: new Set(this.selectedNodes()) };
      this.boxRect.set({ x: start.x, y: start.y, width: 0, height: 0 });
      return;
    }
    this.gesture = { kind: 'pan', id: e.pointerId, sx: e.clientX, sy: e.clientY, vp: this.viewport(), moved: false, clearOnTap: !mod };
    this.panning.set(true);
    if (!nodeEl) canvas.focus({ preventScroll: true });
  }

  private pointerOnNode(e: PointerEvent, nodeEl: HTMLElement, mod: boolean): void {
    const id = nodeEl.dataset['nodeId']!;
    const sel = this.selectedNodes();
    const was = sel.has(id);
    let tapSelect = false;
    if (mod) {
      const next = new Set(sel);
      if (was) next.delete(id);
      else next.add(id);
      this.setSelection(next, []);
      if (was) {
        nodeEl.focus({ preventScroll: true });
        return;
      }
    } else if (!was) {
      this.setSelection([id], []);
    } else tapSelect = sel.size > 1;
    nodeEl.focus({ preventScroll: true });
    const ids = this.selectedNodes();
    const origins = new Map<string, { x: number; y: number }>();
    for (const n of this.nodes()) if (ids.has(n.id)) origins.set(n.id, { x: n.x, y: n.y });
    this.gesture = {
      kind: 'drag',
      id: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      origins,
      before: this.snapshot(),
      moved: false,
      nodeId: id,
      tapSelect,
    };
    if (!this.editable()) (this.gesture as Extract<Gesture, { kind: 'drag' }>).origins = new Map();
  }

  protected onPointerMove(e: PointerEvent): void {
    if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = this.gesture;
    if (!g) return;
    if (g.kind === 'pinch') {
      this.movePinch();
      return;
    }
    if ('id' in g && g.id !== e.pointerId) return;
    switch (g.kind) {
      case 'pan': {
        const dx = e.clientX - g.sx;
        const dy = e.clientY - g.sy;
        if (!g.moved && Math.hypot(dx, dy) < 3) return;
        g.moved = true;
        this.viewport.set({ ...g.vp, x: g.vp.x + dx, y: g.vp.y + dy });
        break;
      }
      case 'drag': {
        const z = this.viewport().zoom;
        const dx = (e.clientX - g.sx) / z;
        const dy = (e.clientY - g.sy) / z;
        if (!g.moved && Math.hypot(dx * z, dy * z) < 3) return;
        if (!g.origins.size) return;
        g.moved = true;
        const snap = this.grid();
        const place = (v: number) => (snap > 0 ? Math.round(v / snap) * snap : Math.round(v));
        this.nodes.update((list) =>
          list.map((n) => {
            const o = g.origins.get(n.id);
            if (!o) return n;
            const x = place(o.x + dx);
            const y = place(o.y + dy);
            return x === n.x && y === n.y ? n : { ...n, x, y };
          }),
        );
        break;
      }
      case 'box': {
        const cur = this.toWorld(e.clientX, e.clientY);
        this.boxRect.set({
          x: Math.min(g.start.x, cur.x),
          y: Math.min(g.start.y, cur.y),
          width: Math.abs(cur.x - g.start.x),
          height: Math.abs(cur.y - g.start.y),
        });
        const hit = tngFlowBoxSelect(this.nodes(), g.start, cur);
        this.setSelection(g.additive ? [...g.base, ...hit] : hit, [], false);
        break;
      }
      case 'connect': {
        const cur = this.toWorld(e.clientX, e.clientY);
        const drop = this.resolveDrop(e.clientX, e.clientY, g);
        this.hover.set(drop);
        let end = cur;
        if (drop) {
          const tn = this.nodeMap().get(drop.nodeId);
          const p = tn && tngFlowPortPosition(tn, drop.side, drop.portId);
          if (p) end = p;
        }
        const type = this.defaultEdgeType();
        const path = g.side === 'output' ? tngFlowEdgePath(g.anchor.x, g.anchor.y, end.x, end.y, type) : tngFlowEdgePath(end.x, end.y, g.anchor.x, g.anchor.y, type);
        this.preview.set({ d: path.d, valid: !drop || drop.valid });
        break;
      }
    }
  }

  protected onPointerUp(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    const canvas = this.canvasRef()?.nativeElement;
    try {
      canvas?.releasePointerCapture?.(e.pointerId);
    } catch {
      // Already released.
    }
    const g = this.gesture;
    if (!g) return;
    if (g.kind === 'pinch') {
      if (this.pointers.size < 2) this.gesture = null;
      return;
    }
    if (g.id !== e.pointerId) return;
    this.gesture = null;
    switch (g.kind) {
      case 'pan':
        this.panning.set(false);
        if (!g.moved && g.clearOnTap && e.type === 'pointerup') this.clearSelection();
        break;
      case 'drag': {
        if (g.moved) this.commit(g.before);
        else if (e.type === 'pointerup') {
          if (g.tapSelect) this.setSelection([g.nodeId], []);
          const node = this.nodeMap().get(g.nodeId);
          if (node) this.nodeClick.emit(node);
        }
        break;
      }
      case 'box':
        this.boxRect.set(null);
        break;
      case 'connect': {
        const drop = e.type === 'pointerup' ? this.resolveDrop(e.clientX, e.clientY, g) : null;
        this.preview.set(null);
        this.hover.set(null);
        if (drop?.valid) this.makeConnection(this.connectionOf(g, drop));
        else if (drop) this.say(this.text().connectRefused);
        break;
      }
    }
  }

  private startPinch(): void {
    this.finishGesture();
    const [a, b] = [...this.pointers.values()];
    this.gesture = { kind: 'pinch', dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mid: this.localMid(a, b), vp: this.viewport() };
    this.panning.set(false);
  }

  private movePinch(): void {
    const g = this.gesture;
    if (g?.kind !== 'pinch' || this.pointers.size < 2) return;
    const [a, b] = [...this.pointers.values()];
    const dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    const mid = this.localMid(a, b);
    const zoomed = tngFlowZoomAt(g.vp, g.mid.x, g.mid.y, g.vp.zoom * (dist / g.dist), this.minZoom(), this.maxZoom());
    this.viewport.set({ ...zoomed, x: zoomed.x + (mid.x - g.mid.x), y: zoomed.y + (mid.y - g.mid.y) });
  }

  private localMid(a: { x: number; y: number }, b: { x: number; y: number }): { x: number; y: number } {
    const r = this.rect ?? this.canvasRef()!.nativeElement.getBoundingClientRect();
    return { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top };
  }

  /** Ends the running gesture as if the pointer was released where it is. */
  private finishGesture(): void {
    const g = this.gesture;
    this.gesture = null;
    this.boxRect.set(null);
    this.preview.set(null);
    this.hover.set(null);
    this.panning.set(false);
    if (g?.kind === 'drag' && g.moved) this.commit(g.before);
  }

  protected onPointerLeaveCancel(e: PointerEvent): void {
    this.onPointerUp(e);
  }

  private isInteractive(target: HTMLElement, nodeEl: HTMLElement): boolean {
    const el = target.closest('button, a, input, select, textarea, [contenteditable], [data-no-drag]');
    return !!el && nodeEl.contains(el);
  }

  private toWorld(clientX: number, clientY: number): { x: number; y: number } {
    const r = this.rect ?? this.canvasRef()!.nativeElement.getBoundingClientRect();
    const v = this.viewport();
    return { x: (clientX - r.left - v.x) / v.zoom, y: (clientY - r.top - v.y) / v.zoom };
  }

  private resolveDrop(cx: number, cy: number, g: Extract<Gesture, { kind: 'connect' }>): Hover | null {
    const el = this.doc.elementFromPoint?.(cx, cy) as HTMLElement | null;
    if (!el) return null;
    const opposite = g.side === 'output' ? 'input' : 'output';
    const portEl = el.closest<HTMLElement>('[data-port]');
    if (portEl && portEl.dataset['side'] === opposite) {
      const h = { nodeId: portEl.dataset['nodeId']!, portId: portEl.dataset['portId']!, side: opposite as 'input' | 'output', valid: false };
      h.valid = this.check(this.connectionOf(g, h)).valid;
      return h;
    }
    const nodeEl = el.closest<HTMLElement>('[data-node]');
    if (!nodeEl || nodeEl.dataset['nodeId'] === g.nodeId) return null;
    const node = this.nodeMap().get(nodeEl.dataset['nodeId']!);
    if (!node) return null;
    const ports = opposite === 'input' ? tngFlowPorts(node).inputs : tngFlowPorts(node).outputs;
    let first: Hover | null = null;
    for (const p of ports) {
      const h: Hover = { nodeId: node.id, portId: p.id, side: opposite, valid: false };
      h.valid = this.check(this.connectionOf(g, h)).valid;
      if (h.valid) return h;
      first ??= h;
    }
    return first;
  }

  private connectionOf(g: Extract<Gesture, { kind: 'connect' }>, h: { nodeId: string; portId: string }): TngFlowConnection {
    return g.side === 'output'
      ? { source: g.nodeId, sourcePort: g.portId, target: h.nodeId, targetPort: h.portId }
      : { source: h.nodeId, sourcePort: h.portId, target: g.nodeId, targetPort: g.portId };
  }

  private check(c: TngFlowConnection) {
    return tngFlowValidateConnection(c, this.nodes(), this.edges(), this.isValidConnection());
  }

  private makeConnection(c: TngFlowConnection): void {
    if (!this.check(c).valid) {
      this.say(this.text().connectRefused);
      return;
    }
    const before = this.snapshot();
    const taken = new Set(before.edges.map((e) => e.id));
    const id = this.uniqueId(`e-${c.source}-${c.target}`, taken);
    this.commit(before);
    this.edges.set([...before.edges, { id, source: c.source, sourcePort: c.sourcePort, target: c.target, targetPort: c.targetPort, type: this.defaultEdgeType() }]);
    this.connect.emit(c);
    this.say(fmt(this.text().connected, this.nameOf(c.source), this.nameOf(c.target)));
  }

  // ---------------------------------------------------------------- minimap

  protected onMinimapDown(e: PointerEvent): void {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    this.moveFromMinimap(e);
  }

  protected onMinimapMove(e: PointerEvent): void {
    if (e.buttons) {
      e.stopPropagation();
      this.moveFromMinimap(e);
    }
  }

  private moveFromMinimap(e: PointerEvent): void {
    const svg = this.minimapRef()?.nativeElement;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const m = this.minimapView();
    const s = Math.min(r.width / m.uw, r.height / m.uh);
    if (!isFinite(s) || s <= 0) return;
    const wx = m.ux + (e.clientX - r.left - (r.width - m.uw * s) / 2) / s;
    const wy = m.uy + (e.clientY - r.top - (r.height - m.uh * s) / 2) / s;
    const v = this.viewport();
    const size = this.size();
    this.viewport.set({ ...v, x: size.width / 2 - wx * v.zoom, y: size.height / 2 - wy * v.zoom });
  }

  // ---------------------------------------------------------------- keyboard

  protected onKeyDown(e: KeyboardEvent): void {
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, select, [contenteditable]')) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key;
    const nodeEl = target.closest<HTMLElement>('[data-node]');
    const nodeId = nodeEl?.dataset['nodeId'];

    if (this.kbConnect()) {
      this.keyInConnectMode(e);
      return;
    }
    if (key === ' ' && !nodeEl) {
      this.spaceDown.set(true);
      e.preventDefault();
      return;
    }
    if (mod && !e.altKey) {
      const k = key.toLowerCase();
      if (k === 'z') {
        e.preventDefault();
        if (e.shiftKey) this.redo();
        else this.undo();
      } else if (k === 'y') {
        e.preventDefault();
        this.redo();
      } else if (k === 'd') {
        e.preventDefault();
        this.duplicateSelection();
      } else if (k === 'c') {
        this.copySelection();
      } else if (k === 'v') {
        e.preventDefault();
        this.paste();
      } else if (k === 'a') {
        e.preventDefault();
        this.selectAll();
      }
      return;
    }
    switch (key) {
      case 'Delete':
      case 'Backspace':
        e.preventDefault();
        this.deleteSelection();
        return;
      case 'Escape':
        this.clearSelection();
        return;
      case '+':
      case '=':
        this.zoomIn();
        return;
      case '-':
      case '_':
        this.zoomOut();
        return;
    }
    if (key.startsWith('Arrow')) {
      e.preventDefault();
      const dx = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
      const dy = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
      if (nodeId) this.moveByKeys(nodeId, dx, dy, e.shiftKey);
      else {
        const v = this.viewport();
        this.viewport.set({ ...v, x: v.x - dx * 48, y: v.y - dy * 48 });
      }
      return;
    }
    if (!nodeId) return;
    if (key === ' ') {
      e.preventDefault();
      const next = new Set(this.selectedNodes());
      if (!next.delete(nodeId)) next.add(nodeId);
      this.setSelection(next, []);
    } else if (key === 'Enter') {
      e.preventDefault();
      if (!this.editable()) {
        this.setSelection([nodeId], []);
        const n = this.nodeMap().get(nodeId);
        if (n) this.nodeClick.emit(n);
        return;
      }
      this.startKbConnect(nodeId);
    } else if (key === 'e' || key === 'E') {
      this.cycleEdges(nodeId);
    }
  }

  protected onKeyUp(e: KeyboardEvent): void {
    if (e.key === ' ') this.spaceDown.set(false);
  }

  protected onBlur(): void {
    this.spaceDown.set(false);
  }

  private moveByKeys(nodeId: string, dx: number, dy: number, big: boolean): void {
    if (!this.editable()) return;
    if (!this.selectedNodes().has(nodeId)) this.setSelection([nodeId], []);
    const step = (this.grid() > 0 ? this.grid() : 10) * (big ? 5 : 1);
    const ids = this.selectedNodes();
    const before = this.snapshot();
    const now = Date.now();
    if (now - this.lastKeyMove > 700) this.commit(before);
    this.lastKeyMove = now;
    this.nodes.set(before.nodes.map((n) => (ids.has(n.id) ? { ...n, x: n.x + dx * step, y: n.y + dy * step } : n)));
    const moved = this.nodeMap().get(nodeId);
    if (moved) this.say(fmt(this.text().moved, this.nameOf(nodeId), moved.x, moved.y));
  }

  private cycleEdges(nodeId: string): void {
    const list = this.edges().filter((e) => e.source === nodeId || e.target === nodeId);
    if (!list.length) return;
    const cur = [...this.selectedEdges()][0];
    const at = list.findIndex((e) => e.id === cur);
    const next = list[(at + 1) % list.length];
    this.setSelection([], [next.id]);
    this.say(this.edgeLabelOf(next));
  }

  private startKbConnect(nodeId: string): void {
    const source = this.nodeMap().get(nodeId);
    if (!source) return;
    const outs = tngFlowPorts(source).outputs;
    const candidates: { nodeId: string; portId: string; sourcePort: string }[] = [];
    for (const n of this.nodes()) {
      if (n.id === nodeId) continue;
      let found: { nodeId: string; portId: string; sourcePort: string } | null = null;
      for (const o of outs) {
        for (const i of tngFlowPorts(n).inputs) {
          if (this.check({ source: nodeId, sourcePort: o.id, target: n.id, targetPort: i.id }).valid) {
            found = { nodeId: n.id, portId: i.id, sourcePort: o.id };
            break;
          }
        }
        if (found) break;
      }
      if (found) candidates.push(found);
    }
    if (!candidates.length) {
      this.say(fmt(this.text().connectNone, this.nameOf(nodeId)));
      return;
    }
    this.kbConnect.set({ source: nodeId, candidates, index: -1 });
    this.say(fmt(this.text().connectStart, this.nameOf(nodeId)));
  }

  private keyInConnectMode(e: KeyboardEvent): void {
    const st = this.kbConnect()!;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.cancelKbConnect(true);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const n = st.candidates.length;
      const index = e.shiftKey ? (st.index <= 0 ? n - 1 : st.index - 1) : (st.index + 1) % n;
      this.kbConnect.set({ ...st, index });
      const c = st.candidates[index];
      this.canvasRef()?.nativeElement.querySelector<HTMLElement>(`[data-node][data-node-id="${CSS.escape(c.nodeId)}"]`)?.focus({ preventScroll: false });
      this.updateKbPreview(st.source, c.sourcePort, c);
      this.say(fmt(this.text().connectTarget, this.nameOf(c.nodeId)));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const c = st.candidates[st.index];
      if (!c) return;
      this.kbConnect.set(null);
      this.preview.set(null);
      this.makeConnection({ source: st.source, sourcePort: c.sourcePort, target: c.nodeId, targetPort: c.portId });
    }
  }

  private updateKbPreview(source: string, sourcePort: string, target: { nodeId: string; portId: string }): void {
    const map = this.nodeMap();
    const s = map.get(source);
    const t = map.get(target.nodeId);
    const a = s && tngFlowPortPosition(s, 'output', sourcePort);
    const b = t && tngFlowPortPosition(t, 'input', target.portId);
    if (a && b) this.preview.set({ d: tngFlowEdgePath(a.x, a.y, b.x, b.y, this.defaultEdgeType()).d, valid: true });
  }

  private cancelKbConnect(announce: boolean): void {
    const st = this.kbConnect();
    this.kbConnect.set(null);
    this.preview.set(null);
    if (st) this.canvasRef()?.nativeElement.querySelector<HTMLElement>(`[data-node][data-node-id="${CSS.escape(st.source)}"]`)?.focus({ preventScroll: true });
    if (announce) this.say(this.text().connectCancel);
  }

  // ---------------------------------------------------------------- state helpers

  private snapshot(): Snapshot {
    return { nodes: this.nodes(), edges: this.edges() };
  }

  private commit(before: Snapshot): void {
    this.history.record(before);
    this.syncHistory();
  }

  private syncHistory(): void {
    this.canUndo.set(this.history.canUndo);
    this.canRedo.set(this.history.canRedo);
  }

  private zoomBy(f: number): void {
    const s = this.size();
    const v = this.viewport();
    this.viewport.set(tngFlowZoomAt(v, s.width / 2, s.height / 2, v.zoom * f, this.minZoom(), this.maxZoom()));
  }

  private setSelection(nodes: Iterable<string>, edges: Iterable<string>, announce = true): void {
    const n = new Set(nodes);
    const e = new Set(edges);
    const sameN = sameSet(n, this.selectedNodes());
    const sameE = sameSet(e, this.selectedEdges());
    if (sameN && sameE) return;
    this.selectedNodes.set(n);
    this.selectedEdges.set(e);
    this.selectionChange.emit({ nodes: [...n], edges: [...e] });
    if (announce) {
      if (n.size === 1 && !e.size) this.say(fmt(this.text().nodesSelected, this.nameOf([...n][0])));
      else if (n.size + e.size > 0) this.say(fmt(this.text().nodesSelected, n.size + e.size));
      else this.say(this.text().selectionCleared);
    }
  }

  private copyOf(ids: ReadonlySet<string>): Snapshot | null {
    if (!ids.size) return null;
    return { nodes: this.nodes().filter((n) => ids.has(n.id)), edges: this.edges().filter((e) => ids.has(e.source) && ids.has(e.target)) };
  }

  private insert(copy: Snapshot, times: number): void {
    const before = this.snapshot();
    const takenN = new Set(before.nodes.map((n) => n.id));
    const takenE = new Set(before.edges.map((e) => e.id));
    const idMap = new Map<string, string>();
    const offset = (this.grid() > 0 ? this.grid() : 24) * times;
    const nodes = copy.nodes.map((n) => {
      const id = this.uniqueId(`${n.id}-copy`, takenN);
      takenN.add(id);
      idMap.set(n.id, id);
      return { ...n, id, x: n.x + offset, y: n.y + offset };
    });
    const edges = copy.edges.map((e) => {
      const id = this.uniqueId(`${e.id}-copy`, takenE);
      takenE.add(id);
      return { ...e, id, source: idMap.get(e.source)!, target: idMap.get(e.target)! };
    });
    this.commit(before);
    this.nodes.set([...before.nodes, ...nodes]);
    this.edges.set([...before.edges, ...edges]);
    this.setSelection(nodes.map((n) => n.id), [], false);
    this.say(fmt(this.text().duplicated, nodes.length));
  }

  private uniqueId(base: string, taken: ReadonlySet<string>): string {
    if (!taken.has(base)) return base;
    let i = 2;
    while (taken.has(`${base}-${i}`)) i++;
    return `${base}-${i}`;
  }

  private nameOf(id: string): string {
    const n = this.nodeMap().get(id);
    return n?.label || id;
  }

  private say(text: string): void {
    this.live.set(text);
  }
}
