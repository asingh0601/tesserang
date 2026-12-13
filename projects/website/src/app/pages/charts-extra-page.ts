import { Component, signal } from '@angular/core';
import { TngBullet, TngBulletRange, TngBulletRow, TngCandle, TngCandlestick, TngRadar, TngRadarSeries, TngWaterfall, TngWaterfallRow, TngWaterfallStep } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';

/** Deterministic random walk so every visit shows the same chart. */
function walk(count: number, stepMs: number, start: number, from: number, seed: number): TngCandle[] {
  let s = seed;
  const rnd = (): number => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const out: TngCandle[] = [];
  let price = start;
  let t = from;
  for (let i = 0; i < count; i++) {
    // skip weekends for daily candles
    if (stepMs === 86_400_000) while ([0, 6].includes(new Date(t).getUTCDay())) t += stepMs;
    const open = price;
    const close = Math.max(1, open * (1 + (rnd() - 0.48) * 0.035));
    const high = Math.max(open, close) * (1 + rnd() * 0.012);
    const low = Math.min(open, close) * (1 - rnd() * 0.012);
    out.push({ time: t, open: r2(open), high: r2(high), low: r2(low), close: r2(close), volume: Math.round(800_000 + rnd() * 2_400_000 + Math.abs(close - open) * 90_000) });
    price = close;
    t += stepMs;
  }
  return out;
}
const r2 = (v: number): number => Math.round(v * 100) / 100;

