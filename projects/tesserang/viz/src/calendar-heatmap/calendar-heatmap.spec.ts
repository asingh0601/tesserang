import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngCalendarHeatmap, TngCalHeatDay } from './calendar-heatmap';
import {
  tngCalHeatAddDays,
  tngCalHeatAggregate,
  tngCalHeatColor,
  tngCalHeatDayDiff,
  tngCalHeatDaysInMonth,
  tngCalHeatFormat,
  tngCalHeatGrid,
  TngCalHeatItem,
  tngCalHeatIsLeap,
  tngCalHeatLabels,
  tngCalHeatLevel,
  tngCalHeatNavigate,
  tngCalHeatRange,
  tngCalHeatRanges,
  tngCalHeatSummary,
  tngCalHeatThresholds,
  tngCalHeatWeekday,
  tngCalHeatYearBack,
  TNG_CAL_HEAT_MAX_DAYS,
} from './calendar-heatmap-logic';

const d = (y: number, m: number, day: number): Date => new Date(y, m - 1, day);
const keyOf = (x: Date): string => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;

describe('date helpers', () => {
  it('adds days across month, year and daylight saving boundaries', () => {
    expect(keyOf(tngCalHeatAddDays(d(2024, 2, 28), 1))).toBe('2024-02-29');
    expect(keyOf(tngCalHeatAddDays(d(2023, 2, 28), 1))).toBe('2023-03-01');
    expect(keyOf(tngCalHeatAddDays(d(2024, 12, 31), 1))).toBe('2025-01-01');
    expect(keyOf(tngCalHeatAddDays(d(2024, 1, 1), -1))).toBe('2023-12-31');
    // a walk of 400 days one by one never skips or repeats a day, whatever the time zone does at the clock changes
    let x = d(2024, 1, 1);
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      seen.add(keyOf(x));
      x = tngCalHeatAddDays(x, 1);
    }
    expect(seen.size).toBe(400);
  });

  it('counts days between dates and knows leap years', () => {
    expect(tngCalHeatDayDiff(d(2024, 1, 1), d(2024, 12, 31))).toBe(365);
    expect(tngCalHeatDayDiff(d(2023, 1, 1), d(2023, 12, 31))).toBe(364);
    expect(tngCalHeatDayDiff(d(2024, 3, 1), d(2024, 2, 1))).toBe(-29);
    expect([1900, 2000, 2023, 2024, 2100].map(tngCalHeatIsLeap)).toEqual([false, true, false, true, false]);
    expect(tngCalHeatDaysInMonth(2024, 1)).toBe(29);
    expect(tngCalHeatDaysInMonth(2023, 1)).toBe(28);
    expect(tngCalHeatDaysInMonth(2023, 11)).toBe(31);
  });

  it('starts the last 12 months the day after the same date a year earlier, also around 29 February', () => {
    expect(keyOf(tngCalHeatYearBack(d(2025, 12, 12)))).toBe('2024-12-13');
    expect(keyOf(tngCalHeatYearBack(d(2024, 2, 29)))).toBe('2023-03-01');
    expect(tngCalHeatDayDiff(tngCalHeatYearBack(d(2025, 3, 1)), d(2025, 3, 1)) + 1).toBe(365);
    expect(tngCalHeatDayDiff(tngCalHeatYearBack(d(2024, 3, 1)), d(2024, 3, 1)) + 1).toBe(366);
  });

  it('chooses the range from year, start and end, the newest data day or today', () => {
    expect(tngCalHeatRange({ year: 2024 })).toEqual({ start: d(2024, 1, 1), end: d(2024, 12, 31) });
    expect(keyOf(tngCalHeatRange({ latest: d(2025, 5, 5) }).end)).toBe('2025-05-05');
    expect(keyOf(tngCalHeatRange({ latest: d(2025, 5, 5) }).start)).toBe('2024-05-06');
    expect(keyOf(tngCalHeatRange({ end: '2025-01-31', latest: d(2025, 5, 5) }).end)).toBe('2025-01-31');
    const swapped = tngCalHeatRange({ start: '2025-03-01', end: '2025-01-01' });
    expect(keyOf(swapped.start)).toBe('2025-01-01');
    expect(keyOf(swapped.end)).toBe('2025-03-01');
    expect(keyOf(tngCalHeatRange({ today: d(2026, 6, 1) }).end)).toBe('2026-06-01');
    expect(tngCalHeatRange({ year: NaN, latest: d(2025, 5, 5) }).end).toEqual(d(2025, 5, 5));
  });
});

