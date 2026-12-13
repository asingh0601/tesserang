import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngNetworkGraph } from './network-graph';
import {
  tngGraphArrow,
  tngGraphBounds,
  tngGraphBuild,
  tngGraphCenterOn,
  tngGraphCreateSim,
  tngGraphFit,
  tngGraphFormat,
  tngGraphHit,
  tngGraphLinkWidth,
  TngGraphLink,
  TngGraphNode,
  tngGraphNavigate,
  tngGraphReheat,
  tngGraphRunning,
  tngGraphSearch,
  tngGraphSeed,
  tngGraphSettle,
  tngGraphShapeOf,
  tngGraphShapePath,
  tngGraphSpiral,
  tngGraphTick,
  tngGraphToGraph,
  tngGraphZoomAt,
  TNG_GRAPH_SHAPES,
} from './network-graph-logic';

const ring = (n: number): { nodes: TngGraphNode[]; links: TngGraphLink[] } => ({
  nodes: Array.from({ length: n }, (_, i) => ({ id: `n${i}` })),
  links: Array.from({ length: n }, (_, i) => ({ source: `n${i}`, target: `n${(i + 1) % n}` })),
});

/** A repeatable pseudo random graph. */
const random = (n: number, m: number): { nodes: TngGraphNode[]; links: TngGraphLink[] } => {
  let s = 12345;
  const rnd = (): number => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  const nodes = Array.from({ length: n }, (_, i) => ({ id: `n${i}`, group: `g${i % 5}` }));
  const links = Array.from({ length: m }, () => ({ source: `n${Math.floor(rnd() * n)}`, target: `n${Math.floor(rnd() * n)}` }));
  return { nodes, links };
};

describe('tngGraphBuild', () => {
  it('indexes nodes, links, groups and neighbours', () => {
    const m = tngGraphBuild(
      [
        { id: 'a', group: 'x' },
        { id: 'b', group: 'y' },
        { id: 'c', group: 'x' },
      ],
      [
        { source: 'a', target: 'b' },
        { source: 'b', target: 'c', weight: 4, directed: true },
      ],
    );
    expect(m.nodes.map((n) => n.id)).toEqual(['a', 'b', 'c']);
    expect(m.groups).toEqual(['x', 'y']);
    expect(m.nodes.map((n) => n.groupIndex)).toEqual([0, 1, 0]);
    expect(m.neighbors[1].sort()).toEqual([0, 2]);
    expect(m.nodes[1].degree).toBe(2);
    expect(m.links[1].directed).toBe(true);
    expect(m.links[0].directed).toBe(false);
    expect(m.weightRange).toEqual([1, 4]);
  });

  it('handles an empty graph', () => {
    const m = tngGraphBuild([], []);
    expect(m.nodes.length).toBe(0);
    expect(m.links.length).toBe(0);
    expect(m.weightRange).toEqual([1, 1]);
  });

  it('keeps the first of duplicate ids and counts the rest', () => {
    const m = tngGraphBuild([{ id: 'a', label: 'first' }, { id: 'a', label: 'second' }, { id: 'b' }], []);
    expect(m.nodes.length).toBe(2);
    expect(m.nodes[0].label).toBe('first');
    expect(m.duplicateNodes).toBe(1);
  });

  it('drops links to missing nodes and keeps self links out of the neighbours', () => {
    const m = tngGraphBuild([{ id: 'a' }, { id: 'b' }], [{ source: 'a', target: 'zz' }, { source: 'q', target: 'b' }, { source: 'a', target: 'a' }, { source: 'a', target: 'b' }]);
    expect(m.missingLinks).toBe(2);
    expect(m.links.length).toBe(2);
    expect(m.links[0].self).toBe(true);
    expect(m.neighbors[0]).toEqual([1]);
    expect(m.nodes[0].degree).toBe(1);
  });

  it('counts a repeated link once as a neighbour but keeps both links', () => {
    const m = tngGraphBuild([{ id: 'a' }, { id: 'b' }], [{ source: 'a', target: 'b' }, { source: 'b', target: 'a' }]);
    expect(m.links.length).toBe(2);
    expect(m.neighbors[0]).toEqual([1]);
  });

  it('survives junk entries, bad sizes and bad weights', () => {
    const m = tngGraphBuild([null as unknown as TngGraphNode, { id: 'a', size: -3 }, { id: 'b', size: 400 }, { id: 'c', size: NaN }], [null as unknown as TngGraphLink, { source: 'a', target: 'b', weight: -5 }, { source: 'b', target: 'c', weight: NaN }]);
    expect(m.nodes.length).toBe(3);
    expect(m.nodes[0].r).toBe(6);
    expect(m.nodes[1].r).toBe(30);
    expect(m.nodes[2].r).toBe(6);
    expect(m.links[0].weight).toBe(0.01);
    expect(m.links[1].weight).toBe(1);
  });

  it('only fixes a node that has both coordinates', () => {
    const m = tngGraphBuild([{ id: 'a', x: 1, y: 2, fixed: true }, { id: 'b', x: 1, fixed: true }], []);
    expect(m.nodes[0].fixed).toBe(true);
    expect(m.nodes[1].fixed).toBe(false);
  });
});

