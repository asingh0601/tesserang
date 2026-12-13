import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngBullet, TngBulletRow } from './bullet';
import { TngCandlestick } from './candlestick';
import {
  tngBulletBand,
  tngBulletText,
  tngCandleSummary,
  tngDecimateCandles,
  tngLinear,
  tngMovingAverage,
  tngNiceScale,
  tngNormalizeCandles,
  tngRadarAngle,
  tngRadarLabels,
  tngRadarPoint,
  tngRadarRing,
  tngRadarSummary,
  tngTimeTicks,
  tngWaterfallExtent,
  tngWaterfallRows,
  tngWaterfallSummary,
  TngCandle,
} from './chart-math';
import { TngRadar } from './radar';
import { TngWaterfall } from './waterfall';

const fmt = (v: number): string => String(v);

describe('scale and ticks', () => {
  it('builds nice steps that cover the range', () => {
    const s = tngNiceScale(3, 97, 5);
    expect(s.min).toBeLessThanOrEqual(3);
    expect(s.max).toBeGreaterThanOrEqual(97);
    expect([1, 2, 5]).toContain(s.step / Math.pow(10, Math.floor(Math.log10(s.step))));
    expect(s.ticks[0]).toBe(s.min);
    expect(s.ticks[s.ticks.length - 1]).toBe(s.max);
  });

  it('widens a flat range and survives bad input', () => {
    const flat = tngNiceScale(5, 5);
    expect(flat.max).toBeGreaterThan(flat.min);
    expect(tngNiceScale(NaN, 1).ticks.length).toBeGreaterThan(1);
    expect(tngNiceScale(9, 1).min).toBeLessThanOrEqual(1);
  });

  it('maps linearly and handles a zero-width domain', () => {
    const f = tngLinear(0, 10, 100, 0);
    expect(f(0)).toBe(100);
    expect(f(10)).toBe(0);
    expect(f(5)).toBe(50);
    expect(tngLinear(3, 3, 0, 10)(3)).toBe(5);
  });

  it('picks calendar ticks for a time axis', () => {
    const day = 86_400_000;
    const start = Date.UTC(2026, 0, 1);
    const times = Array.from({ length: 365 }, (_, i) => start + i * day);
    const ticks = tngTimeTicks(times, 8);
    expect(ticks.length).toBeGreaterThan(1);
    expect(ticks.length).toBeLessThanOrEqual(8);
    expect(ticks[0].index).toBeGreaterThan(0);
    expect(ticks.every((t, i) => i === 0 || t.index > ticks[i - 1].index)).toBe(true);
    expect(tngTimeTicks([], 5)).toEqual([]);
  });
});

describe('waterfall', () => {
  it('computes running totals, totals and subtotals', () => {
    const rows = tngWaterfallRows([
      { label: 'Start', value: 100, type: 'total' },
      { label: 'Up', value: 40 },
      { label: 'Down', value: -90 },
      { label: 'Sub', type: 'subtotal' },
      { label: 'Up2', value: 10 },
      { label: 'End', type: 'total' },
    ]);
    expect(rows.map((r) => r.running)).toEqual([100, 140, 50, 50, 60, 60]);
    expect(rows[1].start).toBe(100);
    expect(rows[1].end).toBe(140);
    expect(rows[2].kind).toBe('decrease');
    expect(rows[3].kind).toBe('total');
    expect(rows[3].start).toBe(0);
    expect(rows[5].value).toBe(60);
  });

  it('lets a stated total reset the running total and hangs negatives below zero', () => {
    const rows = tngWaterfallRows([{ label: 'a', value: 10 }, { label: 'T', value: -30, type: 'total' }, { label: 'b', value: 5 }]);
    expect(rows[1].running).toBe(-30);
    expect(rows[2].start).toBe(-30);
    expect(rows[2].end).toBe(-25);
    const [lo, hi] = tngWaterfallExtent(rows);
    expect(lo).toBe(-30);
    expect(hi).toBe(10);
  });

  it('treats invalid values as zero and summarises', () => {
    const rows = tngWaterfallRows([{ label: 'x', value: NaN }, { label: 'gain', value: 7 }, { label: 'loss', value: -3 }]);
    expect(rows[0].value).toBe(0);
    const s = tngWaterfallSummary(rows, fmt);
    expect(s).toContain('3 steps');
    expect(s).toContain('largest increase gain');
    expect(s).toContain('largest decrease loss');
    expect(tngWaterfallSummary([], fmt)).toContain('without data');
  });
});

