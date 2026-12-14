import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { TngI18n, tngText } from 'tesserang';
import { tngDateKey, tngTextWidth, tngVizFormat } from '../viz/viz-utils';
import {
  tngCalHeatAggregate,
  tngCalHeatColor,
  tngCalHeatFormat,
  tngCalHeatGrid,
  TngCalHeatItem,
  tngCalHeatLabels,
  tngCalHeatLevel,
  tngCalHeatNavigate,
  tngCalHeatRange,
  tngCalHeatRanges,
  TngCalHeatScale,
  tngCalHeatSummary,
  tngCalHeatThresholds,
  tngCalHeatWeekday,
  TngCalHeatWeekStart,
} from './calendar-heatmap-logic';

/** What a click, Enter or the tooltip function receives for one day. */
export interface TngCalHeatDay {
  /** `YYYY-MM-DD` of the day. */
  key: string;
  /** The day at local midnight. */
  date: Date;
  /** Value of the day, or null when the day has no data. */
  value: number | null;
  /** Colour level: 0 for zero or less, 1 and up for more. -1 when there is no data. */
  level: number;
}

/** All texts of the calendar heatmap; `{name}` is replaced by a value. */
export interface TngCalHeatTexts {
  /** Default accessible name. */
  label: string;
  /** Spoken range; `{start}`, `{end}` and `{days}`. */
  summary: string;
  /** Spoken keyboard help. */
  help: string;
  /** Text for a day without data. */
  noData: string;
  /** Left end of the legend. */
  less: string;
  /** Right end of the legend. */
  more: string;
  /** Name of the year selector. */
  year: string;
  /** Option of the year selector for the last 12 months. */
  lastYear: string;
  /** Text when there are no days. */
  empty: string;
  /** Spoken when a day is selected; `{date}` and `{value}`. */
  selectedAnnounce: string;
  /** Caption of the table of months. */
  tableCaption: string;
  /** Column title: month. */
  colMonth: string;
  /** Column title: total. */
  colTotal: string;
  /** Column title: days with data. */
  colDays: string;
  /** Column title: busiest day. */
  colPeak: string;
  /** Spoken list of the colour levels; `{ranges}`. */
  levels: string;
}

/** English defaults of {@link TngCalHeatTexts}. */
export const TNG_CAL_HEAT_TEXTS: Readonly<TngCalHeatTexts> = {
  label: 'Calendar heatmap',
  summary: 'Daily values from {start} to {end}, {days} days.',
  help: 'Arrow keys move by day and week, Page Up and Page Down by month, Home and End to the start and end of the week, Control with Home or End to the first or last day. Enter selects a day.',
  noData: 'no data',
  less: 'Less',
  more: 'More',
  year: 'Year',
  lastYear: 'Last 12 months',
  empty: 'There are no days to show.',
  selectedAnnounce: 'Selected {date}: {value}',
  tableCaption: 'Totals per month',
  colMonth: 'Month',
  colTotal: 'Total',
  colDays: 'Days with data',
  colPeak: 'Busiest day',
  levels: 'Colour levels from less to more: {ranges}.',
};

interface Cell {
  key: string;
  date: Date;
  col: number;
  row: number;
  x: number;
  y: number;
  v: number | null;
  level: number;
  fill: string | null;
  aria: string;
  tip: string;
  selected: boolean;
}

interface Axis {
  x: number;
  y: number;
  t: string;
}

/**
 * A calendar of daily values in the style of a contribution graph: one column per week, one row per weekday, with month and weekday
 * labels, a legend, a tooltip and a hidden table of monthly totals. Show the last 12 months, a custom range of several years, or one
 * calendar year with a year selector. Colours are chosen by quantiles, evenly, or by your own thresholds and differ in lightness, so
 * they stay readable without colour vision. Days without data are drawn differently from days with a value of zero.
 *
 * @example
 * ```html
 * <tng-calendar-heatmap [data]="commits" [(selected)]="day" [weekStart]="1" (dayClick)="open($event)" />
 * ```
 */