describe('tngCalHeatGrid', () => {
  it('lays a leap year out in 53 week columns, Sunday first', () => {
    const g = tngCalHeatGrid(d(2024, 1, 1), d(2024, 12, 31), 0);
    expect(g.cells.length).toBe(366);
    expect(g.weeks).toBe(53);
    expect(g.cells[0]).toMatchObject({ key: '2024-01-01', col: 0, row: 1 }); // a Monday
    expect(g.cells.find((c) => c.key === '2024-01-06')).toMatchObject({ col: 0, row: 6 });
    expect(g.cells.find((c) => c.key === '2024-01-07')).toMatchObject({ col: 1, row: 0 });
    expect(g.cells.some((c) => c.key === '2024-02-29')).toBe(true);
    expect(g.months.length).toBe(12);
    expect(g.months[1]).toEqual({ month: 1, year: 2024, col: 4 });
    expect(g.truncated).toBe(false);
  });

  it('has no 29 February in a common year', () => {
    const g = tngCalHeatGrid(d(2023, 1, 1), d(2023, 12, 31), 0);
    expect(g.cells.length).toBe(365);
    expect(g.cells.some((c) => c.key === '2023-02-29')).toBe(false);
    expect(g.cells.find((c) => c.key === '2023-03-01')!.index).toBe(59);
  });

  it('starts weeks on Monday when asked and moves Sunday to the last row', () => {
    const g = tngCalHeatGrid(d(2024, 1, 1), d(2024, 1, 21), 1);
    expect(g.cells[0]).toMatchObject({ col: 0, row: 0 });
    expect(g.cells.find((c) => c.key === '2024-01-07')).toMatchObject({ col: 0, row: 6 });
    expect(g.cells.find((c) => c.key === '2024-01-08')).toMatchObject({ col: 1, row: 0 });
    expect(g.weeks).toBe(3);
    const sat = tngCalHeatGrid(d(2024, 1, 1), d(2024, 1, 14), 6);
    expect(sat.cells.find((c) => c.key === '2024-01-06')).toMatchObject({ col: 1, row: 0 }); // a Saturday opens the second column
    expect(sat.cells.find((c) => c.key === '2024-01-05')).toMatchObject({ col: 0, row: 6 });
  });

  it('puts exactly 52 columns around a 364 day range that starts on the week start', () => {
    const g = tngCalHeatGrid(d(2023, 1, 1), d(2023, 12, 30), 0);
    expect(g.cells.length).toBe(364);
    expect(g.weeks).toBe(52);
  });

  it('crosses a year boundary with one mark per month', () => {
    const g = tngCalHeatGrid(d(2024, 12, 29), d(2025, 1, 5), 0);
    expect(g.cells.map((c) => c.key)).toEqual(['2024-12-29', '2024-12-30', '2024-12-31', '2025-01-01', '2025-01-02', '2025-01-03', '2025-01-04', '2025-01-05']);
    expect(g.months).toEqual([
      { month: 11, year: 2024, col: 0 },
      { month: 0, year: 2025, col: 0 },
    ]);
    expect(g.cells[7]).toMatchObject({ col: 1, row: 0 });
  });

  it('handles a single day, reversed arguments and times of day', () => {
    const one = tngCalHeatGrid(new Date(2024, 4, 5, 23, 59), new Date(2024, 4, 5, 1, 0));
    expect(one.cells.length).toBe(1);
    expect(one.weeks).toBe(1);
    const rev = tngCalHeatGrid(d(2024, 3, 10), d(2024, 3, 1));
    expect(rev.cells[0].key).toBe('2024-03-01');
    expect(rev.cells.length).toBe(10);
  });

  it('draws several years and caps a longer range to its newest days', () => {
    const five = tngCalHeatGrid(d(2020, 1, 1), d(2024, 12, 31));
    expect(five.cells.length).toBe(1827);
    expect(five.months.length).toBe(60);
    expect(new Set(five.cells.map((c) => c.key)).size).toBe(1827);
    const huge = tngCalHeatGrid(d(1990, 1, 1), d(2024, 12, 31));
    expect(huge.cells.length).toBe(TNG_CAL_HEAT_MAX_DAYS);
    expect(huge.truncated).toBe(true);
    expect(huge.cells[huge.cells.length - 1].key).toBe('2024-12-31');
  });

  it('keeps month labels that fit and drops a short first month that would hide the second', () => {
    const g = tngCalHeatGrid(d(2024, 1, 29), d(2024, 6, 30), 0);
    expect(g.months[0].month).toBe(0);
    const kept = tngCalHeatLabels(g.months, g.months.map(() => 24), 15);
    expect(kept[0].month).toBe(1); // January has two columns, so February replaces it
    expect(kept.length).toBe(5);
    const all = tngCalHeatLabels(tngCalHeatGrid(d(2024, 1, 1), d(2024, 12, 31)).months, new Array(12).fill(24), 15);
    expect(all.length).toBe(12);
    expect(tngCalHeatLabels([], [], 15)).toEqual([]);
  });
});