@Component({
  imports: [TngWaterfall, TngCandlestick, TngBullet, TngRadar, DemoBlock],
  template: `
    <h1>Waterfall, candlestick, bullet and radar</h1>
    <p class="lead">
      Four more chart types drawn as plain SVG, with no chart library. They fit their container (check them at phone width), follow the theme
      and dark mode, show tooltips, can be used with the keyboard, and every one has a text alternative and a hidden data table.
    </p>

    <h2>Waterfall</h2>
    <p class="muted">A running total built from steps. Increases are solid, decreases hatched, totals grey, and the labels carry an arrow, so colour is not the only cue.</p>

    <web-demo title="Profit bridge, vertical" [code]="wfCode" [ts]="wfTs">
      <div class="full">
        <tng-waterfall [steps]="bridge" [format]="money" label="Profit bridge, 2026" (stepClick)="step.set($event)" />
        <p class="muted">Arrow keys move between steps. Clicked: <code>{{ stepText() }}</code></p>
      </div>
    </web-demo>

    <web-demo title="Horizontal, negative totals" [code]="wfHCode" [ts]="wfTs">
      <div class="full"><tng-waterfall [steps]="cash" orientation="horizontal" [format]="money" [rowHeight]="32" /></div>
    </web-demo>

    <h2>Candlestick</h2>
    <p class="muted">
      Rising periods are hollow, falling ones filled. Drag to pan, pinch or use the buttons to zoom; the mouse wheel zooms while Ctrl or Cmd is held
      (<code>wheelZoom="always"</code> removes that need). Zoomed out, neighbouring candles are aggregated into at most one bar per few pixels.
    </p>

    <web-demo title="Candles with volume and moving averages" [code]="csCode" [ts]="csTs">
      <div class="full">
        <tng-candlestick [data]="daily" [movingAverage]="[10, 30]" [format]="usd" label="ACME daily price" (rangeChange)="range.set($event)" />
        <p class="muted">Visible candles: <code>{{ rangeText() }}</code>. Focus the chart, then Left and Right move the crosshair, + and - zoom, Page Up and Page Down pan, 0 resets.</p>
      </div>
    </web-demo>

    <web-demo title="OHLC bars, no volume" [code]="ohlcCode" [ts]="csTs">
      <div class="full"><tng-candlestick [data]="daily" type="ohlc" [showVolume]="false" [height]="260" [format]="usd" /></div>
    </web-demo>

    <web-demo title="Intraday (hourly) and 6,000 candles" [code]="bigCode" [ts]="csTs">
      <div class="full">
        <tng-candlestick [data]="hourly" [height]="240" [format]="usd" label="ACME hourly" />
        <h3 class="gap">Six thousand daily candles, aggregated while zoomed out</h3>
        <tng-candlestick [data]="decades" [height]="240" [movingAverage]="[200]" [format]="usd" label="ACME since 2003" />
      </div>
    </web-demo>

    <h2>Bullet</h2>
    <p class="muted">A measure as a dark bar over poor, satisfactory and good bands, with a target line. Bands differ by lightness.</p>

    <web-demo title="Single and several rows" [code]="blCode" [ts]="blTs">
      <div class="full">
        <tng-bullet [rows]="[kpis[0]]" [ranges]="ranges" [format]="usd0" label="Revenue" />
        <tng-bullet class="gap" [rows]="kpis" [ranges]="ranges" [format]="percent" label="Quarter scorecard" (rowClick)="kpi.set($event)" />
        <p class="muted">Clicked: <code>{{ kpi()?.label ?? 'none' }}</code></p>
      </div>
    </web-demo>

    <web-demo title="Vertical, and lower is better" [code]="blVCode" [ts]="blTs">
      <div class="two">
        <tng-bullet [rows]="kpis" [ranges]="ranges" orientation="vertical" [format]="percent" [height]="220" label="Scorecard" />
        <tng-bullet [rows]="costs" [ranges]="costRanges" [higherIsBetter]="false" [format]="hours" label="Support response time" />
      </div>
    </web-demo>

    <h2>Radar</h2>
    <p class="muted">Three to twenty axes. Series differ by colour and marker shape. Legend buttons hide and show a series; hovering one highlights it.</p>

    <web-demo title="Two series" [code]="rdCode" [ts]="rdTs">
      <div class="full">
        <tng-radar [axes]="skills" [series]="team" [max]="10" label="Skill profile" (activeChange)="hot.set($event)" />
        <p class="muted">Highlighted series index: <code>{{ hot() ?? 'none' }}</code>. Focus the chart: Left and Right pick a series, Up and Down walk the axes.</p>
      </div>
    </web-demo>

    <web-demo title="Twelve axes, outline only" [code]="rdManyCode" [ts]="rdTs">
      <div class="full"><tng-radar [axes]="months" [series]="sales" [filled]="false" [height]="420" label="Sales by month" /></div>
    </web-demo>

    <h2>Financial dashboard combination</h2>

    <web-demo title="Price, bridge, targets and mix on one page" [code]="dashCode" [ts]="csTs">
      <div class="dash">
        <section class="wide"><h3>Price</h3><tng-candlestick [data]="daily" [movingAverage]="[20]" [height]="220" [volumeHeight]="48" [format]="usd" label="Price dashboard" /></section>
        <section><h3>Profit bridge</h3><tng-waterfall [steps]="bridge" [format]="money" [height]="240" [showLegend]="false" /></section>
        <section><h3>Targets</h3><tng-bullet [rows]="kpis" [ranges]="ranges" [format]="percent" [showLegend]="false" /></section>
        <section><h3>Portfolio mix</h3><tng-radar [axes]="skills" [series]="team" [max]="10" [height]="300" /></section>
      </div>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul class="notes">
      <li><b>Waterfall</b>: the chart is one tab stop with a generated summary as its name (largest increase and decrease, final total). Arrow keys (Up and Down when horizontal) move between steps, Home and End jump, Escape clears; the focused step is announced in a live region. A hidden table lists step, type, amount and running total.</li>
      <li><b>Candlestick</b>: one tab stop. Left and Right move the crosshair, Home and End jump, Page Up and Page Down pan, + and - zoom, 0 resets, Escape clears; the readout above the chart shows open, high, low, close, change and volume and the focused candle is announced. Pan and zoom buttons are real buttons. The name is a summary (range, open, close, high, low, direction). A hidden table lists the candles in view.</li>
      <li><b>Bullet</b>: Up and Down (Left and Right when vertical) step through rows; each row reads like "Revenue: 275 against a target of 250, 110% of target, target met, in the good range".</li>
      <li><b>Radar</b>: Left and Right choose a series, Up and Down walk the axes and announce the value; legend chips are toggle buttons (<code>aria-pressed</code>). The summary names the highest and lowest axis of each series; a hidden table has every value.</li>
      <li>Colour is never the only carrier: hollow and filled candles, hatched decreases, marker shapes, lightness-ranked bands, arrows in labels. Animation stops under <code>prefers-reduced-motion</code>. Every text (words in tooltips, legend, buttons, summaries) is an input with an English default, and <code>describe</code> replaces the summary builder.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0.25rem; }
    h3 { margin: 0 0 0.5rem; font-size: 0.95rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .full { width: 100%; min-width: 0; }
    .gap { margin-top: 1.5rem; }
    .muted { color: var(--tng-text-muted); margin: 0.5rem 0 0; }
    .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 1.5rem; width: 100%; }
    .dash { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 1.25rem; width: 100%; }
    .dash section { min-width: 0; padding: 0.9rem; border: 1px solid var(--tng-border); border-radius: 12px; background: var(--tng-surface); }
    .dash .wide { grid-column: 1 / -1; }
    .notes { padding-left: 1.25rem; line-height: 1.6; }
    .notes li { margin-bottom: 0.4rem; }
  `,
})
export class ChartsExtraPage {
  protected readonly step = signal<TngWaterfallRow | null>(null);
  protected readonly range = signal<{ from: number; to: number } | null>(null);
  protected readonly kpi = signal<TngBulletRow | null>(null);
  protected readonly hot = signal<number | null>(null);

