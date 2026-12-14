import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngResourceTimeline, TngRtInvalid } from './resource-timeline';
import {
  TngRtBooking,
  TngRtResource,
  tngRtBuildRows,
  tngRtCreateCandidate,
  tngRtFindRow,
  tngRtHeaderCells,
  tngRtLanes,
  tngRtLike,
  tngRtMoveCandidate,
  tngRtOverlaps,
  tngRtResizeCandidate,
  tngRtRowOffsets,
  tngRtSnap,
  tngRtValidate,
  tngRtVisibleRows,
  tngRtX,
} from './resource-timeline-logic';

const H = 3_600_000;
const T0 = new Date(2026, 11, 14).getTime();

describe('timeline overlap and validation', () => {
  it('treats touching spans as free and shared time as an overlap', () => {
    expect(tngRtOverlaps(0, 10, 10, 20)).toBe(false);
    expect(tngRtOverlaps(0, 11, 10, 20)).toBe(true);
    expect(tngRtOverlaps(5, 6, 0, 100)).toBe(true);
    expect(tngRtOverlaps(0, 5, 20, 30)).toBe(false);
  });

  it('treats a zero length span as a point inside another span but not at its edge', () => {
    expect(tngRtOverlaps(5, 5, 0, 10)).toBe(true);
    expect(tngRtOverlaps(0, 0, 0, 10)).toBe(false);
    expect(tngRtOverlaps(10, 10, 0, 10)).toBe(false);
  });

  const ctx = {
    rangeStart: 0,
    rangeEnd: 100,
    resourceKnown: true,
    siblings: [
      { key: 'a', resource: 'r1', start: 10, end: 20 },
      { key: 'b', resource: 'r2', start: 10, end: 20 },
    ],
  };

  it('accepts a free position and reports conflicts by key', () => {
    expect(tngRtValidate({ resource: 'r1', start: 20, end: 30 }, ctx).ok).toBe(true);
    const bad = tngRtValidate({ resource: 'r1', start: 15, end: 25 }, ctx);
    expect(bad).toEqual({ ok: false, reason: 'overlap', conflicts: ['a'] });
  });

  it('ignores the booking being moved and bookings of other resources', () => {
    expect(tngRtValidate({ resource: 'r1', start: 15, end: 25 }, { ...ctx, ignore: 'a' }).ok).toBe(true);
    expect(tngRtValidate({ resource: 'r3', start: 15, end: 25 }, ctx).ok).toBe(true);
  });

  it('allows overlap when asked and checks the other rules first', () => {
    expect(tngRtValidate({ resource: 'r1', start: 15, end: 25 }, { ...ctx, allowOverlap: true }).ok).toBe(true);
    expect(tngRtValidate({ resource: 'r1', start: 5, end: 5 }, ctx).reason).toBe('zero-length');
    expect(tngRtValidate({ resource: 'r1', start: 30, end: 20 }, ctx).reason).toBe('zero-length');
    expect(tngRtValidate({ resource: 'r1', start: -5, end: 5 }, ctx).reason).toBe('range');
    expect(tngRtValidate({ resource: 'r1', start: 90, end: 101 }, ctx).reason).toBe('range');
    expect(tngRtValidate({ resource: 'r1', start: 1, end: 2 }, { ...ctx, resourceDisabled: true }).reason).toBe('resource-disabled');
    expect(tngRtValidate({ resource: 'zz', start: 1, end: 2 }, { ...ctx, resourceKnown: false }).reason).toBe('unknown-resource');
  });
});