describe('values and colour levels', () => {
  it('combines values per day and skips bad items', () => {
    const items = [
      { date: '2024-05-01', value: 2 },
      { date: new Date(2024, 4, 1, 18, 30), value: 3 },
      { date: '2024-05-02T23:59:00', value: 1 },
      { date: 'nonsense', value: 5 },
      { date: '2024-05-03', value: NaN },
      { date: '2024-05-04', value: '7' as unknown as number },
      null as unknown as TngCalHeatItem,
    ];
    const sum = tngCalHeatAggregate(items);
    expect([...sum.values.entries()]).toEqual([
      ['2024-05-01', 5],
      ['2024-05-02', 1],
    ]);
    expect(keyOf(sum.latest!)).toBe('2024-05-02');
    expect(keyOf(sum.earliest!)).toBe('2024-05-01');
    expect(tngCalHeatAggregate(items, 'max').values.get('2024-05-01')).toBe(3);
    expect(tngCalHeatAggregate(items, 'last').values.get('2024-05-01')).toBe(3);
    expect(tngCalHeatAggregate([], 'sum').latest).toBeNull();
    expect(tngCalHeatAggregate(undefined).values.size).toBe(0);
  });

  it('builds quantile bounds from the data and whole numbers for whole data', () => {
    const v = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(tngCalHeatThresholds(v, 'quantile', 4)).toEqual([26, 51, 76]);
    expect(tngCalHeatThresholds(v, 'linear', 4)).toEqual([26, 51, 76]);
    expect(tngCalHeatThresholds([0, 0, 0], 'quantile', 4)).toEqual([]);
    expect(tngCalHeatThresholds([], 'linear', 4)).toEqual([]);
    expect(tngCalHeatThresholds([5, 5, 5, 5], 'quantile', 4)).toEqual([]);
    expect(tngCalHeatThresholds(v, 'quantile', 1)).toEqual([]);
    expect(tngCalHeatThresholds([0.5, 1.5, 2.5], 'linear', 2)).toEqual([1.5]);
  });

  it('still separates a rare large value from many equal small ones', () => {
    const thr = tngCalHeatThresholds([1, 1, 1, 1, 1, 1, 1, 1, 50], 'quantile', 4);
    expect(thr).toEqual([50]);
    expect(tngCalHeatLevel(1, thr)).toBe(1);
    expect(tngCalHeatLevel(50, thr)).toBe(2);
  });

  it('uses your own bounds sorted and without duplicates', () => {
    expect(tngCalHeatThresholds([1, 2, 3], [10, 5, 5, NaN, 20])).toEqual([5, 10, 20]);
  });

  it('assigns level 0 to zero and negatives and counts the bounds a value reached', () => {
    const thr = [5, 10, 20];
    expect([-3, 0, 0.5, 1, 4.99, 5, 9, 10, 19, 20, 1000].map((x) => tngCalHeatLevel(x, thr))).toEqual([0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4]);
    expect(tngCalHeatLevel(NaN, thr)).toBe(0);
    expect(tngCalHeatLevel(3, [])).toBe(1);
  });

  it('gives levels colours that differ in strength and a neutral level 0', () => {
    expect(tngCalHeatColor(0, 4)).toContain('--tng-text');
    const pct = (l: number): number => Number(/primary\) (\d+)%/.exec(tngCalHeatColor(l, 4))![1]);
    expect([1, 2, 3, 4].map(pct)).toEqual([30, 53, 77, 100]);
    expect(pct(1)).toBeLessThan(pct(2));
    expect(/primary\) (\d+)%/.exec(tngCalHeatColor(1, 1))![1]).toBe('100');
  });

  it('writes the range of each level', () => {
    const f = (v: number): string => String(v);
    expect(tngCalHeatRanges([5, 10], 1, f)).toEqual(['0', '1 to 4', '5 to 9', '10+']);
    expect(tngCalHeatRanges([], 3, f)).toEqual(['0', '3+']);
    expect(tngCalHeatRanges([2], 1, f)).toEqual(['0', '1', '2+']);
    expect(tngCalHeatRanges([1.5], 0.5, f)[1]).toBe('0.5 to <1.5');
  });

  it('summarises months, telling a zero day from a missing day', () => {
    const g = tngCalHeatGrid(d(2024, 1, 30), d(2024, 3, 2));
    const values = new Map([
      ['2024-01-31', 0],
      ['2024-02-10', 4],
      ['2024-02-11', 9],
      ['2024-03-01', 2],
    ]);
    const s = tngCalHeatSummary(g.cells, values);
    expect(s.map((m) => [m.year, m.month, m.days, m.withData, m.total])).toEqual([
      [2024, 0, 2, 1, 0],
      [2024, 1, 29, 2, 13],
      [2024, 2, 2, 1, 2],
    ]);
    expect(s[1].peakKey).toBe('2024-02-11');
    expect(s[1].peakValue).toBe(9);
    expect(s[0].peakValue).toBe(0); // a zero day is data
    expect(tngCalHeatSummary([], values)).toEqual([]);
  });
});