describe('force layout', () => {
  it('seeds nodes without a position and keeps given positions and previous positions', () => {
    const m = tngGraphBuild([{ id: 'a', x: 10, y: 20 }, { id: 'b' }, { id: 'c' }], []);
    tngGraphSeed(m, 30, new Map([['c', { x: 7, y: 8 }]]));
    expect(m.nodes[0].x).toBe(10);
    expect(m.nodes[0].y).toBe(20);
    expect(Number.isFinite(m.nodes[1].x)).toBe(true);
    expect(m.nodes[2].x).toBe(7);
    expect(tngGraphSpiral(0, 10)).toEqual(tngGraphSpiral(0, 10));
  });

  it('is deterministic', () => {
    const run = (): number[] => {
      const g = ring(12);
      const sim = tngGraphCreateSim(tngGraphBuild(g.nodes, g.links));
      tngGraphSettle(sim);
      return sim.model.nodes.flatMap((n) => [Math.round(n.x * 1000), Math.round(n.y * 1000)]);
    };
    expect(run()).toEqual(run());
  });

  it('cools down and stops within the planned steps', () => {
    const g = ring(20);
    const sim = tngGraphCreateSim(tngGraphBuild(g.nodes, g.links), { steps: 120 });
    const ticks = tngGraphSettle(sim, 1000);
    expect(ticks).toBeGreaterThan(50);
    expect(ticks).toBeLessThan(160);
    expect(tngGraphRunning(sim)).toBe(false);
    expect(tngGraphTick(sim)).toBe(false);
  });

  it('can be reheated and runs while alphaTarget is above the minimum', () => {
    const g = ring(5);
    const sim = tngGraphCreateSim(tngGraphBuild(g.nodes, g.links), { steps: 50 });
    tngGraphSettle(sim);
    expect(tngGraphRunning(sim)).toBe(false);
    tngGraphReheat(sim, 0.5);
    expect(tngGraphRunning(sim)).toBe(true);
    tngGraphSettle(sim);
    sim.alphaTarget = 0.2;
    expect(tngGraphRunning(sim)).toBe(true);
    expect(tngGraphSettle(sim, 30)).toBe(30);
  });

  it('puts a linked pair near the link distance', () => {
    const sim = tngGraphCreateSim(tngGraphBuild([{ id: 'a' }, { id: 'b' }], [{ source: 'a', target: 'b' }]), { linkDistance: 50 });
    tngGraphSettle(sim);
    const [a, b] = sim.model.nodes;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    expect(d).toBeGreaterThan(30);
    expect(d).toBeLessThan(90);
  });

  it('keeps linked nodes closer than unlinked ones and leaves no overlap', () => {
    // two triangles with no link between them
    const nodes = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id }));
    const links = [
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'a' },
      { source: 'd', target: 'e' },
      { source: 'e', target: 'f' },
      { source: 'f', target: 'd' },
    ];
    const sim = tngGraphCreateSim(tngGraphBuild(nodes, links));
    tngGraphSettle(sim);
    const ns = sim.model.nodes;
    const dist = (i: number, j: number): number => Math.hypot(ns[i].x - ns[j].x, ns[i].y - ns[j].y);
    const within = (dist(0, 1) + dist(1, 2) + dist(0, 2) + dist(3, 4) + dist(4, 5) + dist(3, 5)) / 6;
    let across = 0;
    for (let i = 0; i < 3; i++) for (let j = 3; j < 6; j++) across += dist(i, j);
    expect(within).toBeLessThan(across / 9);
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) expect(dist(i, j)).toBeGreaterThan(ns[i].r + ns[j].r);
  });

  it('never moves a fixed node and handles nodes on the same spot', () => {
    const m = tngGraphBuild([{ id: 'a', x: 5, y: 5, fixed: true }, { id: 'b', x: 5, y: 5 }, { id: 'c', x: 5, y: 5 }], [{ source: 'a', target: 'b' }]);
    const sim = tngGraphCreateSim(m);
    tngGraphSettle(sim);
    expect(m.nodes[0].x).toBe(5);
    expect(m.nodes[0].y).toBe(5);
    for (const n of m.nodes) {
      expect(Number.isFinite(n.x) && Number.isFinite(n.y)).toBe(true);
    }
    expect(Math.hypot(m.nodes[1].x - m.nodes[2].x, m.nodes[1].y - m.nodes[2].y)).toBeGreaterThan(1);
  });

  it('handles one node, no nodes and self links without NaN', () => {
    const one = tngGraphCreateSim(tngGraphBuild([{ id: 'a' }], [{ source: 'a', target: 'a' }]));
    tngGraphSettle(one);
    expect(Number.isFinite(one.model.nodes[0].x)).toBe(true);
    expect(Math.abs(one.model.nodes[0].x)).toBeLessThan(5);
    const none = tngGraphCreateSim(tngGraphBuild([], []));
    expect(tngGraphTick(none)).toBe(false);
    expect(tngGraphSettle(none)).toBe(0);
  });

  it('keeps 2,000 nodes and 5,000 links fast enough for animation', () => {
    const g = random(2000, 5000);
    const m = tngGraphBuild(g.nodes, g.links);
    const sim = tngGraphCreateSim(m);
    const t0 = performance.now();
    for (let i = 0; i < 20; i++) tngGraphTick(sim);
    const ms = (performance.now() - t0) / 20;
    // an interactive step must fit a few frames; the bound is loose to survive slow machines
    expect(ms).toBeLessThan(120);
    for (const n of m.nodes) expect(Number.isFinite(n.x) && Number.isFinite(n.y)).toBe(true);
  });
});

