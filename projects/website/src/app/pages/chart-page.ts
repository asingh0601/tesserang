import { Component, signal } from '@angular/core';
import { TngChart, TngChartData, TngChartPoint } from 'tesserang/chart';
import { DemoBlock } from '../shared/demo-block';
import { RequiresNote } from '../shared/requires-note';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];

@Component({
  imports: [RequiresNote, TngChart, DemoBlock],
  template: `
    <h1>Chart</h1>
    <p class="lead">
      Seven chart types built on <code>&#64;angx/ngx-chart-kit</code>: bar, horizontal bar, line, area, pie, doughnut and radar. Colours,
      text and grid come from the TesseraNG tokens, so a chart follows the brand colour and light or dark mode. Every chart also renders
      a hidden data table for screen readers.
    </p>

    <web-requires
      component="tng-chart"
      entry="tesserang/chart"
      command="npm install @angx/ngx-chart-kit chart.js"
      packages="@angx/ngx-chart-kit 1.0.1 or newer, chart.js 4.4 or newer (loads lazily on the first drawn chart)"
    />

    <h2>Chart types</h2>
    <p>Pick the type with <code>type</code>. All seven take the same <code>data</code> shape.</p>
    <div class="types">
      @for (t of types; track t.type) {
        <div class="type"><code>{{ t.type }}</code><span>{{ t.use }}</span></div>
      }
    </div>

    <web-demo title="Bar" [code]="barCode">
      <div class="full"><tng-chart title="Revenue by month" subtitle="Thousands of dollars" [data]="revenue" height="280" /></div>
    </web-demo>

    <web-demo title="Horizontal bar" [code]="hbarCode">
      <div class="full"><tng-chart title="Top regions" type="hbar" [data]="regions" [legend]="false" height="260" /></div>
    </web-demo>

    <web-demo title="Stacked bar" [code]="stackCode">
      <div class="full"><tng-chart title="Orders by channel" [data]="channels" [stacked]="true" height="260" /></div>
    </web-demo>

    <web-demo title="Line" [code]="lineCode">
      <div class="full"><tng-chart title="Visitors" type="line" [data]="traffic" height="260" /></div>
    </web-demo>

    <web-demo title="Area" [code]="areaCode">
      <div class="full"><tng-chart title="Signups" type="area" [data]="signups" height="260" /></div>
    </web-demo>

    <web-demo title="Pie" [code]="pieCode">
      <div class="full"><tng-chart title="Plans" type="pie" [data]="plans" height="280" /></div>
    </web-demo>

    <web-demo title="Doughnut" [code]="doughnutCode">
      <div class="full"><tng-chart title="Traffic sources" type="doughnut" [data]="sources" height="280" /></div>
    </web-demo>

    <web-demo title="Radar" [code]="radarCode">
      <div class="full"><tng-chart title="Team skills" type="radar" [data]="skills" height="320" /></div>
    </web-demo>

    <h2>Combining and formatting</h2>

    <web-demo title="Mixed bars and line, two axes" [code]="comboCode">
      <div class="full"><tng-chart title="Revenue and conversion" [data]="combo" height="300" /></div>
    </web-demo>

    <web-demo title="Value and axis formats" [code]="formatCode">
      <div class="full"><tng-chart title="Monthly revenue" type="line" [data]="traffic" [valueFormat]="money" [axisFormat]="compact" height="260" /></div>
    </web-demo>

    <web-demo title="Gaps in the data" [code]="gapCode">
      <div class="full"><tng-chart title="Sensor readings" type="line" [data]="gaps" height="240" /></div>
    </web-demo>

    <web-demo title="Series colours" [code]="colourCode">
      <div class="full"><tng-chart title="Status by week" [data]="coloured" height="260" /></div>
    </web-demo>

    <h2>Layout and accessibility</h2>

    <web-demo title="Compact, no axes" [code]="miniCode">
      <div class="grid2">
        <tng-chart type="area" [data]="signups" axes="none" [legend]="false" title="Signups" height="110" />
        <tng-chart type="line" [data]="traffic" axes="none" [legend]="false" title="Visitors" height="110" />
      </div>
    </web-demo>

    <web-demo title="Visible data table" [code]="tableCode">
      <div class="full"><tng-chart title="Orders by channel" [data]="channels" dataTable="visible" [stacked]="true" height="220" /></div>
    </web-demo>

    <web-demo title="Selectable points" [code]="selectCode">
      <div class="full">
        <tng-chart title="Top regions" type="hbar" [data]="regions" [legend]="false" [selectable]="true" height="240" (pointSelect)="picked.set($event)" />
      </div>
      <p class="muted note">
        @if (picked(); as p) {
          Selected <code>{{ p.label }}</code> in {{ p.seriesLabel }}: {{ p.value }}.
        } @else {
          Click a bar, or use the table cells (Tab, Enter), to select a point.
        }
      </p>
    </web-demo>
  `,
  styles: `
    .full { width: 100%; min-width: 0; }
    .grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; width: 100%; }
    @media (max-width: 720px) { .grid2 { grid-template-columns: minmax(0, 1fr); } }
    .note { width: 100%; margin: 0.5rem 0 0; }
    .note-box { margin: 1rem 0; padding: 0.9rem 1.1rem; border: 1px solid var(--tng-border); border-radius: 14px; background: color-mix(in srgb, var(--tng-primary) 5%, var(--tng-surface)); }
    .note-box p { margin: 0 0 0.5rem; }
    .note-box pre { margin: 0; padding: 0.5rem 0.75rem; border-radius: 8px; background: var(--tng-surface-raised); font-size: 0.85rem; overflow-x: auto; }
    .types { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: 0.6rem; margin: 0.75rem 0 1.5rem; }
    .type { display: flex; flex-direction: column; gap: 0.15rem; padding: 0.6rem 0.85rem; border: 1px solid var(--tng-border); border-radius: 10px; background: var(--tng-surface); }
    .type span { color: var(--tng-text-muted); font-size: 0.85rem; }
  `,
})
export class ChartPage {
  protected readonly picked = signal<TngChartPoint | null>(null);

