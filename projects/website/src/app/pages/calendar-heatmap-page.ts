import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngCheckbox } from 'tesserang';
import { TngCalendarHeatmap, TngCalHeatDay, TngCalHeatItem } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './calendar-heatmap-page.en.json';

registerEn('calendar-heatmap', en);

@Component({
  imports: [TngCalendarHeatmap, TngCheckbox, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'calendar-heatmap.title' | t }}</h1>
    <p class="lead">{{ 'calendar-heatmap.lead' | t }}</p>

    <web-demo [title]="'calendar-heatmap.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-calendar-heatmap [data]="commits" [(selected)]="day" (dayClick)="clicked.set($event)" [label]="'calendar-heatmap.basic.label' | t" />
      <p class="muted">
        {{ 'calendar-heatmap.basic.selected' | t: { value: day() ? dayText(day()!) : ('calendar-heatmap.none' | t) } }}
        @if (clicked(); as c) { {{ 'calendar-heatmap.basic.lastClick' | t: { key: c.key, value: c.value === null ? ('calendar-heatmap.basic.noData' | t) : ('calendar-heatmap.basic.commits' | t: { count: c.value }), level: c.level } }} }
        {{ 'calendar-heatmap.basic.narrow' | t }}
      </p>
    </web-demo>

    <web-demo [title]="'calendar-heatmap.levels.title' | t" [code]="levelsCode" [ts]="levelsTs">
      <tng-calendar-heatmap [data]="commits" [weekStart]="1" locale="de-DE" [scale]="[1, 5, 10, 20]" [format]="euro" label="Commits pro Tag" [texts]="de" />
    </web-demo>

    <web-demo [title]="'calendar-heatmap.years.title' | t" [code]="yearsCode" [ts]="yearsTs">
      <tng-calendar-heatmap [data]="long" [showYearSelect]="true" [(year)]="year" [label]="'calendar-heatmap.years.label' | t" />
      <p class="muted">{{ 'calendar-heatmap.years.showing' | t: { value: year() ?? ('calendar-heatmap.years.last12' | t) } }}</p>
      <tng-calendar-heatmap [data]="long" start="2023-01-01" end="2025-12-31" [cellSize]="9" [gap]="2" [showLegend]="false" [label]="'calendar-heatmap.years.labelThree' | t" />
    </web-demo>

    <web-demo [title]="'calendar-heatmap.missing.title' | t" [code]="missingCode" [ts]="missingTs">
      <tng-checkbox [(ngModel)]="asZero">{{ 'calendar-heatmap.missing.asZero' | t }}</tng-checkbox>
      <tng-calendar-heatmap [data]="sparse" start="2026-09-01" end="2026-12-12" [missingAsZero]="asZero" [cellSize]="16" [gap]="4" weekdayLabels="all" [label]="'calendar-heatmap.missing.label' | t" />
      <p class="muted">{{ 'calendar-heatmap.missing.note' | t }}</p>
    </web-demo>

    <web-demo [title]="'calendar-heatmap.colors.title' | t" [code]="colorsCode" [ts]="colorsTs">
      <tng-calendar-heatmap [data]="commits" [colors]="greens" [tooltip]="tip" [label]="'calendar-heatmap.colors.label' | t" />
    </web-demo>

    <h2>{{ 'calendar-heatmap.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'calendar-heatmap.a11y.keys' | t }}</li>
      <li [tHtml]="'calendar-heatmap.a11y.spoken'"></li>
      <li>{{ 'calendar-heatmap.a11y.levels' | t }}</li>
      <li [tHtml]="'calendar-heatmap.a11y.weekdays'"></li>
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
