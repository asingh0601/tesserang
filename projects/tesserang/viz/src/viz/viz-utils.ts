import { DestroyRef } from '@angular/core';

/** A rectangle in pixels. */
export interface TngRect {
  /** Left edge. */
  x: number;
  /** Top edge. */
  y: number;
  /** Width. */
  w: number;
  /** Height. */
  h: number;
}

const finitePositive = (v: number): boolean => typeof v === 'number' && Number.isFinite(v) && v > 0;

/**
 * Squarified treemap layout (Bruls, Huizing and van Wijk). Returns one rectangle per value, in the order of the input.
 * Values that are not positive finite numbers get a rectangle of size zero.
 */
export function tngSquarify(values: number[], x: number, y: number, w: number, h: number): TngRect[] {
  const out: TngRect[] = values.map(() => ({ x, y, w: 0, h: 0 }));
  const idx = values
    .map((_, i) => i)
    .filter((i) => finitePositive(values[i]))
    .sort((a, b) => values[b] - values[a]);
  const total = idx.reduce((s, i) => s + values[i], 0);
  if (!idx.length || w <= 0 || h <= 0 || total <= 0) return out;
  const scale = (w * h) / total;
  const area = (i: number): number => values[i] * scale;
  let rx = x;
  let ry = y;
  let rw = w;
  let rh = h;

  const worst = (row: number[], side: number): number => {
    let sum = 0;
    let max = 0;
    let min = Infinity;
    for (const i of row) {
      const a = area(i);
      sum += a;
      max = Math.max(max, a);
      min = Math.min(min, a);
    }
    return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min));
  };

  const place = (row: number[]): void => {
    const sum = row.reduce((s, i) => s + area(i), 0);
    if (rw >= rh) {
      const cw = sum / rh;
      let cy = ry;
      for (const i of row) {
        const ch = area(i) / cw;
        out[i] = { x: rx, y: cy, w: cw, h: ch };
        cy += ch;
      }
      rx += cw;
      rw -= cw;
    } else {
      const rowH = sum / rw;
      let cx = rx;
      for (const i of row) {
        const cw = area(i) / rowH;
        out[i] = { x: cx, y: ry, w: cw, h: rowH };
        cx += cw;
      }
      ry += rowH;
      rh -= rowH;
    }
  };

  let row: number[] = [];
  let k = 0;
  while (k < idx.length) {
    const side = Math.min(rw, rh);
    if (side <= 1e-9) break;
    const i = idx[k];
    if (!row.length || worst([...row, i], side) <= worst(row, side)) {
      row.push(i);
      k++;
    } else {
      place(row);
      row = [];
    }
  }
  if (row.length && Math.min(rw, rh) > 1e-9) place(row);
  return out;
}

// ---------- calendar ----------

/** One day in the calendar grid. */
export interface TngCalendarCell {
  /** `YYYY-MM-DD` of the day. */
  key: string;
  /** The day (local midnight). */
  date: Date;
  /** Week column, starting at 0. */
  col: number;
  /** Row 0 to 6: the weekday, counted from the week start. */
  row: number;
}

/** A month label and the week column it sits above. */
export interface TngCalendarMonth {
  /** Month 0 to 11. */
  month: number;
  /** Full year. */
  year: number;
  /** Week column of the first day of the month (or of the range start). */
  col: number;
}

/** Result of {@link tngCalendarGrid}. */
export interface TngCalendarGrid {
  /** Every day from start to end. */
  cells: TngCalendarCell[];
  /** Number of week columns. */
  weeks: number;
  /** Month labels, with labels that would touch the next one removed. */
  months: TngCalendarMonth[];
}