describe('candles', () => {
  const make = (n: number): TngCandle[] =>
    Array.from({ length: n }, (_, i) => ({ time: Date.UTC(2026, 0, 1) + i * 86_400_000, open: 10 + i, high: 15 + i, low: 5 + i, close: 11 + i, volume: 100 }));

  it('normalises: sorts, repairs high and low, drops invalid entries', () => {
    const bars = tngNormalizeCandles([
      { time: '2026-01-03', open: 3, high: 2, low: 4, close: 3.5 },
      { time: '2026-01-01', open: 1, high: 2, low: 0.5, close: 1.5 },
      { time: 'nope', open: 1, high: 1, low: 1, close: 1 },
      { time: '2026-01-02', open: NaN, high: 1, low: 1, close: 1 },
    ]);
    expect(bars.length).toBe(2);
    expect(bars[0].open).toBe(1);
    expect(bars[1].high).toBe(4);
    expect(bars[1].low).toBe(2);
    expect(bars[1].volume).toBeNull();
  });

  it('decimates by aggregating open, close, extremes and volume', () => {
    const bars = tngNormalizeCandles(make(1000));
    const out = tngDecimateCandles(bars, 100);
    expect(out.length).toBe(100);
    expect(out[0].open).toBe(bars[0].open);
    expect(out[0].close).toBe(bars[9].close);
    expect(out[0].high).toBe(Math.max(...bars.slice(0, 10).map((b) => b.high)));
    expect(out[0].low).toBe(Math.min(...bars.slice(0, 10).map((b) => b.low)));
    expect(out[0].volume).toBe(1000);
    expect(out[1].from).toBe(10);
    expect(out[99].to).toBe(1000);
    expect(tngDecimateCandles(bars.slice(0, 50), 100).length).toBe(50);
    expect(tngDecimateCandles(bars, 100, 250).length).toBe(4);
  });

  it('computes a simple moving average', () => {
    expect(tngMovingAverage([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });

  it('describes the data for assistive technology', () => {
    const s = tngCandleSummary(tngNormalizeCandles(make(5)), fmt);
    expect(s).toContain('5 candles');
    expect(s).toContain('up');
    expect(tngCandleSummary([], fmt)).toContain('without data');
  });
});

describe('bullet', () => {
  it('finds the band and builds the text', () => {
    const ranges = [{ to: 60 }, { to: 85 }, { to: 120 }];
    expect(tngBulletBand(ranges, 10)).toBe(0);
    expect(tngBulletBand(ranges, 85)).toBe(1);
    expect(tngBulletBand(ranges, 500)).toBe(2);
    expect(tngBulletBand([], 5)).toBe(-1);
    const t = tngBulletText({ label: 'Revenue', actual: 275, target: 250, band: 'good', percentOfTarget: 110, met: true }, fmt);
    expect(t).toBe('Revenue: 275 against a target of 250, 110% of target, target met, in the good range');
  });
});

describe('radar geometry', () => {
  it('points axis 0 up and goes clockwise', () => {
    expect(tngRadarAngle(0, 4)).toBeCloseTo(-Math.PI / 2, 9);
    const p0 = tngRadarPoint(0, 4, 10, 0, 10, 100, 200, 200);
    expect(p0.x).toBeCloseTo(200, 6);
    expect(p0.y).toBeCloseTo(100, 6);
    const p1 = tngRadarPoint(1, 4, 10, 0, 10, 100, 200, 200);
    expect(p1.x).toBeCloseTo(300, 6);
    expect(p1.y).toBeCloseTo(200, 6);
  });

  it('clamps values and puts the minimum in the centre', () => {
    const mid = tngRadarPoint(2, 5, 0, 0, 10, 100, 50, 60);
    expect(mid.x).toBeCloseTo(50, 6);
    expect(mid.y).toBeCloseTo(60, 6);
    const out = tngRadarPoint(0, 5, 999, 0, 10, 100, 0, 0);
    expect(Math.hypot(out.x, out.y)).toBeCloseTo(100, 6);
    expect(tngRadarPoint(0, 3, NaN, 0, 10, 100, 0, 0).y).toBeCloseTo(0, 6);
  });

  it('builds rings with one corner per axis', () => {
    expect(tngRadarRing(6, 1, 100, 0, 0).split(' ').length).toBe(6);
  });

  it('keeps labels of 20 axes from overlapping', () => {
    const w = Array.from({ length: 20 }, () => 60);
    const cx = 300;
    const cy = 200;
    const pos = tngRadarLabels(w, cx, cy, 120);
    expect(pos.length).toBe(20);
    const box = pos.map((p, i) => {
      const x0 = p.anchor === 'start' ? p.x : p.anchor === 'end' ? p.x - w[i] : p.x - w[i] / 2;
      return { x0, x1: x0 + w[i], y: p.y };
    });
    for (let i = 0; i < box.length; i++)
      for (let j = i + 1; j < box.length; j++) {
        const overlapX = box[i].x0 < box[j].x1 && box[j].x0 < box[i].x1;
        expect(overlapX && Math.abs(box[i].y - box[j].y) < 14 - 1e-6).toBe(false);
      }
  });

  it('summarises series', () => {
    const s = tngRadarSummary(['A', 'B', 'C'], [{ name: 'S', values: [3, 9, 1] }, { name: 'E', values: [] }], fmt);
    expect(s).toContain('2 series over 3 axes');
    expect(s).toContain('S: highest B 9, lowest C 1');
    expect(s).toContain('E: no values');
    expect(tngRadarSummary([], [], fmt)).toContain('without data');
  });
});

describe('components', () => {
  @Component({
    imports: [TngWaterfall, TngCandlestick, TngBullet, TngRadar],
    template: `
      <tng-waterfall [steps]="steps()" (stepClick)="clicked.set($event.label)" />
      <tng-candlestick [data]="candles()" [movingAverage]="[3]" />
      <tng-bullet [rows]="rows" [ranges]="[{ to: 50 }, { to: 80 }, { to: 100 }]" />
      <tng-radar [axes]="['A', 'B', 'C', 'D']" [series]="series" [max]="10" />
    `,
  })
  class Host {
    readonly steps = signal([{ label: 'Start', value: 100, type: 'total' as const }, { label: 'Cut', value: -30 }, { label: 'End', type: 'total' as const }]);
    readonly candles = signal<TngCandle[]>(
      Array.from({ length: 30 }, (_, i) => ({ time: Date.UTC(2026, 0, 1) + i * 86_400_000, open: 10 + i, high: 15 + i, low: 5 + i, close: i % 2 ? 9 + i : 12 + i, volume: 50 })),
    );
    readonly rows: TngBulletRow[] = [{ label: 'Sales', actual: 90, target: 80 }];
    readonly series = [{ name: 'One', values: [4, 8, 6, 2] }, { name: 'Two', values: [7, 3, 9, 5] }];
    readonly clicked = signal('');
  }

  const setup = async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  };

  it('renders each chart with an accessible name, a hidden table and an empty state', async () => {
    const f = await setup();
    const el: HTMLElement = f.nativeElement;
    for (const sel of ['tng-waterfall', 'tng-candlestick', 'tng-bullet', 'tng-radar']) {
      const svg = el.querySelector(`${sel} svg[role="img"]`);
      expect(svg).not.toBeNull();
      expect(svg!.getAttribute('aria-label')!.length).toBeGreaterThan(10);
      expect(el.querySelector(`${sel} table`)).not.toBeNull();
    }
    expect(el.querySelectorAll('tng-waterfall .tng-waterfall__bar').length).toBe(3);
    expect(el.querySelectorAll('tng-candlestick .tng-candlestick__c').length).toBe(30);
    expect(el.querySelector('tng-candlestick .tng-candlestick__ma')).not.toBeNull();
    expect(el.querySelector('tng-bullet svg')!.getAttribute('aria-label')).toContain('target met');
    expect(el.querySelectorAll('tng-radar .tng-radar__area').length).toBe(2);
    f.componentInstance.steps.set([]);
    f.componentInstance.candles.set([]);
    f.detectChanges();
    expect(el.querySelector('tng-waterfall .tng-waterfall__empty')).not.toBeNull();
    expect(el.querySelector('tng-candlestick .tng-candlestick__empty')).not.toBeNull();
  });

  it('moves the crosshair with the keyboard and announces the candle', async () => {
    const f = await setup();
    const svg = f.nativeElement.querySelector('tng-candlestick svg') as SVGElement;
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    f.detectChanges();
    expect(f.nativeElement.querySelector('tng-candlestick .tng-candlestick__cross')).not.toBeNull();
    expect(f.nativeElement.querySelector('tng-candlestick .tng-candlestick__live')!.textContent).toContain('Open');
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    f.detectChanges();
    expect(f.nativeElement.querySelector('tng-candlestick .tng-candlestick__cross')).toBeNull();
  });

  it('zooms and resets the candlestick with its buttons', async () => {
    const f = await setup();
    const root: HTMLElement = f.nativeElement.querySelector('tng-candlestick');
    const buttons = root.querySelectorAll<HTMLButtonElement>('.tng-candlestick__btn');
    expect(root.querySelectorAll('.tng-candlestick__c').length).toBe(30);
    buttons[2].click();
    f.detectChanges();
    expect(root.querySelectorAll('.tng-candlestick__c').length).toBeLessThan(30);
    buttons[4].click();
    f.detectChanges();
    expect(root.querySelectorAll('.tng-candlestick__c').length).toBe(30);
  });

  it('hides a radar series from the legend and keeps it in the table', async () => {
    const f = await setup();
    const root: HTMLElement = f.nativeElement.querySelector('tng-radar');
    const chip = root.querySelector('.tng-radar__chip') as HTMLButtonElement;
    expect(chip.getAttribute('aria-pressed')).toBe('true');
    chip.click();
    f.detectChanges();
    expect(chip.getAttribute('aria-pressed')).toBe('false');
    expect(root.querySelectorAll('.tng-radar__area').length).toBe(1);
    expect(root.querySelectorAll('th[scope="col"]').length).toBe(3);
  });

  it('steps through waterfall steps with the arrow keys and emits clicks', async () => {
    const f = await setup();
    const svg = f.nativeElement.querySelector('tng-waterfall svg') as SVGElement;
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    f.detectChanges();
    expect(f.nativeElement.querySelector('tng-waterfall .tng-waterfall__live')!.textContent).toContain('Start');
    (f.nativeElement.querySelector('tng-waterfall .tng-waterfall__step') as SVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(f.componentInstance.clicked()).toBe('Start');
  });
});

/* eslint-disable @typescript-eslint/no-explicit-any */
const BAD = '<img src=x onerror=alert(1)>';

@Component({
  imports: [TngWaterfall, TngCandlestick, TngBullet, TngRadar],
  template: `
    <tng-waterfall [steps]="steps" [height]="h" [rowHeight]="h" />
    <tng-waterfall [steps]="steps" orientation="horizontal" />
    <tng-candlestick [data]="candles" [movingAverage]="ma" [maxBars]="mb" [height]="h" [volumeHeight]="h" locale="not a locale!!" />
    <tng-candlestick [data]="candles" type="ohlc" [showVolume]="false" />
    <tng-bullet [rows]="rows" [ranges]="ranges" [rangeLabels]="[BAD]" [min]="9" [max]="1" [height]="h" [rowHeight]="h" />
    <tng-bullet [rows]="rows" orientation="vertical" [higherIsBetter]="false" />
    <tng-radar [axes]="axes" [series]="series" [rings]="rings" [min]="5" [max]="1" [height]="h" />
    <tng-radar [axes]="[BAD]" [series]="series" [filled]="false" />
  `,
})
class HostileHost {
  BAD = BAD;
  h: any = -10;
  mb: any = 0;
  rings: any = 1e9;
  ma: any = [0, -3, NaN, 1e9, 2.5];
  steps: any = [{ label: BAD, value: NaN }, null, { label: 'x', value: Infinity, type: 'bogus' }, { label: 'y', value: -1e308, type: 'total' }, { label: 'z' }];
  candles: any = [null, { time: 'junk', open: 1, high: 2, low: 0, close: 1 }, { time: 1, open: NaN, high: Infinity, low: -Infinity, close: 'x' }, { time: 2, open: 5, high: 1, low: 9, close: 5, volume: -4 }, { time: 2, open: 5, high: 6, low: 4, close: 5 }];
  rows: any = [{ label: BAD, actual: NaN, target: Infinity, ranges: [{ to: NaN }, { to: -5, label: BAD }] }, null, { label: 'b', actual: 1e308 }];
  ranges: any = [{ to: 10 }, null, { to: 5 }];
  axes: any = [BAD, 'b'];
  series: any = [{ name: BAD, values: [NaN, 1e308, -1] }, null, { name: 'n', values: null }, { name: 'o', values: [1] }];
}

describe('extra charts with hostile input', () => {
  it('render without throwing for NaN, junk rows, tiny sizes and markup in every text', async () => {
    TestBed.configureTestingModule({ imports: [HostileHost] });
    const f = TestBed.createComponent(HostileHost);
    expect(() => f.detectChanges()).not.toThrow();
    await f.whenStable();
    expect(() => f.detectChanges()).not.toThrow();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('img').length).toBe(0);
  });

  it('candlestick with 6,000 candles renders in under two seconds', async () => {
    TestBed.configureTestingModule({ imports: [HostileHost] });
    const f = TestBed.createComponent(HostileHost);
    f.componentInstance.candles = Array.from({ length: 6000 }, (_, i) => ({ time: 86_400_000 * i, open: 100 + (i % 7), high: 110, low: 90, close: 100 + (i % 5), volume: i }));
    f.componentInstance.h = 300;
    const t = performance.now();
    f.detectChanges();
    await f.whenStable();
    expect(performance.now() - t).toBeLessThan(2000);
  });
});