  protected stepText(): string {
    const s = this.step();
    return s ? `${s.label} ${s.value}` : 'none';
  }
  protected rangeText(): string {
    const r = this.range();
    return r ? `${r.from} to ${r.to}` : 'all';
  }

  protected readonly money = (v: number): string => (v < 0 ? '-' : '') + '$' + Math.abs(v).toLocaleString('en-US') + 'k';
  protected readonly usd = (v: number): string => '$' + v.toFixed(2);
  protected readonly usd0 = (v: number): string => '$' + v.toLocaleString('en-US') + 'k';
  protected readonly percent = (v: number): string => v + '%';
  protected readonly hours = (v: number): string => v + ' h';

  protected readonly bridge: TngWaterfallStep[] = [
    { label: 'Revenue', value: 1200, type: 'total' },
    { label: 'Cost of sales', value: -450 },
    { label: 'Gross profit', type: 'subtotal' },
    { label: 'Payroll', value: -380 },
    { label: 'Marketing', value: -120 },
    { label: 'Other income', value: 90 },
    { label: 'Tax', value: -75 },
    { label: 'Net profit', type: 'total' },
  ];
  protected readonly cash: TngWaterfallStep[] = [
    { label: 'Opening balance', value: 240, type: 'total' },
    { label: 'Customer receipts', value: 410 },
    { label: 'Supplier payments', value: -520 },
    { label: 'Payroll', value: -310 },
    { label: 'Loan drawdown', value: 150 },
    { label: 'Equipment', value: -90 },
    { label: 'Closing balance', type: 'total' },
  ];

  protected readonly daily: TngCandle[] = walk(260, 86_400_000, 112, Date.UTC(2026, 0, 5), 11);
  protected readonly hourly: TngCandle[] = walk(96, 3_600_000, 128, Date.UTC(2026, 11, 7, 9), 5);
  protected readonly decades: TngCandle[] = walk(6000, 86_400_000, 40, Date.UTC(2003, 0, 6), 29);

  protected readonly ranges: TngBulletRange[] = [{ to: 60 }, { to: 85 }, { to: 120 }];
  protected readonly kpis: TngBulletRow[] = [
    { label: 'Revenue', sublabel: '% of plan', actual: 104, target: 100 },
    { label: 'Profit', sublabel: '% of plan', actual: 72, target: 90 },
    { label: 'New customers', sublabel: '% of plan', actual: 96, target: 100 },
    { label: 'Retention', sublabel: '% of plan', actual: 58, target: 80 },
  ];
  protected readonly costs: TngBulletRow[] = [
    { label: 'First reply', actual: 3.2, target: 4 },
    { label: 'Resolution', actual: 19, target: 16 },
    { label: 'Escalations', actual: 7, target: 8 },
  ];
  protected readonly costRanges: TngBulletRange[] = [{ to: 8 }, { to: 16 }, { to: 24 }];

  protected readonly skills = ['Speed', 'Quality', 'Cost', 'Support', 'Security', 'Reach'];
  protected readonly team: TngRadarSeries[] = [
    { name: 'Product A', values: [8, 6, 7, 5, 9, 4] },
    { name: 'Product B', values: [5, 8, 4, 9, 6, 7] },
  ];
  protected readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  protected readonly sales: TngRadarSeries[] = [
    { name: '2025', values: [42, 38, 51, 55, 60, 72, 80, 78, 66, 58, 70, 95] },
    { name: '2026', values: [48, 44, 58, 63, 71, 79, 92, 88, 74, 66, 79, 101] },
  ];

