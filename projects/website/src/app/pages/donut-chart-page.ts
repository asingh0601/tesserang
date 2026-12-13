import { Component, signal } from '@angular/core';
import { TngDonutChart, TngDonutSlice, TngDonutSliceEvent } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngDonutChart, DemoBlock],
  template: `
    <h1>Drillable donut chart</h1>
    <p class="lead">
      A donut chart with a legend that switches slices on and off, a total in the centre and drill-down: click a slice with
      <code>children</code> to see its parts, then use the breadcrumb or Back to return. Small slices are grouped into
      "Other", and a negative value is rejected with a clear message.
    </p>

    <web-demo title="Drill from region to country to city" [code]="drillCode" [ts]="drillTs">
      <tng-donut-chart [data]="regions" (sliceClick)="last.set($event.path.join(' / '))" ariaLabel="Sales by region" />
      <p class="muted">Last click: {{ last() }}</p>
    </web-demo>

    <web-demo title="Patterns, a custom centre and a value formatter" [code]="patternCode" [ts]="patternTs">
      <tng-donut-chart [data]="browsers" [patterns]="true" [thickness]="0.3" [valueFormat]="money" ariaLabel="Browser share">
        <ng-template #center let-total="text" let-depth="depth">
          <strong class="c__v">{{ total }}</strong>
          <span class="c__l">{{ depth ? 'in this group' : 'revenue' }}</span>
        </ng-template>
      </tng-donut-chart>
    </web-demo>

    <web-demo title="Minimum slice angle: tiny slices become Other" [code]="otherCode" [ts]="otherTs">
      <tng-donut-chart [data]="tail" [minAngle]="8" [compact]="true" ariaLabel="Traffic sources" />
    </web-demo>

    <web-demo title="Empty, all zero and invalid data" [code]="edgeCode" [ts]="edgeTs">
      <div class="trio">
        <tng-donut-chart [data]="[]" [showLegend]="false" [size]="180" />
        <tng-donut-chart [data]="zeros" [size]="180" />
        <tng-donut-chart [data]="negative" [size]="180" (invalid)="err.set($event)" />
      </div>
      <p class="muted">invalid event: {{ err() }}</p>
    </web-demo>

    <web-demo title="200 slices" [code]="manyCode" [ts]="manyTs">
      <tng-donut-chart [data]="many" [minAngle]="0" [patterns]="true" />
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>Tab enters the chart (one stop, roving tabindex). Left, Up, Right and Down move between slices, Home and End jump to the ends, Enter or Space opens a slice that has parts, Backspace goes up one level. Focus returns to the slice you came from.</li>
      <li>Every slice has a text name with its value and share, and the same figures are in a hidden data table. Opening a level, hiding or showing a slice is announced in a live region.</li>
      <li>Colour is never the only cue: the legend markers have a different shape for each of the eight palette slots, and <code>patterns</code> overlays the slices with matching patterns. Hovering or focusing a slice or its legend row pops the slice out and dims the others.</li>
      <li>Switching a slice off keeps its legend row (struck through, marked hidden) and the centre shows the total of what is left. Level changes animate unless the visitor prefers reduced motion. Every text can be replaced through <code>texts</code>.</li>
      <li>NaN and infinite values count as zero. Negative values stop the chart and raise <code>invalid</code>, since they cannot be drawn as a share.</li>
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
  protected readonly last = signal('none yet');
  protected readonly err = signal('none');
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
