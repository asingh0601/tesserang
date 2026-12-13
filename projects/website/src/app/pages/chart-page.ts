import { Component, signal } from '@angular/core';
import { TngChart, TngChartData, TngChartPoint } from 'tesserang/chart';
import { DemoBlock } from '../shared/demo-block';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

@Component({
  imports: [TngChart, DemoBlock],
  template: `
    <h1>Chart</h1>
    <p class="lead">
      Bar, horizontal bar, line, area, pie, doughnut and radar charts, built on <code>&#64;angx/ngx-chart-kit</code>. The
      colours, text and grid come from the TesseraNG tokens, so a chart follows the brand colour and light or dark mode.
      Every chart also renders a hidden data table for screen readers.
    </p>

    <p class="muted">
      Import from <code>tesserang/chart</code>. It needs the optional peers <code>&#64;angx/ngx-chart-kit</code> and
      <code>chart.js</code>; apps that never import this entry point never load them.
    </p>

    <web-demo title="Bar" [code]="barCode">
      <div class="full"><tng-chart title="Revenue by month" subtitle="Thousands of dollars" [data]="revenue" height="280" /></div>
    </web-demo>

    <web-demo title="Line and area" [code]="lineCode">
      <div class="grid2">
        <tng-chart title="Visitors" type="line" [data]="traffic" height="240" />
        <tng-chart title="Signups" type="area" [data]="signups" height="240" />
      </div>
    </web-demo>

    <web-demo title="Doughnut and pie" [code]="doughnutCode">
      <div class="grid2">
        <tng-chart title="Traffic sources" type="doughnut" [data]="sources" height="260" />
        <tng-chart title="Plans" type="pie" [data]="plans" height="260" />
      </div>
    </web-demo>

    <web-demo title="Stacked, horizontal and clickable" [code]="stackCode">
      <div class="grid2">
        <tng-chart title="Orders by channel" [data]="channels" [stacked]="true" height="260" />
        <tng-chart title="Top regions" type="hbar" [data]="regions" [legend]="false" [selectable]="true" height="260" (pointSelect)="picked.set($event)" />
      </div>
      <p class="muted note">
        @if (picked(); as p) {
          Selected <code>{{ p.label }}</code> in {{ p.seriesLabel }}: {{ p.value }}.
        } @else {
          Use the table cells (Tab, Enter) to select a point.
        }
      </p>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>data</td><td>{{ '{ labels, series: [{ label, data }] }' }}</td><td>required</td></tr>
        <tr><td>type</td><td>'bar' | 'hbar' | 'line' | 'area' | 'pie' | 'doughnut' | 'radar'</td><td>'bar'</td></tr>
        <tr><td>title, subtitle</td><td>string</td><td></td></tr>
        <tr><td>caption</td><td>string</td><td>title</td></tr>
        <tr><td>description</td><td>string</td><td></td></tr>
        <tr><td>height</td><td>number | string</td><td>320</td></tr>
        <tr><td>stacked</td><td>boolean</td><td>false</td></tr>
        <tr><td>legend</td><td>boolean</td><td>true</td></tr>
        <tr><td>axes</td><td>'both' | 'category' | 'value' | 'none'</td><td>'both'</td></tr>
        <tr><td>dataTable</td><td>'hidden' | 'visible'</td><td>'hidden'</td></tr>
        <tr><td>selectable</td><td>boolean</td><td>false</td></tr>
        <tr><td>valueFormat, axisFormat</td><td>functions</td><td></td></tr>
        <tr><td>(pointSelect)</td><td>TngChartPoint</td><td></td></tr>
      </tbody>
    </table>
  `,
  styles: `
    .full { flex: 1 1 100%; min-width: 0; }
    .grid2 { display: grid; flex: 1 1 100%; grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr)); gap: 1.5rem; min-width: 0; }
    .note { flex: 1 1 100%; margin: 0; font-size: 0.85rem; }
  `,
})
export class ChartPage {
  protected readonly picked = signal<TngChartPoint | null>(null);

  protected readonly revenue: TngChartData = {
    labels: MONTHS,
    series: [
      { label: '2026', data: [32, 36, 41, 39, 46, 52, 49, 58, 61, 64, 70, 78] },
      { label: '2025', data: [24, 27, 29, 31, 33, 36, 38, 41, 44, 47, 50, 54] },
    ],
  };

  protected readonly traffic: TngChartData = {
    labels: MONTHS.slice(0, 8),
    series: [{ label: 'Visitors', data: [1200, 1900, 1700, 2400, 2800, 2600, 3300, 3900] }],
  };

  protected readonly signups: TngChartData = {
    labels: MONTHS.slice(0, 8),
    series: [{ label: 'Signups', data: [120, 190, 240, 220, 310, 360, 410, 470] }],
  };

  protected readonly sources: TngChartData = {
    labels: ['Search', 'Direct', 'Social', 'Email'],
    series: [{ label: 'Visits', data: [46, 28, 16, 10] }],
  };

  protected readonly plans: TngChartData = {
    labels: ['Free', 'Pro', 'Team'],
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

  protected readonly barCode = `import { TngChart } from 'tesserang/chart';

<tng-chart
  title="Revenue by month"
  [data]="revenue"
  height="280" />

revenue = {
  labels: ['Jan', 'Feb', 'Mar'],
  series: [
    { label: '2026', data: [32, 36, 41] },
    { label: '2025', data: [24, 27, 29] },
  ],
};`;

  protected readonly lineCode = `<tng-chart title="Visitors" type="line" [data]="traffic" />
<tng-chart title="Signups" type="area" [data]="signups" />`;

  protected readonly doughnutCode = `<tng-chart title="Traffic sources" type="doughnut" [data]="sources" />
<tng-chart title="Plans" type="pie" [data]="plans" />`;

  protected readonly stackCode = `<tng-chart title="Orders by channel" [data]="channels" [stacked]="true" />
<tng-chart
  title="Top regions"
  type="hbar"
  [data]="regions"
  [selectable]="true"
  (pointSelect)="onPick($event)" />`;
}
