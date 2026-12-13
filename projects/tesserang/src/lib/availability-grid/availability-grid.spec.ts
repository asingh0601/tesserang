import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngAvailabilityGrid } from './availability-grid';
import {
  TngAvailRange,
  tngAvailCellsToRanges,
  tngAvailCopyDay,
  tngAvailFormatTime,
  tngAvailMergeRanges,
  tngAvailPaint,
  tngAvailParseTime,
  tngAvailRangesToCells,
  tngAvailSafeStep,
  tngAvailSummary,
  tngAvailTotalMinutes,
} from './availability-logic';

describe('availability conversions', () => {
  it('parses and formats times, including the end of the day', () => {
    expect(tngAvailParseTime('09:30')).toBe(570);
    expect(tngAvailParseTime('24:00')).toBe(1440);
    expect(tngAvailParseTime('24:01')).toBeNull();
    expect(tngAvailParseTime('9:60')).toBeNull();
    expect(tngAvailParseTime('')).toBeNull();
    expect(tngAvailFormatTime(1440)).toBe('24:00');
    expect(tngAvailFormatTime(65)).toBe('01:05');
  });

  it('falls back to 30 minutes for a step that does not divide a day', () => {
    expect(tngAvailSafeStep(15)).toBe(15);
    expect(tngAvailSafeStep(7)).toBe(30);
    expect(tngAvailSafeStep(0)).toBe(30);
  });

  it('round trips ranges through cells and merges neighbouring cells', () => {
    const ranges: TngAvailRange[] = [
      { day: 1, from: '09:00', to: '12:00' },
      { day: 1, from: '13:00', to: '17:30' },
      { day: 6, from: '00:00', to: '24:00' },
    ];
    const cells = tngAvailRangesToCells(ranges, 30);
    expect(cells.length).toBe(7);
    expect(cells[1].filter(Boolean).length).toBe(6 + 9);
    expect(tngAvailCellsToRanges(cells, 30)).toEqual(ranges);
  });

  it('works for 15 and 60 minute steps', () => {
    const r: TngAvailRange[] = [{ day: 2, from: '10:15', to: '11:45' }];
    expect(tngAvailCellsToRanges(tngAvailRangesToCells(r, 15), 15)).toEqual(r);
    expect(tngAvailCellsToRanges(tngAvailRangesToCells([{ day: 2, from: '10:00', to: '12:00' }], 60), 60)).toEqual([{ day: 2, from: '10:00', to: '12:00' }]);
  });

  it('rounds a range that does not line up with the step to the nearest step', () => {
    // 09:10 to 10:20 with 30 minute cells: 09:00 cell has 20 of 30 minutes (on), 10:00 cell has 20 (on).
    const back = tngAvailCellsToRanges(tngAvailRangesToCells([{ day: 1, from: '09:10', to: '10:20' }], 30), 30);
    expect(back).toEqual([{ day: 1, from: '09:00', to: '10:30' }]);
    // 10 of 30 minutes of a cell is not enough.
    expect(tngAvailCellsToRanges(tngAvailRangesToCells([{ day: 1, from: '09:20', to: '09:40' }], 30), 30)).toEqual([]);
  });

  it('ignores invalid, reversed, zero length and out of range ranges', () => {
    const cells = tngAvailRangesToCells(
      [
        { day: 1, from: '10:00', to: '10:00' },
        { day: 1, from: '12:00', to: '11:00' },
        { day: 9, from: '10:00', to: '11:00' },
        { day: 1, from: 'bad', to: '11:00' },
      ],
      30,
    );
    expect(tngAvailCellsToRanges(cells, 30)).toEqual([]);
    expect(tngAvailRangesToCells(null, 30)[0].length).toBe(48);
  });

  it('merges overlapping and touching ranges and sorts them', () => {
    const merged = tngAvailMergeRanges([
      { day: 2, from: '13:00', to: '15:00' },
      { day: 2, from: '09:00', to: '11:00' },
      { day: 2, from: '10:30', to: '12:00' },
      { day: 2, from: '12:00', to: '12:30' },
      { day: 0, from: '08:00', to: '09:00' },
    ]);
    expect(merged).toEqual([
      { day: 0, from: '08:00', to: '09:00' },
      { day: 2, from: '09:00', to: '12:30' },
      { day: 2, from: '13:00', to: '15:00' },
    ]);
    expect(tngAvailMergeRanges([])).toEqual([]);
  });

  it('paints a rectangle, never touches locked cells and does not mutate its input', () => {
    const cells = tngAvailRangesToCells([], 60);
    const locked = tngAvailRangesToCells([{ day: 1, from: '10:00', to: '11:00' }], 60);
    const next = tngAvailPaint(cells, { days: [1, 2], from: 9, to: 11 }, true, locked);
    expect(next[1].slice(9, 12)).toEqual([true, false, true]);
    expect(next[2].slice(9, 12)).toEqual([true, true, true]);
    expect(cells[1][9]).toBe(false);
    expect(tngAvailPaint(next, { days: [2], from: 11, to: 9 }, false)[2].slice(9, 12)).toEqual([false, false, false]);
  });

  it('copies a day onto others', () => {
    const cells = tngAvailRangesToCells([{ day: 1, from: '09:00', to: '10:00' }], 60);
    const next = tngAvailCopyDay(cells, 1, [2, 3, 1]);
    expect(tngAvailCellsToRanges(next, 60).map((r) => r.day)).toEqual([1, 2, 3]);
    expect(tngAvailCopyDay(cells, 9, [2])[2].some(Boolean)).toBe(false);
  });

  it('sums minutes once and summarises grouped days', () => {
    const r: TngAvailRange[] = [1, 2, 3, 4, 5].map((day) => ({ day, from: '09:00', to: '17:00' }));
    r.push({ day: 6, from: '10:00', to: '12:00' }, { day: 6, from: '11:00', to: '13:00' });
    expect(tngAvailTotalMinutes(r)).toBe(5 * 480 + 180);
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    expect(tngAvailSummary(r, names, [1, 2, 3, 4, 5, 6, 0])).toBe('Mon–Fri 09:00–17:00; Sat 10:00–13:00');
    expect(tngAvailSummary([], names, [0, 1, 2, 3, 4, 5, 6])).toBe('');
  });
});

