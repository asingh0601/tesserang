import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCartesianChart, TngCartesianPoint } from './cartesian-chart';
import {
  tngAreaPath,
  tngBarSlots,
  tngCartesianScale,
  tngCartesianStack,
  tngCartesianSummary,
  tngLinePath,
  tngRuns,
  tngStepIndex,
  TngCartesianSeries,
} from './cartesian-logic';

describe('cartesian logic', () => {
  it('stacks positives up and negatives down per category', () => {
    const r = tngCartesianStack(
      [
        { type: 'bar', stack: 'a', data: [10, -4, null] },
        { type: 'bar', stack: 'a', data: [5, -6, 3] },
        { type: 'bar', stack: null, data: [7, 7, 7] },
      ],
      3,
    );
    expect(r.points[0][0]).toEqual({ value: 10, y0: 0, y1: 10 });
    expect(r.points[1][0]).toEqual({ value: 5, y0: 10, y1: 15 });
    expect(r.points[0][1]).toEqual({ value: -4, y0: 0, y1: -4 });
    expect(r.points[1][1]).toEqual({ value: -6, y0: -4, y1: -10 });
    expect(r.points[0][2]).toBeNull();
    expect(r.points[2][1]).toEqual({ value: 7, y0: 0, y1: 7 });
    expect(r.extent).toEqual([-10, 15]);
  });

  it('never stacks lines and keeps bars and areas on separate stacks', () => {
    const r = tngCartesianStack(
      [
        { type: 'line', stack: 's', data: [1] },
        { type: 'line', stack: 's', data: [2] },
        { type: 'bar', stack: 's', data: [3] },
        { type: 'area', stack: 's', data: [4] },
      ],
      1,
    );
    expect(r.points[1][0]!.y0).toBe(0);
    expect(r.points[3][0]!.y0).toBe(0);
  });

  it('has an empty extent without values', () => {
    expect(tngCartesianStack([{ type: 'bar', stack: null, data: [null] }], 1).extent).toEqual([0, 0]);
  });

  it('builds scales with zero, fixed step and fixed ends', () => {
    const a = tngCartesianScale(12, 87);
    expect(a.min).toBe(0);
    expect(a.max).toBeGreaterThanOrEqual(87);
    const b = tngCartesianScale(112, 187, { beginAtZero: false });
    expect(b.min).toBeGreaterThan(0);
    const c = tngCartesianScale(0, 47, { step: 25 });
    expect(c.ticks).toEqual([0, 25, 50]);
    const d = tngCartesianScale(0, 47, { min: -10, max: 100, step: 10 });
    expect(d.ticks[0]).toBe(-10);
    expect(d.ticks[d.ticks.length - 1]).toBe(100);
    const e = tngCartesianScale(-30, 20);
    expect(e.min).toBeLessThanOrEqual(-30);
    expect(e.ticks).toContain(0);
  });

  it('gives bars their positions: stacks share one, others sit side by side', () => {
    const s = tngBarSlots([
      { type: 'bar', stack: 'x' },
      { type: 'bar', stack: 'x' },
      { type: 'line', stack: null },
      { type: 'bar', stack: null },
      { type: 'bar', stack: 'y' },
    ]);
    expect(s[0]).toEqual({ slot: 0, slots: 3 });
    expect(s[1]).toEqual({ slot: 0, slots: 3 });
    expect(s[2]).toBeNull();
    expect(s[3]).toEqual({ slot: 1, slots: 3 });
    expect(s[4]).toEqual({ slot: 2, slots: 3 });
  });

  it('draws lines and areas that break at gaps', () => {
    const pts = [{ x: 0, y: 10 }, { x: 10, y: 20 }, null, { x: 30, y: 5 }, { x: 40, y: 15 }];
    expect(tngRuns(pts).length).toBe(2);
    expect(tngLinePath(pts)).toBe('M0 10L10 20M30 5L40 15');
    expect(tngLinePath(pts, 0.5)).toContain('M0 10');
    const base = pts.map((p) => (p ? { x: p.x, y: 50 } : null));
    const area = tngAreaPath(pts, base);
    expect(area.match(/Z/g)!.length).toBe(2);
    expect(area).toContain('M0 10L10 20L10 50L0 50Z');
    expect(tngLinePath([])).toBe('');
    expect(tngLinePath([null, { x: 1, y: 1 }])).toBe('M1 1');
  });

  it('moves the keyboard position', () => {
    expect(tngStepIndex(null, 'ArrowRight', 5)).toBe(0);
    expect(tngStepIndex(null, 'ArrowLeft', 5)).toBe(4);
    expect(tngStepIndex(4, 'ArrowRight', 5)).toBe(4);
    expect(tngStepIndex(2, 'Home', 5)).toBe(0);
    expect(tngStepIndex(2, 'End', 5)).toBe(4);
    expect(tngStepIndex(2, 'x', 5)).toBe(2);
    expect(tngStepIndex(null, 'ArrowRight', 0)).toBeNull();
  });

  it('summarises the data', () => {
    const t = tngCartesianSummary(['Jan', 'Feb'], [{ label: 'Sales', data: [3, 9] }], (v) => `$${v}`);
    expect(t).toContain('1 series, 2 categories');
    expect(t).toContain('Sales: from $3 to $9, highest at Feb');
    expect(tngCartesianSummary([], [], String)).toBe('');
  });
});

