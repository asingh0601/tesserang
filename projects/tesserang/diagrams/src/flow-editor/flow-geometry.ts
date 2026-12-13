/** A connection point on a node. `id` is unique within the node. */
export interface TngFlowPort {
  /** Port id, unique within its node and side. */
  id: string;
  /** Optional text shown next to the port in the default node. */
  label?: string;
}

/** A node of the diagram. Sizes default to 180 by 56 (taller when it has many ports). */
export interface TngFlowNode<T = any> {
  /** Unique node id. */
  id: string;
  /** Left edge in diagram coordinates. */
  x: number;
  /** Top edge in diagram coordinates. */
  y: number;
  /** Width in diagram units (default 180). */
  width?: number;
  /** Height in diagram units (default grows with the number of ports, at least 56). */
  height?: number;
  /** Free type name; adds the class `tng-flow__node--<type>`. `input` has no input port and `output` no output port unless `ports` says otherwise. */
  type?: string;
  /** Any data for your own node template. */
  data?: T;
  /** Title shown by the default node. */
  label?: string;
  /** Icon name or icon font class shown by the default node. */
  icon?: string;
  /** Explicit ports. A side left out gets one default port (`in` or `out`), except for the `input` and `output` types. */
  ports?: { inputs?: TngFlowPort[]; outputs?: TngFlowPort[] };
}

/** How an edge is drawn. */
export type TngFlowEdgeType = 'bezier' | 'step' | 'straight';

/** A directed connection from an output port to an input port. */
export interface TngFlowEdge {
  /** Unique edge id. */
  id: string;
  /** Id of the node the edge leaves. */
  source: string;
  /** Output port id (the first output port when omitted). */
  sourcePort?: string;
  /** Id of the node the edge enters. */
  target: string;
  /** Input port id (the first input port when omitted). */
  targetPort?: string;
  /** Text drawn at the middle of the edge. */
  label?: string;
  /** Line shape (the editor's `defaultEdgeType` when omitted). */
  type?: TngFlowEdgeType;
  /** Draws moving dashes along the edge. */
  animated?: boolean;
}

/** A connection a user is making or asking for. Ports are always resolved. */
export interface TngFlowConnection {
  source: string;
  sourcePort: string;
  target: string;
  targetPort: string;
}

/** Pan and zoom of the canvas. `x` and `y` are the screen offset of the diagram origin. */
export interface TngFlowViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface TngFlowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type TngFlowDirection = 'LR' | 'RL' | 'TB' | 'BT';

export const TNG_FLOW_NODE_WIDTH = 180;
export const TNG_FLOW_NODE_HEIGHT = 56;
export const TNG_FLOW_PORT_SPACING = 24;

const DEFAULT_IN: TngFlowPort = { id: 'in' };
const DEFAULT_OUT: TngFlowPort = { id: 'out' };
const NO_PORTS: TngFlowPort[] = [];

/** The input and output ports of a node, with defaults applied. */
export function tngFlowPorts(node: TngFlowNode): { inputs: TngFlowPort[]; outputs: TngFlowPort[] } {
  const inputs = node.ports?.inputs ?? (node.type === 'input' ? NO_PORTS : [DEFAULT_IN]);
  const outputs = node.ports?.outputs ?? (node.type === 'output' ? NO_PORTS : [DEFAULT_OUT]);
  return { inputs, outputs };
}

/** The drawn size of a node. */
export function tngFlowNodeSize(node: TngFlowNode): { width: number; height: number } {
  const { inputs, outputs } = tngFlowPorts(node);
  const rows = Math.max(inputs.length, outputs.length);
  return {
    width: node.width ?? TNG_FLOW_NODE_WIDTH,
    height: node.height ?? Math.max(TNG_FLOW_NODE_HEIGHT, 8 + rows * TNG_FLOW_PORT_SPACING),
  };
}

/** Vertical position of port number `index` of `count`, as a 0 to 1 fraction of the node height. */
export function tngFlowPortFraction(index: number, count: number): number {
  return (index + 1) / (count + 1);
}