@Component({
  imports: [TngAvailabilityGrid],
  template: `<tng-availability-grid [(value)]="value" [step]="60" dayStart="08:00" dayEnd="12:00" [weekStart]="1" [locked]="locked" (changed)="changes.push($event)" />`,
})
class Host {
  value = signal<TngAvailRange[]>([{ day: 1, from: '09:00', to: '10:00' }]);
  locked: TngAvailRange[] = [{ day: 3, from: '08:00', to: '09:00' }];
  changes: TngAvailRange[][] = [];
}

describe('TngAvailabilityGrid', () => {
  function setup() {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const cell = (c: number, s: number) => el.querySelector<HTMLElement>(`[data-c="${c}"][data-s="${s}"]`)!;
    return { f, el, cell };
  }

  it('renders seven day columns and only the shown hours', () => {
    const { el } = setup();
    expect(el.querySelectorAll('.tng-avail__cell').length).toBe(7 * 4);
    expect(el.querySelectorAll('[role="columnheader"]').length).toBe(8);
  });

  it('marks cells from the value and starts the week on Monday', () => {
    const { cell } = setup();
    expect(cell(0, 9).getAttribute('aria-selected')).toBe('true');
    expect(cell(0, 8).getAttribute('aria-selected')).toBe('false');
    expect(cell(1, 9).getAttribute('aria-selected')).toBe('false');
  });

  it('toggles a cell with the keyboard and updates the model and output', () => {
    const { f, cell } = setup();
    const c = cell(1, 10);
    c.focus();
    c.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.value()).toEqual([
      { day: 1, from: '09:00', to: '10:00' },
      { day: 2, from: '10:00', to: '11:00' },
    ]);
    expect(f.componentInstance.changes.length).toBe(1);
    cell(1, 10).dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.value().length).toBe(1);
  });

  it('selects a range with shift+arrows and applies it with space', () => {
    const { f, cell } = setup();
    cell(2, 8).focus();
    const key = (k: string, shift = false) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey: shift, bubbles: true }));
    key('ArrowDown', true);
    key('ArrowDown', true);
    key('ArrowRight', true);
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('.tng-avail__cell--pon').length).toBe(6);
    key(' ');
    f.detectChanges();
    const r = f.componentInstance.value();
    expect(r.filter((x) => x.day === 3 || x.day === 4).length).toBe(2);
  });

  it('cancels a keyboard range with Escape', () => {
    const { f, cell } = setup();
    cell(2, 8).focus();
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true }));
    f.detectChanges();
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('.tng-avail__cell--pon').length).toBe(0);
  });

  it('does not paint a locked cell', () => {
    const { f, cell } = setup();
    const c = cell(2, 8); // Wednesday 08:00 is locked
    expect(c.getAttribute('aria-disabled')).toBe('true');
    c.focus();
    c.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.value().some((r) => r.day === 3)).toBe(false);
  });

  it('paints with the pointer: the first cell decides the mode', () => {
    const { f, cell } = setup();
    const grid = f.nativeElement.querySelector('.tng-avail__grid') as HTMLElement;
    const down = (el: HTMLElement) => el.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    down(cell(0, 9)); // filled: erasing
    grid.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    f.detectChanges();
    expect(f.componentInstance.value()).toEqual([]);
  });

  it('copies a day and clears everything through the public API', () => {
    const { f } = setup();
    const grid = f.debugElement.children[0].componentInstance as TngAvailabilityGrid;
    grid.copyDay(1, [2, 3]);
    f.detectChanges();
    expect(f.componentInstance.value().map((r) => r.day)).toEqual([1, 2, 3]);
    grid.clearDay(2);
    f.detectChanges();
    expect(f.componentInstance.value().map((r) => r.day)).toEqual([1, 3]);
    grid.clearAll();
    f.detectChanges();
    expect(f.componentInstance.value()).toEqual([]);
  });

  it('shows a summary and an empty text', () => {
    const { f, el } = setup();
    expect(el.querySelector('.tng-avail__summary')!.textContent).toContain('Mon');
    (f.debugElement.children[0].componentInstance as TngAvailabilityGrid).clearAll();
    f.detectChanges();
    expect(el.querySelector('.tng-avail__summary')!.textContent).toContain('No availability set');
  });
});