describe('timeline drag candidates and snapping', () => {
  it('snaps to a step counted from the origin', () => {
    expect(tngRtSnap(21, 0, 15)).toBe(15);
    expect(tngRtSnap(24, 0, 15)).toBe(30);
    expect(tngRtSnap(1007, 1000, 5)).toBe(1005);
    expect(tngRtSnap(5, 0, 0)).toBe(5);
  });

  it('moves by a snapped delta and can change resource', () => {
    const c = tngRtMoveCandidate({ resource: 'a', start: 100, end: 160 }, 40, 30, 'b');
    expect(c).toEqual({ resource: 'b', start: 130, end: 190 });
  });

  it('never makes a booking shorter than the minimum when resizing', () => {
    const o = { resource: 'a', start: 100, end: 160 };
    expect(tngRtResizeCandidate(o, 'end', -500, 15, 15).end).toBe(115);
    expect(tngRtResizeCandidate(o, 'start', 500, 15, 15).start).toBe(145);
    expect(tngRtResizeCandidate(o, 'end', 30, 15, 15).end).toBe(190);
  });

  it('creates whole snap units in either drag direction, at least one', () => {
    expect(tngRtCreateCandidate('a', 20, 20, 0, 15)).toEqual({ resource: 'a', start: 15, end: 30 });
    expect(tngRtCreateCandidate('a', 20, 50, 0, 15)).toEqual({ resource: 'a', start: 15, end: 60 });
    expect(tngRtCreateCandidate('a', 50, 20, 0, 15)).toEqual({ resource: 'a', start: 15, end: 60 });
  });

  it('keeps the type of the original time value', () => {
    expect(tngRtLike(new Date(0), 1000)).toEqual(new Date(1000));
    expect(tngRtLike(5, 1000)).toBe(1000);
    expect(tngRtLike('2026-01-01T00:00:00Z', 0)).toBe('1970-01-01T00:00:00.000Z');
  });

  it('maps time to pixels linearly, so a 25 hour day is 25 hours wide', () => {
    const start = Date.UTC(2026, 10, 1, 4); // fall back day in New York begins at 04:00 UTC
    const msPerPx = H / 64;
    expect(tngRtX(start + 25 * H, start, msPerPx)).toBe(25 * 64);
  });
});

describe('timeline lanes, rows and windowing', () => {
  it('stacks overlapping spans into lanes and reuses freed lanes', () => {
    const r = tngRtLanes([
      { key: 'a', start: 0, end: 10 },
      { key: 'b', start: 5, end: 15 },
      { key: 'c', start: 10, end: 20 },
      { key: 'd', start: 12, end: 14 },
    ]);
    expect(r.count).toBe(3);
    expect(r.lane.get('a')).toBe(0);
    expect(r.lane.get('b')).toBe(1);
    expect(r.lane.get('c')).toBe(0);
    expect(r.lane.get('d')).toBe(2);
    expect(tngRtLanes([]).count).toBe(1);
  });

  const res: TngRtResource[] = [
    { id: 1, name: 'Loose' },
    { id: 2, name: 'A1', group: 'A' },
    { id: 3, name: 'B1', group: 'B' },
    { id: 4, name: 'A2', group: 'A' },
  ];

  it('lists loose resources first and groups in order of first appearance', () => {
    const rows = tngRtBuildRows(res);
    expect(rows.map((r) => r.key)).toEqual(['r:1', 'g:A', 'r:2', 'r:4', 'g:B', 'r:3']);
    expect(rows[1].count).toBe(2);
  });

  it('shows only the heading of a collapsed group', () => {
    const rows = tngRtBuildRows(res, new Set(['A']));
    expect(rows.map((r) => r.key)).toEqual(['r:1', 'g:A', 'g:B', 'r:3']);
    expect(rows[1].collapsed).toBe(true);
    expect(tngRtBuildRows([])).toEqual([]);
  });

  it('computes offsets with different heading and row heights and finds rows by offset', () => {
    const rows = tngRtBuildRows(res);
    const o = tngRtRowOffsets(rows, 40, 30);
    expect(o).toEqual([0, 40, 70, 110, 150, 180, 220]);
    expect(tngRtFindRow(o, 0)).toBe(0);
    expect(tngRtFindRow(o, 69)).toBe(1);
    expect(tngRtFindRow(o, 70)).toBe(2);
    expect(tngRtFindRow(o, 9999)).toBe(5);
    expect(tngRtFindRow(o, -5)).toBe(0);
    expect(tngRtFindRow([0], 5)).toBe(-1);
  });

  it('returns a small window for a long list', () => {
    const many = Array.from({ length: 200 }, (_, i) => ({ id: i, name: 'R' + i }));
    const o = tngRtRowOffsets(tngRtBuildRows(many), 44, 32);
    const [a, b] = tngRtVisibleRows(o, 4400, 440, 2);
    expect(a).toBe(98);
    expect(b - a).toBeLessThan(20);
    expect(tngRtVisibleRows([0], 0, 100)).toEqual([0, 0]);
  });
});

