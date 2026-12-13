import { Component, signal } from '@angular/core';
import { TngBullet, TngBulletRange, TngBulletRow, TngCandle, TngCandlestick, TngRadar, TngRadarSeries, TngWaterfall, TngWaterfallRow, TngWaterfallStep } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './charts-extra-page.en.json';

registerEn('charts-extra', en);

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
  imports: [TngWaterfall, TngCandlestick, TngBullet, TngRadar, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'charts-extra.title' | t }}</h1>
    <p class="lead">{{ 'charts-extra.lead' | t }}</p>

    <h2>{{ 'charts-extra.waterfall.heading' | t }}</h2>
    <p class="muted">{{ 'charts-extra.waterfall.intro' | t }}</p>

    <web-demo [title]="'charts-extra.waterfall.vertical' | t" [code]="wfCode" [ts]="wfTs">
      <div class="full">
        <tng-waterfall [steps]="bridge" [format]="money" label="Profit bridge, 2026" (stepClick)="step.set($event)" />
        <p class="muted" [tHtml]="'charts-extra.waterfall.clicked'" [tHtmlParams]="{ value: stepText() || ('charts-extra.none' | t) }"></p>
      </div>
    </web-demo>

    <web-demo [title]="'charts-extra.waterfall.horizontal' | t" [code]="wfHCode" [ts]="wfTs">
      <div class="full"><tng-waterfall [steps]="cash" orientation="horizontal" [format]="money" [rowHeight]="32" /></div>
    </web-demo>

    <h2>{{ 'charts-extra.candlestick.heading' | t }}</h2>
    <p class="muted" [tHtml]="'charts-extra.candlestick.intro'"></p>

    <web-demo [title]="'charts-extra.candlestick.candles' | t" [code]="csCode" [ts]="csTs">
      <div class="full">
        <tng-candlestick [data]="daily" [movingAverage]="[10, 30]" [format]="usd" label="ACME daily price" (rangeChange)="range.set($event)" />
        <p class="muted" [tHtml]="'charts-extra.candlestick.visible'" [tHtmlParams]="{ value: rangeText() || ('charts-extra.all' | t) }"></p>
      </div>
    </web-demo>

    <web-demo [title]="'charts-extra.candlestick.ohlc' | t" [code]="ohlcCode" [ts]="csTs">
      <div class="full"><tng-candlestick [data]="daily" type="ohlc" [showVolume]="false" [height]="260" [format]="usd" /></div>
    </web-demo>

    <web-demo [title]="'charts-extra.candlestick.intraday' | t" [code]="bigCode" [ts]="csTs">
      <div class="full">
        <tng-candlestick [data]="hourly" [height]="240" [format]="usd" label="ACME hourly" />
        <h3 class="gap">{{ 'charts-extra.candlestick.sixThousand' | t }}</h3>
        <tng-candlestick [data]="decades" [height]="240" [movingAverage]="[200]" [format]="usd" label="ACME since 2003" />
      </div>
    </web-demo>

    <h2>{{ 'charts-extra.bullet.heading' | t }}</h2>
    <p class="muted">{{ 'charts-extra.bullet.intro' | t }}</p>

    <web-demo [title]="'charts-extra.bullet.rows' | t" [code]="blCode" [ts]="blTs">
      <div class="full">
        <tng-bullet [rows]="[kpis[0]]" [ranges]="ranges" [format]="usd0" label="Revenue" />
        <tng-bullet class="gap" [rows]="kpis" [ranges]="ranges" [format]="percent" label="Quarter scorecard" (rowClick)="kpi.set($event)" />
        <p class="muted" [tHtml]="'charts-extra.bullet.clicked'" [tHtmlParams]="{ value: kpi()?.label ?? ('charts-extra.none' | t) }"></p>
      </div>
    </web-demo>

    <web-demo [title]="'charts-extra.bullet.vertical' | t" [code]="blVCode" [ts]="blTs">
      <div class="two">
        <tng-bullet [rows]="kpis" [ranges]="ranges" orientation="vertical" [format]="percent" [height]="220" label="Scorecard" />
        <tng-bullet [rows]="costs" [ranges]="costRanges" [higherIsBetter]="false" [format]="hours" label="Support response time" />
      </div>
    </web-demo>

    <h2>{{ 'charts-extra.radar.heading' | t }}</h2>
    <p class="muted">{{ 'charts-extra.radar.intro' | t }}</p>

    <web-demo [title]="'charts-extra.radar.two' | t" [code]="rdCode" [ts]="rdTs">
      <div class="full">
        <tng-radar [axes]="skills" [series]="team" [max]="10" label="Skill profile" (activeChange)="hot.set($event)" />
        <p class="muted" [tHtml]="'charts-extra.radar.highlighted'" [tHtmlParams]="{ value: hot() ?? ('charts-extra.none' | t) }"></p>
      </div>
    </web-demo>

    <web-demo [title]="'charts-extra.radar.twelve' | t" [code]="rdManyCode" [ts]="rdTs">
      <div class="full"><tng-radar [axes]="months" [series]="sales" [filled]="false" [height]="420" label="Sales by month" /></div>
    </web-demo>

    <h2>{{ 'charts-extra.dashboard.heading' | t }}</h2>

    <web-demo [title]="'charts-extra.dashboard.title' | t" [code]="dashCode" [ts]="csTs">
      <div class="dash">
        <section class="wide"><h3>{{ 'charts-extra.dashboard.price' | t }}</h3><tng-candlestick [data]="daily" [movingAverage]="[20]" [height]="220" [volumeHeight]="48" [format]="usd" label="Price dashboard" /></section>
        <section><h3>{{ 'charts-extra.dashboard.bridge' | t }}</h3><tng-waterfall [steps]="bridge" [format]="money" [height]="240" [showLegend]="false" /></section>
        <section><h3>{{ 'charts-extra.dashboard.targets' | t }}</h3><tng-bullet [rows]="kpis" [ranges]="ranges" [format]="percent" [showLegend]="false" /></section>
        <section><h3>{{ 'charts-extra.dashboard.mix' | t }}</h3><tng-radar [axes]="skills" [series]="team" [max]="10" [height]="300" /></section>
      </div>
    </web-demo>

    <h2>{{ 'charts-extra.a11y.heading' | t }}</h2>
    <ul class="notes">
      <li [tHtml]="'charts-extra.a11y.waterfall'"></li>
      <li [tHtml]="'charts-extra.a11y.candlestick'"></li>
      <li [tHtml]="'charts-extra.a11y.bullet'"></li>
      <li [tHtml]="'charts-extra.a11y.radar'"></li>
      <li [tHtml]="'charts-extra.a11y.colour'"></li>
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
    return s ? `${s.label} ${s.value}` : '';
  }
  protected rangeText(): string {
    const r = this.range();
    return r ? `${r.from} to ${r.to}` : '';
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
