import { Component, signal } from '@angular/core';
import { TngGauge, TngGaugeThreshold, TngSparkline, TngSparkPoint } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './sparkline-page.en.json';

registerEn('sparkline', en);

interface Row {
  name: string;
  value: string;
  data: number[];
  tone: 'auto' | 'brand';
}

@Component({
  imports: [TngSparkline, TngGauge, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'sparkline.title' | t }}</h1>
    <p class="lead">{{ 'sparkline.lead' | t }}</p>

    <h2>{{ 'sparkline.sparkline.heading' | t }}</h2>

    <web-demo [title]="'sparkline.sparkline.types' | t" [code]="typesCode" [ts]="typesTs">
      <div class="grid">
        <div><small>line</small><tng-sparkline [data]="visits" /></div>
        <div><small>area</small><tng-sparkline [data]="visits" type="area" /></div>
        <div><small>bar</small><tng-sparkline [data]="visits" type="bar" /></div>
        <div><small>winloss</small><tng-sparkline [data]="results" type="winloss" /></div>
      </div>
    </web-demo>

    <web-demo [title]="'sparkline.sparkline.tone' | t" [code]="toneCode" [ts]="typesTs">
      <div class="grid">
        <div><small>{{ 'sparkline.captions.toneRising' | t }}</small><tng-sparkline [data]="visits" type="area" tone="auto" [smooth]="true" [showLast]="true" /></div>
        <div><small>{{ 'sparkline.captions.toneFalling' | t }}</small><tng-sparkline [data]="falling" type="area" tone="auto" [smooth]="true" [showLast]="true" /></div>
        <div><small>showMinMax</small><tng-sparkline [data]="visits" [showMinMax]="true" [showLast]="true" [height]="44" /></div>
        <div><small>{{ 'sparkline.captions.customStroke' | t }}</small><tng-sparkline [data]="visits" type="bar" stroke="#8b5cf6" [showLast]="true" /></div>
      </div>
    </web-demo>

    <web-demo [title]="'sparkline.sparkline.table' | t" [code]="tableCode" [ts]="tableTs">
      <div class="scroll">
        <table>
          <thead>
            <tr><th>{{ 'sparkline.cols.metric' | t }}</th><th class="num">{{ 'sparkline.cols.now' | t }}</th><th class="spark">{{ 'sparkline.cols.last12' | t }}</th></tr>
          </thead>
          <tbody>
            @for (r of rows; track r.name) {
              <tr>
                <td>{{ r.name }}</td>
                <td class="num">{{ r.value }}</td>
                <td class="spark"><tng-sparkline [data]="r.data" [tone]="r.tone" type="area" [height]="26" [smooth]="true" /></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </web-demo>

    <web-demo [title]="'sparkline.sparkline.tooltip' | t" [code]="tipCode" [ts]="tipTs">
      <p class="muted">{{ 'sparkline.tooltipDemo.hint' | t }}</p>
      <div class="wide">
        <tng-sparkline [data]="monthly" type="area" [height]="64" [interactive]="true" [showLast]="true" [format]="money" label="Monthly revenue, 2026" (activeChange)="active.set($event)" />
      </div>
      <p class="muted">{{ 'sparkline.tooltipDemo.activeIndex' | t }} <code>{{ active() ?? ('sparkline.none' | t) }}</code></p>
    </web-demo>

    <web-demo [title]="'sparkline.sparkline.edge' | t" [code]="edgeCode" [ts]="typesTs">
      <div class="grid">
        <div><small>{{ 'sparkline.captions.empty' | t }}</small><tng-sparkline [data]="[]" /></div>
        <div><small>{{ 'sparkline.captions.single' | t }}</small><tng-sparkline [data]="[7]" [showLast]="true" /></div>
        <div><small>{{ 'sparkline.captions.gaps' | t }}</small><tng-sparkline [data]="gaps" [showLast]="true" /></div>
        <div><small>{{ 'sparkline.captions.constant' | t }}</small><tng-sparkline [data]="[5, 5, 5, 5, 5]" /></div>
        <div><small>{{ 'sparkline.captions.fixedWidth' | t }}</small><tng-sparkline [data]="visits" [width]="80" /></div>
        <div><small>{{ 'sparkline.captions.minMax' | t }}</small><tng-sparkline [data]="[20, 30, 25]" [min]="0" [max]="100" /></div>
      </div>
    </web-demo>

    <h2>{{ 'sparkline.gauge.heading' | t }}</h2>

    <web-demo [title]="'sparkline.gauge.arc' | t" [code]="gaugeCode" [ts]="gaugeTs">
      <div class="gauges">
        <tng-gauge [value]="load()" label="CPU load" unit="%" [thresholds]="bands" />
        <tng-gauge type="circle" [value]="load()" label="CPU load" unit="%" [thresholds]="bands" [size]="170" />
        <tng-gauge type="meter" [value]="load()" label="CPU load" unit="%" [thresholds]="bands" [size]="220" [thickness]="10" />
      </div>
      <label class="slide">{{ 'sparkline.gauge.value' | t }} <input type="range" min="0" max="100" [value]="load()" (input)="load.set(+$any($event.target).value)" [attr.aria-label]="'sparkline.gauge.valueLabel' | t" /> {{ load() }}</label>
    </web-demo>

    <web-demo [title]="'sparkline.gauge.ticks' | t" [code]="ticksCode" [ts]="gaugeTs">
      <div class="gauges">
        <tng-gauge [value]="62" [min]="0" [max]="120" unit="km/h" label="Speed" [showTicks]="true" [tickCount]="5" [size]="200" />
        <tng-gauge type="circle" [value]="3.7" [min]="0" [max]="5" label="Rating" [format]="oneDecimal" [showTicks]="true" [tickCount]="6" [size]="190" />
        <tng-gauge type="meter" [value]="18" [min]="0" [max]="25" unit="GB" label="Storage used" [showTicks]="true" [size]="240" [animated]="false" />
      </div>
    </web-demo>

    <h2>{{ 'sparkline.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'sparkline.a11y.sparkline'"></li>
      <li [tHtml]="'sparkline.a11y.interactive'"></li>
      <li>{{ 'sparkline.a11y.colour' | t }}</li>
      <li [tHtml]="'sparkline.a11y.gauge'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0.25rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1.25rem; width: 100%; }
    .grid small { display: block; color: var(--tng-text-muted); margin-bottom: 0.35rem; }
    .scroll { width: 100%; overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .spark { width: 160px; min-width: 160px; }
    .wide { width: 100%; max-width: 520px; padding-top: 1.5rem; }
    .gauges { display: flex; flex-wrap: wrap; gap: 2rem; align-items: flex-end; width: 100%; }
    .muted { color: var(--tng-text-muted); margin: 0.25rem 0; width: 100%; }
    .slide { display: flex; gap: 0.75rem; align-items: center; width: 100%; color: var(--tng-text-muted); }
    .slide input { flex: 1; max-width: 320px; }
  `,
})
export class SparklinePage {
  protected readonly visits = [4, 6, 5, 9, 8, 12, 10, 14, 13, 17, 15, 19];
  protected readonly falling = [19, 17, 18, 14, 15, 11, 12, 9, 10, 7, 8, 5];
  protected readonly results = [1, 1, -1, 1, 0, -1, -1, 1, 1, 1, -1, 1];
  protected readonly gaps = [3, 5, 4, NaN, 7, 6, null as unknown as number, 9, 8];
  protected readonly rows: Row[] = [
    { name: 'Sign-ups', value: '1,284', data: [30, 34, 33, 40, 44, 41, 52, 58, 61, 66, 70, 79], tone: 'auto' },
    { name: 'Churn', value: '2.1%', data: [3.4, 3.1, 3.3, 3.0, 2.9, 2.8, 2.6, 2.7, 2.4, 2.3, 2.2, 2.1], tone: 'auto' },
    { name: 'Support tickets', value: '312', data: [210, 230, 225, 260, 250, 280, 300, 290, 310, 305, 318, 312], tone: 'brand' },
    { name: 'Refund requests', value: '41', data: [12, 15, 14, 22, 30, 28, 36, 33, 40, 38, 45, 41], tone: 'auto' },
  ];
  protected readonly monthly: TngSparkPoint[] = (
    [['Jan', 41200], ['Feb', 39800], ['Mar', 45100], ['Apr', 47300], ['May', 46900], ['Jun', 52400], ['Jul', 51800], ['Aug', 55600], ['Sep', 58200], ['Oct', 57100], ['Nov', 61900], ['Dec', 66500]] as [string, number][]
  ).map(([label, value]) => ({ label, value }));
  protected readonly money = (v: number): string => '$' + v.toLocaleString('en-US');
  protected readonly oneDecimal = (v: number): string => v.toFixed(1);
  protected readonly active = signal<number | null>(null);
  protected readonly load = signal(64);
  protected readonly bands: TngGaugeThreshold[] = [
    { upTo: 60, color: 'var(--tng-success)' },
    { upTo: 85, color: 'var(--tng-warning)' },
    { upTo: 100, color: 'var(--tng-danger)' },
  ];

  protected readonly typesTs = `import { TngSparkline } from 'tesserang';

@Component({ imports: [TngSparkline], /* ... */ })
export class Demo {
  visits = [4, 6, 5, 9, 8, 12, 10, 14, 13, 17, 15, 19];
  falling = [19, 17, 18, 14, 15, 11, 12, 9, 10, 7, 8, 5];
  results = [1, 1, -1, 1, 0, -1, -1, 1, 1, 1, -1, 1]; // win, loss, draw
  gaps = [3, 5, 4, NaN, 7, 6, null, 9, 8];
}`;
  protected readonly typesCode = `<tng-sparkline [data]="visits" />
<tng-sparkline [data]="visits" type="area" />
<tng-sparkline [data]="visits" type="bar" />
<tng-sparkline [data]="results" type="winloss" />`;
  protected readonly toneCode = `<tng-sparkline [data]="visits" type="area" tone="auto" [smooth]="true" [showLast]="true" />
<tng-sparkline [data]="falling" type="area" tone="auto" [smooth]="true" [showLast]="true" />
<tng-sparkline [data]="visits" [showMinMax]="true" [showLast]="true" [height]="44" />
<tng-sparkline [data]="visits" type="bar" stroke="#8b5cf6" [showLast]="true" />`;
  protected readonly tableCode = `<table>
  <thead><tr><th>Metric</th><th>Now</th><th class="spark">Last 12 weeks</th></tr></thead>
  <tbody>
    @for (r of rows; track r.name) {
      <tr>
        <td>{{ r.name }}</td>
        <td>{{ r.value }}</td>
        <!-- a fluid sparkline fills its cell, so give the column a width -->
        <td class="spark"><tng-sparkline [data]="r.data" [tone]="r.tone" type="area" [height]="26" [smooth]="true" /></td>
      </tr>
    }
  </tbody>
</table>`;
  protected readonly tableTs = `import { TngSparkline } from 'tesserang';

@Component({ imports: [TngSparkline], styles: '.spark { width: 160px; }', /* ... */ })
export class Demo {
  rows = [
    { name: 'Sign-ups', value: '1,284', data: [30, 34, 33, 40, 44, 41, 52, 58, 61, 66, 70, 79], tone: 'auto' },
    { name: 'Churn', value: '2.1%', data: [3.4, 3.1, 3.3, 3.0, 2.9, 2.8, 2.6, 2.7, 2.4, 2.3, 2.2, 2.1], tone: 'auto' },
  ];
}`;
  protected readonly tipCode = `<tng-sparkline
  [data]="monthly" type="area" [height]="64"
  [interactive]="true" [showLast]="true"
  [format]="money" label="Monthly revenue, 2026"
  (activeChange)="active.set($event)" />`;
  protected readonly tipTs = `import { TngSparkline, TngSparkPoint } from 'tesserang';

@Component({ imports: [TngSparkline], /* ... */ })
export class Demo {
  monthly: TngSparkPoint[] = [
    { label: 'Jan', value: 41200 }, { label: 'Feb', value: 39800 }, { label: 'Mar', value: 45100 },
    /* ... */
  ];
  active = signal<number | null>(null);
  money = (v: number) => '$' + v.toLocaleString('en-US');
}`;
  protected readonly edgeCode = `<tng-sparkline [data]="[]" />
<tng-sparkline [data]="[7]" [showLast]="true" />
<tng-sparkline [data]="gaps" [showLast]="true" />
<tng-sparkline [data]="[5, 5, 5, 5, 5]" />
<tng-sparkline [data]="visits" [width]="80" />
<tng-sparkline [data]="[20, 30, 25]" [min]="0" [max]="100" />`;
  protected readonly gaugeCode = `<tng-gauge [value]="load()" label="CPU load" unit="%" [thresholds]="bands" />
<tng-gauge type="circle" [value]="load()" label="CPU load" unit="%" [thresholds]="bands" [size]="170" />
<tng-gauge type="meter" [value]="load()" label="CPU load" unit="%" [thresholds]="bands" [size]="220" [thickness]="10" />`;
  protected readonly gaugeTs = `import { TngGauge, TngGaugeThreshold } from 'tesserang';

@Component({ imports: [TngGauge], /* ... */ })
export class Demo {
  load = signal(64);
  bands: TngGaugeThreshold[] = [
    { upTo: 60, color: 'var(--tng-success)' },
    { upTo: 85, color: 'var(--tng-warning)' },
    { upTo: 100, color: 'var(--tng-danger)' },
  ];
  oneDecimal = (v: number) => v.toFixed(1);
}`;
  protected readonly ticksCode = `<tng-gauge [value]="62" [min]="0" [max]="120" unit="km/h" label="Speed" [showTicks]="true" [tickCount]="5" [size]="200" />
<tng-gauge type="circle" [value]="3.7" [min]="0" [max]="5" label="Rating" [format]="oneDecimal" [showTicks]="true" [tickCount]="6" [size]="190" />
<tng-gauge type="meter" [value]="18" [min]="0" [max]="25" unit="GB" label="Storage used" [showTicks]="true" [size]="240" [animated]="false" />`;
}