@Component({
  selector: 'tng-calendar-heatmap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './calendar-heatmap.scss',
  host: { class: 'tng-calheat', '(pointerleave)': 'tip.set(null)' },
  template: `
    @if (!grid().cells.length) {
      <p class="tng-calheat__empty">{{ t().empty }}</p>
    } @else {
      @if (showYearSelect()) {
        <div class="tng-calheat__bar">
          <label class="tng-calheat__yearlabel" [attr.for]="uid + '-year'">{{ t().year }}</label>
          <select class="tng-calheat__year" [id]="uid + '-year'" (change)="onYear($any($event.target).value)">
            <option value="" [selected]="year() === null">{{ t().lastYear }}</option>
            @for (y of yearList(); track y) {
              <option [value]="y" [selected]="y === year()">{{ y }}</option>
            }
          </select>
        </div>
      }
      <div class="tng-calheat__body">
        <svg class="tng-calheat__days" aria-hidden="true" [attr.width]="geo().labelW" [attr.height]="geo().h">
          @for (a of weekdayAxis(); track $index) {
            <text class="tng-calheat__axis" text-anchor="end" [attr.x]="geo().labelW - 6" [attr.y]="a.y">{{ a.t }}</text>
          }
        </svg>
        <div class="tng-calheat__scroll" #scroller (scroll)="tip.set(null)">
          <svg
            class="tng-calheat__svg"
            role="grid"
            [attr.aria-label]="label() || t().label"
            [attr.aria-describedby]="uid + '-help'"
            [attr.aria-rowcount]="7"
            [attr.aria-colcount]="grid().weeks"
            [attr.width]="geo().w"
            [attr.height]="geo().h"
            (keydown)="onKey($event)"
          >
            @for (a of monthAxis(); track $index) {
              <text class="tng-calheat__axis" aria-hidden="true" [attr.x]="a.x" [attr.y]="a.y">{{ a.t }}</text>
            }
            @for (row of rows(); track row.r) {
              <g role="row" [attr.aria-rowindex]="row.r + 1">
                @for (c of row.cells; track c.key) {
                  <g
                    role="gridcell"
                    class="tng-calheat__cell"
                    [attr.data-k]="c.key"
                    [attr.aria-colindex]="c.col + 1"
                    [attr.aria-selected]="c.selected"
                    [attr.tabindex]="c.key === tabKey() ? 0 : -1"
                    [attr.aria-label]="c.aria"
                    (click)="activate(c)"
                    (focus)="onFocus($event, c)"
                    (blur)="tip.set(null)"
                    (pointerenter)="showTip($event, c)"
                  >
                    <rect class="tng-calheat__ring" [attr.x]="c.x - 2" [attr.y]="c.y - 2" [attr.width]="cell() + 4" [attr.height]="cell() + 4" rx="4" />
                    <rect
                      class="tng-calheat__rect"
                      [class.is-missing]="c.fill === null"
                      [class.is-selected]="c.selected"
                      [attr.x]="c.x"
                      [attr.y]="c.y"
                      [attr.width]="cell()"
                      [attr.height]="cell()"
                      rx="2.5"
                      [style.fill]="c.fill"
                    />
                  </g>
                }
              </g>
            }
          </svg>
        </div>
      </div>
      @if (showLegend()) {
        <div class="tng-calheat__legend" aria-hidden="true">
          <span>{{ t().less }}</span>
          @for (l of levelList(); track l) {
            <span class="tng-calheat__swatch" [style.background]="colorOf(l)" [title]="rangeTexts()[l]"></span>
          }
          <span>{{ t().more }}</span>
        </div>
      }
      @if (tip(); as p) {
        <div class="tng-calheat__tip" aria-hidden="true" [style.left.px]="p.left" [style.top.px]="p.top">{{ p.text }}</div>
      }
      <p class="tng-calheat__sr" [id]="uid + '-help'">{{ summary() }} {{ t().help }} {{ levelsText() }}</p>
      <div class="tng-calheat__sr" role="status" aria-live="polite">{{ live() }}</div>
      <table class="tng-calheat__sr">
        <caption>{{ t().tableCaption }}</caption>
        <thead>
          <tr>
            <th scope="col">{{ t().colMonth }}</th>
            <th scope="col">{{ t().colTotal }}</th>
            <th scope="col">{{ t().colDays }}</th>
            <th scope="col">{{ t().colPeak }}</th>
          </tr>
        </thead>
        <tbody>
          @for (m of monthRows(); track m.name) {
            <tr>
              <th scope="row">{{ m.name }}</th>
              <td>{{ m.total }}</td>
              <td>{{ m.withData }}</td>
              <td>{{ m.peak }}</td>
            </tr>
          }
        </tbody>
      </table>
    }
  `,
})
export class TngCalendarHeatmap {
  private static nextId = 0;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly uid = `tng-calheat-${TngCalendarHeatmap.nextId++}`;