describe('view maths', () => {
  it('computes bounds including radii and ignores empty input', () => {
    const m = tngGraphBuild([{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 100, y: 50 }], []);
    const b = tngGraphBounds(m.nodes)!;
    expect(b.minX).toBe(-6);
    expect(b.maxX).toBe(106);
    expect(b.maxY).toBe(56);
    expect(tngGraphBounds([])).toBeNull();
  });

  it('fits bounds into the area, centred, within the zoom limits', () => {
    const v = tngGraphFit({ minX: 0, minY: 0, maxX: 200, maxY: 100 }, 400, 300, 20, 0.01, 10);
    expect(v.k).toBeCloseTo(1.8, 5);
    expect(100 * v.k + v.x).toBeCloseTo(200, 5);
    expect(50 * v.k + v.y).toBeCloseTo(150, 5);
    expect(tngGraphFit({ minX: 0, minY: 0, maxX: 1, maxY: 1 }, 400, 300, 20, 0.01, 2).k).toBe(2);
    expect(tngGraphFit({ minX: 0, minY: 0, maxX: 1e6, maxY: 1e6 }, 400, 300, 20, 0.05, 2).k).toBe(0.05);
    expect(tngGraphFit(null, 400, 300)).toEqual({ x: 200, y: 150, k: 1 });
  });

  it('zooms around a fixed point and clamps', () => {
    const v = tngGraphZoomAt({ x: 10, y: 20, k: 1 }, 2, 110, 120, 0.1, 8);
    expect(v.k).toBe(2);
    expect(tngGraphToGraph(v, 110, 120)).toEqual(tngGraphToGraph({ x: 10, y: 20, k: 1 }, 110, 120));
    expect(tngGraphZoomAt(v, 100, 0, 0, 0.1, 8).k).toBe(8);
    expect(tngGraphZoomAt(v, 0.0001, 0, 0, 0.1, 8).k).toBe(0.1);
    const c = tngGraphCenterOn({ x: 0, y: 0, k: 2 }, 10, 10, 200, 100);
    expect(10 * c.k + c.x).toBe(100);
    expect(10 * c.k + c.y).toBe(50);
  });

  it('finds the node under a point, the last drawn one first', () => {
    const m = tngGraphBuild([{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 4, y: 0 }, { id: 'c', x: 100, y: 100 }], []);
    expect(tngGraphHit(m.nodes, 100, 100)).toBe(2);
    expect(tngGraphHit(m.nodes, 2, 0)).toBe(1);
    expect(tngGraphHit(m.nodes, 50, 50)).toBe(-1);
    expect(tngGraphHit(m.nodes, -6.5, 0, 2)).toBe(0);
    expect(tngGraphHit([], 0, 0)).toBe(-1);
  });
});

