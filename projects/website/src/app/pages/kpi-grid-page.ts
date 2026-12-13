import { Component, signal } from '@angular/core';
import { TngKpiGrid, TngKpiItem, TngKpiReorder } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngKpiGrid, DemoBlock],
  template: `
    <h1>KPI grid</h1>
    <p class="lead">
      A responsive grid of KPI cards: title, value, change with good or bad colouring, trend chart, link, loading and error
      states. Users reorder the cards by dragging them or with the keyboard, and the order is a two-way
      <code>[(order)]</code> model you can save.
    </p>

    <web-demo title="Cards from an items array, reorder by drag or keyboard" [code]="basicCode" [ts]="basicTs">
      <tng-kpi-grid [items]="kpis" [(order)]="order" (reordered)="log($event)" />
      <p class="muted">Order: {{ order().length ? order().join(', ') : 'default' }}. Last move: {{ last() }}</p>
    </web-demo>

    <web-demo title="Compact numbers, a fixed locale and a card template" [code]="compactCode" [ts]="compactTs">
      <tng-kpi-grid [items]="big" [compact]="true" locale="de-DE" [minCardWidth]="200" [reorderable]="false">
        <ng-template #card let-item>
          <strong class="big__t">{{ item.title }}</strong>
          <span class="big__v">{{ item.value }}</span>
        </ng-template>
      </tng-kpi-grid>
    </web-demo>

    <web-demo title="Loading, error and empty states" [code]="stateCode" [ts]="stateTs">
      <tng-kpi-grid [items]="states" (retry)="retry($event)" [columns]="3" />
      <p class="muted">{{ retried() }}</p>
      <h3>Skeleton cards while nothing has arrived</h3>
      <tng-kpi-grid [items]="[]" [loading]="true" [skeletonCount]="3" [columns]="3" />
      <h3>Empty</h3>
      <tng-kpi-grid [items]="[]" />
    </web-demo>

    <web-demo title="200 cards" [code]="manyCode" [ts]="manyTs">
      <tng-kpi-grid [items]="many" [minCardWidth]="150" />
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>One card is a tab stop at a time (roving tabindex). With nothing picked up the arrow keys move focus between cards; Home and End jump to the first and last.</li>
      <li>Space picks the focused card up. The arrow keys then move it (Left and Right by one, Up and Down by a whole row), Space or Enter drops it, Escape or Tab cancels. The order changes only on drop.</li>
      <li>A live region announces every step, for example <em>Revenue, position 3 of 8</em>. All sentences are overridable through <code>messages</code>, and every other text through <code>texts</code>.</li>
      <li>Each change is written as text as well as colour and an arrow: <em>up 12.4 vs last month, good</em>. Whether a rise is good is set per card with <code>goodWhen</code>.</li>
      <li>With a mouse or pen a card is dragged from anywhere except links and buttons; with touch drag the grip in the corner, so a swipe still scrolls the page. A dragged card leaves a dashed placeholder and the grid shows the new order as you move.</li>
      <li>The column count follows the width and <code>minCardWidth</code> (two columns on a phone); <code>columns</code> fixes it. Dark mode follows the theme tokens, and animations stop with reduced motion.</li>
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
  protected readonly last = signal('none yet');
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
    this.last.set(`${e.item.title} from ${e.from + 1} to ${e.to + 1}`);
  }

  protected retry(item: TngKpiItem): void {
    this.retried.set(`Retry requested for ${item.title}`);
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
