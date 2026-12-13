import {
  TngFlowEdge,
  TngFlowHistory,
  TngFlowNode,
  tngFlowBoxSelect,
  tngFlowEdgePath,
  tngFlowFit,
  tngFlowBounds,
  tngFlowNodeSize,
  tngFlowPortPosition,
  tngFlowRoundedPolyline,
  tngFlowValidateConnection,
  tngFlowZoomAt,
  tngLayoutFlow,
} from './flow-geometry';

const n = (id: string, x = 0, y = 0, extra: Partial<TngFlowNode> = {}): TngFlowNode => ({ id, x, y, label: id, ...extra });
const e = (id: string, source: string, target: string, extra: Partial<TngFlowEdge> = {}): TngFlowEdge => ({ id, source, target, type: 'bezier', ...extra });

describe('flow edge path maths', () => {
  it('draws a straight edge with its label at the middle', () => {
    const p = tngFlowEdgePath(0, 0, 100, 40, 'straight');
    expect(p.d).toBe('M0 0L100 40');
    expect([p.lx, p.ly]).toEqual([50, 20]);
  });

  it('draws a bezier whose label sits on the curve midpoint', () => {
    const p = tngFlowEdgePath(0, 0, 200, 100, 'bezier');
    expect(p.d.startsWith('M0 0C')).toBe(true);
    expect(p.d.endsWith('200 100')).toBe(true);
    // Symmetric curve: the midpoint is the centre.
    expect([p.lx, p.ly]).toEqual([100, 50]);
  });

  it('keeps a minimum handle length for short or backward edges', () => {
    const p = tngFlowEdgePath(100, 0, 100, 0, 'bezier');
    expect(p.d).toContain('C140 0 60 0 100 0');
  });

  it('routes a forward step edge through the middle column', () => {
    const p = tngFlowEdgePath(0, 0, 200, 100, 'step');
    expect(p.d.startsWith('M0 0')).toBe(true);
    expect(p.d.endsWith('L200 100')).toBe(true);
    expect(p.lx).toBe(100);
    expect(p.ly).toBe(50);
  });

  it('loops a backward step edge around instead of crossing the nodes', () => {
    const p = tngFlowEdgePath(200, 0, 0, 100, 'step');
    // Leaves to the right of the source, comes back above the horizontal middle and enters from the left.
    expect(p.d).toContain('224');
    expect(p.d).toContain('-24');
  });

  it('rounds corners without leaving the polyline length', () => {
    const { d, mid } = tngFlowRoundedPolyline([[0, 0], [100, 0], [100, 100]], 10);
    expect(d).toContain('Q100 0 100 10');
    expect(mid).toEqual([100, 0]);
  });

  it('finds port positions on node sides, spread evenly', () => {
    const node = n('a', 10, 20, { width: 100, height: 90, ports: { inputs: [{ id: 'i1' }, { id: 'i2' }], outputs: [{ id: 'o' }] } });
    expect(tngFlowPortPosition(node, 'output', 'o')).toEqual({ x: 110, y: 65 });
    expect(tngFlowPortPosition(node, 'input', 'i1')).toEqual({ x: 10, y: 50 });
    expect(tngFlowPortPosition(node, 'input', 'i2')).toEqual({ x: 10, y: 80 });
    expect(tngFlowPortPosition(node, 'input', 'nope')).toBeUndefined();
  });

  it('gives input and output types a single side of ports', () => {
    expect(tngFlowPortPosition(n('s', 0, 0, { type: 'input' }), 'input')).toBeUndefined();
    expect(tngFlowPortPosition(n('s', 0, 0, { type: 'output' }), 'output')).toBeUndefined();
    expect(tngFlowPortPosition(n('s'), 'input')).toBeDefined();
  });

  it('grows the default node height with its ports', () => {
    const many = n('m', 0, 0, { ports: { outputs: Array.from({ length: 5 }, (_, i) => ({ id: 'o' + i })) } });
    expect(tngFlowNodeSize(many).height).toBeGreaterThan(tngFlowNodeSize(n('x')).height);
  });
});