  /** The daily values as `{ date, value }`. Several items on one day are combined with `aggregate`. */
  readonly data = input<TngCalHeatItem[]>([]);
  /** First day to draw; defaults to a year before `end`. Ignored when `year` is set. */
  readonly start = input<string | Date | number | null>(null);
  /** Last day to draw; defaults to the newest day with data, or today. Ignored when `year` is set. */
  readonly end = input<string | Date | number | null>(null);
  /** Draws this whole calendar year (also set by the year selector); null draws `start` to `end`. */
  readonly year = model<number | null>(null);
  /** Years offered by the year selector; defaults to every year that has data. */
  readonly years = input<number[] | null>(null);
  /** Shows a selector for the year above the calendar. */
  readonly showYearSelect = input(false);
  /** First day of the week: 0 Sunday, 1 Monday ... 6 Saturday. */
  readonly weekStart = input<TngCalHeatWeekStart>(0);
  /** Locale for month names, weekday names and dates. */
  readonly locale = input('en-US');
  /** How the colour levels are chosen: `quantile`, `linear`, or a list of the lower bounds of level 2 and up. */
  readonly scale = input<TngCalHeatScale>('quantile');
  /** Number of colour levels above zero when the scale is `quantile` or `linear`. */
  readonly levels = input(4, { transform: numberAttribute });
  /** Your own colours for level 0 and up; the number of colours decides the number of levels. */
  readonly colors = input<string[] | null>(null);
  /** How several values on one day are combined. */
  readonly aggregate = input<'sum' | 'max' | 'last'>('sum');
  /** Draws days without data like days with a value of zero. */
  readonly missingAsZero = input(false);
  /** Width and height of a day in pixels. */
  readonly cellSize = input(12, { transform: numberAttribute });
  /** Space between days in pixels. */
  readonly gap = input(3, { transform: numberAttribute });
  /** Which weekday names are written at the left. */
  readonly weekdayLabels = input<'alternate' | 'all' | 'none'>('alternate');
  /** Shows the legend of colour levels. */
  readonly showLegend = input(true);
  /** Formats a value in the tooltip, the legend and the table. */
  readonly format = input<(value: number) => string>(tngVizFormat);
  /** Builds the tooltip text of a day; the default is the date and the formatted value. */
  readonly tooltip = input<((day: TngCalHeatDay) => string) | null>(null);
  /** Accessible name of the calendar. */
  readonly label = input('');
  /** Overrides any of the texts, for translation. */
  readonly texts = input<Partial<TngCalHeatTexts>>({});
  /** The selected day. */
  readonly selected = model<Date | null>(null);

  /** Fires when a day is clicked or chosen with Enter or Space. */
  readonly dayClick = output<TngCalHeatDay>();

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngCalHeatTexts>(() => {
    const mine = this.texts();
    const out = { ...TNG_CAL_HEAT_TEXTS };
    for (const k of Object.keys(TNG_CAL_HEAT_TEXTS) as (keyof TngCalHeatTexts)[]) {
      out[k] = tngText(this.i18n, `tng.calendarHeatmap.texts.${k}`, mine[k], TNG_CAL_HEAT_TEXTS[k]);
    }
    return out;
  });
  protected readonly tip = signal<{ left: number; top: number; text: string } | null>(null);
  protected readonly live = signal('');
  private readonly activeKey = signal<string | null>(null);

  private readonly agg = computed(() => tngCalHeatAggregate((Array.isArray(this.data()) ? this.data() : []).filter((d) => !!d), this.aggregate()));
  private readonly range = computed(() => tngCalHeatRange({ start: this.start(), end: this.end(), year: this.year(), latest: this.agg().latest, today: new Date() }));
  /** The days that are drawn. */
  protected readonly grid = computed(() => tngCalHeatGrid(this.range().start, this.range().end, this.weekStart()));

  private readonly thresholds = computed(() => {
    const c = this.colors();
    const wanted = c && c.length > 1 ? c.length - 1 : this.levels();
    return tngCalHeatThresholds(this.agg().values.values(), this.scale(), wanted);
  });
  private readonly levelCount = computed(() => this.thresholds().length + 1);
  /** Levels 0 to N for the legend. */
  protected readonly levelList = computed(() => Array.from({ length: this.levelCount() + 1 }, (_, i) => i));
  protected readonly rangeTexts = computed(() => {
    let lo = Infinity;
    for (const v of this.agg().values.values()) if (v > 0 && v < lo) lo = v;
    return tngCalHeatRanges(this.thresholds(), Number.isFinite(lo) ? lo : 1, this.format());
  });
  protected readonly levelsText = computed(() => tngCalHeatFormat(this.t().levels, { ranges: this.rangeTexts().join(', ') }));