describe('tngCalHeatNavigate', () => {
  const first = d(2024, 1, 1);
  const last = d(2024, 12, 31);
  const go = (from: Date, key: string, ctrl = false, ws: 0 | 1 = 0): string | null => {
    const r = tngCalHeatNavigate(from, key, ctrl, first, last, ws);
    return r && keyOf(r);
  };

  it('moves by day, week and month', () => {
    const x = d(2024, 3, 15);
    expect(go(x, 'ArrowDown')).toBe('2024-03-16');
    expect(go(x, 'ArrowUp')).toBe('2024-03-14');
    expect(go(x, 'ArrowRight')).toBe('2024-03-22');
    expect(go(x, 'ArrowLeft')).toBe('2024-03-08');
    expect(go(x, 'PageDown')).toBe('2024-04-15');
    expect(go(x, 'PageUp')).toBe('2024-02-15');
  });

  it('crosses month and year ends and clamps the day of the month', () => {
    expect(go(d(2024, 1, 31), 'PageDown')).toBe('2024-02-29');
    expect(go(d(2024, 3, 31), 'PageUp')).toBe('2024-02-29');
    expect(tngCalHeatNavigate(d(2023, 1, 31), 'PageDown', false, d(2023, 1, 1), d(2023, 12, 31))!.getDate()).toBe(28);
    expect(go(d(2024, 2, 29), 'ArrowDown')).toBe('2024-03-01');
    expect(go(d(2024, 12, 30), 'ArrowDown')).toBe('2024-12-31');
  });

  it('stays inside the range', () => {
    expect(go(first, 'ArrowUp')).toBe('2024-01-01');
    expect(go(d(2024, 1, 3), 'ArrowLeft')).toBe('2024-01-01');
    expect(go(last, 'ArrowDown')).toBe('2024-12-31');
    expect(go(d(2024, 12, 28), 'ArrowRight')).toBe('2024-12-31');
    expect(go(d(2024, 1, 20), 'PageUp')).toBe('2024-01-01');
  });

  it('goes to the ends of the week and of the range', () => {
    const wed = d(2024, 5, 15); // a Wednesday
    expect(go(wed, 'Home')).toBe('2024-05-12'); // Sunday
    expect(go(wed, 'End')).toBe('2024-05-18'); // Saturday
    expect(go(wed, 'Home', false, 1)).toBe('2024-05-13'); // Monday
    expect(go(wed, 'End', false, 1)).toBe('2024-05-19'); // Sunday
    expect(go(wed, 'Home', true)).toBe('2024-01-01');
    expect(go(wed, 'End', true)).toBe('2024-12-31');
    expect(go(d(2024, 1, 2), 'Home')).toBe('2024-01-01'); // week starts before the range
  });

  it('ignores other keys', () => {
    expect(go(d(2024, 5, 15), 'a')).toBeNull();
    expect(go(d(2024, 5, 15), 'Tab')).toBeNull();
  });

  it('names the weekday of a row', () => {
    expect([0, 1, 6].map((r) => tngCalHeatWeekday(r, 0))).toEqual([0, 1, 6]);
    expect([0, 1, 6].map((r) => tngCalHeatWeekday(r, 1))).toEqual([1, 2, 0]);
    expect(tngCalHeatFormat('{a} and {b}', { a: 1 })).toBe('1 and {b}');
  });
});

