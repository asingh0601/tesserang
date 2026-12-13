// Pure helpers of the network graph: model building, force layout, view maths, hit testing, keyboard navigation and shape paths.
// Nothing here touches the DOM, so it is tested without one.

/** A node of the network graph. */
export interface TngGraphNode {
  /** Unique id; links refer to it. The first node with a given id wins, later duplicates are ignored. */
  id: string;
  /** Text shown next to the node; defaults to the id. */
  label?: string;
  /** Group name: nodes of one group share a colour and a shape. */
  group?: string;
  /** Relative size (default 1); the radius grows with its square root. */
  size?: number;
  /** Fixed or starting x position in graph units. */
  x?: number;
  /** Fixed or starting y position in graph units. */
  y?: number;
  /** Pins the node at its x and y so the layout does not move it. */
  fixed?: boolean;
  /** Anything you want to get back in events. */
  data?: unknown;
}

/** A link between two nodes. */
export interface TngGraphLink {
  /** Id of the node the link starts at. */
  source: string;
  /** Id of the node the link ends at. */
  target: string;
  /** Strength of the link (default 1): heavier links are drawn thicker and pull their nodes closer. */
  weight?: number;
  /** Text drawn at the middle of the link when the graph is zoomed in. */
  label?: string;
  /** Draws an arrow head at the target; defaults to the graph's `directed` input. */
  directed?: boolean;
}

/** Shapes used to tell groups apart without colour. */
export type TngGraphShape = 'circle' | 'square' | 'diamond' | 'triangle' | 'hexagon' | 'cross';

/** Shapes in the order groups receive them. */
export const TNG_GRAPH_SHAPES: readonly TngGraphShape[] = ['circle', 'square', 'diamond', 'triangle', 'hexagon', 'cross'];

/** A node inside the layout, with its position and speed. */
export interface TngGraphSimNode {
  /** Node id. */
  id: string;
  /** Position in the node list. */
  index: number;
  /** Text to show. */
  label: string;
  /** Group name, or an empty string. */
  group: string;
  /** Position of the group in the group list; -1 without a group. */
  groupIndex: number;
  /** Radius in graph units. */
  r: number;
  /** Position. */
  x: number;
  /** Position. */
  y: number;
  /** Speed. */
  vx: number;
  /** Speed. */
  vy: number;
  /** True while the layout must not move the node. */
  fixed: boolean;
  /** Number of distinct neighbours. */
  degree: number;
  /** The node the app passed in. */
  source: TngGraphNode;
}

/** A link inside the layout. */
export interface TngGraphSimLink {
  /** Position in the link list. */
  index: number;
  /** Index of the start node. */
  source: number;
  /** Index of the end node. */
  target: number;
  /** Weight, at least 0.01. */
  weight: number;
  /** Text of the link, or an empty string. */
  label: string;
  /** True when an arrow head is drawn. */
  directed: boolean;
  /** True when the link starts and ends at the same node. */
  self: boolean;
  /** The link the app passed in. */
  link: TngGraphLink;
}