/** The diagram position of a port. With no `portId` the first port of that side is used. */
export function tngFlowPortPosition(
  node: TngFlowNode,
  side: 'input' | 'output',
  portId?: string,
): { x: number; y: number } | undefined {
  const ports = tngFlowPorts(node);
  const list = side === 'input' ? ports.inputs : ports.outputs;
  const index = portId == null ? (list.length ? 0 : -1) : list.findIndex((p) => p.id === portId);
  if (index < 0) return undefined;
  const { width, height } = tngFlowNodeSize(node);
  return {
    x: side === 'input' ? node.x : node.x + width,
    y: node.y + height * tngFlowPortFraction(index, list.length),
  };
}

/** The ids of the first output port and first input port, when present. */
export function tngFlowEdgeEnds(
  edge: TngFlowEdge,
  nodes: ReadonlyMap<string, TngFlowNode>,
): { sx: number; sy: number; tx: number; ty: number } | undefined {
  const s = nodes.get(edge.source);
  const t = nodes.get(edge.target);
  if (!s || !t) return undefined;
  const a = tngFlowPortPosition(s, 'output', edge.sourcePort);
  const b = tngFlowPortPosition(t, 'input', edge.targetPort);
  if (!a || !b) return undefined;
  return { sx: a.x, sy: a.y, tx: b.x, ty: b.y };
}

export interface TngFlowEdgePath {
  /** SVG path data. */
  d: string;
  /** Label anchor, on the line. */
  lx: number;
  ly: number;
}

type Pt = [number, number];

function r1(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Path of a polyline with rounded corners, plus the point halfway along its length. */
export function tngFlowRoundedPolyline(points: Pt[], radius: number): { d: string; mid: Pt } {
  const pts = points.filter((p, i) => i === 0 || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1]);
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let half = total / 2;
  let mid: Pt = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (half <= len || i === pts.length - 1) {
      const f = len === 0 ? 0 : Math.min(1, half / len);
      mid = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
      break;
    }
    half -= len;
  }
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    if (i === pts.length - 1) {
      d += `L${r1(pts[i][0])} ${r1(pts[i][1])}`;
      break;
    }
    const [px, py] = pts[i - 1];
    const [cx, cy] = pts[i];
    const [nx, ny] = pts[i + 1];
    const l1 = Math.hypot(px - cx, py - cy);
    const l2 = Math.hypot(nx - cx, ny - cy);
    const r = Math.min(radius, l1 / 2, l2 / 2);
    const ax = cx + ((px - cx) / l1) * r;
    const ay = cy + ((py - cy) / l1) * r;
    const bx = cx + ((nx - cx) / l2) * r;
    const by = cy + ((ny - cy) / l2) * r;
    d += `L${r1(ax)} ${r1(ay)}Q${r1(cx)} ${r1(cy)} ${r1(bx)} ${r1(by)}`;
  }
  return { d, mid };
}

/** SVG path and label anchor for an edge from an output (`sx`, `sy`) to an input (`tx`, `ty`). */
export function tngFlowEdgePath(sx: number, sy: number, tx: number, ty: number, type: TngFlowEdgeType = 'bezier'): TngFlowEdgePath {
  if (type === 'straight') {
    return { d: `M${r1(sx)} ${r1(sy)}L${r1(tx)} ${r1(ty)}`, lx: r1((sx + tx) / 2), ly: r1((sy + ty) / 2) };
  }
  if (type === 'step') {
    const gap = 24;
    let pts: Pt[];
    if (tx >= sx + gap * 2) {
      const mx = (sx + tx) / 2;
      pts = [[sx, sy], [mx, sy], [mx, ty], [tx, ty]];
    } else {
      const my = (sy + ty) / 2;
      pts = [[sx, sy], [sx + gap, sy], [sx + gap, my], [tx - gap, my], [tx - gap, ty], [tx, ty]];
    }
    const { d, mid } = tngFlowRoundedPolyline(pts, 10);
    return { d, lx: r1(mid[0]), ly: r1(mid[1]) };
  }
  const c = Math.max(40, Math.abs(tx - sx) * 0.5);
  const d = `M${r1(sx)} ${r1(sy)}C${r1(sx + c)} ${r1(sy)} ${r1(tx - c)} ${r1(ty)} ${r1(tx)} ${r1(ty)}`;
  // Point of the cubic at t = 0.5.
  return { d, lx: r1((sx + 3 * (sx + c) + 3 * (tx - c) + tx) / 8), ly: r1((sy + 3 * sy + 3 * ty + ty) / 8) };
}