const series: TngCartesianSeries[] = [
  { key: 'rev', label: 'Revenue', data: [10, 20, 15] },
  { key: 'cost', label: 'Cost', data: [4, 8, 6] },
  { key: 'trend', label: 'Trend', type: 'line', data: [5, 12, null], color: 'success' },
];

@Component({
  imports: [TngCartesianChart],
  template: `<tng-cartesian-chart
    [categories]="cats()"
    [series]="data()"
    [type]="type()"
    [stacked]="stacked()"
    [horizontal]="horizontal()"
    [loading]="loading()"
    [selectable]="true"
    [(hidden)]="hidden"
    (pointClick)="clicks.push($event)"
    (activeChange)="active.push($event)"
  />`,
})
class Host {
  readonly cats = signal(['Jan', 'Feb', 'Mar']);
  readonly data = signal<TngCartesianSeries[]>(series);
  readonly type = signal<'bar' | 'line' | 'area'>('bar');
  readonly stacked = signal(false);
  readonly horizontal = signal(false);
  readonly loading = signal(false);
  hidden: readonly string[] = [];
  readonly clicks: TngCartesianPoint[] = [];
  readonly active: (number | null)[] = [];
}

function make() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  return { f, el, host: f.componentInstance };
}

describe('TngCartesianChart', () => {
  it('draws bars, a line, gridlines, category labels and a legend', () => {
    const { el } = make();
    expect(el.querySelectorAll('.tng-cartesian-chart__bar').length).toBe(6);
    expect(el.querySelectorAll('.tng-cartesian-chart__line').length).toBe(1);
    expect(el.querySelectorAll('.tng-cartesian-chart__pt').length).toBe(2);
    expect(el.querySelectorAll('.tng-cartesian-chart__grid').length).toBeGreaterThan(2);
    expect(Array.from(el.querySelectorAll('.tng-cartesian-chart__cat-label')).map((n) => n.textContent)).toEqual(['Jan', 'Feb', 'Mar']);
    expect(el.querySelectorAll('.tng-cartesian-chart__legend-item').length).toBe(3);
    expect(el.querySelector('svg')!.getAttribute('role')).toBe('img');
  });

  it('offers the data as a table for screen readers', () => {
    const { el } = make();
    const rows = el.querySelectorAll('.tng-cartesian-chart__sr tbody tr');
    expect(rows.length).toBe(3);
    expect(rows[0].textContent).toContain('Jan');
    expect(rows[0].querySelectorAll('td').length).toBe(3);
    expect(rows[2].querySelectorAll('td')[2].textContent).toBe('');
  });

  it('stacks bars when stacked', () => {
    const { f, el, host } = make();
    const before = Array.from(el.querySelectorAll('.tng-cartesian-chart__bar')).map((b) => +b.getAttribute('x')!);
    host.stacked.set(true);
    f.detectChanges();
    const after = Array.from(el.querySelectorAll('.tng-cartesian-chart__bar')).map((b) => +b.getAttribute('x')!);
    expect(new Set(after).size).toBeLessThan(new Set(before).size);
  });

  it('hides a series from the legend and writes it back', () => {
    const { f, el, host } = make();
    (el.querySelectorAll('.tng-cartesian-chart__legend-item')[0] as HTMLButtonElement).click();
    f.detectChanges();
    expect(host.hidden).toEqual(['rev']);
    expect(el.querySelectorAll('.tng-cartesian-chart__bar').length).toBe(3);
    expect(el.querySelector('.tng-cartesian-chart__legend-item')!.getAttribute('aria-pressed')).toBe('false');
  });

  it('emits a click and keeps the value selected', () => {
    const { f, el, host } = make();
    (el.querySelectorAll('.tng-cartesian-chart__bar')[2] as SVGElement).dispatchEvent(new Event('click'));
    f.detectChanges();
    expect(host.clicks.length).toBe(1);
    expect(host.clicks[0]).toMatchObject({ key: 'rev', index: 1, category: 'Feb', value: 20 });
    expect(el.querySelectorAll('.tng-cartesian-chart__bar.is-selected').length).toBe(1);
  });

  it('shows a tooltip on hover with every value and moves with the keyboard', () => {
    const { f, el, host } = make();
    (el.querySelectorAll('.tng-cartesian-chart__cat')[0] as SVGElement).dispatchEvent(new Event('pointerenter'));
    f.detectChanges();
    const tip = el.querySelector('.tng-cartesian-chart__tip')!;
    expect(tip.textContent).toContain('Jan');
    expect(tip.querySelectorAll('.tng-cartesian-chart__tip-row').length).toBe(3);
    const svg = el.querySelector('svg')!;
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    f.detectChanges();
    expect(el.querySelector('.tng-cartesian-chart__tip')!.textContent).toContain('Feb');
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    f.detectChanges();
    expect(host.clicks[host.clicks.length - 1]).toMatchObject({ key: 'rev', index: 1 });
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    f.detectChanges();
    expect(el.querySelector('.tng-cartesian-chart__tip')).toBeNull();
    expect(host.active).toContain(null);
  });

  it('shows empty and loading states', () => {
    const { f, el, host } = make();
    host.loading.set(true);
    f.detectChanges();
    expect(el.querySelector('.tng-cartesian-chart__loading')).not.toBeNull();
    expect(el.querySelector('svg')).toBeNull();
    expect(el.querySelector('tng-cartesian-chart')!.getAttribute('aria-busy')).toBe('true');
    host.loading.set(false);
    host.data.set([]);
    f.detectChanges();
    expect(el.querySelector('.tng-cartesian-chart__empty')!.textContent).toContain('No data');
  });

  it('draws horizontal bars and areas without throwing', () => {
    const { f, el, host } = make();
    host.horizontal.set(true);
    f.detectChanges();
    expect(el.querySelectorAll('.tng-cartesian-chart__line').length).toBe(0);
    expect(el.querySelectorAll('.tng-cartesian-chart__bar').length).toBeGreaterThan(6);
    host.horizontal.set(false);
    host.type.set('area');
    host.data.set([{ key: 'a', label: 'A', data: [-5, 10, 3] }]);
    f.detectChanges();
    expect(el.querySelectorAll('.tng-cartesian-chart__area').length).toBe(1);
    expect(el.querySelector('.tng-cartesian-chart__zero')).not.toBeNull();
  });
});