  protected colorOf(level: number): string {
    const c = this.colors();
    if (c && c.length) return c[Math.min(level, c.length - 1)];
    return tngCalHeatColor(level, this.levelCount());
  }

  private readonly fmts = computed(() => {
    let loc = this.locale();
    // a malformed locale tag would throw inside the computed; fall back to the browser default
    try {
      new Intl.DateTimeFormat(loc);
    } catch {
      loc = 'en-US';
    }
    return {
      long: new Intl.DateTimeFormat(loc, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      short: new Intl.DateTimeFormat(loc, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }),
      month: new Intl.DateTimeFormat(loc, { month: 'short' }),
      monthYear: new Intl.DateTimeFormat(loc, { month: 'short', year: 'numeric' }),
      monthLong: new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' }),
      weekday: new Intl.DateTimeFormat(loc, { weekday: 'short' }),
    };
  });

  /** Position of every day and what to say about it. */
  protected readonly geo = computed(() => {
    const names = Array.from({ length: 7 }, (_, r) => this.fmts().weekday.format(new Date(2024, 0, 7 + tngCalHeatWeekday(r, this.weekStart()))));
    const labelW = this.weekdayLabels() === 'none' ? 0 : Math.ceil(Math.max(...names.map((n) => tngTextWidth(n, 11)))) + 10;
    const pitch = this.cell() + this.gap();
    const top = 18;
    return { labelW, pitch, top, names, w: Math.max(1, this.grid().weeks * pitch - this.gap() + 2), h: top + 7 * pitch - this.gap() + 2 };
  });
  protected readonly cell = computed(() => Math.max(6, Math.min(40, this.cellSize())));

  private readonly cells = computed<Cell[]>(() => {
    const g = this.grid();
    const { pitch, top } = this.geo();
    const f = this.fmts();
    const fmt = this.format();
    const th = this.thresholds();
    const none = this.t().noData;
    const values = this.agg().values;
    const asZero = this.missingAsZero();
    const selKey = this.selected() ? tngDateKey(this.selected()!) : null;
    const tipFn = this.tooltip();
    return g.cells.map((c) => {
      const raw = values.get(c.key);
      const v = raw === undefined ? (asZero ? 0 : null) : raw;
      const level = v === null ? -1 : tngCalHeatLevel(v, th);
      const day: TngCalHeatDay = { key: c.key, date: c.date, value: v, level };
      const text = `${f.short.format(c.date)}: ${v === null ? none : fmt(v)}`;
      return {
        key: c.key,
        date: c.date,
        col: c.col,
        row: c.row,
        x: 1 + c.col * pitch,
        y: top + c.row * pitch,
        v,
        level,
        fill: v === null ? null : this.colorOf(level),
        aria: `${f.long.format(c.date)}: ${v === null ? none : fmt(v)}`,
        tip: tipFn ? tipFn(day) : text,
        selected: c.key === selKey,
      };
    });
  });

  protected readonly rows = computed(() => {
    const by: Cell[][] = Array.from({ length: 7 }, () => []);
    for (const c of this.cells()) by[c.row].push(c);
    return by.map((cells, r) => ({ r, cells })).filter((r) => r.cells.length);
  });

  protected readonly monthAxis = computed<Axis[]>(() => {
    const g = this.grid();
    const { pitch } = this.geo();
    const f = this.fmts();
    const multi = g.cells.length > 366;
    const text = (m: { month: number; year: number }, i: number): string => (multi && (m.month === 0 || i === 0) ? f.monthYear : f.month).format(new Date(m.year, m.month, 1));
    const texts = g.months.map(text);
    const keep = tngCalHeatLabels(
      g.months,
      texts.map((t) => tngTextWidth(t, 11)),
      pitch,
    );
    return keep.map((m) => ({ x: 1 + m.col * pitch, y: 11, t: texts[g.months.indexOf(m)] }));
  });

  protected readonly weekdayAxis = computed<Axis[]>(() => {
    const mode = this.weekdayLabels();
    if (mode === 'none') return [];
    const { pitch, top, names } = this.geo();
    const rows = mode === 'all' ? [0, 1, 2, 3, 4, 5, 6] : [1, 3, 5];
    return rows.map((r) => ({ x: 0, y: top + r * pitch + this.cell() - 2, t: names[r] }));
  });

  protected readonly yearList = computed(() => {
    const given = this.years();
    if (given?.length) return [...given].sort((a, b) => b - a);
    const a = this.agg();
    const to = (a.latest ?? new Date()).getFullYear();
    const from = (a.earliest ?? new Date()).getFullYear();
    return Array.from({ length: to - from + 1 }, (_, i) => to - i);
  });