/** Whether a connection may be made. */
export interface TngFlowValidation {
  valid: boolean;
  /** `missing` (unknown node or port), `self` (same node), `duplicate`, or `rejected` (the app's own check). */
  reason?: 'missing' | 'self' | 'duplicate' | 'rejected';
}

/** The app's own connection check. Return `false` to refuse. */
export type TngFlowConnectionValidator = (connection: TngFlowConnection, context: { nodes: readonly TngFlowNode[]; edges: readonly TngFlowEdge[] }) => boolean;

/** Checks a connection: nodes and ports exist, no self loop, no duplicate edge, then the app's own check. */
export function tngFlowValidateConnection(
  c: TngFlowConnection,
  nodes: readonly TngFlowNode[],
  edges: readonly TngFlowEdge[],
  custom?: TngFlowConnectionValidator | null,
): TngFlowValidation {
  const s = nodes.find((n) => n.id === c.source);
  const t = nodes.find((n) => n.id === c.target);
  if (!s || !t) return { valid: false, reason: 'missing' };
  if (s.id === t.id) return { valid: false, reason: 'self' };
  if (!tngFlowPorts(s).outputs.some((p) => p.id === c.sourcePort) || !tngFlowPorts(t).inputs.some((p) => p.id === c.targetPort)) {
    return { valid: false, reason: 'missing' };
  }
  const dup = edges.some(
    (e) =>
      e.source === c.source &&
      e.target === c.target &&
      (e.sourcePort ?? tngFlowPorts(s).outputs[0]?.id) === c.sourcePort &&
      (e.targetPort ?? tngFlowPorts(t).inputs[0]?.id) === c.targetPort,
  );
  if (dup) return { valid: false, reason: 'duplicate' };
  if (custom && custom(c, { nodes, edges }) === false) return { valid: false, reason: 'rejected' };
  return { valid: true };
}

/** Ids of the nodes that touch the rectangle (any two opposite corners, in diagram coordinates). */
export function tngFlowBoxSelect(nodes: readonly TngFlowNode[], a: { x: number; y: number }, b: { x: number; y: number }): string[] {
  const x1 = Math.min(a.x, b.x);
  const x2 = Math.max(a.x, b.x);
  const y1 = Math.min(a.y, b.y);
  const y2 = Math.max(a.y, b.y);
  const out: string[] = [];
  for (const n of nodes) {
    const { width, height } = tngFlowNodeSize(n);
    if (n.x <= x2 && n.x + width >= x1 && n.y <= y2 && n.y + height >= y1) out.push(n.id);
  }
  return out;
}

/** Bounding box of the nodes, or `null` when there are none. */
export function tngFlowBounds(nodes: readonly TngFlowNode[]): TngFlowRect | null {
  if (!nodes.length) return null;
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  for (const n of nodes) {
    const { width, height } = tngFlowNodeSize(n);
    x1 = Math.min(x1, n.x);
    y1 = Math.min(y1, n.y);
    x2 = Math.max(x2, n.x + width);
    y2 = Math.max(y2, n.y + height);
  }
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}

export function tngFlowClamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** The viewport that shows `bounds` centred inside a `width` by `height` canvas. */
export function tngFlowFit(
  bounds: TngFlowRect | null,
  size: { width: number; height: number },
  padding: number,
  minZoom: number,
  maxZoom: number,
): TngFlowViewport {
  if (!bounds || size.width <= 0 || size.height <= 0) return { x: 0, y: 0, zoom: 1 };
  const zx = (size.width - padding * 2) / Math.max(1, bounds.width);
  const zy = (size.height - padding * 2) / Math.max(1, bounds.height);
  const zoom = tngFlowClamp(Math.min(zx, zy, 1), minZoom, maxZoom);
  return {
    zoom,
    x: size.width / 2 - (bounds.x + bounds.width / 2) * zoom,
    y: size.height / 2 - (bounds.y + bounds.height / 2) * zoom,
  };
}

