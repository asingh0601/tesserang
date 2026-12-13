import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngCheckbox } from 'tesserang';
import { TngCalendarHeatmap, TngCalHeatDay, TngCalHeatItem } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngCalendarHeatmap, TngCheckbox, FormsModule, DemoBlock],
  template: `
    <h1>Calendar heatmap</h1>
    <p class="lead">
      A year, or any range of up to ten years, of daily values as week columns and weekday rows, like a contribution graph. Pick the
      colour levels by quantiles or thresholds, tell days without data from days with zero, choose the first weekday and the locale, and
      select a day with the mouse or the keyboard.
    </p>

    <web-demo title="The last 12 months" [code]="basicCode" [ts]="basicTs">
      <tng-calendar-heatmap [data]="commits" [(selected)]="day" (dayClick)="clicked.set($event)" label="Commits per day" />
      <p class="muted">
        Selected: {{ day() ? dayText(day()!) : 'none' }}.
        @if (clicked(); as c) { Last click: {{ c.key }}, {{ c.value === null ? 'no data' : c.value + ' commits' }}, level {{ c.level }}. }
        The calendar starts scrolled to the newest day on a narrow screen.
      </p>
    </web-demo>

    <web-demo title="Monday first, German names and your own colour levels" [code]="levelsCode" [ts]="levelsTs">
      <tng-calendar-heatmap [data]="commits" [weekStart]="1" locale="de-DE" [scale]="[1, 5, 10, 20]" [format]="euro" label="Commits pro Tag" [texts]="de" />
    </web-demo>

    <web-demo title="Several years with a year selector" [code]="yearsCode" [ts]="yearsTs">
      <tng-calendar-heatmap [data]="long" [showYearSelect]="true" [(year)]="year" label="Visits per day" />
      <p class="muted">Showing: {{ year() ?? 'the last 12 months' }}. The colour levels are computed from all years, so years compare fairly.</p>
      <tng-calendar-heatmap [data]="long" start="2023-01-01" end="2025-12-31" [cellSize]="9" [gap]="2" [showLegend]="false" label="Visits per day, three years" />
    </web-demo>

    <web-demo title="Days without data and days with zero" [code]="missingCode" [ts]="missingTs">
      <tng-checkbox [(ngModel)]="asZero">Draw days without data like zero</tng-checkbox>
      <tng-calendar-heatmap [data]="sparse" start="2026-09-01" end="2026-12-12" [missingAsZero]="asZero" [cellSize]="16" [gap]="4" weekdayLabels="all" label="Check-ins" />
      <p class="muted">An empty dotted square is a day with no data. A filled pale square is a day with the value 0.</p>
    </web-demo>

    <web-demo title="Custom colours and tooltip" [code]="colorsCode" [ts]="colorsTs">
      <tng-calendar-heatmap [data]="commits" [colors]="greens" [tooltip]="tip" label="Commits per day, green scale" />
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The calendar is a grid with one tab stop (the newest day, or the day you last used). Left and Right move a week, Up and Down a day, Page Up and Page Down a month, Home and End to the first and last day of the week, Ctrl with Home or End to the first or last day of the range. Enter or Space selects a day, Escape clears the selection.</li>
      <li>Every day has a full spoken date and value (<em>Sunday, March 10, 2024: 12</em>, or <em>no data</em>), and a table of monthly totals with the busiest day is available to screen readers. Selecting a day is announced.</li>
      <li>The levels differ in lightness as well as in colour, and in dark mode higher levels get lighter, so they stay readable without colour vision. A day without data is an empty dotted outline, not another shade. The legend swatches carry the value ranges as a tooltip.</li>
      <li>The weekday names stay in place while the weeks scroll sideways, and the scroll starts at the newest day. Colours come from <code>--tng-*</code> tokens, so dark mode follows the theme. Every text is replaceable through the <code>texts</code> input.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.6rem 0 0; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class CalendarHeatmapPage {
  protected readonly day = signal<Date | null>(null);
  protected readonly clicked = signal<TngCalHeatDay | null>(null);
  protected readonly year = signal<number | null>(null);
  protected asZero = false;

  protected readonly commits = this.make('2026-12-12', 365, 11, 0.12);
  protected readonly long = this.make('2025-12-20', 1100, 7, 0.2);
  protected readonly sparse = this.make('2026-12-12', 100, 5, 0.45);

  protected readonly greens = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];
  protected readonly euro = (v: number): string => v.toLocaleString('de-DE');
  protected readonly de = { less: 'Weniger', more: 'Mehr', noData: 'keine Daten', year: 'Jahr', lastYear: 'Letzte 12 Monate' };
  protected readonly tip = (d: TngCalHeatDay): string => (d.value === null ? `${d.key}: nothing logged` : `${d.key}: ${d.value} ${d.value === 1 ? 'commit' : 'commits'}`);

  protected dayText(d: Date): string {
    return d.toLocaleDateString('en-US', { dateStyle: 'medium' });
  }

  /** Repeatable sample data: busy weekdays, quiet weekends, bursts, and some days that are missing. */
  private make(end: string, days: number, seed: number, missing: number): TngCalHeatItem[] {
    let s = seed * 7919;
    const rnd = (): number => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
    const [y, m, d] = end.split('-').map(Number);
    const out: TngCalHeatItem[] = [];
    for (let i = 0; i < days; i++) {
      const date = new Date(y, m - 1, d - i);
      if (rnd() < missing) continue;
      const weekend = date.getDay() === 0 || date.getDay() === 6;
      const burst = Math.sin(i / 17) > 0.6 ? 3 : 1;
      const value = Math.floor(rnd() * (weekend ? 3 : 9) * burst);
      out.push({ date, value });
    }
    return out;
  }

  protected readonly basicCode = `<tng-calendar-heatmap [data]="commits" [(selected)]="day"
  (dayClick)="clicked.set($event)" label="Commits per day" />`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngCalendarHeatmap, TngCalHeatDay, TngCalHeatItem } from 'tesserang/viz';

@Component({
  imports: [TngCalendarHeatmap],
  template: \`<!-- the HTML tab -->\`,
})
export class Activity {
  day = signal<Date | null>(null);
  clicked = signal<TngCalHeatDay | null>(null);

  // One item per day (several on one day are added up). The calendar ends on the newest day.
  commits: TngCalHeatItem[] = [
    { date: '2026-12-10', value: 4 },
    { date: '2026-12-11', value: 0 },   // a day with zero
    { date: '2026-12-12', value: 7 },   // days not listed have no data
  ];
}`;

  protected readonly levelsCode = `<tng-calendar-heatmap [data]="commits" [weekStart]="1" locale="de-DE"
  [scale]="[1, 5, 10, 20]" [format]="euro" label="Commits pro Tag"
  [texts]="{ less: 'Weniger', more: 'Mehr', noData: 'keine Daten' }" />`;
  protected readonly levelsTs = `// scale: 'quantile' (default), 'linear', or the lower bounds of level 2 and up.
// [1, 5, 10, 20] gives the levels 0, 1-4, 5-9, 10-19 and 20+.
euro = (v: number) => v.toLocaleString('de-DE');`;

  protected readonly yearsCode = `<tng-calendar-heatmap [data]="long" [showYearSelect]="true" [(year)]="year" />

<!-- or any range, up to ten years; smaller cells keep it compact -->
<tng-calendar-heatmap [data]="long" start="2023-01-01" end="2025-12-31" [cellSize]="9" [gap]="2" />`;
  protected readonly yearsTs = `// year selects a whole calendar year; null shows the last 12 months (or start to end).
year = signal<number | null>(null);`;

  protected readonly missingCode = `<tng-calendar-heatmap [data]="sparse" start="2026-09-01" end="2026-12-12"
  [missingAsZero]="asZero" [cellSize]="16" [gap]="4" weekdayLabels="all" />`;
  protected readonly missingTs = `// A day listed with value 0 is a zero day (filled, level 0).
// A day that is not listed has no data (an empty dotted outline) unless missingAsZero is true.`;

  protected readonly colorsCode = `<tng-calendar-heatmap [data]="commits" [colors]="greens" [tooltip]="tip" />`;
  protected readonly colorsTs = `// colors lists level 0 and up; their number decides the number of levels.
greens = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];
tip = (d: TngCalHeatDay) => d.value === null ? d.key + ': nothing logged' : d.key + ': ' + d.value + ' commits';`;
}