  protected readonly summary = computed(() => {
    const g = this.grid();
    return tngCalHeatFormat(this.t().summary, { start: this.fmts().long.format(g.start), end: this.fmts().long.format(g.end), days: g.cells.length });
  });

  protected readonly monthRows = computed(() => {
    const f = this.fmts();
    const fmt = this.format();
    return tngCalHeatSummary(this.grid().cells, this.agg().values).map((m) => ({
      name: f.monthLong.format(new Date(m.year, m.month, 1)),
      total: fmt(m.total),
      withData: m.withData,
      peak: m.peakKey ? `${f.short.format(new Date(+m.peakKey.slice(0, 4), +m.peakKey.slice(5, 7) - 1, +m.peakKey.slice(8, 10)))}: ${fmt(m.peakValue!)}` : '',
    }));
  });

  /** The day that is in the tab order: the active one, else the selected one, else the last day. */
  protected readonly tabKey = computed(() => {
    const cs = this.cells();
    const has = (k: string | null): k is string => !!k && cs.some((c) => c.key === k);
    const a = this.activeKey();
    if (has(a)) return a;
    const s = this.selected() ? tngDateKey(this.selected()!) : null;
    if (has(s)) return s;
    return cs.length ? cs[cs.length - 1].key : null;
  });

  constructor() {
    // start the sideways scroll at the newest day (or, for a chosen year, at its newest day with data)
    effect(() => {
      const g = this.grid();
      this.cellSize();
      this.gap();
      this.year();
      const values = this.agg().values;
      const el = this.scroller();
      untracked(() => {
        if (!this.browser || !el || !g.cells.length) return;
        afterNextRender(
          () => {
            const sc = el.nativeElement;
            const { pitch } = this.geo();
            let target = g.cells[g.cells.length - 1];
            if (this.year() !== null) {
              const withData = [...g.cells].reverse().find((c) => values.has(c.key));
              target = withData ?? g.cells[0];
              if (!withData) {
                sc.scrollLeft = 0;
                return;
              }
            }
            sc.scrollLeft = Math.max(0, 1 + target.col * pitch + pitch * 2 - sc.clientWidth);
          },
          { injector: this.injector },
        );
      });
    });
    inject(DestroyRef).onDestroy(() => this.tip.set(null));
  }

  protected onYear(value: string): void {
    this.year.set(value === '' ? null : Number(value));
    this.tip.set(null);
  }

  private day(c: Cell): TngCalHeatDay {
    return { key: c.key, date: c.date, value: c.v, level: c.level };
  }

  protected activate(c: Cell): void {
    this.activeKey.set(c.key);
    this.selected.set(c.date);
    this.live.set(tngCalHeatFormat(this.t().selectedAnnounce, { date: this.fmts().long.format(c.date), value: c.v === null ? this.t().noData : this.format()(c.v) }));
    this.dayClick.emit(this.day(c));
  }

  protected onFocus(e: Event, c: Cell): void {
    this.activeKey.set(c.key);
    this.showTip(e, c);
  }

  protected showTip(e: Event, c: Cell): void {
    const el = e.currentTarget as Element | null;
    const host = this.host.nativeElement.getBoundingClientRect();
    const r = el?.getBoundingClientRect();
    if (!r) return;
    const w = host.width || 300;
    const half = Math.min(c.tip.length * 3.6 + 10, w / 2);
    const x = r.left + r.width / 2 - host.left;
    this.tip.set({ left: Math.max(half, Math.min(w - half, x)), top: r.top - host.top - 6, text: c.tip });
  }

  protected onKey(e: KeyboardEvent): void {
    const key = (e.target as Element).closest?.('[data-k]')?.getAttribute('data-k');
    const list = this.cells();
    const cur = list.find((c) => c.key === key);
    if (!cur) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.activate(cur);
      return;
    }
    if (e.key === 'Escape') {
      this.tip.set(null);
      if (this.selected()) this.selected.set(null);
      return;
    }
    if (e.altKey) return;
    const g = this.grid();
    const to = tngCalHeatNavigate(cur.date, e.key, e.ctrlKey || e.metaKey, g.start, g.end, this.weekStart());
    if (!to) return;
    e.preventDefault();
    const k = tngDateKey(to);
    if (k === cur.key) return;
    this.activeKey.set(k);
    queueMicrotask(() => {
      const el = this.host.nativeElement.querySelector<SVGGElement>(`[data-k="${k}"]`);
      el?.focus();
      el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    });
  }
}