describe('timeline header', () => {
  it('has one cell per hour over a 24 hour range and one top cell per local day touched', () => {
    const h = tngRtHeaderCells('hour', T0, T0 + 24 * H, 'en');
    expect(h.bottom.length).toBeGreaterThanOrEqual(23);
    expect(h.bottom.length).toBeLessThanOrEqual(25);
    expect(h.top.length).toBe(1);
    expect(h.bottom[0].start).toBe(T0);
  });

  it('clips cells to the range and to the visible window', () => {
    const d = tngRtHeaderCells('day', T0, T0 + 40 * 24 * H, 'en', 1, null, T0 + 10 * 24 * H, T0 + 12 * 24 * H);
    expect(d.bottom.length).toBeLessThanOrEqual(4);
    expect(d.bottom.length).toBeGreaterThanOrEqual(2);
    const all = tngRtHeaderCells('day', T0, T0 + 3 * 24 * H, 'en');
    expect(all.bottom[0].start).toBe(T0);
    expect(all.bottom[all.bottom.length - 1].end).toBe(T0 + 3 * 24 * H);
  });

  it('starts week cells on the chosen weekday and returns nothing for an empty window', () => {
    const w = tngRtHeaderCells('week', T0, T0 + 30 * 24 * H, 'en', 1);
    expect(w.bottom.length).toBeGreaterThanOrEqual(4);
    expect(tngRtHeaderCells('day', T0, T0, 'en')).toEqual({ top: [], bottom: [] });
  });
});

@Component({
  imports: [TngResourceTimeline],
  template: `<tng-resource-timeline
    [resources]="resources"
    [(bookings)]="bookings"
    zoom="hour"
    [rangeStart]="start"
    [rangeDays]="3"
    [showNow]="false"
    (bookingMove)="moves.push($event.booking.id)"
    (bookingResize)="resizes.push($event.booking.id)"
    (bookingDelete)="deleted.push($event.id)"
    (invalidDrop)="invalid.push($event)"
  />`,
})
class Host {
  start = new Date(2026, 11, 14);
  resources: TngRtResource[] = [
    { id: 'r1', name: 'Atlas' },
    { id: 'r2', name: 'Birch' },
    { id: 'r3', name: 'Closed', disabled: true },
  ];
  bookings = signal<TngRtBooking[]>([
    { id: 'b1', resourceId: 'r1', start: new Date(2026, 11, 14, 0), end: new Date(2026, 11, 14, 2), title: 'First' },
    { id: 'b2', resourceId: 'r1', start: new Date(2026, 11, 14, 2), end: new Date(2026, 11, 14, 3), title: 'Second' },
    { id: 'b3', resourceId: 'r2', start: '2026-12-14T01:00:00', end: '2026-12-14T02:00:00', title: 'Other' },
  ]);
  moves: (string | number)[] = [];
  resizes: (string | number)[] = [];
  deleted: (string | number)[] = [];
  invalid: TngRtInvalid[] = [];
}

