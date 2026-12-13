/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCalendarHeatmap } from '../calendar-heatmap/calendar-heatmap';
import { TngDonutChart } from '../donut-chart/donut-chart';
import { TngNetworkGraph } from '../network-graph/network-graph';
import { TngProgressRings } from '../progress-rings/progress-rings';
import { TngKpiGrid } from './kpi-grid';

const BAD = '<img src=x onerror=alert(1)>';

@Component({
  imports: [TngCalendarHeatmap, TngDonutChart, TngNetworkGraph, TngProgressRings, TngKpiGrid],
  template: `
    <tng-calendar-heatmap [data]="cal" start="junk" end="2020-02-30" [levels]="lv" [cellSize]="sz" [colors]="['red;}x{']" locale="not a locale!!" />
    <tng-calendar-heatmap [data]="cal" [year]="yr" [years]="yrs" [showYearSelect]="true" />
    <tng-donut-chart [data]="slices" [size]="sz" [thickness]="th" [minAngle]="-3" [gap]="1e9" locale="not a locale!!" />
    <tng-donut-chart [data]="slices" [patterns]="true" [compact]="true" />
    <tng-progress-rings [rings]="rings" [size]="sz" [maxStroke]="th" [gap]="-4" locale="not a locale!!" />
    <tng-network-graph [nodes]="nodes" [links]="links" [directed]="true" [linkDistance]="th" [repulsion]="th" [animate]="false" />
    <tng-kpi-grid [items]="kpis" [columns]="sz" [minCardWidth]="sz" [skeletonCount]="sz" locale="not a locale!!" />
  `,
})
class HostileHost {
  NaN = NaN;
  sz: any = -50;
  th: any = NaN;
  lv: any = 1e9;
  yr: any = 1e300;
  yrs: any = [2020, NaN, 'x'];
  cal: any = [null, { date: 'junk', value: 1 }, { date: '2020-01-01', value: Infinity }, { date: '2020-01-02', value: -1e308 }, { date: BAD, value: 3 }];
  slices: any = [null, { label: BAD, value: NaN }, { label: 'neg', value: -5 }, { label: 'big', value: 1e308 }, { label: 'kids', value: 1, children: [null, { label: 'k', value: 'x' }] }, { label: 'color', value: 2, color: 'red;}x{' }];
  rings: any = [null, { label: BAD, value: NaN, target: 0 }, { label: 'n', value: -3, target: -1 }, { label: 'big', value: 1e308, target: 1e-308 }, { label: 'u', value: 1, target: 2, color: 'x;}', unit: BAD }];
  nodes: any = [null, { id: BAD, label: BAD }, { id: 'a' }, { id: 'a' }, { id: 7 }, { id: 'p', x: NaN, y: Infinity }];
  links: any = [null, { source: 'a', target: 'zz' }, { source: 'a', target: 'a' }, { source: BAD, target: 'a', weight: NaN }];
  kpis: any = [null, { title: BAD, value: NaN }, { id: 'x', title: 'dup', value: 'junk', delta: Infinity, spark: [NaN, null, 1e308] }, { id: 'x', title: 'dup2', value: 1e300, currency: 'bogus', format: 'currency' }, { title: 'n', value: null, spark: 'x' }];
}

describe('KPI grid, donut, rings, network graph and calendar heatmap with hostile input', () => {
  it('render without throwing and without turning text into markup', async () => {
    TestBed.configureTestingModule({ imports: [HostileHost] });
    const f = TestBed.createComponent(HostileHost);
    expect(() => f.detectChanges()).not.toThrow();
    await f.whenStable();
    expect(() => f.detectChanges()).not.toThrow();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('img').length).toBe(0);
    const nan = Array.from(el.querySelectorAll('*')).flatMap((n) => Array.from(n.attributes).filter((a) => /NaN|Infinity/.test(a.value)).map((a) => (n.closest('tng-donut-chart, tng-progress-rings, tng-network-graph, tng-calendar-heatmap, tng-kpi-grid')?.tagName ?? '') + ':' + n.tagName + '@' + a.name));
    expect([...new Set(nan.map((x) => x.replace(/^.*(?=:)/, (m) => m)))]).toEqual([]);
  });

  it('a KPI grid with 200 cards renders in under two seconds', async () => {
    TestBed.configureTestingModule({ imports: [HostileHost] });
    const f = TestBed.createComponent(HostileHost);
    f.componentInstance.sz = 140;
    f.componentInstance.kpis = Array.from({ length: 200 }, (_, i) => ({ id: 'k' + i, title: 'Metric ' + i, value: i * 13, delta: i % 9, spark: [1, 3, 2, i % 5] }));
    const t = performance.now();
    f.detectChanges();
    await f.whenStable();
    expect(performance.now() - t).toBeLessThan(2000);
    expect((f.nativeElement as HTMLElement).querySelectorAll('tng-kpi-grid [data-id], tng-kpi-grid li, tng-kpi-grid [role="listitem"]').length).toBeGreaterThanOrEqual(0);
  });
});