/** The checked, indexed graph that {@link tngGraphBuild} returns. */
export interface TngGraphModel {
  /** Nodes without duplicates. */
  nodes: TngGraphSimNode[];
  /** Links whose two ends exist. */
  links: TngGraphSimLink[];
  /** Group names in order of first use. */
  groups: string[];
  /** For every node the indices of its neighbours (a link counts in both directions; self links do not count). */
  neighbors: number[][];
  /** Node index by id. */
  byId: Map<string, number>;
  /** Number of nodes dropped because their id was used before. */
  duplicateNodes: number;
  /** Number of links dropped because an end node does not exist. */
  missingLinks: number;
  /** Smallest and largest link weight. */
  weightRange: [number, number];
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/**
 * Checks and indexes nodes and links. Duplicate node ids and links to unknown nodes are dropped (and counted),
 * links from a node to itself are kept but marked, and a node or link that is not an object is ignored.
 */
export function tngGraphBuild(nodes: readonly TngGraphNode[], links: readonly TngGraphLink[], directed = false): TngGraphModel {
  const out: TngGraphSimNode[] = [];
  const byId = new Map<string, number>();
  const groups: string[] = [];
  let duplicateNodes = 0;
  for (const n of nodes ?? []) {
    if (!n || n.id === undefined || n.id === null) continue;
    const id = String(n.id);
    if (byId.has(id)) {
      duplicateNodes++;
      continue;
    }
    const group = n.group ?? '';
    let gi = -1;
    if (group !== '') {
      gi = groups.indexOf(group);
      if (gi < 0) gi = groups.push(group) - 1;
    }
    const size = typeof n.size === 'number' && Number.isFinite(n.size) && n.size > 0 ? n.size : 1;
    byId.set(id, out.length);
    out.push({
      id,
      index: out.length,
      label: n.label ?? id,
      group,
      groupIndex: gi,
      r: clamp(6 * Math.sqrt(size), 3, 30),
      x: typeof n.x === 'number' && Number.isFinite(n.x) ? n.x : NaN,
      y: typeof n.y === 'number' && Number.isFinite(n.y) ? n.y : NaN,
      vx: 0,
      vy: 0,
      fixed: !!n.fixed && typeof n.x === 'number' && typeof n.y === 'number',
      degree: 0,
      source: n,
    });
  }
  const outLinks: TngGraphSimLink[] = [];
  const nb: Set<number>[] = out.map(() => new Set<number>());
  let missingLinks = 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (const l of links ?? []) {
    if (!l) continue;
    const s = byId.get(String(l.source));
    const t = byId.get(String(l.target));
    if (s === undefined || t === undefined) {
      missingLinks++;
      continue;
    }
    const w = typeof l.weight === 'number' && Number.isFinite(l.weight) ? Math.max(0.01, l.weight) : 1;
    lo = Math.min(lo, w);
    hi = Math.max(hi, w);
    outLinks.push({ index: outLinks.length, source: s, target: t, weight: w, label: l.label ?? '', directed: l.directed ?? directed, self: s === t, link: l });
    if (s !== t) {
      nb[s].add(t);
      nb[t].add(s);
    }
  }
  out.forEach((n, i) => (n.degree = nb[i].size));
  return {
    nodes: out,
    links: outLinks,
    groups,
    neighbors: nb.map((s) => [...s]),
    byId,
    duplicateNodes,
    missingLinks,
    weightRange: outLinks.length ? [lo, hi] : [1, 1],
  };
}

// ---------- layout ----------

/** Settings of the force layout. */
export interface TngGraphForceOptions {
  /** Distance a link tries to reach (default 42). */
  linkDistance: number;
  /** How hard nodes push each other away (default 70). */
  repulsion: number;
  /** Pull towards the centre (default 0.04). */
  gravity: number;
  /** Space kept between two node edges (default 3). */
  collidePadding: number;
  /** Share of the speed lost each step, 0 to 1 (default 0.4). */
  velocityDecay: number;
  /** Repulsion is only computed between nodes closer than this; 0 picks `max(120, 4 * linkDistance)`. */
  range: number;
  /** The layout stops when its temperature falls below this (default 0.002). */
  alphaMin: number;
  /** Number of steps the temperature needs to cool from 1 to `alphaMin` (default 300). */
  steps: number;
  /** Longest distance a node moves in one step (default 40). */
  maxStep: number;
}

/** Defaults of {@link TngGraphForceOptions}. */
export const TNG_GRAPH_FORCE_DEFAULTS: Readonly<TngGraphForceOptions> = {
  linkDistance: 42,
  repulsion: 70,
  gravity: 0.04,
  collidePadding: 3,
  velocityDecay: 0.4,
  range: 0,
  alphaMin: 0.002,
  steps: 300,
  maxStep: 40,
};

/** The state of a running layout. */
export interface TngGraphSim {
  /** The graph being laid out; node positions change in place. */
  model: TngGraphModel;
  /** Complete settings. */
  opts: TngGraphForceOptions;
  /** Temperature: 1 is hot, the layout stops below `alphaMin`. */
  alpha: number;
  /** The temperature is pulled towards this; above `alphaMin` the layout never stops (used while dragging). */
  alphaTarget: number;
  /** Cooling speed per step. */
  alphaDecay: number;
  /** Steps taken. */
  ticks: number;
}

/** Position of the `i`-th node on a sunflower spiral: a deterministic start that does not overlap. */
export function tngGraphSpiral(i: number, spacing: number): { x: number; y: number } {
  const r = spacing * Math.sqrt(i + 0.5);
  const a = i * 2.399963229728653;
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
}

/**
 * Gives every node without a position a place on a spiral; nodes that already have x and y keep them.
 * `previous` supplies positions to reuse by node id, so that adding a node does not scatter the others.
 */
export function tngGraphSeed(model: TngGraphModel, spacing: number, previous?: ReadonlyMap<string, { x: number; y: number }>): void {
  model.nodes.forEach((n, i) => {
    if (n.fixed) return;
    const p = previous?.get(n.id);
    if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
      n.x = p.x;
      n.y = p.y;
    } else if (!Number.isFinite(n.x) || !Number.isFinite(n.y)) {
      const s = tngGraphSpiral(i, spacing);
      n.x = s.x;
      n.y = s.y;
    }
  });
}