describe('flow viewport maths', () => {
  it('fits bounds inside the canvas and centres them', () => {
    const vp = tngFlowFit({ x: 0, y: 0, width: 1000, height: 500 }, { width: 500, height: 400 }, 20, 0.1, 2);
    expect(vp.zoom).toBeCloseTo(0.46, 2);
    expect(vp.x + 500 * vp.zoom).toBeCloseTo(250, 5);
    expect(vp.y + 250 * vp.zoom).toBeCloseTo(200, 5);
  });

  it('never zooms in past 1 when fitting and respects the zoom limits', () => {
    expect(tngFlowFit({ x: 0, y: 0, width: 10, height: 10 }, { width: 500, height: 500 }, 0, 0.1, 2).zoom).toBe(1);
    expect(tngFlowFit({ x: 0, y: 0, width: 100000, height: 10 }, { width: 500, height: 500 }, 0, 0.2, 2).zoom).toBe(0.2);
  });

  it('keeps the point under the cursor fixed while zooming', () => {
    const vp = tngFlowZoomAt({ x: 30, y: 40, zoom: 1 }, 200, 100, 2, 0.2, 4);
    const before = (200 - 30) / 1;
    const after = (200 - vp.x) / vp.zoom;
    expect(after).toBeCloseTo(before, 5);
    expect(tngFlowZoomAt(vp, 0, 0, 100, 0.2, 4).zoom).toBe(4);
  });

  it('has no bounds for no nodes', () => {
    expect(tngFlowBounds([])).toBeNull();
  });
});

describe('flow connection validation', () => {
  const nodes = [n('a'), n('b'), n('c', 0, 0, { type: 'output' })];
  const edges = [e('e1', 'a', 'b')];
  const ok = { source: 'a', sourcePort: 'out', target: 'c', targetPort: 'in' };

  it('accepts a new connection', () => {
    expect(tngFlowValidateConnection(ok, nodes, edges).valid).toBe(true);
  });

  it('refuses self loops, duplicates and unknown ports or nodes', () => {
    expect(tngFlowValidateConnection({ ...ok, target: 'a' }, nodes, edges).reason).toBe('self');
    expect(tngFlowValidateConnection({ ...ok, target: 'b' }, nodes, edges).reason).toBe('duplicate');
    expect(tngFlowValidateConnection({ ...ok, targetPort: 'zzz' }, nodes, edges).reason).toBe('missing');
    expect(tngFlowValidateConnection({ ...ok, target: 'nobody' }, nodes, edges).reason).toBe('missing');
    expect(tngFlowValidateConnection({ source: 'c', sourcePort: 'out', target: 'a', targetPort: 'in' }, nodes, edges).reason).toBe('missing');
  });

  it('asks the app and passes it the nodes and edges', () => {
    const seen: number[] = [];
    const res = tngFlowValidateConnection(ok, nodes, edges, (_c, ctx) => {
      seen.push(ctx.nodes.length, ctx.edges.length);
      return false;
    });
    expect(res).toEqual({ valid: false, reason: 'rejected' });
    expect(seen).toEqual([3, 1]);
  });
});

describe('flow box select', () => {
  const nodes = [n('a', 0, 0, { width: 100, height: 50 }), n('b', 300, 0, { width: 100, height: 50 }), n('c', 0, 300, { width: 100, height: 50 })];

  it('selects nodes the box touches, in any drag direction', () => {
    expect(tngFlowBoxSelect(nodes, { x: 90, y: 40 }, { x: 320, y: -20 })).toEqual(['a', 'b']);
    expect(tngFlowBoxSelect(nodes, { x: 320, y: -20 }, { x: 90, y: 40 })).toEqual(['a', 'b']);
  });

  it('selects nothing for an empty area', () => {
    expect(tngFlowBoxSelect(nodes, { x: 150, y: 100 }, { x: 250, y: 200 })).toEqual([]);
  });
});

