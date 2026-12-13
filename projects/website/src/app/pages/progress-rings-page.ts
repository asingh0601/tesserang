import { Component, signal } from '@angular/core';
import { TngProgressRings, TngRingGoal } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './progress-rings-page.en.json';

registerEn('progress-rings', en);

@Component({
  imports: [TngProgressRings, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'progress-rings.title' | t }}</h1>
    <p class="lead">{{ 'progress-rings.lead' | t }}</p>

    <web-demo [title]="'progress-rings.demos.basic' | t" [code]="basicCode" [ts]="basicTs">
      <tng-progress-rings [rings]="goals()" ariaLabel="Today's goals" (ringSelect)="last.set($event.label)" />
      <div class="actions">
        <button type="button" (click)="more()">{{ 'progress-rings.actions.addProgress' | t }}</button>
        <button type="button" (click)="reset()">{{ 'progress-rings.actions.reset' | t }}</button>
        <span class="muted">{{ 'progress-rings.actions.selected' | t: { ring: last() || ('progress-rings.none' | t) } }}</span>
      </div>
    </web-demo>

    <web-demo [title]="'progress-rings.demos.center' | t" [code]="centerCode" [ts]="centerTs">
      <tng-progress-rings [rings]="funds" [compact]="true" [size]="220">
        <ng-template #center let-text="text">
          <strong class="c__v">{{ text }}</strong>
          <span class="c__l">funded</span>
        </ng-template>
      </tng-progress-rings>
    </web-demo>

    <web-demo [title]="'progress-rings.demos.count' | t" [code]="countCode" [ts]="countTs">
      <div class="grid">
        @for (n of counts; track n) {
          <tng-progress-rings [rings]="sample(n)" [size]="170" [showLegend]="false" [animate]="false" [ariaLabel]="n + ' goals'" />
        }
      </div>
    </web-demo>

    <web-demo [title]="'progress-rings.demos.edge' | t" [code]="edgeCode" [ts]="edgeTs">
      <tng-progress-rings [rings]="edge" />
    </web-demo>

    <h2>{{ 'progress-rings.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'progress-rings.a11y.keyboard'"></li>
      <li [tHtml]="'progress-rings.a11y.legend'"></li>
      <li [tHtml]="'progress-rings.a11y.overTarget'"></li>
      <li [tHtml]="'progress-rings.a11y.hover'"></li>
      <li [tHtml]="'progress-rings.a11y.responsive'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; }
    .actions { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; margin-top: 0.9rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); gap: 1rem; }
    .c__v { font-size: 1.3rem; font-weight: 750; display: block; }
    .c__l { font-size: 0.75rem; color: var(--tng-text-muted); }
    button { font: inherit; padding: 0.35rem 0.8rem; border-radius: var(--tng-radius-sm); border: 1px solid var(--tng-border-strong); background: var(--tng-surface-raised); color: var(--tng-text); cursor: pointer; }
    button:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class ProgressRingsPage {
  protected readonly last = signal('');
  protected readonly counts = [1, 2, 3, 4, 5, 6];
  protected readonly goals = signal<TngRingGoal[]>([
    { label: 'Move', value: 450, target: 600, unit: 'kcal' },
    { label: 'Exercise', value: 45, target: 30, unit: 'min' },
    { label: 'Stand', value: 8, target: 12, unit: 'h' },
  ]);

  protected readonly funds: TngRingGoal[] = [
    { label: 'Hardware', value: 86_000, target: 120_000, unit: 'USD' },
    { label: 'Marketing', value: 31_500, target: 40_000, unit: 'USD' },
    { label: 'Legal', value: 9_800, target: 25_000, unit: 'USD', color: '#7c3aed' },
  ];

  protected readonly edge: TngRingGoal[] = [
    { label: 'Zero progress', value: 0, target: 10 },
    { label: 'No target', value: 5, target: 0 },
    { label: 'Not a number', value: NaN, target: 10 },
    { label: 'Huge', value: 1e12, target: 4e11, unit: 'bytes' },
  ];

  protected sample(n: number): TngRingGoal[] {
    return Array.from({ length: n }, (_, i) => ({ label: 'Goal ' + (i + 1), value: 30 + ((i * 23) % 80), target: 100 }));
  }

  protected more(): void {
    this.goals.update((g) => g.map((r) => ({ ...r, value: Math.round(r.value + r.target * 0.1) })));
  }

  protected reset(): void {
    this.goals.set([
      { label: 'Move', value: 450, target: 600, unit: 'kcal' },
      { label: 'Exercise', value: 45, target: 30, unit: 'min' },
      { label: 'Stand', value: 8, target: 12, unit: 'h' },
    ]);
  }

  protected readonly basicCode = `<tng-progress-rings [rings]="goals()" ariaLabel="Today's goals" (ringSelect)="open($event)" />`;
  protected readonly basicTs = `import { TngProgressRings, TngRingGoal } from 'tesserang/viz';

goals = signal<TngRingGoal[]>([
  { label: 'Move', value: 450, target: 600, unit: 'kcal' },
  { label: 'Exercise', value: 45, target: 30, unit: 'min' }, // 150%: a second lap
  { label: 'Stand', value: 8, target: 12, unit: 'h', color: '#0d9488' },
]);`;

  protected readonly centerCode = `<tng-progress-rings [rings]="funds" [compact]="true" [size]="220">
  <ng-template #center let-text="text">
    <strong>{{ text }}</strong> <span>funded</span>
  </ng-template>
</tng-progress-rings>`;
  protected readonly centerTs = `// The slot context: $implicit (overall percent), text ("62%") and rings.
funds: TngRingGoal[] = [{ label: 'Hardware', value: 86_000, target: 120_000, unit: 'USD' }];`;

  protected readonly countCode = `<tng-progress-rings [rings]="sample(4)" [size]="170" [showLegend]="false" />`;
  protected readonly countTs = `// Rings share the 240 unit chart: the more rings, the thinner each one (3 units at the least).
sample(n: number): TngRingGoal[] {
  return Array.from({ length: n }, (_, i) => ({ label: 'Goal ' + (i + 1), value: 30 + ((i * 23) % 80), target: 100 }));
}`;

  protected readonly edgeCode = `<tng-progress-rings [rings]="edge" />`;
  protected readonly edgeTs = `edge: TngRingGoal[] = [
  { label: 'Zero progress', value: 0, target: 10 },
  { label: 'No target', value: 5, target: 0 },      // shown as "no valid value or target"
  { label: 'Not a number', value: NaN, target: 10 },
  { label: 'Huge', value: 1e12, target: 4e11, unit: 'bytes' },
];`;
}
