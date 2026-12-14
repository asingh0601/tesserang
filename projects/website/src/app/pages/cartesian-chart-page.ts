import { Component, signal } from '@angular/core';
import { TngCartesianPoint, TngCartesianSelection, TngCartesianSeries, TngCartesianChart } from 'tesserang/viz';
import { TngButton } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './cartesian-chart-page.en.json';

registerEn('cartesian-chart', en);

@Component({
  imports: [TngCartesianChart, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'cartesian-chart.title' | t }}</h1>
    <p class="lead">{{ 'cartesian-chart.lead' | t }}</p>
    <p class="muted" [tHtml]="'cartesian-chart.when'"></p>

    <h2>{{ 'cartesian-chart.bars.heading' | t }}</h2>
    <p class="muted">{{ 'cartesian-chart.bars.intro' | t }}</p>

    <web-demo [title]="'cartesian-chart.bars.grouped' | t" [code]="barCode" [ts]="tsCode">
      <div class="full"><tng-cartesian-chart [categories]="months" [series]="revenue" [format]="money" label="Revenue by quarter" /></div>
    </web-demo>

    <web-demo [title]="'cartesian-chart.bars.stacked' | t" [code]="stackCode" [ts]="tsCode">
      <div class="full"><tng-cartesian-chart [categories]="months" [series]="revenue" [stacked]="true" [format]="money" label="Revenue by quarter, stacked" /></div>
    </web-demo>

    <web-demo [title]="'cartesian-chart.bars.horizontal' | t" [code]="horizCode" [ts]="tsCode">
      <div class="full"><tng-cartesian-chart [categories]="regions" [series]="regionSeries" [horizontal]="true" [format]="money" [rowHeight]="38" label="Revenue by region" /></div>
    </web-demo>

    <h2>{{ 'cartesian-chart.lines.heading' | t }}</h2>
    <web-demo [title]="'cartesian-chart.lines.line' | t" [code]="lineCode" [ts]="tsCode">
      <div class="full"><tng-cartesian-chart [categories]="days" [series]="traffic" type="line" [beginAtZero]="false" [height]="260" label="Visits per day" /></div>
    </web-demo>

    <web-demo [title]="'cartesian-chart.lines.area' | t" [code]="areaCode" [ts]="tsCode">
      <div class="full"><tng-cartesian-chart [categories]="days" [series]="trafficAreas" type="area" [stacked]="true" [height]="260" label="Visits by device" /></div>
    </web-demo>

    <web-demo [title]="'cartesian-chart.lines.mixed' | t" [code]="mixedCode" [ts]="mixedTs">
      <div class="full"><tng-cartesian-chart [categories]="months" [series]="mixed" [format]="money" label="Revenue and margin" /></div>
    </web-demo>

    <h2>{{ 'cartesian-chart.interact.heading' | t }}</h2>
    <p class="muted" [tHtml]="'cartesian-chart.interact.intro'"></p>

    <web-demo [title]="'cartesian-chart.interact.select' | t" [code]="selectCode" [ts]="tsCode">
      <div class="full">
        <tng-cartesian-chart [categories]="months" [series]="revenue" [stacked]="true" [selectable]="true" [(selection)]="selection" [(hidden)]="hidden" [format]="money" (pointClick)="clicked.set($event)" label="Revenue by quarter, selectable" />
        <p class="muted" [tHtml]="'cartesian-chart.interact.picked'" [tHtmlParams]="{ value: pickedText() || ('cartesian-chart.none' | t) }"></p>
        <p class="muted" [tHtml]="'cartesian-chart.interact.hiddenSeries'" [tHtmlParams]="{ value: hidden().join(', ') || ('cartesian-chart.none' | t) }"></p>
      </div>
    </web-demo>

    <web-demo [title]="'cartesian-chart.interact.formats' | t" [code]="formatCode" [ts]="tsCode">
      <div class="full">
        <tng-cartesian-chart [categories]="days" [series]="traffic" type="line" [height]="240" [format]="visits" [axisFormat]="compact" [axisMin]="0" [axisMax]="2000" [axisStep]="500" [categoryFormat]="shortDay" [pointRadius]="4" label="Visits per day, formatted" />
      </div>
    </web-demo>

    <h2>{{ 'cartesian-chart.states.heading' | t }}</h2>
    <web-demo [title]="'cartesian-chart.states.demo' | t" [code]="stateCode" [ts]="tsCode">
      <div class="full">
        <button tng-button variant="outline" size="sm" (click)="loading.set(!loading())">{{ (loading() ? 'cartesian-chart.states.stop' : 'cartesian-chart.states.start') | t }}</button>
        <div class="gap"><tng-cartesian-chart [categories]="months" [series]="revenue" [loading]="loading()" [height]="200" [format]="money" /></div>
        <div class="gap"><tng-cartesian-chart [categories]="[]" [series]="[]" [height]="200" emptyText="Nothing booked yet." /></div>
      </div>
    </web-demo>

    <h2>{{ 'cartesian-chart.a11y.heading' | t }}</h2>
    <ul class="notes">
      <li [tHtml]="'cartesian-chart.a11y.name'"></li>
      <li [tHtml]="'cartesian-chart.a11y.keys'"></li>
      <li [tHtml]="'cartesian-chart.a11y.table'"></li>
      <li [tHtml]="'cartesian-chart.a11y.live'"></li>
      <li [tHtml]="'cartesian-chart.a11y.legend'"></li>
      <li [tHtml]="'cartesian-chart.a11y.colour'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0.25rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 0.5rem; }
    .full { width: 100%; min-width: 0; }
    .gap { margin-top: 1rem; }
    .muted { color: var(--tng-text-muted); margin: 0.5rem 0 0; }
    .notes { padding-left: 1.25rem; line-height: 1.6; }
    .notes li { margin-bottom: 0.4rem; }
  `,
})
export class CartesianChartPage {
  protected readonly selection = signal<TngCartesianSelection | null>(null);
  protected readonly hidden = signal<readonly string[]>([]);
  protected readonly clicked = signal<TngCartesianPoint | null>(null);
  protected readonly loading = signal(true);

  protected pickedText(): string {
    const p = this.clicked();
    return p ? `${p.label}, ${p.category}: ${p.value === null ? '-' : this.money(p.value)}` : '';
  }

  protected readonly money = (v: number): string => (v < 0 ? '-' : '') + '$' + Math.abs(v).toLocaleString('en-US') + 'k';
  protected readonly visits = (v: number): string => v.toLocaleString('en-US') + ' visits';
  protected readonly compact = (v: number): string => (v >= 1000 ? v / 1000 + 'k' : String(v));
  protected readonly shortDay = (c: string): string => c.slice(0, 1);

  protected readonly months = ['Q1', 'Q2', 'Q3', 'Q4'];
  protected readonly revenue: TngCartesianSeries[] = [
    { key: 'new', label: 'New business', data: [120, 150, 180, 210] },
    { key: 'renewals', label: 'Renewals', data: [200, 210, 190, 240] },
    { key: 'services', label: 'Services', data: [60, 45, 80, 95] },
  ];
  protected readonly regions = ['North', 'South', 'East', 'West', 'Online'];
  protected readonly regionSeries: TngCartesianSeries[] = [{ key: 'rev', label: 'Revenue', data: [420, 310, 380, 260, 540] }];
  protected readonly days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  protected readonly traffic: TngCartesianSeries[] = [
    { key: 'visits', label: 'Visits', data: [1180, 1320, 1250, 1490, 1610, 920, 780], color: 'primary' },
    { key: 'last', label: 'Last week', data: [1090, 1210, 1300, 1380, 1450, 880, 840], color: 'neutral' },
  ];
  protected readonly trafficAreas: TngCartesianSeries[] = [
    { key: 'desktop', label: 'Desktop', data: [700, 760, 720, 840, 900, 400, 340] },
    { key: 'mobile', label: 'Mobile', data: [420, 480, 460, 540, 600, 440, 380] },
    { key: 'tablet', label: 'Tablet', data: [60, 80, 70, 110, 110, 80, 60] },
  ];
  protected readonly mixed: TngCartesianSeries[] = [
    { key: 'rev', label: 'Revenue', data: [380, 405, 450, 545], type: 'bar' },
    { key: 'cost', label: 'Cost', data: [310, 320, 340, 380], type: 'bar', color: 'neutral' },
    { key: 'profit', label: 'Profit', data: [70, 85, 110, 165], type: 'line', color: 'success' },
  ];

  protected readonly barCode = `<tng-cartesian-chart [categories]="months" [series]="revenue" [format]="money" label="Revenue by quarter" />`;
  protected readonly stackCode = `<!-- stacked puts every bar series on one stack; a series can also name its own stack -->
<tng-cartesian-chart [categories]="months" [series]="revenue" [stacked]="true" [format]="money" />`;
  protected readonly horizCode = `<!-- categories run down the left; all series are drawn as bars, the chart grows with the number of categories -->
<tng-cartesian-chart [categories]="regions" [series]="regionSeries" [horizontal]="true" [rowHeight]="38" [format]="money" />`;
  protected readonly lineCode = `<tng-cartesian-chart [categories]="days" [series]="traffic" type="line" [beginAtZero]="false" [height]="260" />`;
  protected readonly areaCode = `<tng-cartesian-chart [categories]="days" [series]="trafficAreas" type="area" [stacked]="true" [height]="260" />`;
  protected readonly mixedCode = `<!-- each series sets its own type -->
<tng-cartesian-chart [categories]="months" [series]="mixed" [format]="money" />`;
  protected readonly selectCode = `<tng-cartesian-chart
  [categories]="months" [series]="revenue" [stacked]="true"
  [selectable]="true" [(selection)]="selection" [(hidden)]="hidden"
  (pointClick)="clicked.set($event)" />`;
  protected readonly formatCode = `<tng-cartesian-chart
  [categories]="days" [series]="traffic" type="line"
  [format]="visits"            <!-- tooltip and data table -->
  [axisFormat]="compact"       <!-- value axis ticks -->
  [categoryFormat]="shortDay"  <!-- category labels -->
  [axisMin]="0" [axisMax]="2000" [axisStep]="500" />`;
  protected readonly stateCode = `<tng-cartesian-chart [categories]="months" [series]="revenue" [loading]="loading()" />
<tng-cartesian-chart [categories]="[]" [series]="[]" emptyText="Nothing booked yet." />`;
  protected readonly tsCode = `import { TngCartesianChart, TngCartesianSeries } from 'tesserang/viz';

export class Demo {
  readonly months = ['Q1', 'Q2', 'Q3', 'Q4'];
  // one value per category; null leaves a gap
  readonly revenue: TngCartesianSeries[] = [
    { key: 'new', label: 'New business', data: [120, 150, 180, 210] },
    { key: 'renewals', label: 'Renewals', data: [200, 210, 190, 240] },
  ];
  money = (v: number) => '$' + v.toLocaleString('en-US') + 'k';
}`;
  protected readonly mixedTs = `import { TngCartesianSeries } from 'tesserang/viz';

readonly mixed: TngCartesianSeries[] = [
  { key: 'rev', label: 'Revenue', data: [380, 405, 450, 545], type: 'bar' },
  { key: 'profit', label: 'Profit', data: [70, 85, 110, 165], type: 'line', color: 'success' },   // tone name or any CSS colour
];`;
}