/** Zooms to `zoom` keeping the diagram point under the screen point (`cx`, `cy`) fixed. */
export function tngFlowZoomAt(vp: TngFlowViewport, cx: number, cy: number, zoom: number, minZoom: number, maxZoom: number): TngFlowViewport {
  const z = tngFlowClamp(zoom, minZoom, maxZoom);
  const k = z / vp.zoom;
  return { zoom: z, x: cx - (cx - vp.x) * k, y: cy - (cy - vp.y) * k };
}

/** A bounded undo and redo stack of snapshots. Snapshots must not be mutated afterwards. */
export class TngFlowHistory<T> {
  private past: T[] = [];
  private future: T[] = [];

  constructor(readonly limit = 100) {}

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  get size(): number {
    return this.past.length;
  }

  /** Records the state from before a change. Drops the redo stack and the oldest entries beyond the limit. */
  record(before: T): void {
    this.past.push(before);
    if (this.past.length > this.limit) this.past.splice(0, this.past.length - this.limit);
    this.future = [];
  }

  /** Steps back. Returns the state to show, or `undefined` when there is nothing to undo. */
  undo(current: T): T | undefined {
    const prev = this.past.pop();
    if (prev === undefined) return undefined;
    this.future.push(current);
    return prev;
  }

  /** Steps forward. Returns the state to show, or `undefined` when there is nothing to redo. */
  redo(current: T): T | undefined {
    const next = this.future.pop();
    if (next === undefined) return undefined;
    this.past.push(current);
    return next;
  }

  clear(): void {
    this.past = [];
    this.future = [];
  }
}

/** Options of {@link tngLayoutFlow}. */
export interface TngFlowLayoutOptions {
  /** Flow direction: left to right (default), right to left, top to bottom or bottom to top. */
  direction?: TngFlowDirection;
  /** Space between layers (default 80). */
  layerGap?: number;
  /** Space between nodes of one layer (default 32). */
  nodeGap?: number;
}

/**
 * Layered layout. Cycles are broken by reversing the edges that close them, nodes get the layer after their
 * deepest predecessor, and each layer is ordered by neighbour positions to reduce crossings. Returns new nodes
 * (same order, other fields untouched) laid out from the origin; the inputs are not changed.
 */