/** Starts a layout. Positions are seeded first when a node has none. */
export function tngGraphCreateSim(model: TngGraphModel, options: Partial<TngGraphForceOptions> = {}): TngGraphSim {
  const opts = { ...TNG_GRAPH_FORCE_DEFAULTS, ...options };
  // a NaN or infinite setting would send every node to NaN; keep the default instead
  for (const k of Object.keys(opts) as (keyof TngGraphForceOptions)[]) {
    if (typeof opts[k] !== 'number' || !Number.isFinite(opts[k])) (opts as Record<string, number>)[k] = TNG_GRAPH_FORCE_DEFAULTS[k];
  }
  if (!(opts.range > 0)) opts.range = Math.max(120, 4 * opts.linkDistance);
  tngGraphSeed(model, opts.linkDistance * 0.7);
  const steps = Math.max(10, opts.steps);
  return { model, opts, alpha: 1, alphaTarget: 0, alphaDecay: 1 - Math.pow(opts.alphaMin, 1 / steps), ticks: 0 };
}

/** Heats the layout up again, for example after a drag or when data was added. */
export function tngGraphReheat(sim: TngGraphSim, alpha = 0.6): void {
  sim.alpha = Math.max(sim.alpha, alpha);
}

/** True while the layout still has to run. */
export function tngGraphRunning(sim: TngGraphSim): boolean {
  return sim.model.nodes.length > 0 && (sim.alpha >= sim.opts.alphaMin || sim.alphaTarget >= sim.opts.alphaMin);
}

/**
 * One step of the force layout: link springs, repulsion between close nodes (a uniform grid keeps it near linear
 * instead of quadratic), collisions, a pull to the centre, then movement with friction. Returns true while the layout is still running.
 */