/** Parses `YYYY-MM-DD`, an ISO string, a Date or a timestamp into a local-midnight Date; null when invalid. */
export function tngParseDate(v: string | Date | number | null | undefined): Date | null {
  if (v === null || v === undefined || v === '') return null;
  let d: Date;
  if (typeof v === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
    d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(v);
  } else d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** `YYYY-MM-DD` of a local date. */
export function tngDateKey(d: Date): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Lays days out as week columns and weekday rows, like a contribution calendar. `weekStart` is 0 for Sunday or 1 for Monday.
 * The range is limited to 3700 days.
 */
export function tngCalendarGrid(start: Date, end: Date, weekStart: 0 | 1 = 0): TngCalendarGrid {
  let a = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let b = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  if (b < a) [a, b] = [b, a];
  const cells: TngCalendarCell[] = [];
  const firstRow = (a.getDay() - weekStart + 7) % 7;
  const months: TngCalendarMonth[] = [];
  let d = a;
  let n = 0;
  while (d <= b && n < 3700) {
    const row = (d.getDay() - weekStart + 7) % 7;
    const dayIndex = n + firstRow;
    const col = Math.floor(dayIndex / 7);
    cells.push({ key: tngDateKey(d), date: d, col, row });
    if (d.getDate() === 1 || n === 0) months.push({ month: d.getMonth(), year: d.getFullYear(), col });
    n++;
    d = new Date(a.getFullYear(), a.getMonth(), a.getDate() + n);
  }
  const weeks = cells.length ? cells[cells.length - 1].col + 1 : 0;
  // drop a label that sits within two columns of the next one (the partial first month)
  const kept = months.filter((m, i) => i === months.length - 1 || months[i + 1].col - m.col >= 3);
  return { cells, weeks, months: kept };
}

// ---------- funnel ----------

/** A funnel stage and its derived percentages. */
export interface TngFunnelStat {
  /** Stage label. */
  label: string;
  /** Stage value. */
  value: number;
  /** Percent of the first stage, or null when the first stage is 0. */
  ofFirst: number | null;
  /** Percent of the previous stage (the conversion), or null for the first stage or when the previous is 0. */
  ofPrevious: number | null;
}

/** Computes each stage's share of the first stage and its conversion from the previous stage. */
export function tngFunnelStages(stages: { label: string; value: number }[]): TngFunnelStat[] {
  const clean = (stages ?? []).filter((s) => !!s && typeof s === 'object').map((s) => ({ label: s.label, value: finitePositive(s.value) ? s.value : 0 }));
  const first = clean.length ? clean[0].value : 0;
  return clean.map((s, i) => ({
    label: s.label,
    value: s.value,
    ofFirst: first > 0 ? (s.value / first) * 100 : null,
    ofPrevious: i === 0 ? null : clean[i - 1].value > 0 ? (s.value / clean[i - 1].value) * 100 : null,
  }));
}

// ---------- sankey ----------

/** A Sankey node as given by the app. */
export interface TngSankeyNode {
  /** Unique id that links refer to. */
  id: string;
  /** Text shown next to the node; defaults to the id. */
  label?: string;
  /** CSS colour; defaults to a palette colour. */
  color?: string;
}

/** A Sankey link as given by the app. */
export interface TngSankeyLink {
  /** Id of the node the flow leaves. */
  source: string;
  /** Id of the node the flow enters. */
  target: string;
  /** Size of the flow; must be above 0. */
  value: number;
}

/** A positioned node. */
export interface TngSankeyNodeLayout {
  /** Node id. */
  id: string;
  /** Label text. */
  label: string;
  /** Custom colour, if any. */
  color?: string;
  /** Position in the node list. */
  index: number;
  /** Column, starting at 0. */
  layer: number;
  /** Larger of the incoming and outgoing totals. */
  value: number;
  /** Total flow in. */
  valueIn: number;
  /** Total flow out. */
  valueOut: number;
  /** Left edge. */
  x0: number;
  /** Right edge. */
  x1: number;
  /** Top edge. */
  y0: number;
  /** Bottom edge. */
  y1: number;
}

/** A positioned link. */
export interface TngSankeyLinkLayout {
  /** Position in the kept link list. */
  index: number;
  /** Source node index. */
  source: number;
  /** Target node index. */
  target: number;
  /** Flow value. */
  value: number;
  /** Band thickness in pixels. */
  width: number;
  /** Centre y where the band leaves the source. */
  y0: number;
  /** Centre y where the band enters the target. */
  y1: number;
  /** x where the band leaves the source. */
  x0: number;
  /** x where the band enters the target. */
  x1: number;
  /** SVG path of the filled band. */
  path: string;
}

/** Result of {@link tngSankeyLayout}. */
export interface TngSankeyLayout {
  /** Positioned nodes. */
  nodes: TngSankeyNodeLayout[];
  /** Positioned links. */
  links: TngSankeyLinkLayout[];
  /** Links that were dropped: back-edges of cycles, self links, unknown ids and values that are not above 0. */
  ignored: TngSankeyLink[];
  /** Number of columns. */
  layers: number;
}

/** Options of {@link tngSankeyLayout}. */
export interface TngSankeyOptions {
  /** Drawing width. */
  width: number;
  /** Drawing height. */
  height: number;
  /** Node bar width. */
  nodeWidth: number;
  /** Vertical gap between nodes of one column. */
  nodePadding: number;
}

/**
 * Computes a Sankey layout. Columns come from the longest path from a source; nodes without outgoing flow move to the last
 * column. A link that closes a cycle (a back-edge found by depth-first search) is ignored, so the result is always a DAG.
 */
export function tngSankeyLayout(nodeInput: TngSankeyNode[], linkInput: TngSankeyLink[], opt: TngSankeyOptions): TngSankeyLayout {
  const nodes: TngSankeyNodeLayout[] = [];
  const byId = new Map<string, number>();
  const addNode = (id: string, label?: string, color?: string): void => {
    if (byId.has(id)) return;
    byId.set(id, nodes.length);
    nodes.push({ id, label: label ?? id, color, index: nodes.length, layer: 0, value: 0, valueIn: 0, valueOut: 0, x0: 0, x1: 0, y0: 0, y1: 0 });
  };
  for (const n of nodeInput ?? []) if (n && typeof n === 'object') addNode(String(n.id), n.label, n.color);
  const ignored: TngSankeyLink[] = [];
  const valid: { s: number; t: number; v: number; src: TngSankeyLink }[] = [];
  for (const l of linkInput ?? []) {
    if (!l || typeof l !== 'object') continue;
    if (!finitePositive(l.value) || l.source === l.target) {
      ignored.push(l);
      continue;
    }
    if (!byId.has(String(l.source))) addNode(String(l.source));
    if (!byId.has(String(l.target))) addNode(String(l.target));
    valid.push({ s: byId.get(String(l.source))!, t: byId.get(String(l.target))!, v: l.value, src: l });
  }

  // cycle guard: iterative DFS, an edge into a node still on the stack is a back-edge
  const out: number[][] = nodes.map(() => []);
  valid.forEach((l, i) => out[l.s].push(i));
  const hasIn = new Set(valid.map((l) => l.t));
  const order = [...nodes.map((n) => n.index).filter((i) => !hasIn.has(i)), ...nodes.map((n) => n.index).filter((i) => hasIn.has(i))];
  const state = new Array<number>(nodes.length).fill(0);
  const back = new Set<number>();
  for (const root of order) {
    if (state[root]) continue;
    const stack: [number, number][] = [[root, 0]];
    state[root] = 1;
    while (stack.length) {
      const top = stack[stack.length - 1];
      const edges = out[top[0]];
      if (top[1] >= edges.length) {
        state[top[0]] = 2;
        stack.pop();
        continue;
      }
      const e = edges[top[1]++];
      const to = valid[e].t;
      if (state[to] === 1) back.add(e);
      else if (state[to] === 0) {
        state[to] = 1;
        stack.push([to, 0]);
      }
    }
  }
  const kept = valid.filter((_, i) => {
    if (back.has(i)) {
      ignored.push(valid[i].src);
      return false;
    }
    return true;
  });

  // layers by longest path
  const indeg = new Array<number>(nodes.length).fill(0);
  const outs: number[][] = nodes.map(() => []);
  kept.forEach((l, i) => {
    indeg[l.t]++;
    outs[l.s].push(i);
  });
  const queue = nodes.filter((n) => indeg[n.index] === 0).map((n) => n.index);
  for (let q = 0; q < queue.length; q++) {
    const n = queue[q];
    for (const e of outs[n]) {
      const t = kept[e].t;
      nodes[t].layer = Math.max(nodes[t].layer, nodes[n].layer + 1);
      if (--indeg[t] === 0) queue.push(t);
    }
  }
  let maxLayer = nodes.reduce((m, n) => Math.max(m, n.layer), 0);
  for (const n of nodes) if (!outs[n.index].length && kept.some((l) => l.t === n.index)) n.layer = maxLayer;
  maxLayer = nodes.reduce((m, n) => Math.max(m, n.layer), 0);

  for (const l of kept) {
    nodes[l.s].valueOut += l.v;
    nodes[l.t].valueIn += l.v;
  }
  for (const n of nodes) n.value = Math.max(n.valueIn, n.valueOut);

  const columns: TngSankeyNodeLayout[][] = Array.from({ length: maxLayer + 1 }, () => []);
  for (const n of nodes) columns[n.layer].push(n);
  const span = maxLayer > 0 ? (opt.width - opt.nodeWidth) / maxLayer : 0;
  for (const n of nodes) {
    n.x0 = n.layer * span;
    n.x1 = n.x0 + opt.nodeWidth;
  }

  let ky = Infinity;
  for (const col of columns) {
    const sum = col.reduce((s, n) => s + n.value, 0);
    if (sum > 0) ky = Math.min(ky, Math.max(0, opt.height - (col.length - 1) * opt.nodePadding) / sum);
  }
  if (!Number.isFinite(ky)) ky = 0;
  for (const col of columns) {
    let y = 0;
    for (const n of col) {
      n.y0 = y;
      n.y1 = y + n.value * ky;
      y = n.y1 + opt.nodePadding;
    }
    // centre a short column vertically
    const used = y - opt.nodePadding;
    const shift = Math.max(0, (opt.height - used) / 2);
    for (const n of col) {
      n.y0 += shift;
      n.y1 += shift;
    }
  }

  const centre = (n: TngSankeyNodeLayout): number => (n.y0 + n.y1) / 2;
  const resolve = (col: TngSankeyNodeLayout[]): void => {
    col.sort((a, b) => a.y0 - b.y0 || a.index - b.index);
    let y = 0;
    for (const n of col) {
      const h = n.y1 - n.y0;
      if (n.y0 < y) {
        n.y0 = y;
        n.y1 = y + h;
      }
      y = n.y1 + opt.nodePadding;
    }
    let bottom = opt.height;
    for (let i = col.length - 1; i >= 0; i--) {
      const n = col[i];
      const h = n.y1 - n.y0;
      if (n.y1 > bottom) {
        n.y1 = bottom;
        n.y0 = bottom - h;
      }
      bottom = n.y0 - opt.nodePadding;
    }
  };
  const pull = (n: TngSankeyNodeLayout, toward: 'in' | 'out'): void => {
    let sum = 0;
    let w = 0;
    for (const l of kept) {
      if (toward === 'in' && l.t === n.index) {
        sum += centre(nodes[l.s]) * l.v;
        w += l.v;
      } else if (toward === 'out' && l.s === n.index) {
        sum += centre(nodes[l.t]) * l.v;
        w += l.v;
      }
    }
    if (w > 0) {
      const h = n.y1 - n.y0;
      n.y0 = sum / w - h / 2;
      n.y1 = n.y0 + h;
    }
  };
  for (let it = 0; it < 6; it++) {
    for (let c = 1; c < columns.length; c++) {
      columns[c].forEach((n) => pull(n, 'in'));
      resolve(columns[c]);
    }
    for (let c = columns.length - 2; c >= 0; c--) {
      columns[c].forEach((n) => pull(n, 'out'));
      resolve(columns[c]);
    }
  }

  // link offsets inside each node, ordered by the other end's position so bands do not cross needlessly
  const sy = new Array<number>(kept.length).fill(0);
  const ty = new Array<number>(kept.length).fill(0);
  for (const n of nodes) {
    let off = n.y0;
    outs[n.index]
      .slice()
      .sort((a, b) => centre(nodes[kept[a].t]) - centre(nodes[kept[b].t]) || a - b)
      .forEach((e) => {
        sy[e] = off + (kept[e].v * ky) / 2;
        off += kept[e].v * ky;
      });
    off = n.y0;
    kept
      .map((l, i) => i)
      .filter((i) => kept[i].t === n.index)
      .sort((a, b) => centre(nodes[kept[a].s]) - centre(nodes[kept[b].s]) || a - b)
      .forEach((e) => {
        ty[e] = off + (kept[e].v * ky) / 2;
        off += kept[e].v * ky;
      });
  }
  const r = (v: number): number => Math.round(v * 100) / 100;
  const links: TngSankeyLinkLayout[] = kept.map((l, i) => {
    const x0 = nodes[l.s].x1;
    const x1 = nodes[l.t].x0;
    const w = l.v * ky;
    const xm = (x0 + x1) / 2;
    const hw = w / 2;
    const path = `M${r(x0)} ${r(sy[i] - hw)}C${r(xm)} ${r(sy[i] - hw)} ${r(xm)} ${r(ty[i] - hw)} ${r(x1)} ${r(ty[i] - hw)}L${r(x1)} ${r(ty[i] + hw)}C${r(xm)} ${r(ty[i] + hw)} ${r(xm)} ${r(sy[i] + hw)} ${r(x0)} ${r(sy[i] + hw)}Z`;
    return { index: i, source: l.s, target: l.t, value: l.v, width: w, y0: sy[i], y1: ty[i], x0, x1, path };
  });
  return { nodes, links, ignored, layers: maxLayer + 1 };
}

// ---------- shared helpers ----------

/** Categorical colours used by the visualisation components; they follow the theme and switch in dark mode. */
export const TNG_VIZ_PALETTE: readonly string[] = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `var(--tng-viz-${i})`);

