import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngScheduler } from './scheduler';
import {
  addDays,
  addMonths,
  dayDiff,
  layoutOverlaps,
  layoutWeek,
  shiftDate,
  startOfWeek,
  TngSchedulerEvent,
  TngSchedulerEventChange,
  TngSchedulerView,
  viewRange,
} from './scheduler-utils';

const d = (y: number, m: number, day: number, h = 0, min = 0) => new Date(y, m - 1, day, h, min);

describe('scheduler date range math', () => {
  it('startOfWeek honours the first day of the week', () => {
    const wed = d(2026, 12, 16);
    expect(startOfWeek(wed, 0).getDate()).toBe(13);
    expect(startOfWeek(wed, 1).getDate()).toBe(14);
    expect(startOfWeek(d(2026, 12, 13), 1).getDate()).toBe(7);
  });

  it('dayDiff counts calendar days across a month and ignores the time of day', () => {
    expect(dayDiff(d(2026, 12, 30, 23, 59), d(2027, 1, 2, 0, 1))).toBe(3);
    expect(dayDiff(d(2026, 3, 5), d(2026, 3, 1))).toBe(-4);
  });

  it('addMonths clamps the day of month', () => {
    expect(addMonths(d(2027, 1, 31), 1).getDate()).toBe(28);
    expect(addMonths(d(2027, 1, 31), 1).getMonth()).toBe(1);
  });

  it('month range is whole weeks that contain the month', () => {
    const r = viewRange('month', d(2026, 12, 16), 0);
    expect(r.start.getDate()).toBe(29); // Sunday 29 Nov 2026
    expect(r.start.getMonth()).toBe(10);
    expect(r.days).toBe(35);
    const feb = viewRange('month', d(2026, 2, 10), 1); // Feb 2026 starts on Sunday, 28 days
    expect(feb.start.getDate()).toBe(26);
    expect(feb.days).toBe(35);
    const may = viewRange('month', d(2026, 8, 1), 0); // Aug 2026: Saturday start, 31 days, six weeks
    expect(may.days).toBe(42);
  });

  it('week, day and agenda ranges', () => {
    expect(viewRange('week', d(2026, 12, 16), 1)).toEqual({ start: d(2026, 12, 14), days: 7 });
    expect(viewRange('day', d(2026, 12, 16, 15), 0)).toEqual({ start: d(2026, 12, 16), days: 1 });
    expect(viewRange('agenda', d(2026, 12, 16, 9), 0, 14)).toEqual({ start: d(2026, 12, 16), days: 14 });
  });

  it('shiftDate moves by the unit of each view', () => {
    const base = d(2026, 12, 16);
    expect(shiftDate('month', base, 1).getMonth()).toBe(0);
    expect(shiftDate('week', base, -1).getDate()).toBe(9);
    expect(shiftDate('day', base, 1).getDate()).toBe(17);
    expect(shiftDate('agenda', base, 1, 30).getTime()).toBe(addDays(base, 30).getTime());
  });
});