@Component({
  imports: [TngCalendarHeatmap],
  template: `<tng-calendar-heatmap
    [data]="data()"
    [start]="start()"
    [end]="end()"
    [(year)]="year"
    [weekStart]="weekStart()"
    [showYearSelect]="showYear()"
    [missingAsZero]="asZero()"
    [weekdayLabels]="wd()"
    [scale]="scale()"
    locale="en-US"
    [(selected)]="selected"
    (dayClick)="clicks.push($event)"
  />`,
})
class Host {
  readonly data = signal<TngCalHeatItem[]>([
    { date: '2024-01-02', value: 3 },
    { date: '2024-02-29', value: 0 },
    { date: '2024-03-10', value: 8 },
    { date: '2024-03-10', value: 4 },
    { date: '2023-06-01', value: 2 },
    { date: '2024-12-24', value: 20 },
  ]);
  readonly start = signal<string | null>('2024-01-01');
  readonly end = signal<string | null>('2024-12-31');
  readonly year = signal<number | null>(null);
  readonly weekStart = signal<0 | 1>(0);
  readonly showYear = signal(false);
  readonly asZero = signal(false);
  readonly wd = signal<'alternate' | 'all' | 'none'>('alternate');
  readonly scale = signal<'quantile' | 'linear' | number[]>('quantile');
  readonly selected = signal<Date | null>(null);
  readonly clicks: TngCalHeatDay[] = [];
}