/** Reports the size of an element now and on every resize (when ResizeObserver exists). */
export function tngObserveSize(el: HTMLElement, destroyRef: DestroyRef, cb: (width: number, height: number) => void): void {
  cb(el.clientWidth, el.clientHeight);
  if (typeof ResizeObserver === 'undefined') return;
  const ro = new ResizeObserver((entries) => {
    const r = entries[0]?.contentRect;
    if (r) cb(r.width, r.height);
  });
  ro.observe(el);
  destroyRef.onDestroy(() => ro.disconnect());
}

/** Keeps a tooltip of about `chars` characters inside `[0, hostWidth]` and returns the left edge to centre it on. */
export function tngClampTip(x: number, chars: number, hostWidth: number): number {
  const half = Math.min(chars * 3.6 + 10, hostWidth / 2);
  return Math.max(half, Math.min(hostWidth - half, x));
}

/** Default number format: grouped thousands, at most two decimals. */
export function tngVizFormat(v: number): string {
  if (!Number.isFinite(v)) return '';
  return (Math.round(v * 100) / 100).toLocaleString('en-US');
}

/** Estimated width of a text at 12 px in pixels (no DOM measuring, so it works during SSR). */
export function tngTextWidth(text: string, size = 12): number {
  return text.length * size * 0.56;
}

/** Shortens a text with an ellipsis so that its estimated width fits; returns '' when not even three characters fit. */
export function tngFitText(text: string, width: number, size = 12): string {
  const max = Math.floor(width / (size * 0.56));
  if (text.length <= max) return text;
  return max >= 4 ? text.slice(0, max - 1) + '…' : '';
}