export function tngLayoutFlow<T extends TngFlowNode>(nodes: readonly T[], edges: readonly TngFlowEdge[], options: TngFlowLayoutOptions = {}): T[] {
  const direction = options.direction ?? 'LR';
  const layerGap = options.layerGap ?? 80;
  const nodeGap = options.nodeGap ?? 32;
  const n = nodes.length;
  if (!n) return [];
  const index = new Map<string, number>();
  nodes.forEach((node, i) => index.set(node.id, i));

  // Unique edges between known, different nodes.
  const seen = new Set<string>();
  const pairs: Pt[] = [];
  for (const e of edges) {
    const a = index.get(e.source);
    const b = index.get(e.target);
    if (a == null || b == null || a === b) continue;
    const key = `${a}>${b}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pairs.push([a, b]);
  }
  const out: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of pairs) out[a].push(b);

  // Break cycles: an edge to a node still on the DFS stack is reversed.
  const state = new Uint8Array(n); // 0 new, 1 on stack, 2 done
  const dag: number[][] = Array.from({ length: n }, () => []);
  const dagSeen = new Set<string>();
  const addDag = (a: number, b: number) => {
    const key = `${a}>${b}`;
    if (a === b || dagSeen.has(key)) return;
    dagSeen.add(key);
    dag[a].push(b);
  };
  for (let root = 0; root < n; root++) {
    if (state[root]) continue;
    const stack: number[] = [root];
    const cursor = new Int32Array(n);
    state[root] = 1;
    while (stack.length) {
      const v = stack[stack.length - 1];
      if (cursor[v] < out[v].length) {
        const w = out[v][cursor[v]++];
        if (state[w] === 1) addDag(w, v);
        else {
          addDag(v, w);
          if (state[w] === 0) {
            state[w] = 1;
            stack.push(w);
          }
        }
      } else {
        state[v] = 2;
        stack.pop();
      }
    }
  }
  // After reversal the graph is acyclic only if the reversed edges did not close another cycle; Kahn below
  // ignores anything left over and places it on the layer after its deepest placed predecessor.
  const indeg = new Int32Array(n);
  for (let a = 0; a < n; a++) for (const b of dag[a]) indeg[b]++;
  const layer = new Int32Array(n);
  const queue: number[] = [];
  for (let i = 0; i < n; i++) if (!indeg[i]) queue.push(i);
  const done = new Uint8Array(n);
  let qi = 0;
  const drain = () => {
    while (qi < queue.length) {
      const v = queue[qi++];
      done[v] = 1;
      for (const w of dag[v]) {
        layer[w] = Math.max(layer[w], layer[v] + 1);
        if (--indeg[w] === 0) queue.push(w);
      }
    }
  };
  drain();
  for (let i = 0; i < n; i++) {
    if (!done[i]) {
      // Remaining nodes sit on a cycle the reversal could not remove: release them one by one.
      indeg[i] = 0;
      queue.push(i);
      drain();
    }
  }

  const depth = Math.max(...layer) + 1;
  const layers: number[][] = Array.from({ length: depth }, () => []);
  for (let i = 0; i < n; i++) layers[layer[i]].push(i);
  const preds: number[][] = Array.from({ length: n }, () => []);
  for (let a = 0; a < n; a++) for (const b of dag[a]) preds[b].push(a);

  // Barycentre sweeps.
  const pos = new Float64Array(n);
  const refresh = () => layers.forEach((l) => l.forEach((v, i) => (pos[v] = i)));
  refresh();
  const sweep = (li: number, neighbours: number[][]) => {
    const l = layers[li];
    const key = new Map<number, number>();
    for (const v of l) {
      const ns = neighbours[v];
      key.set(v, ns.length ? ns.reduce((s, w) => s + pos[w], 0) / ns.length : pos[v]);
    }
    l.sort((a, b) => key.get(a)! - key.get(b)! || pos[a] - pos[b]);
    l.forEach((v, i) => (pos[v] = i));
  };
  for (let round = 0; round < 4; round++) {
    for (let li = 1; li < depth; li++) sweep(li, preds);
    for (let li = depth - 2; li >= 0; li--) sweep(li, dag);
  }

  // Coordinates.
  const horizontal = direction === 'LR' || direction === 'RL';
  const sizes = nodes.map((node) => tngFlowNodeSize(node));
  const flowSize = (v: number) => (horizontal ? sizes[v].width : sizes[v].height);
  const crossSize = (v: number) => (horizontal ? sizes[v].height : sizes[v].width);
  const flowStart: number[] = [];
  const flowThick: number[] = [];
  let acc = 0;
  for (let li = 0; li < depth; li++) {
    const thick = Math.max(0, ...layers[li].map(flowSize));
    flowStart.push(acc);
    flowThick.push(thick);
    acc += thick + layerGap;
  }
  const flowTotal = acc - layerGap;
  const crossTotals = layers.map((l) => l.reduce((s, v) => s + crossSize(v), 0) + Math.max(0, l.length - 1) * nodeGap);
  const crossMax = Math.max(...crossTotals);
  const xy: Pt[] = new Array(n);
  for (let li = 0; li < depth; li++) {
    let c = (crossMax - crossTotals[li]) / 2;
    for (const v of layers[li]) {
      let f = flowStart[li] + (flowThick[li] - flowSize(v)) / 2;
      if (direction === 'RL' || direction === 'BT') f = flowTotal - f - flowSize(v);
      xy[v] = horizontal ? [f, c] : [c, f];
      c += crossSize(v) + nodeGap;
    }
  }
  return nodes.map((node, i) => ({ ...node, x: Math.round(xy[i][0]), y: Math.round(xy[i][1]) }));
}