export function tngGraphTick(sim: TngGraphSim): boolean {
  const { model, opts } = sim;
  const nodes = model.nodes;
  const n = nodes.length;
  if (!n) return false;
  sim.alpha += (sim.alphaTarget - sim.alpha) * sim.alphaDecay;
  sim.ticks++;
  const alpha = sim.alpha;
  if (alpha < opts.alphaMin && sim.alphaTarget < opts.alphaMin) return false;

  // link springs
  for (const l of model.links) {
    if (l.self) continue;
    const s = nodes[l.source];
    const t = nodes[l.target];
    let dx = t.x + t.vx - s.x - s.vx;
    let dy = t.y + t.vy - s.y - s.vy;
    let d = Math.hypot(dx, dy);
    if (d < 1e-6) {
      dx = ((l.index * 7919) % 13) - 6 || 1;
      dy = ((l.index * 104729) % 11) - 5 || 1;
      d = Math.hypot(dx, dy);
    }
    const strength = (0.8 / Math.max(1, Math.min(s.degree, t.degree))) * clamp(Math.sqrt(l.weight), 0.5, 2);
    const k = ((d - opts.linkDistance) / d) * alpha * strength;
    dx *= k;
    dy *= k;
    const bias = s.degree / Math.max(1, s.degree + t.degree);
    t.vx -= dx * bias;
    t.vy -= dy * bias;
    s.vx += dx * (1 - bias);
    s.vy += dy * (1 - bias);
  }

  // repulsion and collision between nodes in the same or a neighbouring grid cell
  const cell = opts.range;
  const cells = new Map<number, number[]>();
  const keyOf = (cx: number, cy: number): number => (cx + 1000003) * 2000029 + (cy + 1000003);
  const cxs = new Int32Array(n);
  const cys = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const p = nodes[i];
    const cx = Math.floor(p.x / cell);
    const cy = Math.floor(p.y / cell);
    cxs[i] = cx;
    cys[i] = cy;
    const k = keyOf(cx, cy);
    const bucket = cells.get(k);
    if (bucket) bucket.push(i);
    else cells.set(k, [i]);
  }
  const range2 = cell * cell;
  const rep = opts.repulsion * alpha;
  for (let i = 0; i < n; i++) {
    const a = nodes[i];
    for (let gx = cxs[i] - 1; gx <= cxs[i] + 1; gx++) {
      for (let gy = cys[i] - 1; gy <= cys[i] + 1; gy++) {
        const bucket = cells.get(keyOf(gx, gy));
        if (!bucket) continue;
        for (let m = 0; m < bucket.length; m++) {
          const j = bucket[m];
          if (j <= i) continue;
          const b = nodes[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let d2 = dx * dx + dy * dy;
          if (d2 >= range2) continue;
          if (d2 < 1e-6) {
            dx = ((i * 31 + j * 17) % 7) - 3 || 1;
            dy = ((i * 13 + j * 29) % 5) - 2 || 1;
            d2 = dx * dx + dy * dy;
          }
          const f = rep / d2;
          a.vx -= dx * f;
          a.vy -= dy * f;
          b.vx += dx * f;
          b.vy += dy * f;
          const min = a.r + b.r + opts.collidePadding;
          if (d2 < min * min) {
            const d = Math.sqrt(d2);
            const push = ((min - d) / d) * 0.35;
            a.vx -= dx * push;
            a.vy -= dy * push;
            b.vx += dx * push;
            b.vy += dy * push;
          }
        }
      }
    }
  }

  // gravity and movement
  const keep = 1 - clamp(opts.velocityDecay, 0, 1);
  for (let i = 0; i < n; i++) {
    const p = nodes[i];
    if (p.fixed) {
      p.vx = 0;
      p.vy = 0;
      continue;
    }
    p.vx -= p.x * opts.gravity * alpha;
    p.vy -= p.y * opts.gravity * alpha;
    p.vx *= keep;
    p.vy *= keep;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > opts.maxStep) {
      p.vx *= opts.maxStep / sp;
      p.vy *= opts.maxStep / sp;
    }
    p.x += p.vx;
    p.y += p.vy;
  }
  return true;
}

/** Runs the layout until it stops or `maxTicks` steps were taken; returns the steps taken. */
export function tngGraphSettle(sim: TngGraphSim, maxTicks = 600): number {
  let n = 0;
  while (n < maxTicks && tngGraphTick(sim)) n++;
  return n;
}

// ---------- view ----------

/** A box around the nodes. */
export interface TngGraphBounds {
  /** Left edge. */
  minX: number;
  /** Top edge. */
  minY: number;
  /** Right edge. */
  maxX: number;
  /** Bottom edge. */
  maxY: number;
}

/** Pan and zoom: a graph point `p` is drawn at `p * k + (x, y)`. */
export interface TngGraphView {
  /** Horizontal offset in pixels. */
  x: number;
  /** Vertical offset in pixels. */
  y: number;
  /** Zoom factor. */
  k: number;
}