describe('scheduler event layout', () => {
  it('puts overlapping events side by side and leaves others full width', () => {
    const lay = layoutOverlaps([
      { s: 540, e: 600 }, // 0: 9:00-10:00
      { s: 570, e: 660 }, // 1: 9:30-11:00 overlaps 0
      { s: 600, e: 630 }, // 2: 10:00-10:30 overlaps 1 but not 0
      { s: 720, e: 780 }, // 3: alone
    ]);
    expect(lay[0]).toEqual({ col: 0, cols: 2 });
    expect(lay[1]).toEqual({ col: 1, cols: 2 });
    expect(lay[2]).toEqual({ col: 0, cols: 2 });
    expect(lay[3]).toEqual({ col: 0, cols: 1 });
  });

  it('events that only touch at an edge do not share a column', () => {
    const lay = layoutOverlaps([
      { s: 0, e: 60 },
      { s: 60, e: 120 },
    ]);
    expect(lay.map((l) => l.cols)).toEqual([1, 1]);
  });

  it('three simultaneous events get three columns', () => {
    const lay = layoutOverlaps([
      { s: 0, e: 60 },
      { s: 0, e: 60 },
      { s: 0, e: 60 },
    ]);
    expect(lay.map((l) => l.col).sort()).toEqual([0, 1, 2]);
    expect(lay.every((l) => l.cols === 3)).toBe(true);
  });

  it('multi-day events span cells and lanes stack, with the extra ones counted as hidden', () => {
    const rowStart = d(2026, 12, 13); // Sunday
    const mk = (id: string, from: Date, to: Date) => ({ id, s: from.getTime(), e: to.getTime() });
    const items = [
      mk('a', d(2026, 12, 14), d(2026, 12, 17)),
      mk('b', d(2026, 12, 14, 9), d(2026, 12, 14, 10)),
      mk('c', d(2026, 12, 14, 11), d(2026, 12, 14, 12)),
      mk('d', d(2026, 12, 14, 13), d(2026, 12, 14, 14)),
      mk('e', d(2026, 12, 10), d(2026, 12, 15, 12)), // starts before the row
    ];
    const lay = layoutWeek(items, rowStart, 7, 3);
    const e = lay.segs.find((s) => s.item.id === 'e');
    expect(e?.before).toBe(true);
    expect(e?.col).toBe(0);
    expect(e?.span).toBe(3); // Sun, Mon, Tue
    const a = lay.segs.find((s) => s.item.id === 'a');
    expect(a?.col).toBe(1);
    expect(a?.span).toBe(3); // Mon-Wed: the midnight end is exclusive
    expect(lay.counts[1]).toBe(5);
    expect(lay.lanes).toBe(3);
    expect(lay.segs.length).toBe(3);
    expect(lay.hidden[1]).toBe(2);
  });
});

@Component({
  imports: [TngScheduler],
  template: `
    <tng-scheduler
      [events]="events"
      [(date)]="date"
      [(view)]="view"
      [editable]="true"
      [nowIndicator]="false"
      (eventClick)="clicked.push($event.id)"
      (eventChange)="changes.push($event)"
    />
  `,
})
class Host {
  date = signal(new Date(2026, 11, 16));
  view = signal<TngSchedulerView>('month');
  clicked: (string | number)[] = [];
  changes: TngSchedulerEventChange[] = [];
  events: TngSchedulerEvent[] = [
    { id: 'a', title: 'Standup', start: new Date(2026, 11, 16, 9), end: new Date(2026, 11, 16, 9, 30) },
    { id: 'b', title: 'Review', start: new Date(2026, 11, 16, 9, 15), end: new Date(2026, 11, 16, 10, 15) },
    { id: 'c', title: 'Offsite', start: new Date(2026, 11, 17), end: new Date(2026, 11, 19), allDay: true },
  ];
}

