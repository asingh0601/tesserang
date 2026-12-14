import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngSlotPicker } from './slot-picker';
import {
  TngSlotGenerator,
  tngSlotAddDays,
  tngSlotAddMonths,
  tngSlotDayKey,
  tngSlotGenerate,
  tngSlotGroupByDay,
  tngSlotIsValidZone,
  tngSlotMonthGrid,
  tngSlotNormalize,
  tngSlotParseKey,
  tngSlotWeekDays,
  tngSlotZonedToInstant,
} from './slot-picker-logic';

const NY = 'America/New_York';

describe('slot picker time zone maths', () => {
  it('converts a normal wall-clock time', () => {
    expect(new Date(tngSlotZonedToInstant(2026, 1, 15, 9 * 60, NY)).toISOString()).toBe('2026-01-15T14:00:00.000Z');
    expect(new Date(tngSlotZonedToInstant(2026, 7, 15, 9 * 60, NY)).toISOString()).toBe('2026-07-15T13:00:00.000Z');
  });

  it('moves a wall-clock time that does not exist forward by the gap (spring forward)', () => {
    expect(new Date(tngSlotZonedToInstant(2026, 3, 8, 2 * 60 + 30, NY)).toISOString()).toBe('2026-03-08T07:30:00.000Z');
  });

  it('resolves a repeated wall-clock time to its first occurrence (fall back)', () => {
    expect(new Date(tngSlotZonedToInstant(2026, 11, 1, 60 + 30, NY)).toISOString()).toBe('2026-11-01T05:30:00.000Z');
  });

  it('handles a zone with a half hour offset and no daylight saving', () => {
    expect(new Date(tngSlotZonedToInstant(2026, 6, 1, 9 * 60, 'Asia/Kolkata')).toISOString()).toBe('2026-06-01T03:30:00.000Z');
  });

  it('names the calendar day as seen in the zone', () => {
    const ms = Date.parse('2026-03-09T03:30:00Z');
    expect(tngSlotDayKey(ms, 'Asia/Tokyo')).toBe('2026-03-09');
    expect(tngSlotDayKey(ms, 'America/Los_Angeles')).toBe('2026-03-08');
  });

  it('validates zones and rejects junk', () => {
    expect(tngSlotIsValidZone(NY)).toBe(true);
    expect(tngSlotIsValidZone('Mars/Olympus')).toBe(false);
    expect(tngSlotIsValidZone('')).toBe(false);
  });

  it('does calendar arithmetic without time zones', () => {
    expect(tngSlotAddDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(tngSlotAddMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(tngSlotParseKey('2026-02-30')).toBeNull();
    expect(tngSlotWeekDays('2026-12-16', 1)[0]).toBe('2026-12-14');
    const grid = tngSlotMonthGrid('2026-12-16', 0);
    expect(grid.length).toBe(42);
    expect(grid[0]).toBe('2026-11-29');
  });
});

describe('slot generation', () => {
  const base: TngSlotGenerator = { from: '2026-12-14', days: 1, workingHours: [{ from: '09:00', to: '17:00' }], durationMin: 30, timeZone: 'UTC' };

  it('fills a working window', () => {
    expect(tngSlotGenerate(base, 'UTC').length).toBe(16);
  });

  it('removes slots that touch a break', () => {
    const s = tngSlotGenerate({ ...base, breaks: [{ from: '12:00', to: '13:00' }] }, 'UTC');
    expect(s.length).toBe(14);
    expect(s.some((x) => new Date(x.startMs).getUTCHours() === 12)).toBe(false);
  });

  it('keeps a buffer before a break and widens the default step', () => {
    const s = tngSlotGenerate({ ...base, bufferMin: 15, breaks: [{ from: '12:00', to: '13:00' }] }, 'UTC');
    const starts = s.map((x) => new Date(x.startMs).toISOString().slice(11, 16));
    expect(starts[1]).toBe('09:45');
    expect(starts).not.toContain('11:45');
  });

  it('skips weekends by default and honours explicit days', () => {
    expect(tngSlotGenerate({ ...base, from: '2026-12-19' }, 'UTC').length).toBe(0);
    expect(tngSlotGenerate({ ...base, from: '2026-12-19', workingHours: [{ from: '10:00', to: '11:00', days: [6] }] }, 'UTC').length).toBe(2);
  });

  it('disables slots in an exclusion with a reason and drops those without', () => {
    const ex = { start: '2026-12-14T10:00:00Z', end: '2026-12-14T11:00:00Z' };
    expect(tngSlotGenerate({ ...base, exclusions: [ex] }, 'UTC').length).toBe(14);
    const s = tngSlotGenerate({ ...base, exclusions: [{ ...ex, reason: 'Team meeting' }] }, 'UTC');
    expect(s.length).toBe(16);
    expect(s.filter((x) => !x.available).length).toBe(2);
    expect(s.find((x) => !x.available)!.reason).toBe('Team meeting');
  });

  it('has five hourly slots on the spring forward night and six on a normal one', () => {
    const night: TngSlotGenerator = { from: '2027-03-13', days: 2, workingHours: [{ from: '00:00', to: '06:00', days: [0, 1, 2, 3, 4, 5, 6] }], durationMin: 60, timeZone: NY };
    const byDay = tngSlotGroupByDay(tngSlotGenerate(night, NY), NY);
    expect(byDay.get('2027-03-13')!.length).toBe(6);
    expect(byDay.get('2027-03-14')!.length).toBe(5);
  });

  it('has seven hourly slots on the fall back night', () => {
    const night: TngSlotGenerator = { from: '2026-11-01', days: 1, workingHours: [{ from: '00:00', to: '06:00', days: [0] }], durationMin: 60, timeZone: NY };
    const slots = tngSlotGenerate(night, NY);
    expect(slots.length).toBe(7);
    expect(new Set(slots.map((s) => s.startMs)).size).toBe(7);
  });

  it('returns nothing for a bad start day or an empty window', () => {
    expect(tngSlotGenerate({ ...base, from: 'nope' }, 'UTC')).toEqual([]);
    expect(tngSlotGenerate({ ...base, workingHours: [{ from: '17:00', to: '09:00' }] }, 'UTC')).toEqual([]);
    expect(tngSlotGenerate({ ...base, durationMin: 600 }, 'UTC')).toEqual([]);
  });

  it('groups a late slot under the day of the displayed zone', () => {
    const s = tngSlotNormalize([{ start: '2026-12-14T23:30:00Z', end: '2026-12-15T00:00:00Z' }]);
    expect(tngSlotGroupByDay(s, 'Asia/Tokyo').has('2026-12-15')).toBe(true);
    expect(tngSlotGroupByDay(s, 'UTC').has('2026-12-14')).toBe(true);
  });
});

describe('slot normalisation', () => {
  it('drops invalid, empty and reversed slots and folds capacity 0 into unavailable', () => {
    const s = tngSlotNormalize([
      { start: 'x', end: '2026-12-14T10:00:00Z' },
      { start: '2026-12-14T10:00:00Z', end: '2026-12-14T10:00:00Z' },
      { start: '2026-12-14T11:00:00Z', end: '2026-12-14T10:00:00Z' },
      { start: '2026-12-14T12:00:00Z', end: '2026-12-14T12:30:00Z', capacity: 0 },
      { start: '2026-12-14T09:00:00Z', end: '2026-12-14T09:30:00Z' },
    ]);
    expect(s.length).toBe(2);
    expect(s[0].startMs).toBeLessThan(s[1].startMs);
    expect(s[1].available).toBe(false);
    expect(tngSlotNormalize([])).toEqual([]);
  });
});

@Component({
  imports: [TngSlotPicker],
  template: `<tng-slot-picker [generator]="gen" timeZone="UTC" now="2026-12-14T00:00:00Z" [disabledDates]="blocked" [disabledSlots]="held" [(value)]="value" (slotSelect)="selected.push($event.start)" />`,
})
class Host {
  gen: TngSlotGenerator = { from: '2026-12-14', days: 7, workingHours: [{ from: '09:00', to: '11:00' }], durationMin: 30, timeZone: 'UTC' };
  blocked = [{ date: '2026-12-16', reason: 'Holiday' }];
  held = [{ start: '2026-12-14T09:30:00Z', reason: 'Held' }];
  value = signal<string | null>(null);
  selected: string[] = [];
}

describe('TngSlotPicker', () => {
  function setup() {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    return { f, el, slots: () => Array.from(el.querySelectorAll<HTMLElement>('.tng-slots__slot')), days: () => Array.from(el.querySelectorAll<HTMLElement>('.tng-slots__day')) };
  }

  it('shows the first day with free slots and its times', () => {
    const { slots, days } = setup();
    expect(days().length).toBe(7);
    expect(slots().length).toBe(4);
  });

  it('picks a slot, sets the ISO model and emits', () => {
    const { f, slots } = setup();
    slots()[0].click();
    f.detectChanges();
    expect(f.componentInstance.value()).toBe('2026-12-14T09:00:00.000Z');
    expect(f.componentInstance.selected).toEqual(['2026-12-14T09:00:00.000Z']);
    expect(slots()[0].getAttribute('aria-selected')).toBe('true');
  });

  it('refuses a disabled slot and shows its reason', () => {
    const { f, slots } = setup();
    const held = slots()[1];
    expect(held.getAttribute('aria-disabled')).toBe('true');
    expect(held.getAttribute('title')).toBe('Held');
    held.click();
    f.detectChanges();
    expect(f.componentInstance.value()).toBeNull();
  });

  it('does not select a disabled day and says why when its day is shown', () => {
    const { f, days, el } = setup();
    const wed = days().find((d) => d.dataset['day'] === '2026-12-16')!;
    expect(wed.getAttribute('aria-disabled')).toBe('true');
    wed.click();
    f.detectChanges();
    expect(el.querySelectorAll('.tng-slots__slot').length).toBe(4);
  });

  it('shows the empty state for a day without slots', () => {
    const { f, days, el } = setup();
    days().find((d) => d.dataset['day'] === '2026-12-20')!.click();
    f.detectChanges();
    expect(el.querySelector('.tng-slots__empty')?.textContent).toContain('No times available');
    expect(el.querySelectorAll('.tng-slots__slot').length).toBe(0);
  });

  it('uses a roving tab stop and arrow keys between slots', () => {
    const { f, slots } = setup();
    expect(slots().filter((s) => s.tabIndex === 0).length).toBe(1);
    slots()[0].focus();
    slots()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    f.detectChanges();
    expect(document.activeElement).toBe(slots()[slots().length - 1]);
  });

  it('moves to the next week with the next button', () => {
    const { f, el } = setup();
    const before = el.querySelector('.tng-slots__title')!.textContent;
    (el.querySelectorAll('.tng-slots__navbtn')[1] as HTMLElement).click();
    f.detectChanges();
    expect(el.querySelector('.tng-slots__title')!.textContent).not.toBe(before);
  });
});

@Component({
  imports: [TngSlotPicker],
  template: `<tng-slot-picker
    [naive]="true"
    [showDayCount]="true"
    [groupByPeriod]="group"
    [slots]="slots"
    now="2026-12-14T00:00"
    [(value)]="value"
    (slotSelect)="selected.push($event)"
  />`,
})
class NaiveHost {
  group = true;
  slots = [
    { start: '2026-12-14T09:00', end: '2026-12-14T09:30' },
    { start: '2026-12-14T10:00', end: '2026-12-14T10:30' },
    { start: '2026-12-14T13:00', end: '2026-12-14T13:30' },
    { start: '2026-12-15T09:00', end: '2026-12-15T09:30' },
  ];
  value = signal<string | null>(null);
  selected: { start: string; end: string; timeZone: string }[] = [];
}

describe('TngSlotPicker naive mode, day counts and grouping', () => {
  function setup() {
    const f = TestBed.createComponent(NaiveHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    return { f, el, slots: () => Array.from(el.querySelectorAll<HTMLElement>('.tng-slots__slot')) };
  }

  it('keeps clock times as typed and emits a value with no offset or zone', () => {
    const { f, el, slots } = setup();
    expect(el.querySelector('.tng-slots__zone')).toBeNull();
    expect(slots().length).toBe(3);
    expect(slots()[0].textContent).toContain('9:00');
    slots()[2].click();
    f.detectChanges();
    expect(f.componentInstance.value()).toBe('2026-12-14T13:00');
    expect(f.componentInstance.selected[0]).toEqual({ start: '2026-12-14T13:00', end: '2026-12-14T13:30', timeZone: '' });
    expect(slots()[2].getAttribute('aria-selected')).toBe('true');
  });

  it('shows the number of free times on each day', () => {
    const { el } = setup();
    const counts = Array.from(el.querySelectorAll('.tng-slots__count')).map((c) => c.textContent!.trim());
    expect(counts).toEqual(['3', '1']);
  });

  it('starts a morning and an afternoon group', () => {
    const { el } = setup();
    const heads = Array.from(el.querySelectorAll('.tng-slots__group')).map((c) => c.textContent!.trim());
    expect(heads).toEqual(['Morning', 'Afternoon']);
  });

  it('shows a value set from outside', () => {
    const { f, slots } = setup();
    f.componentInstance.value.set('2026-12-14T10:00');
    f.detectChanges();
    expect(slots()[1].getAttribute('aria-selected')).toBe('true');
  });
});