describe('TngResourceTimeline', () => {
  // The timeline scrolls to the current time when it opens, so the bars of the fixtures (00:00 to 03:00) were out of view whenever the suite ran
  // later in the day. A fixed clock early on the fixtures' day keeps the result the same at any hour.
  beforeEach(() => {
    vi.spyOn(Date, 'now').mockReturnValue(new Date(2026, 11, 14, 0, 30).getTime());
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function setup() {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const bar = (id: string) => el.querySelector<HTMLElement>(`[data-key="${id}"]`)!;
    const key = (target: HTMLElement, k: string, o: KeyboardEventInit = {}) => {
      target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...o }));
      f.detectChanges();
    };
    return { f, el, bar, key };
  }

  it('renders a row per resource, bars and grid semantics', () => {
    const { el } = setup();
    expect(el.querySelector('[role="grid"]')).toBeTruthy();
    expect(el.querySelectorAll('.tng-rt__row').length).toBeGreaterThanOrEqual(3);
    expect(el.querySelectorAll('.tng-rt__bar').length).toBe(3);
    expect(el.querySelector('[data-key="b1"]')!.getAttribute('aria-label')).toContain('Atlas');
  });

  it('has one tab stop among the bars', () => {
    const { el } = setup();
    expect(Array.from(el.querySelectorAll<HTMLElement>('.tng-rt__bar')).filter((b) => b.tabIndex === 0).length).toBe(1);
  });

  it('picks a booking up, moves it by a snap step and drops it', () => {
    const { f, bar, key } = setup();
    key(bar('b2'), 'Enter');
    expect(bar('b2').classList.contains('tng-rt__bar--grabbed')).toBe(true);
    key(bar('b2'), 'ArrowRight');
    key(bar('b2'), 'Enter');
    const b2 = f.componentInstance.bookings().find((b) => b.id === 'b2')!;
    expect((b2.start as Date).getTime()).toBe(new Date(2026, 11, 14, 2, 15).getTime());
    expect(f.componentInstance.moves).toEqual(['b2']);
  });

  it('refuses a move into another booking and keeps the data', () => {
    const { f, bar, key } = setup();
    key(bar('b1'), 'Enter');
    key(bar('b1'), 'ArrowRight');
    key(bar('b1'), 'Enter');
    expect(f.componentInstance.invalid.length).toBe(1);
    expect(f.componentInstance.invalid[0].reason).toBe('overlap');
    expect(f.componentInstance.invalid[0].conflicts[0].id).toBe('b2');
    expect((f.componentInstance.bookings()[0].start as Date).getHours()).toBe(0);
    expect(f.componentInstance.moves).toEqual([]);
  });

  it('refuses a move to a disabled resource and cancels with Escape', () => {
    const { f, bar, key } = setup();
    key(bar('b3'), 'Enter');
    key(bar('b3'), 'ArrowDown');
    key(bar('b3'), 'Enter');
    expect(f.componentInstance.invalid[0]?.reason).toBe('resource-disabled');
    key(bar('b3'), 'Escape');
    expect(bar('b3').classList.contains('tng-rt__bar--grabbed')).toBe(false);
  });

  it('moves a booking to the next resource with ArrowDown and keeps the Date or string type', () => {
    const { f, bar, key } = setup();
    key(bar('b2'), 'Enter');
    key(bar('b2'), 'ArrowDown');
    key(bar('b2'), 'Enter');
    expect(f.componentInstance.bookings()[1].resourceId).toBe('r2');
    expect(f.componentInstance.bookings()[1].start instanceof Date).toBe(true);
    expect(f.componentInstance.moves).toEqual(['b2']);
  });

  it('resizes the end with Shift+Right and refuses to grow into a neighbour', () => {
    const { f, bar, key } = setup();
    key(bar('b2'), 'Enter');
    key(bar('b2'), 'ArrowRight', { shiftKey: true });
    key(bar('b2'), 'Enter');
    expect((f.componentInstance.bookings()[1].end as Date).getTime()).toBe(new Date(2026, 11, 14, 3, 15).getTime());
    expect(f.componentInstance.resizes).toEqual(['b2']);
    key(bar('b1'), 'Enter');
    key(bar('b1'), 'ArrowRight', { shiftKey: true });
    key(bar('b1'), 'Enter');
    expect(f.componentInstance.invalid.at(-1)?.reason).toBe('overlap');
  });

  it('moves focus between bookings with arrows and deletes with Delete', () => {
    const { f, bar, key } = setup();
    bar('b1').focus();
    key(bar('b1'), 'ArrowRight');
    key(bar('b2'), 'Delete');
    expect(f.componentInstance.bookings().map((b) => b.id)).toEqual(['b1', 'b3']);
    expect(f.componentInstance.deleted).toEqual(['b2']);
  });

  it('does not move locked bookings', () => {
    const { f, bar, key } = setup();
    f.componentInstance.bookings.update((l) => l.map((b) => (b.id === 'b1' ? { ...b, locked: true } : b)));
    f.detectChanges();
    key(bar('b1'), 'Enter');
    expect(bar('b1').classList.contains('tng-rt__bar--grabbed')).toBe(false);
    key(bar('b1'), 'Delete');
    expect(f.componentInstance.deleted).toEqual([]);
  });

  it('collapses a group', () => {
    const f = TestBed.createComponent(Host);
    f.componentInstance.resources = [
      { id: 'r1', name: 'Atlas', group: 'Floor 1' },
      { id: 'r2', name: 'Birch', group: 'Floor 1' },
    ];
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.tng-rt__toggle').length).toBe(1);
    expect(el.querySelectorAll('.tng-rt__bar').length).toBe(3);
    (el.querySelector('.tng-rt__toggle') as HTMLElement).click();
    f.detectChanges();
    expect(el.querySelectorAll('.tng-rt__bar').length).toBe(0);
  });
});

@Component({
  imports: [TngResourceTimeline],
  template: `<tng-resource-timeline [resources]="resources" [bookings]="bookings" zoom="day" [rangeDays]="90" [rangeStart]="start" />`,
})
class BigHost {
  start = new Date(2026, 11, 14);
  resources: TngRtResource[] = Array.from({ length: 200 }, (_, i) => ({ id: i, name: 'R' + i }));
  bookings: TngRtBooking[] = Array.from({ length: 5000 }, (_, i) => ({
    id: i,
    resourceId: i % 200,
    start: new Date(2026, 11, 14 + Math.floor(i / 200) * 2, 8),
    end: new Date(2026, 11, 14 + Math.floor(i / 200) * 2, 18),
  }));
}

describe('TngResourceTimeline with a large data set', () => {
  it('renders only a window of rows and bars', () => {
    const f = TestBed.createComponent(BigHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.tng-rt__row').length).toBeLessThan(25);
    expect(el.querySelectorAll('.tng-rt__bar').length).toBeLessThan(200);
    expect(el.querySelector('[role="grid"]')!.getAttribute('aria-rowcount')).toBe('201');
  });
});