describe('TngScheduler component', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement;
  const qa = (f: { nativeElement: HTMLElement }, sel: string) => Array.from(f.nativeElement.querySelectorAll(sel)) as HTMLElement[];

  it('renders a month grid with events and the right title', async () => {
    const f = await render();
    expect(q(f, '.tng-sch__title').textContent).toContain('December 2026');
    expect(qa(f, '[role="gridcell"]').length).toBe(35);
    expect(qa(f, '.tng-sch__ev').length).toBe(3);
    expect(qa(f, '.tng-sch__ev')[0].getAttribute('aria-label')).toContain('Standup');
  });

  it('switches views with the toolbar and keeps the focus date', async () => {
    const f = await render();
    const views = qa(f, '.tng-sch__btn--view');
    expect(views.map((b) => b.textContent?.trim())).toEqual(['Month', 'Week', 'Day', 'Agenda']);
    views[1].click();
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.view()).toBe('week');
    expect(qa(f, '[role="columnheader"]').length).toBe(7);
    // 48 half-hour rows x 7 days
    expect(qa(f, '.tng-sch__slot').length).toBe(48 * 7);
    // the two overlapping meetings share the Wednesday column (half width each)
    const blocks = qa(f, '.tng-sch__ev--blk');
    expect(blocks.length).toBe(2);
    expect(blocks[0].style.width).toBe(blocks[1].style.width);
    expect(blocks[0].style.left).not.toBe(blocks[1].style.left);
    views[3].click();
    f.detectChanges();
    await f.whenStable();
    expect(qa(f, '.tng-sch__ag-day').length).toBe(3);
    views[2].click();
    f.detectChanges();
    await f.whenStable();
    expect(qa(f, '[role="columnheader"]').length).toBe(1);
    expect(f.componentInstance.date().getDate()).toBe(16);
  });

  it('next and previous move the period and emit through the date model', async () => {
    const f = await render();
    const [prev, next] = qa(f, '.tng-sch__btn--icon');
    next.click();
    f.detectChanges();
    expect(f.componentInstance.date().getMonth()).toBe(0);
    expect(q(f, '.tng-sch__title').textContent).toContain('January 2027');
    prev.click();
    prev.click();
    f.detectChanges();
    expect(f.componentInstance.date().getMonth()).toBe(10);
  });

  it('click on an event emits eventClick', async () => {
    const f = await render();
    qa(f, '.tng-sch__ev')[0].click();
    expect(f.componentInstance.clicked).toEqual(['a']);
  });

  it('Alt+ArrowRight reports a moved copy and leaves the input untouched', async () => {
    const f = await render();
    const before = f.componentInstance.events[0].start.getTime();
    const el = qa(f, '.tng-sch__ev')[0];
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', altKey: true, bubbles: true, cancelable: true }));
    expect(f.componentInstance.changes.length).toBe(1);
    const c = f.componentInstance.changes[0];
    expect(c.event.id).toBe('a');
    expect(c.start.getDate()).toBe(17);
    expect(c.end.getDate()).toBe(17);
    expect(f.componentInstance.events[0].start.getTime()).toBe(before);
  });

  it('keyboard: arrows move between cells and PageDown changes the month', async () => {
    const f = await render();
    const cell = q(f, '.tng-sch__cell[tabindex="0"]');
    expect(cell.getAttribute('aria-label')).toContain('December 16, 2026');
    cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    f.detectChanges();
    expect(q(f, '.tng-sch__cell[tabindex="0"]').getAttribute('aria-label')).toContain('December 17, 2026');
    q(f, '.tng-sch__cell[tabindex="0"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, cancelable: true }));
    f.detectChanges();
    expect(f.componentInstance.date().getMonth()).toBe(0);
    expect(q(f, '.tng-sch__cell[tabindex="0"]').getAttribute('aria-label')).toContain('January 17, 2027');
  });

  it('shows +N more when a day has more events than lanes', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const g = TestBed.createComponent(Host);
    g.componentInstance.events = Array.from({ length: 6 }, (_, i) => ({
      id: `m${i}`,
      title: `Meeting ${i}`,
      start: new Date(2026, 11, 8, 8 + i),
      end: new Date(2026, 11, 8, 9 + i),
    }));
    g.detectChanges();
    await g.whenStable();
    expect(qa(g, '.tng-sch__ev').length).toBe(3);
    const more = q(g, '.tng-sch__more');
    expect(more.textContent).toContain('+3 more');
    more.click();
    g.detectChanges();
    expect(qa(g, '.tng-sch__pop .tng-sch__ev').length).toBe(6);
  });

  it('renders 500 events in a month quickly', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const g = TestBed.createComponent(Host);
    g.componentInstance.events = Array.from({ length: 500 }, (_, i) => ({
      id: i,
      title: `Event ${i}`,
      start: new Date(2026, 11, 1 + (i % 28), 8 + (i % 9)),
      end: new Date(2026, 11, 1 + (i % 28), 9 + (i % 9)),
    }));
    const t0 = performance.now();
    g.detectChanges();
    await g.whenStable();
    const ms = performance.now() - t0;
    expect(qa(g, '.tng-sch__ev').length).toBeLessThanOrEqual(3 * 35);
    expect(ms).toBeLessThan(1500);
  });
});
