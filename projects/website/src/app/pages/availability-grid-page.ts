import { Component, computed, signal } from '@angular/core';
import { TngAvailRange, TngAvailabilityGrid, tngAvailCellsToRanges, tngAvailRangesToCells } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngAvailabilityGrid, DemoBlock],
  template: `
    <h1>Availability grid</h1>
    <p class="lead">
      A week of days by time where people paint the hours they are available. The value is a short list of ranges per
      weekday, easy to store and send, and the grid copes with touch, mouse, pen and keyboard.
    </p>

    <web-demo title="Paint with the pointer, 30 minute steps" [code]="basicCode" [ts]="basicTs">
      <tng-availability-grid [(value)]="hours" dayStart="07:00" dayEnd="21:00" />
      <pre class="json">{{ json() }}</pre>
    </web-demo>

    <web-demo title="15 minute steps, week starting on Sunday, 24 hour labels, locked hours" [code]="lockCode" [ts]="lockTs">
      <tng-availability-grid [(value)]="shifts" [step]="15" [weekStart]="0" [locked]="meetings" [hourFormat]="24" dayStart="08:00" dayEnd="18:00" />
    </web-demo>

    <web-demo title="Hourly cells without the toolbar" [code]="hourlyCode">
      <tng-availability-grid [(value)]="hourly" [step]="60" [showToolbar]="false" dayStart="06:00" dayEnd="22:00" />
    </web-demo>

    <web-demo title="Read only and disabled" [code]="readonlyCode">
      <tng-availability-grid [value]="hours()" [readonly]="true" dayStart="08:00" dayEnd="18:00" />
    </web-demo>

    <h2>Using the conversions on their own</h2>
    <p>The same pure functions the grid uses are exported, so a server-side or test can convert too.</p>
    <web-demo title="Cells and ranges" [code]="convCode" [ts]="convTs">
      <pre class="json">{{ conv() }}</pre>
    </web-demo>

    <h2>Painting and keyboard</h2>
    <ul>
      <li><strong>Mouse and pen:</strong> press on a cell and drag. The first cell decides: starting on an empty cell paints available, starting on a filled cell erases. The rectangle you cover is previewed and applied on release. Click toggles one cell. Shift+click applies the rectangle from the last clicked cell with that cell's state.</li>
      <li><strong>Touch:</strong> a quick swipe scrolls the page as usual. Press and hold for a moment on a cell, then drag to paint; a short tap toggles one cell. Nothing outside the grid is blocked.</li>
      <li><strong>Keyboard:</strong> Tab enters the grid (one tab stop), arrow keys move, Page Up and Page Down jump an hour, Home and End go to the first and last time. Space or Enter toggles the cell. Hold Shift with the arrows to select a rectangle, then Space applies it; Escape cancels.</li>
      <li>Click a day name to fill or empty that day's shown hours. The toolbar copies one day to others (weekdays, weekend, all) and clears everything. Locked cells are hatched, skipped by painting and read as locked.</li>
      <li>A range that does not line up with the step is rounded to the nearest step when it is shown; ranges outside <code>dayStart</code> and <code>dayEnd</code> are kept untouched.</li>
      <li>A live summary below the grid (for example "Mon–Fri 9 AM–5 PM") is announced to screen readers after every change. On a narrow screen the labels shrink and only whole hours are labelled.</li>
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