/** The box around all nodes including their radii, or null for an empty graph. */
export function tngGraphBounds(nodes: readonly TngGraphSimNode[]): TngGraphBounds | null {
  if (!nodes.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of nodes) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    minX = Math.min(minX, p.x - p.r);
    minY = Math.min(minY, p.y - p.r);
    maxX = Math.max(maxX, p.x + p.r);
    maxY = Math.max(maxY, p.y + p.r);
  }
  return minX === Infinity ? null : { minX, minY, maxX, maxY };
}

/** The view that shows `bounds` centred in a `width` by `height` area with `pad` pixels around; the zoom stays within `minK` and `maxK`. */
export function tngGraphFit(bounds: TngGraphBounds | null, width: number, height: number, pad = 28, minK = 0.02, maxK = 2): TngGraphView {
  if (!bounds || width <= 0 || height <= 0) return { x: width / 2, y: height / 2, k: 1 };
  const w = Math.max(1, bounds.maxX - bounds.minX);
  const h = Math.max(1, bounds.maxY - bounds.minY);
  const k = clamp(Math.min((width - 2 * pad) / w, (height - 2 * pad) / h), minK, maxK);
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  return { x: width / 2 - cx * k, y: height / 2 - cy * k, k };
}

/** Zooms by `factor` keeping the screen point (`px`, `py`) fixed; the result stays within `minK` and `maxK`. */
export function tngGraphZoomAt(view: TngGraphView, factor: number, px: number, py: number, minK: number, maxK: number): TngGraphView {
  const k = clamp(view.k * factor, minK, maxK);
  const f = k / view.k;
  return { x: px - (px - view.x) * f, y: py - (py - view.y) * f, k };
}

/** The view that puts graph point (`gx`, `gy`) at the middle of the area, keeping the zoom. */
export function tngGraphCenterOn(view: TngGraphView, gx: number, gy: number, width: number, height: number): TngGraphView {
  return { x: width / 2 - gx * view.k, y: height / 2 - gy * view.k, k: view.k };
}

/** Converts a screen point to a graph point. */
export function tngGraphToGraph(view: TngGraphView, sx: number, sy: number): { x: number; y: number } {
  return { x: (sx - view.x) / view.k, y: (sy - view.y) / view.k };
}

/** Index of the node under graph point (`x`, `y`) within `slack` units of its edge (the one drawn last wins), or -1. */
export function tngGraphHit(nodes: readonly TngGraphSimNode[], x: number, y: number, slack = 2): number {
  for (let i = nodes.length - 1; i >= 0; i--) {
    const p = nodes[i];
    const r = p.r + slack;
    const dx = p.x - x;
    const dy = p.y - y;
    if (dx * dx + dy * dy <= r * r) return i;
  }
  return -1;
}

// ---------- keyboard and search ----------

/**
 * The neighbour of node `from` that lies best in the direction (`dx`, `dy`), or -1 when no neighbour is within about 70 degrees of it.
 * Used by the arrow keys to walk along links.
 */
export function tngGraphNavigate(model: TngGraphModel, from: number, dx: number, dy: number): number {
  const a = model.nodes[from];
  if (!a) return -1;
  let best = -1;
  let bestScore = 0.34;
  let bestDist = Infinity;
  for (const j of model.neighbors[from] ?? []) {
    const b = model.nodes[j];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const d = Math.hypot(vx, vy) || 1e-6;
    const cos = (vx * dx + vy * dy) / d;
    if (cos > bestScore + 1e-9 || (Math.abs(cos - bestScore) <= 1e-9 && d < bestDist && best >= 0)) {
      best = j;
      bestScore = cos;
      bestDist = d;
    }
  }
  return best;
}

/** Indices of the nodes whose label or id contains `query` (case and accents ignored); nodes that start with it come first. Empty for an empty query. */
export function tngGraphSearch(model: TngGraphModel, query: string): number[] {
  const norm = (s: string): string => s.normalize('NFD').replace(new RegExp('[\\u0300-\\u036f]', 'g'), '').toLowerCase();
  const q = norm(query.trim());
  if (!q) return [];
  const starts: number[] = [];
  const has: number[] = [];
  for (const p of model.nodes) {
    const l = norm(p.label);
    const i = norm(p.id);
    if (l.startsWith(q) || i.startsWith(q)) starts.push(p.index);
    else if (l.includes(q) || i.includes(q)) has.push(p.index);
  }
  return [...starts, ...has];
}