  protected readonly types = [
    { type: 'bar', use: 'Compare values across categories.' },
    { type: 'hbar', use: 'Ranked lists and long labels.' },
    { type: 'line', use: 'Trends over time.' },
    { type: 'area', use: 'Trends where volume matters.' },
    { type: 'pie', use: 'Parts of a whole, few slices.' },
    { type: 'doughnut', use: 'Parts of a whole, with room for a total.' },
    { type: 'radar', use: 'Compare several measures at once.' },
  ];

  protected readonly money = (v: number | null): string => (v === null ? 'n/a' : `$${v.toLocaleString('en-US')}`);
  protected readonly compact = (v: number): string => (v >= 1000 ? `${v / 1000}k` : `${v}`);

  protected readonly revenue: TngChartData = {
    labels: MONTHS,
    series: [
      { label: '2026', data: [32, 36, 41, 39, 48, 52, 57, 61] },
      { label: '2025', data: [24, 27, 29, 33, 35, 38, 42, 44] },
    ],
  };

  protected readonly traffic: TngChartData = {
    labels: MONTHS,
    series: [{ label: 'Visitors', data: [1200, 1900, 1700, 2400, 2800, 2600, 3300, 3900] }],
  };

  protected readonly signups: TngChartData = {
    labels: MONTHS,
    series: [{ label: 'Signups', data: [120, 190, 240, 220, 310, 360, 410, 470] }],
  };

  protected readonly sources: TngChartData = {
    labels: ['Search', 'Direct', 'Social', 'Referral'],
    series: [{ label: 'Visits', data: [46, 28, 16, 10] }],
  };

  protected readonly plans: TngChartData = {
    labels: ['Free', 'Team', 'Business'],
    series: [{ label: 'Accounts', data: [520, 310, 140] }],
  };