describe('flow history', () => {
  it('undoes and redoes in order', () => {
    const h = new TngFlowHistory<number>();
    h.record(1);
    h.record(2);
    expect(h.undo(3)).toBe(2);
    expect(h.undo(2)).toBe(1);
    expect(h.undo(1)).toBeUndefined();
    expect(h.redo(1)).toBe(2);
    expect(h.redo(2)).toBe(3);
    expect(h.redo(3)).toBeUndefined();
  });

  it('forgets the redo stack on a new change', () => {
    const h = new TngFlowHistory<number>();
    h.record(1);
    h.undo(2);
    expect(h.canRedo).toBe(true);
    h.record(5);
    expect(h.canRedo).toBe(false);
  });

  it('is bounded: the oldest steps drop first', () => {
    const h = new TngFlowHistory<number>(3);
    for (let i = 0; i < 10; i++) h.record(i);
    expect(h.size).toBe(3);
    expect(h.undo(10)).toBe(9);
    expect(h.undo(9)).toBe(8);
    expect(h.undo(8)).toBe(7);
    expect(h.undo(7)).toBeUndefined();
  });
});

describe('tngLayoutFlow', () => {
  const nodes = ['a', 'b', 'c', 'd'].map((id) => n(id, 999, 999, { width: 100, height: 40 }));

  it('places a chain on successive layers left to right', () => {
    const out = tngLayoutFlow(nodes, [e('1', 'a', 'b'), e('2', 'b', 'c'), e('3', 'c', 'd')]);
    const xs = out.map((o) => o.x);
    expect(xs).toEqual([0, 180, 360, 540]);
    expect(new Set(out.map((o) => o.y)).size).toBe(1);
  });

  it('does not change the inputs and keeps order and other fields', () => {
    const out = tngLayoutFlow(nodes, [e('1', 'a', 'b')]);
    expect(nodes[0].x).toBe(999);
    expect(out.map((o) => o.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(out[0].label).toBe('a');
  });

  it('stacks branches of one layer without overlap', () => {
    const out = tngLayoutFlow(nodes, [e('1', 'a', 'b'), e('2', 'a', 'c'), e('3', 'a', 'd')]);
    const kids = out.filter((o) => o.id !== 'a').sort((p, q) => p.y - q.y);
    expect(new Set(kids.map((k) => k.x)).size).toBe(1);
    for (let i = 1; i < kids.length; i++) expect(kids[i].y - kids[i - 1].y).toBeGreaterThanOrEqual(40 + 32);
  });

  it('survives cycles, self loops, duplicates and unknown nodes', () => {
    const out = tngLayoutFlow(nodes, [e('1', 'a', 'b'), e('2', 'b', 'c'), e('3', 'c', 'a'), e('4', 'd', 'd'), e('5', 'a', 'b'), e('6', 'a', 'zzz')]);
    expect(out).toHaveLength(4);
    expect(out.every((o) => Number.isFinite(o.x) && Number.isFinite(o.y))).toBe(true);
    // a, b and c each get a different layer.
    expect(new Set(['a', 'b', 'c'].map((id) => out.find((o) => o.id === id)!.x)).size).toBe(3);
  });

  it('flips the flow for right to left and uses columns for top to bottom', () => {
    const edgesAB = [e('1', 'a', 'b')];
    const rl = tngLayoutFlow(nodes, edgesAB, { direction: 'RL' });
    expect(rl[0].x).toBeGreaterThan(rl[1].x);
    const tb = tngLayoutFlow(nodes, edgesAB, { direction: 'TB' });
    expect(tb[1].y).toBeGreaterThan(tb[0].y);
  });

  it('lays out 500 nodes quickly', () => {
    const big = Array.from({ length: 500 }, (_, i) => n('n' + i));
    const edges = Array.from({ length: 800 }, (_, i) => e('e' + i, 'n' + (i % 500), 'n' + ((i * 7 + 3) % 500)));
    const t = Date.now();
    const out = tngLayoutFlow(big, edges);
    expect(out).toHaveLength(500);
    expect(Date.now() - t).toBeLessThan(3000);
  });

  it('returns nothing for nothing', () => {
    expect(tngLayoutFlow([], [])).toEqual([]);
  });
});