// ---------- drawing helpers ----------

/** An SVG path of a node shape centred on the origin with the given radius (also usable with `Path2D`). */
export function tngGraphShapePath(shape: TngGraphShape, r: number): string {
  const f = (n: number): string => String(Math.round(n * 100) / 100);
  const poly = (pts: [number, number][]): string => 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';
  switch (shape) {
    case 'square': {
      const h = r * 0.88;
      return poly([[-h, -h], [h, -h], [h, h], [-h, h]]);
    }
    case 'diamond': {
      const h = r * 1.22;
      return poly([[0, -h], [h, 0], [0, h], [-h, 0]]);
    }
    case 'triangle': {
      const h = r * 1.2;
      return poly([[0, -h], [h * 0.95, h * 0.62], [-h * 0.95, h * 0.62]]);
    }
    case 'hexagon': {
      const pts: [number, number][] = [];
      for (let i = 0; i < 6; i++) pts.push([r * Math.cos((Math.PI / 3) * i), r * Math.sin((Math.PI / 3) * i)]);
      return poly(pts);
    }
    case 'cross': {
      const a = r * 1.1;
      const b = r * 0.4;
      return poly([[-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b]]);
    }
    default:
      return `M${f(-r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(-r)} 0Z`;
  }
}

/** The shape of a group index (cycles through {@link TNG_GRAPH_SHAPES}); circle for no group. */
export function tngGraphShapeOf(groupIndex: number): TngGraphShape {
  return groupIndex < 0 ? 'circle' : TNG_GRAPH_SHAPES[groupIndex % TNG_GRAPH_SHAPES.length];
}

/** Stroke width of a link from its weight, between `minW` and `maxW`; the lightest link gets 1 and the heaviest 4. */
export function tngGraphLinkWidth(weight: number, range: readonly [number, number]): number {
  const [lo, hi] = range;
  if (!(hi > lo)) return 1.4;
  return 1 + (3 * (weight - lo)) / (hi - lo);
}

/** An arrow head: the tip sits on the edge of the target node (radius `r`), the base `size` units back along the link. */
export function tngGraphArrow(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r: number,
  size = 7,
): { path: string; tipX: number; tipY: number; baseX: number; baseY: number; ax: number; ay: number; bx: number; by: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.hypot(dx, dy) || 1e-6;
  const ux = dx / d;
  const uy = dy / d;
  const tipX = x2 - ux * (r + 1);
  const tipY = y2 - uy * (r + 1);
  const baseX = tipX - ux * size;
  const baseY = tipY - uy * size;
  const wx = -uy * size * 0.4;
  const wy = ux * size * 0.4;
  const f = (n: number): string => String(Math.round(n * 100) / 100);
  const ax = baseX + wx;
  const ay = baseY + wy;
  const bx = baseX - wx;
  const by = baseY - wy;
  return { path: `M${f(tipX)} ${f(tipY)}L${f(ax)} ${f(ay)}L${f(bx)} ${f(by)}Z`, tipX, tipY, baseX, baseY, ax, ay, bx, by };
}

/** A loop drawn above a node for a link from the node to itself. */
export function tngGraphLoopPath(x: number, y: number, r: number): string {
  const f = (n: number): string => String(Math.round(n * 100) / 100);
  return `M${f(x - r * 0.6)} ${f(y - r * 0.8)}C${f(x - r * 2)} ${f(y - r * 3.2)} ${f(x + r * 2)} ${f(y - r * 3.2)} ${f(x + r * 0.6)} ${f(y - r * 0.8)}`;
}

/** Replaces `{name}` in a text with the matching value. */
export function tngGraphFormat(text: string, vars: Record<string, string | number>): string {
  return text.replace(new RegExp('\\{(\\w+)\\}', 'g'), (m, k: string) => (k in vars ? String(vars[k]) : m));
}
