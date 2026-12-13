import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngHeatmap, TngHeatmapCell } from './heatmap';
import { TngTreemap, TngTreemapNode } from './treemap';
import { TngFunnel } from './funnel';
import { TngSankey } from './sankey';
import { tngCalendarGrid, tngDateKey, tngFitText, tngFunnelStages, tngParseDate, tngSankeyLayout, tngSquarify } from './viz-utils';

const area = (r: { w: number; h: number }): number => r.w * r.h;

describe('squarify', () => {
  it('fills the box, keeps the input order and sizes tiles by value', () => {
    const values = [6, 6, 4, 3, 2, 2, 1];
    const rects = tngSquarify(values, 0, 0, 600, 400);
    expect(rects.length).toBe(values.length);
    const total = rects.reduce((s, r) => s + area(r), 0);
    expect(total).toBeCloseTo(600 * 400, 3);
    values.forEach((v, i) => expect(area(rects[i]) / total).toBeCloseTo(v / 24, 6));
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(-1e-6);
      expect(r.y).toBeGreaterThanOrEqual(-1e-6);
      expect(r.x + r.w).toBeLessThanOrEqual(600 + 1e-6);
      expect(r.y + r.h).toBeLessThanOrEqual(400 + 1e-6);
    }
  });

  it('does not overlap tiles', () => {
    const rects = tngSquarify([5, 3, 3, 2, 2, 1, 1, 1], 10, 20, 300, 200);
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i];
        const b = rects[j];
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        expect(ox > 1e-6 && oy > 1e-6).toBe(false);
      }
    }
  });

  it('keeps tiles squarish and gives zero size to values that are not positive', () => {
    const rects = tngSquarify([10, 10, 10, 10, 0, -3, NaN], 0, 0, 400, 400);
    for (const r of rects.slice(0, 4)) expect(Math.max(r.w / r.h, r.h / r.w)).toBeLessThan(1.01);
    for (const r of rects.slice(4)) expect(area(r)).toBe(0);
    expect(tngSquarify([], 0, 0, 10, 10)).toEqual([]);
    expect(tngSquarify([1], 0, 0, 0, 10)[0].w).toBe(0);
  });
});

describe('calendar grid', () => {
  it('lays days out by week column and weekday row', () => {
    // 2026-12-06 is a Sunday
    const g = tngCalendarGrid(new Date(2026, 11, 6), new Date(2026, 11, 19), 0);
    expect(g.cells.length).toBe(14);
    expect(g.weeks).toBe(2);
    expect(g.cells[0]).toMatchObject({ key: '2026-12-06', col: 0, row: 0 });
    expect(g.cells[6]).toMatchObject({ key: '2026-12-12', col: 0, row: 6 });
    expect(g.cells[7]).toMatchObject({ key: '2026-12-13', col: 1, row: 0 });
  });

  it('starts the week on Monday and pads the first column', () => {
    const g = tngCalendarGrid(new Date(2026, 11, 10), new Date(2026, 11, 14), 1); // Thursday to Monday
    expect(g.cells[0]).toMatchObject({ col: 0, row: 3 });
    expect(g.cells[4]).toMatchObject({ key: '2026-12-14', col: 1, row: 0 });
    expect(g.weeks).toBe(2);
  });

  it('labels months once and survives month and year changes', () => {
    const g = tngCalendarGrid(new Date(2026, 10, 1), new Date(2027, 1, 28), 0);
    expect(g.months.map((m) => m.month)).toEqual([10, 11, 0, 1]);
    expect(g.cells.length).toBe(30 + 31 + 31 + 28);
    expect(g.cells[g.cells.length - 1].key).toBe('2027-02-28');
  });

  it('swaps a reversed range and parses dates', () => {
    expect(tngCalendarGrid(new Date(2026, 0, 3), new Date(2026, 0, 1), 0).cells.length).toBe(3);
    expect(tngDateKey(tngParseDate('2026-03-09')!)).toBe('2026-03-09');
    expect(tngParseDate('nope')).toBeNull();
    expect(tngParseDate(null)).toBeNull();
  });
});