  protected readonly wfCode = `<tng-waterfall [steps]="bridge" [format]="money" label="Profit bridge, 2026" (stepClick)="step.set($event)" />`;
  protected readonly wfHCode = `<!-- totals restart the running total; a total without value uses the running total -->
<tng-waterfall [steps]="cash" orientation="horizontal" [format]="money" [rowHeight]="32" />`;
  protected readonly wfTs = `import { TngWaterfall, TngWaterfallStep } from 'tesserang/viz';

export class Demo {
  readonly bridge: TngWaterfallStep[] = [
    { label: 'Revenue', value: 1200, type: 'total' },
    { label: 'Cost of sales', value: -450 },
    { label: 'Gross profit', type: 'subtotal' },   // running total so far
    { label: 'Payroll', value: -380 },
    { label: 'Net profit', type: 'total' },
  ];
  money = (v: number) => '$' + v.toLocaleString('en-US') + 'k';
}`;
  protected readonly csCode = `<tng-candlestick [data]="daily" [movingAverage]="[10, 30]" [format]="usd" label="ACME daily price" (rangeChange)="range.set($event)" />`;
  protected readonly ohlcCode = `<tng-candlestick [data]="daily" type="ohlc" [showVolume]="false" [height]="260" [format]="usd" />`;
  protected readonly bigCode = `<tng-candlestick [data]="hourly" [height]="240" [format]="usd" />
<!-- more candles than fit are aggregated (open of the first, close of the last, high, low, summed volume) -->
<tng-candlestick [data]="decades" [height]="240" [movingAverage]="[200]" [maxBars]="300" />`;
  protected readonly csTs = `import { TngCandle, TngCandlestick } from 'tesserang/viz';

export class Demo {
  // time: Date, ISO string or milliseconds; volume is optional
  readonly daily: TngCandle[] = [
    { time: '2026-01-05', open: 112, high: 114.2, low: 110.8, close: 113.6, volume: 1_800_000 },
    { time: '2026-01-06', open: 113.6, high: 115, low: 112.1, close: 112.4, volume: 2_100_000 },
  ];
  usd = (v: number) => '$' + v.toFixed(2);
}`;
  protected readonly blCode = `<tng-bullet [rows]="[kpis[0]]" [ranges]="ranges" [format]="usd0" label="Revenue" />
<tng-bullet [rows]="kpis" [ranges]="ranges" [format]="percent" label="Quarter scorecard" (rowClick)="kpi.set($event)" />`;
  protected readonly blVCode = `<tng-bullet [rows]="kpis" [ranges]="ranges" orientation="vertical" [format]="percent" [height]="220" />
<!-- bands run from poor to good; with higherIsBetter false the target is met at or below it -->
<tng-bullet [rows]="costs" [ranges]="costRanges" [higherIsBetter]="false" [format]="hours" />`;
  protected readonly blTs = `import { TngBullet, TngBulletRange, TngBulletRow } from 'tesserang/viz';

export class Demo {
  readonly ranges: TngBulletRange[] = [{ to: 60 }, { to: 85 }, { to: 120 }];   // poor, satisfactory, good
  readonly kpis: TngBulletRow[] = [
    { label: 'Revenue', sublabel: '% of plan', actual: 104, target: 100 },
    { label: 'Profit', sublabel: '% of plan', actual: 72, target: 90 },
  ];
}`;
  protected readonly rdCode = `<tng-radar [axes]="skills" [series]="team" [max]="10" label="Skill profile" (activeChange)="hot.set($event)" />`;
  protected readonly rdManyCode = `<tng-radar [axes]="months" [series]="sales" [filled]="false" [height]="420" />`;
  protected readonly rdTs = `import { TngRadar, TngRadarSeries } from 'tesserang/viz';

export class Demo {
  readonly skills = ['Speed', 'Quality', 'Cost', 'Support', 'Security', 'Reach'];
  readonly team: TngRadarSeries[] = [
    { name: 'Product A', values: [8, 6, 7, 5, 9, 4] },
    { name: 'Product B', values: [5, 8, 4, 9, 6, 7] },
  ];
}`;
  protected readonly dashCode = `<tng-candlestick [data]="daily" [movingAverage]="[20]" [height]="220" [volumeHeight]="48" />
<tng-waterfall [steps]="bridge" [height]="240" [showLegend]="false" />
<tng-bullet [rows]="kpis" [ranges]="ranges" [showLegend]="false" />
<tng-radar [axes]="skills" [series]="team" [max]="10" [height]="300" />`;

}
