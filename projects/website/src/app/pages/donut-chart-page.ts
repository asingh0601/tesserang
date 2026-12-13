import { Component, signal } from '@angular/core';
import { TngDonutChart, TngDonutSlice, TngDonutSliceEvent } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './donut-chart-page.en.json';

registerEn('donut-chart', en);

@Component({
  imports: [TngDonutChart, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'donut-chart.title' | t }}</h1>
    <p class="lead" [tHtml]="'donut-chart.lead'"></p>

    <web-demo [title]="'donut-chart.demos.drill.title' | t" [code]="drillCode" [ts]="drillTs">
      <tng-donut-chart [data]="regions" (sliceClick)="last.set($event.path.join(' / '))" [ariaLabel]="'donut-chart.demos.drill.ariaLabel' | t" />
      <p class="muted">{{ 'donut-chart.demos.drill.lastClick' | t: { path: last() || ('donut-chart.noneYet' | t) } }}</p>
    </web-demo>

    <web-demo [title]="'donut-chart.demos.pattern.title' | t" [code]="patternCode" [ts]="patternTs">
      <tng-donut-chart [data]="browsers" [patterns]="true" [thickness]="0.3" [valueFormat]="money" [ariaLabel]="'donut-chart.demos.pattern.ariaLabel' | t">
        <ng-template #center let-total="text" let-depth="depth">
          <strong class="c__v">{{ total }}</strong>
          <span class="c__l">{{ (depth ? 'donut-chart.demos.pattern.inGroup' : 'donut-chart.demos.pattern.revenue') | t }}</span>
        </ng-template>
      </tng-donut-chart>
    </web-demo>

    <web-demo [title]="'donut-chart.demos.minAngle.title' | t" [code]="otherCode" [ts]="otherTs">
      <tng-donut-chart [data]="tail" [minAngle]="8" [compact]="true" [ariaLabel]="'donut-chart.demos.minAngle.ariaLabel' | t" />
    </web-demo>

    <web-demo [title]="'donut-chart.demos.edge.title' | t" [code]="edgeCode" [ts]="edgeTs">
      <div class="trio">
        <tng-donut-chart [data]="[]" [showLegend]="false" [size]="180" />
        <tng-donut-chart [data]="zeros" [size]="180" />
        <tng-donut-chart [data]="negative" [size]="180" (invalid)="err.set($event)" />
      </div>
      <p class="muted">{{ 'donut-chart.demos.edge.invalidEvent' | t: { message: err() || ('donut-chart.none' | t) } }}</p>
    </web-demo>

    <web-demo [title]="'donut-chart.demos.many.title' | t" [code]="manyCode" [ts]="manyTs">
      <tng-donut-chart [data]="many" [minAngle]="0" [patterns]="true" />
    </web-demo>

    <h2>{{ 'donut-chart.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'donut-chart.a11y.keyboard' | t }}</li>
      <li>{{ 'donut-chart.a11y.announce' | t }}</li>
      <li [tHtml]="'donut-chart.a11y.colour'"></li>
      <li [tHtml]="'donut-chart.a11y.hiding'"></li>
      <li [tHtml]="'donut-chart.a11y.invalid'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.75rem 0 0; }
    .trio { width: 100%; display: flex; flex-wrap: wrap; gap: 1.5rem; align-items: flex-start; }
    .trio tng-donut-chart { flex: 1 1 11rem; min-width: 0; }
    .c__v { font-size: 1.3rem; font-weight: 750; display: block; }
    .c__l { font-size: 0.75rem; color: var(--tng-text-muted); }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class DonutChartPage {
  protected readonly last = signal('');
  protected readonly err = signal('');
  protected readonly money = (v: number): string => '$' + v.toLocaleString('en-US');

  protected readonly regions: TngDonutSlice[] = [
    {
      label: 'Europe',
      value: 540,
      children: [
        { label: 'Germany', value: 210, children: [{ label: 'Berlin', value: 90 }, { label: 'Munich', value: 70 }, { label: 'Hamburg', value: 50 }] },
        { label: 'France', value: 170 },
        { label: 'Spain', value: 110 },
        { label: 'Other EU', value: 50 },
      ],
    },
    { label: 'North America', value: 420, children: [{ label: 'United States', value: 340 }, { label: 'Canada', value: 80 }] },
    { label: 'Asia', value: 310 },
    { label: 'Africa', value: 60 },
    { label: 'Oceania', value: 40 },
  ];

  protected readonly browsers: TngDonutSlice[] = [
    { label: 'Chrome', value: 64800 },
    { label: 'Safari', value: 18900 },
    { label: 'Edge', value: 5200 },
    { label: 'Firefox', value: 3400 },
    { label: 'Samsung', value: 2100 },
  ];

  protected readonly tail: TngDonutSlice[] = [
    { label: 'Search', value: 52000 },
    { label: 'Direct', value: 31000 },
    { label: 'Social', value: 9000 },
    { label: 'Email', value: 3000 },
    { label: 'Referral', value: 2400 },
    { label: 'Ads', value: 2100 },
    { label: 'Other site', value: 900 },
  ];

  protected readonly zeros: TngDonutSlice[] = [{ label: 'A', value: 0 }, { label: 'B', value: 0 }];
  protected readonly negative: TngDonutSlice[] = [{ label: 'Refunds', value: -120 }, { label: 'Sales', value: 480 }];
  protected readonly many: TngDonutSlice[] = Array.from({ length: 200 }, (_, i) => ({ label: 'Segment ' + (i + 1), value: 1 + ((i * 37) % 23) }));

  protected readonly drillCode = `<tng-donut-chart [data]="regions" (sliceClick)="open($event)" ariaLabel="Sales by region" />`;
  protected readonly drillTs = `import { TngDonutChart, TngDonutSlice, TngDonutSliceEvent } from 'tesserang/viz';

regions: TngDonutSlice[] = [
  { label: 'Europe', value: 540, children: [
    { label: 'Germany', value: 210, children: [{ label: 'Berlin', value: 90 }, { label: 'Munich', value: 70 }] },
    { label: 'France', value: 170 },
  ] },
  { label: 'Asia', value: 310 },
];

open(e: TngDonutSliceEvent) {
  console.log(e.path.join(' / '), e.percent, e.hasChildren);
}`;

  protected readonly patternCode = `<tng-donut-chart [data]="browsers" [patterns]="true" [thickness]="0.3" [valueFormat]="money">
  <ng-template #center let-total="text" let-depth="depth">
    <strong>{{ total }}</strong> <span>{{ depth ? 'in this group' : 'revenue' }}</span>
  </ng-template>
</tng-donut-chart>`;
  protected readonly patternTs = `money = (v: number) => '$' + v.toLocaleString('en-US');`;

  protected readonly otherCode = `<tng-donut-chart [data]="tail" [minAngle]="8" [compact]="true" />`;
  protected readonly otherTs = `// Slices under 8 degrees (about 2.2%) are merged into "Other"; click or open it to see its members.
// Rename the group with [texts]="{ other: 'Autres' }".`;

  protected readonly edgeCode = `<tng-donut-chart [data]="[]" />
<tng-donut-chart [data]="zeros" />
<tng-donut-chart [data]="negative" (invalid)="show($event)" />`;
  protected readonly edgeTs = `zeros = [{ label: 'A', value: 0 }, { label: 'B', value: 0 }];
negative = [{ label: 'Refunds', value: -120 }, { label: 'Sales', value: 480 }];`;

  protected readonly manyCode = `<tng-donut-chart [data]="many" [minAngle]="0" [patterns]="true" />`;
  protected readonly manyTs = `many = Array.from({ length: 200 }, (_, i) => ({ label: 'Segment ' + (i + 1), value: 1 + ((i * 37) % 23) }));`;
}