describe('funnel stages', () => {
  it('computes share of the first stage and conversion from the previous', () => {
    const s = tngFunnelStages([
      { label: 'A', value: 1000 },
      { label: 'B', value: 400 },
      { label: 'C', value: 100 },
    ]);
    expect(s[0]).toMatchObject({ ofFirst: 100, ofPrevious: null });
    expect(s[1].ofFirst).toBeCloseTo(40);
    expect(s[1].ofPrevious).toBeCloseTo(40);
    expect(s[2].ofFirst).toBeCloseTo(10);
    expect(s[2].ofPrevious).toBeCloseTo(25);
  });

  it('handles zero stages without dividing by zero', () => {
    const s = tngFunnelStages([
      { label: 'A', value: 0 },
      { label: 'B', value: 5 },
    ]);
    expect(s[0].ofFirst).toBeNull();
    expect(s[1].ofPrevious).toBeNull();
    expect(tngFunnelStages([])).toEqual([]);
  });
});

describe('sankey layout', () => {
  const opt = { width: 600, height: 300, nodeWidth: 12, nodePadding: 10 };

  it('assigns columns by longest path and pushes sinks to the last column', () => {
    const r = tngSankeyLayout([], [
      { source: 'A', target: 'B', value: 5 },
      { source: 'B', target: 'C', value: 3 },
      { source: 'A', target: 'C', value: 2 },
      { source: 'A', target: 'D', value: 1 },
    ], opt);
    const layer = (id: string): number => r.nodes.find((n) => n.id === id)!.layer;
    expect(layer('A')).toBe(0);
    expect(layer('B')).toBe(1);
    expect(layer('C')).toBe(2);
    expect(layer('D')).toBe(2);
    expect(r.layers).toBe(3);
    expect(r.nodes.find((n) => n.id === 'A')!.value).toBe(8);
    expect(r.links.length).toBe(4);
  });

  it('ignores back-edges, self links and bad values without throwing', () => {
    const r = tngSankeyLayout([{ id: 'X' }], [
      { source: 'A', target: 'B', value: 4 },
      { source: 'B', target: 'C', value: 4 },
      { source: 'C', target: 'A', value: 4 },
      { source: 'X', target: 'X', value: 1 },
      { source: 'A', target: 'C', value: 0 },
      { source: 'A', target: 'C', value: NaN },
    ], opt);
    expect(r.ignored.length).toBe(4);
    expect(r.links.length).toBe(2);
    expect(r.links.every((l) => r.nodes[l.source].layer < r.nodes[l.target].layer)).toBe(true);
  });

  it('keeps nodes inside the box without overlapping and sizes bands by value', () => {
    const r = tngSankeyLayout([], [
      { source: 'A', target: 'C', value: 30 },
      { source: 'B', target: 'C', value: 10 },
      { source: 'C', target: 'D', value: 25 },
      { source: 'C', target: 'E', value: 15 },
    ], opt);
    for (const n of r.nodes) {
      expect(n.y0).toBeGreaterThanOrEqual(-1e-6);
      expect(n.y1).toBeLessThanOrEqual(300 + 1e-6);
    }
    for (const layer of [0, 1, 2]) {
      const col = r.nodes.filter((n) => n.layer === layer).sort((a, b) => a.y0 - b.y0);
      for (let i = 1; i < col.length; i++) expect(col[i].y0).toBeGreaterThanOrEqual(col[i - 1].y1 + 10 - 1e-6);
    }
    expect(r.links[0].width / r.links[1].width).toBeCloseTo(3, 5);
    expect(r.links[0].path.startsWith('M')).toBe(true);
  });

  it('returns an empty layout for no data', () => {
    const r = tngSankeyLayout([], [], opt);
    expect(r.nodes).toEqual([]);
    expect(r.links).toEqual([]);
  });
});

describe('fit text', () => {
  it('truncates with an ellipsis and drops text that cannot fit', () => {
    expect(tngFitText('Engineering', 500)).toBe('Engineering');
    expect(tngFitText('Engineering', 50).endsWith('…')).toBe(true);
    expect(tngFitText('Engineering', 10)).toBe('');
  });
});

