import { Component, computed, signal } from '@angular/core';
import { TngAvailRange, TngAvailabilityGrid, tngAvailCellsToRanges, tngAvailRangesToCells } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './availability-grid-page.en.json';

registerEn('availability-grid', en);

@Component({
  imports: [TngAvailabilityGrid, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'availability-grid.title' | t }}</h1>
    <p class="lead">{{ 'availability-grid.lead' | t }}</p>

    <web-demo [title]="'availability-grid.demos.basic' | t" [code]="basicCode" [ts]="basicTs">
      <tng-availability-grid [(value)]="hours" dayStart="07:00" dayEnd="21:00" />
      <pre class="json">{{ json() }}</pre>
    </web-demo>

    <web-demo [title]="'availability-grid.demos.lock' | t" [code]="lockCode" [ts]="lockTs">
      <tng-availability-grid [(value)]="shifts" [step]="15" [weekStart]="0" [locked]="meetings" [hourFormat]="24" dayStart="08:00" dayEnd="18:00" />
    </web-demo>

    <web-demo [title]="'availability-grid.demos.hourly' | t" [code]="hourlyCode">
      <tng-availability-grid [(value)]="hourly" [step]="60" [showToolbar]="false" dayStart="06:00" dayEnd="22:00" />
    </web-demo>

    <web-demo [title]="'availability-grid.demos.readonly' | t" [code]="readonlyCode">
      <tng-availability-grid [value]="hours()" [readonly]="true" dayStart="08:00" dayEnd="18:00" />
    </web-demo>

    <h2>{{ 'availability-grid.conversions.heading' | t }}</h2>
    <p>{{ 'availability-grid.conversions.intro' | t }}</p>
    <web-demo [title]="'availability-grid.demos.conv' | t" [code]="convCode" [ts]="convTs">
      <pre class="json">{{ conv() }}</pre>
    </web-demo>

    <h2>{{ 'availability-grid.painting.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'availability-grid.painting.mouse'"></li>
      <li [tHtml]="'availability-grid.painting.touch'"></li>
      <li [tHtml]="'availability-grid.painting.keyboard'"></li>
      <li [tHtml]="'availability-grid.painting.toolbar'"></li>
      <li [tHtml]="'availability-grid.painting.rounding'"></li>
      <li [tHtml]="'availability-grid.painting.summary'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
    .json { margin: 0.75rem 0 0; padding: 0.6rem 0.75rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); background: var(--tng-surface-raised); font-size: 0.78rem; max-height: 9rem; overflow: auto; white-space: pre-wrap; }
  `,
})
export class AvailabilityGridPage {
  protected readonly hours = signal<TngAvailRange[]>([
    { day: 1, from: '09:00', to: '12:00' },
    { day: 1, from: '13:00', to: '17:00' },
    { day: 2, from: '09:00', to: '17:00' },
    { day: 3, from: '09:00', to: '17:00' },
    { day: 4, from: '09:00', to: '17:00' },
    { day: 5, from: '09:00', to: '15:00' },
  ]);
  protected readonly json = computed(() => JSON.stringify(this.hours()));

  protected readonly shifts = signal<TngAvailRange[]>([{ day: 1, from: '08:00', to: '12:15' }, { day: 3, from: '10:00', to: '16:00' }]);
  protected readonly meetings: TngAvailRange[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, from: '12:00', to: '13:00' }));
  protected readonly hourly = signal<TngAvailRange[]>([{ day: 6, from: '10:00', to: '14:00' }]);

  protected readonly conv = computed(() => {
    const cells = tngAvailRangesToCells([{ day: 1, from: '09:00', to: '10:30' }], 30);
    const ranges = tngAvailCellsToRanges(cells, 30);
    return `Monday cells 18..22 -> ${cells[1].slice(18, 22).join(', ')}\nranges: ${JSON.stringify(ranges)}`;
  });

  protected readonly basicCode = `<tng-availability-grid [(value)]="hours" dayStart="07:00" dayEnd="21:00" />`;
  protected readonly basicTs = `import { TngAvailabilityGrid, TngAvailRange } from 'tesserang';

// day: 0 = Sunday ... 6 = Saturday, times as HH:mm ('24:00' ends the day)
hours = signal<TngAvailRange[]>([
  { day: 1, from: '09:00', to: '12:00' },
  { day: 1, from: '13:00', to: '17:00' },
  { day: 2, from: '09:00', to: '17:00' },
]);`;

  protected readonly lockCode = `<tng-availability-grid [(value)]="shifts" [step]="15" [weekStart]="0"
  [locked]="meetings" [hourFormat]="24" dayStart="08:00" dayEnd="18:00" />`;
  protected readonly lockTs = `// Locked cells cannot be painted, erased or copied over.
meetings: TngAvailRange[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, from: '12:00', to: '13:00' }));`;

  protected readonly hourlyCode = `<tng-availability-grid [(value)]="hourly" [step]="60" [showToolbar]="false"
  dayStart="06:00" dayEnd="22:00" />`;
  protected readonly readonlyCode = `<tng-availability-grid [value]="hours()" [readonly]="true" dayStart="08:00" dayEnd="18:00" />
<!-- or [disabled]="true" to grey it out -->`;

  protected readonly convCode = `// The pure helpers behind the grid are exported:
// tngAvailRangesToCells, tngAvailCellsToRanges, tngAvailMergeRanges, tngAvailPaint,
// tngAvailCopyDay, tngAvailTotalMinutes, tngAvailSummary`;
  protected readonly convTs = `import { tngAvailCellsToRanges, tngAvailRangesToCells } from 'tesserang';

const cells = tngAvailRangesToCells([{ day: 1, from: '09:00', to: '10:30' }], 30); // boolean[7][48]
const ranges = tngAvailCellsToRanges(cells, 30);
// [{ day: 1, from: '09:00', to: '10:30' }]   neighbouring cells are merged`;
}