describe('keyboard navigation and search', () => {
  const m = tngGraphBuild(
    [{ id: 'c', x: 0, y: 0 }, { id: 'r', x: 100, y: 0 }, { id: 'l', x: -100, y: 5 }, { id: 'd', x: 3, y: 90 }, { id: 'far', x: 500, y: 500 }],
    [{ source: 'c', target: 'r' }, { source: 'c', target: 'l' }, { source: 'c', target: 'd' }],
  );

  it('moves to the connected node that lies in the arrow direction', () => {
    expect(tngGraphNavigate(m, 0, 1, 0)).toBe(1);
    expect(tngGraphNavigate(m, 0, -1, 0)).toBe(2);
    expect(tngGraphNavigate(m, 0, 0, 1)).toBe(3);
  });

  it('returns -1 when no neighbour lies that way, for unconnected nodes and bad indices', () => {
    expect(tngGraphNavigate(m, 0, 0, -1)).toBe(-1);
    expect(tngGraphNavigate(m, 4, 1, 0)).toBe(-1);
    expect(tngGraphNavigate(m, 99, 1, 0)).toBe(-1);
    expect(tngGraphNavigate(m, 1, 1, 0)).toBe(-1);
    expect(tngGraphNavigate(m, 1, -1, 0)).toBe(0);
  });

  it('searches label and id without case or accents, prefix matches first', () => {
    const g = tngGraphBuild([{ id: '1', label: 'Zoë Cruz' }, { id: '2', label: 'Ann Zoe' }, { id: 'zed', label: 'Bob' }, { id: '4', label: 'Cy' }], []);
    expect(tngGraphSearch(g, 'zoe')).toEqual([0, 1]);
    expect(tngGraphSearch(g, 'ZE')).toEqual([2]);
    expect(tngGraphSearch(g, '  ')).toEqual([]);
    expect(tngGraphSearch(g, 'nobody')).toEqual([]);
  });
});

describe('drawing helpers', () => {
  it('gives every shape a closed, finite path and cycles shapes by group', () => {
    for (const s of TNG_GRAPH_SHAPES) {
      const d = tngGraphShapePath(s, 6);
      expect(d.startsWith('M')).toBe(true);
      expect(d.endsWith('Z')).toBe(true);
      expect(d).not.toContain('NaN');
    }
    expect(new Set(TNG_GRAPH_SHAPES.map((s) => tngGraphShapePath(s, 5))).size).toBe(TNG_GRAPH_SHAPES.length);
    expect(tngGraphShapeOf(-1)).toBe('circle');
    expect(tngGraphShapeOf(0)).toBe('circle');
    expect(tngGraphShapeOf(1)).toBe('square');
    expect(tngGraphShapeOf(TNG_GRAPH_SHAPES.length)).toBe('circle');
  });

  it('puts an arrow tip on the target edge and survives identical points', () => {
    const a = tngGraphArrow(0, 0, 100, 0, 10);
    expect(a.tipX).toBeCloseTo(89, 5);
    expect(a.baseX).toBeCloseTo(82, 5);
    expect(a.path).not.toContain('NaN');
    expect(tngGraphArrow(5, 5, 5, 5, 6).path).not.toContain('NaN');
  });

  it('scales link width between 1 and 4', () => {
    expect(tngGraphLinkWidth(1, [1, 5])).toBe(1);
    expect(tngGraphLinkWidth(5, [1, 5])).toBe(4);
    expect(tngGraphLinkWidth(3, [1, 5])).toBe(2.5);
    expect(tngGraphLinkWidth(2, [2, 2])).toBeGreaterThan(1);
  });

  it('fills text placeholders and leaves unknown ones', () => {
    expect(tngGraphFormat('{n} of {total} {x}', { n: 2, total: 5 })).toBe('2 of 5 {x}');
  });
});

