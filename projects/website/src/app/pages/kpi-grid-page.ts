import { Component, signal } from '@angular/core';
import { TngKpiGrid, TngKpiItem, TngKpiReorder } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './kpi-grid-page.en.json';

registerEn('kpi-grid', en);

@Component({
  imports: [TngKpiGrid, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'kpi-grid.title' | t }}</h1>
    <p class="lead" [tHtml]="'kpi-grid.lead'"></p>

    <web-demo [title]="'kpi-grid.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-kpi-grid [items]="kpis" [(order)]="order" (reordered)="log($event)" />
      <p class="muted">{{ 'kpi-grid.order' | t }} {{ order().length ? order().join(', ') : ('kpi-grid.default' | t) }}. {{ 'kpi-grid.lastMove' | t }} {{ last() ? ('kpi-grid.moved' | t: last()!) : ('kpi-grid.noneYet' | t) }}</p>
    </web-demo>

    <web-demo [title]="'kpi-grid.demos.compact.title' | t" [code]="compactCode" [ts]="compactTs">
      <tng-kpi-grid [items]="big" [compact]="true" locale="de-DE" [minCardWidth]="200" [reorderable]="false">
        <ng-template #card let-item>
          <strong class="big__t">{{ item.title }}</strong>
          <span class="big__v">{{ item.value }}</span>
        </ng-template>
      </tng-kpi-grid>
    </web-demo>

    <web-demo [title]="'kpi-grid.demos.states.title' | t" [code]="stateCode" [ts]="stateTs">
      <tng-kpi-grid [items]="states" (retry)="retry($event)" [columns]="3" />
      <p class="muted">@if (retried(); as r) { {{ 'kpi-grid.retryRequested' | t: { title: r } }} }</p>
      <h3>{{ 'kpi-grid.demos.states.skeleton' | t }}</h3>
      <tng-kpi-grid [items]="[]" [loading]="true" [skeletonCount]="3" [columns]="3" />
      <h3>{{ 'kpi-grid.demos.states.empty' | t }}</h3>
      <tng-kpi-grid [items]="[]" />
    </web-demo>

    <web-demo [title]="'kpi-grid.demos.many.title' | t" [code]="manyCode" [ts]="manyTs">
      <tng-kpi-grid [items]="many" [minCardWidth]="150" />
    </web-demo>

    <h2>{{ 'kpi-grid.accessibility.heading' | t }}</h2>
    <ul>
      <li>{{ 'kpi-grid.accessibility.roving' | t }}</li>
      <li>{{ 'kpi-grid.accessibility.pickUp' | t }}</li>
      <li [tHtml]="'kpi-grid.accessibility.live'"></li>
      <li [tHtml]="'kpi-grid.accessibility.change'"></li>
      <li>{{ 'kpi-grid.accessibility.drag' | t }}</li>
      <li [tHtml]="'kpi-grid.accessibility.columns'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.75rem 0 0; }
    h3 { font-size: 0.9rem; margin: 1rem 0 0.5rem; }
    .big__t { display: block; font-size: 0.8rem; color: var(--tng-text-muted); }
    .big__v { font-size: 1.5rem; font-weight: 750; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class KpiGridPage {
  protected readonly order = signal<string[]>([]);
  protected readonly last = signal<{ title: string; from: number; to: number } | null>(null);
  protected readonly retried = signal('');

  protected readonly kpis: TngKpiItem[] = [
    { id: 'revenue', title: 'Revenue', value: 48200, format: 'currency', currency: 'USD', delta: 12.4, deltaLabel: 'vs last month', spark: [31, 34, 33, 38, 41, 40, 46, 48] },
    { id: 'users', title: 'Active users', value: 12840, delta: 3.1, deltaLabel: 'vs last week', spark: [90, 95, 92, 99, 104, 101, 108], link: '#users' },
    { id: 'churn', title: 'Churn rate', value: 2.1, unit: '%', delta: -0.4, goodWhen: 'down', deltaUnit: ' pts', deltaLabel: 'vs last month', spark: [3.1, 2.9, 2.7, 2.6, 2.4, 2.1] },
    { id: 'latency', title: 'p95 latency', value: 182, unit: 'ms', delta: 9, goodWhen: 'down', deltaLabel: 'slower than last week', spark: [150, 152, 149, 160, 171, 182] },
    { id: 'orders', title: 'Orders', value: 1893, delta: 0, deltaLabel: 'no change', spark: [5, 7, 6, 8, 6, 7] },
    { id: 'nps', title: 'NPS', value: 54, delta: 6, deltaUnit: '', spark: [41, 44, 47, 46, 51, 54] },
    { id: 'tickets', title: 'Open tickets', value: 73, delta: 18, goodWhen: 'down', deltaLabel: 'vs last week' },
    { id: 'uptime', title: 'Uptime', value: 99.98, unit: '%', delta: 0.01, deltaUnit: ' pts' },
  ];

  protected readonly big: TngKpiItem[] = [
    { title: 'Page views', value: 48_200_000 },
    { title: 'Sessions', value: 3_410_500 },
    { title: 'Signups', value: 18_750 },
    { title: 'Tiny', value: 842 },
  ];

  protected readonly states: TngKpiItem[] = [
    { id: 's1', title: 'Revenue', value: 48200, format: 'currency', delta: 4.2 },
    { id: 's2', title: 'Conversion', value: null, loading: true },
    { id: 's3', title: 'Refunds', value: null, error: 'Could not load refunds' },
  ];

  protected readonly many: TngKpiItem[] = Array.from({ length: 200 }, (_, i) => ({
    id: 'k' + i,
    title: 'Metric ' + (i + 1),
    value: (i + 1) * 137,
    delta: ((i * 7) % 21) - 10,
    spark: [3, 5, 4, 7, 6, 9 + (i % 5)],
  }));

  protected log(e: TngKpiReorder): void {
    this.last.set({ title: e.item.title, from: e.from + 1, to: e.to + 1 });
  }

  protected retry(item: TngKpiItem): void {
    this.retried.set(item.title);
  }

  protected readonly basicCode = `<tng-kpi-grid [items]="kpis" [(order)]="order" (reordered)="log($event)" />`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngKpiGrid, TngKpiItem, TngKpiReorder } from 'tesserang/viz';

@Component({ imports: [TngKpiGrid], template: \`<!-- the HTML tab -->\` })
export class Dashboard {
  order = signal<string[]>(JSON.parse(localStorage.getItem('kpi-order') ?? '[]'));
  kpis: TngKpiItem[] = [
    { id: 'revenue', title: 'Revenue', value: 48200, format: 'currency', currency: 'USD',
      delta: 12.4, deltaLabel: 'vs last month', spark: [31, 34, 33, 38, 41, 40, 46, 48] },
    // a fall is good news for churn:
    { id: 'churn', title: 'Churn rate', value: 2.1, unit: '%', delta: -0.4, goodWhen: 'down', deltaUnit: ' pts' },
  ];

  log(e: TngKpiReorder) {
    localStorage.setItem('kpi-order', JSON.stringify(e.order));
  }
}`;

  protected readonly compactCode = `<tng-kpi-grid [items]="big" [compact]="true" locale="de-DE" [minCardWidth]="200" [reorderable]="false">
  <ng-template #card let-item>
    <strong>{{ item.title }}</strong> {{ item.value }}
  </ng-template>
</tng-kpi-grid>`;
  protected readonly compactTs = `// Without the #card template the grid writes the value itself:
// compact notation (48.2M), the locale you set, currency or percent when item.format says so.
big: TngKpiItem[] = [{ title: 'Page views', value: 48_200_000 }];`;

  protected readonly stateCode = `<tng-kpi-grid [items]="states" (retry)="retry($event)" [columns]="3" />
<tng-kpi-grid [items]="[]" [loading]="true" [skeletonCount]="3" />`;
  protected readonly stateTs = `states: TngKpiItem[] = [
  { id: 's1', title: 'Revenue', value: 48200, format: 'currency', delta: 4.2 },
  { id: 's2', title: 'Conversion', value: null, loading: true },
  { id: 's3', title: 'Refunds', value: null, error: 'Could not load refunds' },
];
retry(item: TngKpiItem) { /* load it again */ }`;

  protected readonly manyCode = `<tng-kpi-grid [items]="many" [minCardWidth]="150" />`;
  protected readonly manyTs = `many: TngKpiItem[] = Array.from({ length: 200 }, (_, i) => ({
  id: 'k' + i, title: 'Metric ' + (i + 1), value: (i + 1) * 137, delta: ((i * 7) % 21) - 10, spark: [3, 5, 4, 7, 6, 9],
}));`;
}