@Component({
  imports: [TngHeatmap, TngTreemap, TngFunnel, TngSankey],
  template: `
    <tng-heatmap id="hm" [data]="matrix" [rowLabels]="['a', 'b']" [columnLabels]="['x', 'y', 'z']" (cellClick)="clicked.set($event)" />
    <tng-heatmap id="cal" type="calendar" [data]="days" start="2026-12-01" end="2026-12-31" />
    <tng-treemap id="tm" [data]="tree" (pathChange)="path.set($event)" />
    <tng-funnel id="fn" [stages]="stages" />
    <tng-sankey id="sk" [nodes]="[]" [links]="links" />
  `,
})
class Host {
  matrix: (number | null)[][] = [
    [1, 5, null],
    [9, 2, 4],
  ];
  days = [
    { date: '2026-12-02', value: 3 },
    { date: '2026-12-03', value: 8 },
  ];
  clicked = signal<TngHeatmapCell | null>(null);
  path = signal<string[]>([]);
  tree: TngTreemapNode = {
    name: 'Root',
    children: [
      { name: 'Alpha', children: [{ name: 'A1', value: 3 }, { name: 'A2', value: 2 }] },
      { name: 'Beta', value: 4 },
    ],
  };
  stages = [
    { label: 'Visitors', value: 100 },
    { label: 'Buyers', value: 25 },
  ];
  links = [
    { source: 'a', target: 'b', value: 3 },
    { source: 'b', target: 'a', value: 1 },
    { source: 'b', target: 'c', value: 2 },
  ];
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  return f;
}
const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement;
const qa = (f: { nativeElement: HTMLElement }, sel: string) => Array.from(f.nativeElement.querySelectorAll(sel)) as HTMLElement[];