@Component({
  imports: [TngNetworkGraph],
  template: `<tng-network-graph
    [nodes]="nodes()"
    [links]="links()"
    [layout]="layout()"
    [renderer]="renderer()"
    [animate]="false"
    [selectionMode]="mode()"
    [(selected)]="selected"
    [showMinimap]="true"
    [tableLimit]="limit()"
    ariaLabel="People"
    (nodeClick)="clicks.push($event.node.id)"
    (nodeMove)="moves.push($event.node.id)"
  />`,
})
class Host {
  readonly nodes = signal<TngGraphNode[]>([
    { id: 'a', label: 'Ada', group: 'eng', x: 0, y: 0 },
    { id: 'b', label: 'Bo', group: 'eng', x: 100, y: 0 },
    { id: 'c', label: 'Cy', group: 'ops', x: 0, y: 100 },
    { id: 'd', label: 'Di', x: 300, y: 300 },
  ]);
  readonly links = signal<TngGraphLink[]>([
    { source: 'a', target: 'b' },
    { source: 'a', target: 'c', directed: true },
  ]);
  readonly layout = signal<'force' | 'static'>('static');
  readonly renderer = signal<'auto' | 'svg' | 'canvas'>('svg');
  readonly mode = signal<'none' | 'single' | 'multiple'>('single');
  readonly selected = signal<string[]>([]);
  readonly limit = signal(300);
  readonly clicks: string[] = [];
  readonly moves: string[] = [];
}