describe('TngCalendarHeatmap', () => {
  let fx: ComponentFixture<Host>;
  const setup = async () => {
    fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    const el = fx.nativeElement as HTMLElement;
    return { host: fx.componentInstance, el };
  };
  const cellOf = (el: HTMLElement, key: string): SVGGElement => el.querySelector<SVGGElement>(`[data-k="${key}"]`)!;
  const press = (target: Element, key: string, init: KeyboardEventInit = {}): void => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
    fx.detectChanges();
  };

  it('draws every day of a leap year as a grid cell with a full date and value in its name', async () => {
    const { el } = await setup();
    expect(el.querySelectorAll('[role="gridcell"]').length).toBe(366);
    expect(el.querySelectorAll('[role="row"]').length).toBe(7);
    expect(el.querySelector('[role="grid"]')!.getAttribute('aria-colcount')).toBe('53');
    expect(cellOf(el, '2024-03-10').getAttribute('aria-label')).toBe('Sunday, March 10, 2024: 12');
    expect(cellOf(el, '2024-02-29').getAttribute('aria-label')).toBe('Thursday, February 29, 2024: 0');
    expect(cellOf(el, '2024-05-05').getAttribute('aria-label')).toBe('Sunday, May 5, 2024: no data');
  });

  it('draws a zero day filled and a missing day as an empty outline, and can treat missing as zero', async () => {
    const { el, host } = await setup();
    const rect = (k: string): SVGRectElement => cellOf(el, k).querySelector<SVGRectElement>('.tng-calheat__rect')!;
    expect(rect('2024-02-29').classList.contains('is-missing')).toBe(false);
    expect(rect('2024-02-29').style.fill).not.toBe('');
    expect(rect('2024-05-05').classList.contains('is-missing')).toBe(true);
    host.asZero.set(true);
    fx.detectChanges();
    expect(el.querySelectorAll('.is-missing').length).toBe(0);
    expect(cellOf(el, '2024-05-05').getAttribute('aria-label')).toContain(': 0');
  });

  it('colours higher values with a stronger colour', async () => {
    const { el } = await setup();
    const fill = (k: string): string => cellOf(el, k).querySelector<SVGRectElement>('.tng-calheat__rect')!.style.fill;
    expect(fill('2024-12-24')).not.toBe(fill('2024-01-02'));
    expect(fill('2024-01-02')).not.toBe(fill('2024-02-29'));
  });

  it('keeps one tab stop: the last day, then the day you moved to', async () => {
    const { el } = await setup();
    const stops = (): string[] => [...el.querySelectorAll('[role="gridcell"][tabindex="0"]')].map((c) => c.getAttribute('data-k')!);
    expect(stops()).toEqual(['2024-12-31']);
    press(cellOf(el, '2024-12-31'), 'ArrowLeft');
    expect(stops()).toEqual(['2024-12-24']);
    press(cellOf(el, '2024-12-24'), 'ArrowDown');
    expect(stops()).toEqual(['2024-12-25']);
    press(cellOf(el, '2024-12-25'), 'Home', { ctrlKey: true });
    expect(stops()).toEqual(['2024-01-01']);
    press(cellOf(el, '2024-01-01'), 'End');
    expect(stops()).toEqual(['2024-01-06']);
    press(cellOf(el, '2024-01-06'), 'PageDown');
    expect(stops()).toEqual(['2024-02-06']);
  });

  it('selects a day with a click or Enter, emits it, and clears with Escape', async () => {
    const { el, host } = await setup();
    cellOf(el, '2024-03-10').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fx.detectChanges();
    expect(keyOf(host.selected()!)).toBe('2024-03-10');
    expect(host.clicks[0]).toMatchObject({ key: '2024-03-10', value: 12 });
    expect(cellOf(el, '2024-03-10').getAttribute('aria-selected')).toBe('true');
    expect(el.querySelectorAll('[aria-selected="true"]').length).toBe(1);
    expect(el.querySelector('[role="status"]')!.textContent).toContain('Selected Sunday, March 10, 2024: 12');
    press(cellOf(el, '2024-03-10'), 'ArrowDown');
    press(cellOf(el, '2024-03-11'), 'Enter');
    expect(keyOf(host.selected()!)).toBe('2024-03-11');
    expect(host.clicks[1]).toMatchObject({ key: '2024-03-11', value: null, level: -1 });
    press(cellOf(el, '2024-03-11'), 'Escape');
    expect(host.selected()).toBeNull();
  });

  it('starts weeks on Monday', async () => {
    const { el, host } = await setup();
    const rowOf = (k: string): string => cellOf(el, k).closest('[role="row"]')!.getAttribute('aria-rowindex')!;
    expect(rowOf('2024-03-10')).toBe('1'); // Sunday first
    host.weekStart.set(1);
    fx.detectChanges();
    expect(rowOf('2024-03-10')).toBe('7');
    expect(rowOf('2024-03-11')).toBe('1');
  });

  it('writes month and weekday labels', async () => {
    const { el, host } = await setup();
    const axis = (): string[] => [...el.querySelectorAll('.tng-calheat__svg .tng-calheat__axis')].map((t) => t.textContent!.trim());
    expect(axis()).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
    const days = (): string[] => [...el.querySelectorAll('.tng-calheat__days text')].map((t) => t.textContent!.trim());
    expect(days()).toEqual(['Mon', 'Wed', 'Fri']);
    host.wd.set('all');
    fx.detectChanges();
    expect(days().length).toBe(7);
    host.wd.set('none');
    fx.detectChanges();
    expect(days().length).toBe(0);
  });

  it('adds the year to January labels over several years', async () => {
    const { el, host } = await setup();
    host.start.set('2022-11-01');
    fx.detectChanges();
    const axis = [...el.querySelectorAll('.tng-calheat__svg .tng-calheat__axis')].map((t) => t.textContent!.trim());
    expect(axis).toContain('Nov 2022');
    expect(axis).toContain('Jan 2023');
    expect(axis).toContain('Jan 2024');
    expect(axis).toContain('Mar');
    expect(el.querySelectorAll('[role="gridcell"]').length).toBe(tngCalHeatDayDiff(d(2022, 11, 1), d(2024, 12, 31)) + 1);
  });

  it('shows a legend with one swatch per level and thresholds for your own scale', async () => {
    const { el, host } = await setup();
    const swatches = (): string[] => [...el.querySelectorAll<HTMLElement>('.tng-calheat__swatch')].map((s) => s.title);
    expect(swatches().length).toBeGreaterThanOrEqual(3);
    host.scale.set([5, 10]);
    fx.detectChanges();
    expect(swatches()).toEqual(['0', '2 to 4', '5 to 9', '10+']); // 2 is the smallest value in the data
    expect(el.querySelector('.tng-calheat__sr')!.textContent).toContain('0, 2 to 4, 5 to 9, 10+');
  });

  it('shows a tooltip with date and value on hover and removes it on leave', async () => {
    const { el } = await setup();
    cellOf(el, '2024-03-10').dispatchEvent(new MouseEvent('pointerenter'));
    fx.detectChanges();
    expect(el.querySelector('.tng-calheat__tip')!.textContent).toBe('Sun, Mar 10, 2024: 12');
    (el.querySelector('tng-calendar-heatmap') ?? el).dispatchEvent(new MouseEvent('pointerleave'));
    fx.detectChanges();
    expect(el.querySelector('.tng-calheat__tip')).toBeNull();
  });

  it('offers a table of monthly totals for screen readers', async () => {
    const { el } = await setup();
    const rows = [...el.querySelectorAll('table.tng-calheat__sr tbody tr')].map((r) => [...r.children].map((c) => c.textContent!.trim()));
    expect(rows.length).toBe(12);
    expect(rows[0]).toEqual(['January 2024', '3', '1', 'Tue, Jan 2, 2024: 3']);
    expect(rows[1]).toEqual(['February 2024', '0', '1', 'Thu, Feb 29, 2024: 0']);
    expect(rows[2][1]).toBe('12');
    expect(rows[3]).toEqual(['April 2024', '0', '0', '']);
  });

  it('offers a year selector that switches to a whole calendar year', async () => {
    const { el, host } = await setup();
    host.showYear.set(true);
    fx.detectChanges();
    const select = el.querySelector<HTMLSelectElement>('.tng-calheat__year')!;
    expect([...select.options].map((o) => o.textContent!.trim())).toEqual(['Last 12 months', '2024', '2023']);
    select.value = '2023';
    select.dispatchEvent(new Event('change'));
    fx.detectChanges();
    expect(host.year()).toBe(2023);
    expect(el.querySelectorAll('[role="gridcell"]').length).toBe(365);
    expect(cellOf(el, '2023-06-01').getAttribute('aria-label')).toContain(': 2');
    select.value = '';
    select.dispatchEvent(new Event('change'));
    fx.detectChanges();
    expect(host.year()).toBeNull();
    expect(el.querySelectorAll('[role="gridcell"]').length).toBe(366);
  });

  it('draws an empty calendar for no data and survives a one day range', async () => {
    const { el, host } = await setup();
    host.data.set([]);
    fx.detectChanges();
    expect(el.querySelectorAll('[role="gridcell"]').length).toBe(366);
    expect(el.querySelectorAll('.is-missing').length).toBe(366);
    host.start.set('2024-05-05');
    host.end.set('2024-05-05');
    fx.detectChanges();
    expect(el.querySelectorAll('[role="gridcell"]').length).toBe(1);
  });

  it('names the calendar and describes the range and keys', async () => {
    const { el } = await setup();
    const grid = el.querySelector('[role="grid"]')!;
    expect(grid.getAttribute('aria-label')).toBe('Calendar heatmap');
    const help = el.querySelector(`#${grid.getAttribute('aria-describedby')}`)!;
    expect(help.textContent).toContain('Monday, January 1, 2024 to Tuesday, December 31, 2024, 366 days');
    expect(help.textContent).toContain('Arrow keys');
  });
});