  protected readonly channels: TngChartData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    series: [
      { label: 'Web', data: [40, 52, 48, 61, 70], stack: 'a' },
      { label: 'Mobile', data: [22, 30, 28, 35, 41], stack: 'a' },
      { label: 'Store', data: [12, 14, 18, 16, 24], stack: 'a' },
    ],
  };

  protected readonly regions: TngChartData = {
    labels: ['North', 'South', 'East', 'West', 'Central'],
    series: [{ label: 'Orders', data: [420, 380, 310, 270, 190] }],
  };

  protected readonly skills: TngChartData = {
    labels: ['Design', 'Frontend', 'Backend', 'Testing', 'Docs', 'Support'],
    series: [
      { label: 'Team A', data: [80, 90, 60, 70, 55, 65] },
      { label: 'Team B', data: [60, 70, 85, 80, 75, 50] },
    ],
  };

  protected readonly combo: TngChartData = {
    labels: MONTHS,
    series: [
      { label: 'Revenue ($k)', data: [32, 36, 41, 39, 48, 52, 57, 61] },
      { label: 'Conversion (%)', data: [2.1, 2.4, 2.2, 2.8, 3.1, 3.0, 3.4, 3.7], type: 'line', axis: 'right' },
    ],
  };

  protected readonly gaps: TngChartData = {
    labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
    series: [{ label: 'Temperature', data: [14, 13, null, 21, 24, null] }],
  };

  protected readonly coloured: TngChartData = {
    labels: ['W1', 'W2', 'W3', 'W4'],
    series: [
      { label: 'Resolved', data: [30, 42, 38, 51], color: '#16a34a' },
      { label: 'Open', data: [12, 9, 14, 8], color: '#d97706' },
      { label: 'Escalated', data: [3, 2, 5, 1], color: '#dc2626' },
    ],
  };

  protected readonly barCode = `<tng-chart title="Revenue by month" [data]="revenue" height="280" />

revenue = {
  labels: ['Jan', 'Feb', 'Mar'],
  series: [
    { label: '2026', data: [32, 36, 41] },
    { label: '2025', data: [24, 27, 29] },
  ],
};`;
  protected readonly hbarCode = `<tng-chart type="hbar" title="Top regions" [data]="regions" [legend]="false" />`;
  protected readonly stackCode = `<tng-chart title="Orders by channel" [data]="channels" [stacked]="true" />

channels = {
  labels: ['Mon', 'Tue', 'Wed'],
  series: [
    { label: 'Web', data: [40, 52, 48], stack: 'a' },
    { label: 'Mobile', data: [22, 30, 28], stack: 'a' },
  ],
};`;
  protected readonly lineCode = `<tng-chart type="line" title="Visitors" [data]="traffic" />`;
  protected readonly areaCode = `<tng-chart type="area" title="Signups" [data]="signups" />`;
  protected readonly pieCode = `<tng-chart type="pie" title="Plans" [data]="plans" />

plans = { labels: ['Free', 'Team', 'Business'], series: [{ label: 'Accounts', data: [520, 310, 140] }] };`;
  protected readonly doughnutCode = `<tng-chart type="doughnut" title="Traffic sources" [data]="sources" />`;
  protected readonly radarCode = `<tng-chart type="radar" title="Team skills" [data]="skills" />

skills = {
  labels: ['Design', 'Frontend', 'Backend', 'Testing', 'Docs', 'Support'],
  series: [
    { label: 'Team A', data: [80, 90, 60, 70, 55, 65] },
    { label: 'Team B', data: [60, 70, 85, 80, 75, 50] },
  ],
};`;
  protected readonly comboCode = `<tng-chart title="Revenue and conversion" [data]="combo" />

combo = {
  labels: ['Jan', 'Feb', 'Mar'],
  series: [
    { label: 'Revenue ($k)', data: [32, 36, 41] },
    { label: 'Conversion (%)', data: [2.1, 2.4, 2.2], type: 'line', axis: 'right' },
  ],
};`;
  protected readonly formatCode = `<tng-chart type="line" [data]="traffic" [valueFormat]="money" [axisFormat]="compact" />

money = (v: number | null) => (v === null ? 'n/a' : '$' + v.toLocaleString('en-US'));
compact = (v: number) => (v >= 1000 ? v / 1000 + 'k' : '' + v);`;
  protected readonly gapCode = `<tng-chart type="line" [data]="gaps" />

// null or undefined leaves a gap, and the data table says "no value".
gaps = { labels: ['00:00', '04:00', '08:00'], series: [{ label: 'Temperature', data: [14, 13, null] }] };`;
  protected readonly colourCode = `<tng-chart [data]="coloured" />

coloured = {
  labels: ['W1', 'W2'],
  series: [
    { label: 'Resolved', data: [30, 42], color: '#16a34a' },   // fixed colour
    { label: 'Open', data: [12, 9], colorVar: '--brand-open' },  // follows your CSS variable
    { label: 'Escalated', data: [3, 2], key: 'escalated' },      // --chart-kit-series-escalated
  ],
};`;
  protected readonly miniCode = `<tng-chart type="area" [data]="signups" axes="none" [legend]="false" height="110" />`;
  protected readonly tableCode = `<tng-chart [data]="channels" dataTable="visible" [stacked]="true" />`;
  protected readonly selectCode = `<tng-chart
  type="hbar"
  [data]="regions"
  [selectable]="true"
  (pointSelect)="onPick($event)" />

onPick(p: TngChartPoint) { console.log(p.label, p.seriesLabel, p.value); }`;
}