describe('TngNetworkGraph', () => {
  let fx: ComponentFixture<Host>;
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    fx = fixture;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, host: fixture.componentInstance, el, vp: el.querySelector<HTMLElement>('.tng-graph__viewport')! };
  };
  const press = (vp: HTMLElement, key: string, init: KeyboardEventInit = {}): void => {
    vp.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
    fx.detectChanges();
  };

  it('draws nodes and links as SVG and names the graph', async () => {
    const { el, vp } = await setup();
    expect(el.querySelectorAll('.tng-graph__node').length).toBe(4);
    expect(el.querySelectorAll('line.tng-graph__link').length).toBe(2);
    expect(el.querySelectorAll('.tng-graph__arrow').length).toBe(1);
    expect(vp.getAttribute('aria-label')).toContain('People');
    expect(vp.getAttribute('aria-label')).toContain('4 nodes and 2 links');
    expect(vp.getAttribute('tabindex')).toBe('0');
  });

  it('gives groups different shapes as well as colours and lists them in the legend', async () => {
    const { el } = await setup();
    const nodes = [...el.querySelectorAll<SVGPathElement>('.tng-graph__node')];
    const dOf = (i: number): string | null => nodes[i].getAttribute('d');
    expect(dOf(0)).toBe(dOf(1)); // same group, same shape
    expect(dOf(0)).not.toBe(dOf(2)); // other group, other shape
    expect(nodes[0].style.fill).not.toBe(nodes[2].style.fill);
    expect([...el.querySelectorAll('.tng-graph__legend li')].map((l) => l.textContent?.trim())).toEqual(['eng', 'ops']);
  });

  it('offers a table with every node and its neighbours for screen readers', async () => {
    const { el } = await setup();
    const rows = [...el.querySelectorAll('.tng-graph__table tbody tr')].map((r) => [...r.children].map((c) => c.textContent?.trim()));
    expect(rows.length).toBe(4);
    expect(rows[0]).toEqual(['Ada', 'eng', 'Bo, Cy', '']);
    expect(rows[2]).toEqual(['Cy', 'ops', '', 'Ada']);
    expect(rows[3][2]).toBe('');
    expect(el.querySelector('.tng-graph__tablebox')!.classList.contains('tng-graph__sr')).toBe(true);
  });

  it('walks along links with the arrow keys and announces the node', async () => {
    const { el, vp } = await setup();
    const live = el.querySelector('[role="status"]')!;
    press(vp, 'ArrowRight');
    expect(live.textContent).toContain('Ada, group eng, 2 connections: Bo, Cy');
    press(vp, 'ArrowRight');
    expect(live.textContent).toContain('Bo, group eng, 1 connection: Ada');
    press(vp, 'ArrowRight');
    expect(live.textContent).toContain('No connected node in that direction');
    press(vp, 'ArrowLeft');
    expect(live.textContent).toContain('Ada');
    press(vp, 'ArrowDown');
    expect(live.textContent).toContain('Cy');
  });

  it('selects with Enter, clears with Escape and emits', async () => {
    const { fixture, host, vp } = await setup();
    press(vp, 'ArrowRight');
    press(vp, 'Enter');
    fixture.detectChanges();
    expect(host.selected()).toEqual(['a']);
    expect(host.clicks).toEqual(['a']);
    press(vp, 'PageDown');
    press(vp, 'Enter');
    expect(host.selected()).toEqual(['b']); // single mode replaces
    press(vp, 'Escape');
    expect(host.selected()).toEqual([]);
  });

  it('selects several nodes in multiple mode and none in none mode', async () => {
    const { fixture, host, vp } = await setup();
    host.mode.set('multiple');
    fixture.detectChanges();
    press(vp, 'Home');
    press(vp, 'Enter');
    press(vp, 'PageDown');
    press(vp, 'Enter');
    expect(host.selected()).toEqual(['a', 'b']);
    press(vp, 'Enter');
    expect(host.selected()).toEqual(['a']);
    host.mode.set('none');
    host.selected.set([]);
    fixture.detectChanges();
    press(vp, 'Enter');
    expect(host.selected()).toEqual([]);
  });

  it('visits every node with Page Up and Page Down including unconnected ones, and wraps', async () => {
    const { el, vp } = await setup();
    const live = el.querySelector('[role="status"]')!;
    press(vp, 'End');
    expect(live.textContent).toContain('Di');
    expect(live.textContent).toContain('no connections');
    press(vp, 'PageDown');
    expect(live.textContent).toContain('Ada');
    press(vp, 'PageUp');
    expect(live.textContent).toContain('Di');
  });

  it('zooms with + and - and fits with 0 without letting Ctrl combinations through', async () => {
    const { el, vp } = await setup();
    const g = el.querySelector('.tng-graph__svg > g')!;
    const k = (): number => Number(/scale\(([^)]+)\)/.exec(g.getAttribute('transform')!)![1]);
    const k0 = k();
    press(vp, '+');
    await Promise.resolve();
    expect(k()).toBeGreaterThan(k0);
    press(vp, '0');
    expect(k()).toBeCloseTo(k0, 5);
    press(vp, '-');
    expect(k()).toBeLessThan(k0);
    const before = k();
    press(vp, '+', { ctrlKey: true });
    expect(k()).toBe(before);
  });

  it('selects a node with a click and clears on a background click', async () => {
    const { fixture, host, vp, el } = await setup();
    const g = el.querySelector('.tng-graph__svg > g')!;
    const m = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\)/.exec(g.getAttribute('transform')!)!;
    const [tx, ty, k] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const at = (x: number, y: number) => ({ clientX: x * k + tx, clientY: y * k + ty, bubbles: true, button: 0 });
    vp.dispatchEvent(new MouseEvent('pointerdown', at(100, 0)));
    vp.dispatchEvent(new MouseEvent('pointerup', at(100, 0)));
    fixture.detectChanges();
    expect(host.selected()).toEqual(['b']);
    vp.dispatchEvent(new MouseEvent('pointerdown', at(200, 200)));
    vp.dispatchEvent(new MouseEvent('pointerup', at(200, 200)));
    expect(host.selected()).toEqual([]);
  });

  it('drags a node, pins it and emits nodeMove', async () => {
    const { fixture, host, vp, el } = await setup();
    const g = el.querySelector('.tng-graph__svg > g')!;
    const m = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\)/.exec(g.getAttribute('transform')!)!;
    const [tx, ty, k] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const at = (x: number, y: number) => ({ clientX: x * k + tx, clientY: y * k + ty, bubbles: true, button: 0 });
    vp.dispatchEvent(new MouseEvent('pointerdown', at(100, 0)));
    vp.dispatchEvent(new MouseEvent('pointermove', at(140, 30)));
    vp.dispatchEvent(new MouseEvent('pointerup', at(140, 30)));
    fixture.detectChanges();
    expect(host.moves).toEqual(['b']);
    expect(host.selected()).toEqual([]); // a drag is not a click
    expect(el.querySelectorAll('.tng-graph__node.is-pinned').length).toBe(1);
    const b = [...el.querySelectorAll('.tng-graph__node')][1];
    expect(b.getAttribute('transform')).toContain('translate(140 30)');
  });

  it('does not trap the page scroll: a plain wheel turn only shows a hint', async () => {
    const { vp, el, fixture } = await setup();
    const g = el.querySelector('.tng-graph__svg > g')!;
    const before = g.getAttribute('transform');
    const plain = new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true });
    vp.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    fixture.detectChanges();
    expect(g.getAttribute('transform')).toBe(before);
    expect(el.querySelector('.tng-graph__hint')).not.toBeNull();
    const zoom = new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, bubbles: true, cancelable: true });
    vp.dispatchEvent(zoom);
    expect(zoom.defaultPrevented).toBe(true);
    fixture.detectChanges();
    expect(g.getAttribute('transform')).not.toBe(before);
  });

  it('finds a node by search and marks the matches', async () => {
    const { el, fixture } = await setup();
    const input = el.querySelector<HTMLInputElement>('.tng-graph__search')!;
    input.value = 'cy';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.querySelector('[role="status"]')!.textContent).toContain('Matches: 1');
    expect(el.querySelectorAll('.tng-graph__node.is-match').length).toBe(1);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(el.querySelector('[role="status"]')!.textContent).toContain('Cy');
    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.querySelector('[role="status"]')!.textContent).toContain('No matching node');
  });

  it('shows the empty text for an empty graph and ignores duplicate ids and links to missing nodes', async () => {
    const { fixture, host, el } = await setup();
    host.nodes.set([]);
    host.links.set([]);
    fixture.detectChanges();
    expect(el.querySelector('.tng-graph__empty')!.textContent).toContain('nothing to show');
    expect(el.querySelector('.tng-graph__viewport')).toBeNull();
    host.nodes.set([{ id: 'a' }, { id: 'a' }]);
    host.links.set([{ source: 'a', target: 'ghost' }]);
    fixture.detectChanges();
    expect(el.querySelectorAll('.tng-graph__node').length).toBe(1);
    expect(el.querySelectorAll('.tng-graph__link').length).toBe(0);
  });

  it('keeps working with a single node and with the force layout', async () => {
    const { fixture, host, el } = await setup();
    host.layout.set('force');
    host.nodes.set([{ id: 'only' }]);
    host.links.set([{ source: 'only', target: 'only' }]);
    fixture.detectChanges();
    expect(el.querySelectorAll('.tng-graph__node').length).toBe(1);
    expect(el.querySelectorAll('.tng-graph__loop').length).toBe(1);
    expect(el.innerHTML).not.toContain('NaN');
  });

  it('switches to a canvas above the threshold with the same API', async () => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = (() => null) as typeof original;
    try {
      const { fixture, host, el } = await setup();
      host.renderer.set('canvas');
      fixture.detectChanges();
      expect(el.querySelector('canvas.tng-graph__canvas')).not.toBeNull();
      expect(el.querySelector('svg.tng-graph__svg')).toBeNull();
      expect(el.querySelectorAll('.tng-graph__table tbody tr').length).toBe(4);
    } finally {
      HTMLCanvasElement.prototype.getContext = original;
    }
  });

  it('caps the table of nodes and says so', async () => {
    const { fixture, host, el } = await setup();
    const g = ring(40);
    host.nodes.set(g.nodes);
    host.links.set(g.links);
    fixture.detectChanges();
    expect(el.querySelectorAll('.tng-graph__table tbody tr').length).toBe(40);
    host.limit.set(10);
    fixture.detectChanges();
    expect(el.querySelectorAll('.tng-graph__table tbody tr').length).toBe(10);
    expect(el.querySelector('.tng-graph__tablebox p')!.textContent).toContain('first 10 of 40');
  });
});