describe('viz components', () => {
  it('heatmap draws a grid, marks empty cells and emits cellClick with the labels', async () => {
    const f = await setup();
    const cells = qa(f, '#hm [role="gridcell"]');
    expect(cells.length).toBe(6);
    expect(qa(f, '#hm .tng-heatmap__rect.is-empty').length).toBe(1);
    expect(cells.filter((c) => c.getAttribute('tabindex') === '0').length).toBe(1);
    expect(cells[3].getAttribute('aria-label')).toBe('b, x: 9');
    cells[3].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(f.componentInstance.clicked()).toMatchObject({ row: 1, col: 0, value: 9, rowLabel: 'b', columnLabel: 'x' });
  });

  it('heatmap moves focus with the arrow keys', async () => {
    const f = await setup();
    document.body.appendChild(f.nativeElement);
    const cells = qa(f, '#hm [role="gridcell"]');
    cells[0].focus();
    cells[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(cells[1]);
    cells[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(cells[4]);
    cells[4].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(document.activeElement).toBe(cells[5]);
    f.nativeElement.remove();
  });

  it('calendar heatmap makes a cell per day and only data days are filled', async () => {
    const f = await setup();
    expect(qa(f, '#cal [role="gridcell"]').length).toBe(31);
    expect(qa(f, '#cal .tng-heatmap__rect:not(.is-empty)').length).toBe(2);
  });

  it('treemap drills into a tile, shows the path and goes back', async () => {
    const f = await setup();
    const tiles = qa(f, '#tm .tng-treemap__tile');
    expect(tiles.length).toBe(2);
    expect(tiles[0].getAttribute('aria-label')).toContain('Alpha: 5');
    tiles[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.path()).toEqual(['Root', 'Alpha']);
    expect(qa(f, '#tm .tng-treemap__tile').length).toBe(2);
    expect(q(f, '#tm .tng-treemap__crumb--current').textContent).toBe('Alpha');
    (q(f, '#tm .tng-treemap__btn') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.path()).toEqual(['Root']);
    expect(qa(f, '#tm .tng-treemap__tile')[0].getAttribute('aria-label')).toContain('Alpha');
  });

  it('funnel hides the picture and describes the stages in a list', async () => {
    const f = await setup();
    expect(q(f, '#fn svg').getAttribute('aria-hidden')).toBe('true');
    const items = qa(f, '#fn .tng-funnel__sr li').map((l) => l.textContent);
    expect(items[0]).toBe('Visitors: 100');
    expect(items[1]).toBe('Buyers: 25, 25% of the first stage, 25% of the previous stage');
    expect(q(f, '#fn .tng-funnel__conv').textContent).toBe('↓ 25%');
  });

  it('sankey draws nodes and links, drops the back-edge and names flows', async () => {
    const f = await setup();
    expect(qa(f, '#sk .tng-sankey__node').length).toBe(3);
    expect(qa(f, '#sk .tng-sankey__link').length).toBe(2);
    expect(qa(f, '#sk .tng-sankey__node')[1].getAttribute('aria-label')).toBe('b: 3, from a 3, to c 2');
  });
});

/* eslint-disable @typescript-eslint/no-explicit-any */
const XSS = '<img src=x onerror=alert(1)>';

@Component({
  imports: [TngHeatmap, TngTreemap, TngFunnel, TngSankey],
  template: `
    <tng-heatmap [data]="hd" [rowLabels]="[xss]" [columnLabels]="[xss]" [colors]="colors" [steps]="steps" [min]="max" [max]="min" [showValues]="true" [locale]="'not a locale!!'" />
    <tng-heatmap type="calendar" [data]="cal" start="garbage" end="2020-02-30" />
    <tng-treemap [data]="tree" [height]="h" colorBy="__proto__" />
    <tng-funnel [stages]="stages" [minRatio]="-5" [height]="h" />
    <tng-funnel variant="bars" orientation="horizontal" [stages]="stages" />
    <tng-sankey [nodes]="nodes" [links]="links" [height]="h" [nodeWidth]="-4" [nodePadding]="1e9" />
  `,
})
class HostileHost {
  xss = XSS;
  hd: any = [[NaN, Infinity, -1e308, null, undefined, 'x'], null, [1e308, 2]];
  cal: any = [{ date: 'junk', value: 1 }, { date: '2020-13-45', value: NaN }, null, { date: '2020-01-01', value: -5 }];
  colors: any = ['red;}x{', 'url(javascript:alert(1))'];
  steps: any = NaN;
  min: any = null;
  max: any = NaN;
  h: any = -10;
  tree: any = { name: XSS, children: [null, { name: 'neg', value: -4 }, { name: 'nan', value: NaN }, { name: '__proto__', value: 1, children: [] }, { name: 'cycle', value: 2 }] };
  stages: any = [{ label: XSS, value: NaN }, { label: 'neg', value: -5 }, { label: 'big', value: 1e308 }, null];
  nodes: any = [{ id: XSS, label: XSS }, { id: 'a' }, null, { id: 'a' }];
  links: any = [{ source: XSS, target: 'a', value: 1 }, { source: 'a', target: 'a', value: 1 }, { source: 'zz', target: 'a', value: NaN }, null, { source: 'a', target: XSS, value: -1 }];
}

describe('viz components with hostile input', () => {
  it('render without throwing for NaN, negatives, null rows, junk dates and markup in every text', async () => {
    TestBed.configureTestingModule({ imports: [HostileHost] });
    const f = TestBed.createComponent(HostileHost);
    expect(() => f.detectChanges()).not.toThrow();
    await f.whenStable();
    expect(() => f.detectChanges()).not.toThrow();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('img').length).toBe(0);
    expect(el.innerHTML).not.toContain('NaN"');
  });

  it('heatmap with 5,000 cells renders in under two seconds', async () => {
    const data = Array.from({ length: 50 }, (_, r) => Array.from({ length: 100 }, (_, c) => (r * c) % 17));
    TestBed.configureTestingModule({ imports: [HostileHost] });
    const f = TestBed.createComponent(HostileHost);
    f.componentInstance.hd = data;
    const t = performance.now();
    f.detectChanges();
    await f.whenStable();
    expect(performance.now() - t).toBeLessThan(2000);
  });
});
