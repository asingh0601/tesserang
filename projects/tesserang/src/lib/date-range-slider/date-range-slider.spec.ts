import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngDateRangeSlider, TngRangeValue } from './date-range-slider';
import {
  clampRange,
  formatTimeValue,
  fromDayNumber,
  histogramBars,
  histogramHeights,
  MAX_BARS,
  moveHandle,
  parseDateValue,
  parseTimeValue,
  snapValue,
  toDayNumber,
} from './range-slider-math';

const o = { min: 0, max: 100, step: 5, minGap: 0, pushable: false };

describe('range slider maths', () => {
  it('clamps and orders a range', () => {
    expect(clampRange(-10, 500, 0, 100)).toEqual([0, 100]);
    expect(clampRange(80, 20, 0, 100)).toEqual([20, 80]);
    expect(clampRange(null, 40, 0, 100)).toEqual([0, 40]);
  });

  it('snaps to the step from min and keeps max reachable', () => {
    expect(snapValue(52, 0, 100, 5)).toBe(50);
    expect(snapValue(53, 0, 100, 5)).toBe(55);
    expect(snapValue(7, 3, 100, 5)).toBe(8);
    expect(snapValue(0.3, 0, 1, 0.1)).toBe(0.3);
    expect(snapValue(98, 0, 99, 5)).toBe(99);
    expect(snapValue(-20, 0, 100, 5)).toBe(0);
  });

  it('stops a handle at the other one minus the gap', () => {
    expect(moveHandle([20, 60], 0, 90, { ...o, minGap: 10 })).toEqual([50, 60]);
    expect(moveHandle([20, 60], 1, 10, { ...o, minGap: 10 })).toEqual([20, 30]);
    expect(moveHandle([20, 60], 0, 40, o)).toEqual([40, 60]);
  });

  it('pushes the other handle when pushable and stops at the ends', () => {
    const p = { ...o, minGap: 10, pushable: true };
    expect(moveHandle([20, 60], 0, 70, p)).toEqual([70, 80]);
    expect(moveHandle([20, 60], 0, 100, p)).toEqual([90, 100]);
    expect(moveHandle([20, 60], 1, 10, p)).toEqual([0, 10]);
    expect(moveHandle([20, 60], 1, 25, p)).toEqual([15, 25]);
  });

  it('keeps values inside the bounds', () => {
    expect(moveHandle([20, 60], 1, 500, o)).toEqual([20, 100]);
    expect(moveHandle([20, 60], 0, -50, o)).toEqual([0, 60]);
  });

  it('does date step maths in whole local days across a daylight-saving change', () => {
    const a = new Date(2026, 2, 7); // local midnight
    const b = new Date(2026, 2, 9);
    expect(toDayNumber(b) - toDayNumber(a)).toBe(2);
    const back = fromDayNumber(toDayNumber(a) + 2);
    expect([back.getFullYear(), back.getMonth(), back.getDate(), back.getHours()]).toEqual([2026, 2, 9, 0]);
    // Weekly steps counted from the minimum.
    const min = toDayNumber(new Date(2026, 0, 1));
    const max = toDayNumber(new Date(2026, 11, 31));
    const v = snapValue(min + 10, min, max, 7);
    expect(v - min).toBe(7);
    expect(snapValue(min + 11, min, max, 7) - min).toBe(14);
  });

  it('parses dates and times', () => {
    expect(parseDateValue('2026-03-08')).toBe(toDayNumber(new Date(2026, 2, 8)));
    expect(parseDateValue(new Date(2026, 2, 8, 23, 59))).toBe(toDayNumber(new Date(2026, 2, 8)));
    expect(parseDateValue('nope')).toBeNull();
    expect(parseTimeValue('09:30')).toBe(570);
    expect(parseTimeValue('9:5')).toBeNull();
    expect(formatTimeValue(570)).toBe('09:30');
  });

  it('scales histogram bars to the tallest and tolerates bad values', () => {
    expect(histogramHeights([2, 4, 1])).toEqual([0.5, 1, 0.25]);
    expect(histogramHeights([0, -3, NaN, 'x'])).toEqual([0, 0, 0, 0]);
    expect(histogramHeights(null)).toEqual([]);
  });
});

@Component({
  imports: [TngDateRangeSlider, FormsModule, ReactiveFormsModule],
  template: `
    <tng-date-range-slider id="n" [(value)]="num" [min]="0" [max]="100" [step]="5" [minGap]="10" ariaLabel="Price" (changed)="committed.push($event)" />
    <tng-date-range-slider id="d" type="date" [min]="'2026-01-01'" [max]="'2026-01-31'" [formControl]="dates" ariaLabel="Stay" />
    <tng-date-range-slider id="m" [(ngModel)]="model" [disabled]="off()" [ticks]="3" ariaLabel="Model" />
  `,
})
class Host {
  num = signal<TngRangeValue | null>([20, 60]);
  dates = new FormControl<TngRangeValue | null>(['2026-01-05', '2026-01-10']);
  model: TngRangeValue | null = [10, 90];
  off = signal(false);
  committed: TngRangeValue[] = [];
}

describe('TngDateRangeSlider', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const handles = (f: { nativeElement: HTMLElement }, id: string) => Array.from(f.nativeElement.querySelectorAll(`#${id} .tng-drs__handle`)) as HTMLElement[];
  const key = (el: HTMLElement, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

  it('gives each handle slider semantics with formatted text', async () => {
    const f = await render();
    const [a, b] = handles(f, 'n');
    expect(a.getAttribute('role')).toBe('slider');
    expect(a.getAttribute('aria-valuenow')).toBe('20');
    expect(a.getAttribute('aria-valuemax')).toBe('50');
    expect(b.getAttribute('aria-valuemin')).toBe('30');
    expect(b.getAttribute('aria-label')).toBe('Price end');
    const d = handles(f, 'd')[0];
    expect(d.getAttribute('aria-valuetext')).toMatch(/Jan/);
  });

  it('moves with the keyboard, honours the gap and commits', async () => {
    const f = await render();
    const [a, b] = handles(f, 'n');
    key(a, 'ArrowRight');
    f.detectChanges();
    expect(f.componentInstance.num()).toEqual([25, 60]);
    key(a, 'End');
    f.detectChanges();
    expect(f.componentInstance.num()).toEqual([50, 60]);
    key(b, 'Home');
    f.detectChanges();
    expect(f.componentInstance.num()).toEqual([50, 60]);
    key(b, 'PageDown');
    f.detectChanges();
    expect(f.componentInstance.num()).toEqual([50, 60]);
    key(a, 'Home');
    f.detectChanges();
    expect(f.componentInstance.num()).toEqual([0, 60]);
    expect(f.componentInstance.committed.length).toBe(5);
  });

  it('works with reactive forms and returns Dates for date sliders', async () => {
    const f = await render();
    const [a] = handles(f, 'd');
    key(a, 'ArrowRight');
    f.detectChanges();
    const v = f.componentInstance.dates.value as [Date, Date];
    expect(v[0]).toBeInstanceOf(Date);
    expect([v[0].getMonth(), v[0].getDate()]).toEqual([0, 6]);
    f.componentInstance.dates.setValue(['2026-01-20', '2026-01-25']);
    f.detectChanges();
    expect(handles(f, 'd')[0].getAttribute('aria-valuenow')).toBe(String(toDayNumber(new Date(2026, 0, 20))));
    f.componentInstance.dates.disable();
    f.detectChanges();
    expect((f.nativeElement.querySelector('#d') as HTMLElement).classList.contains('tng-disabled')).toBe(true);
  });

  it('works with ngModel, draws ticks and ignores input when disabled', async () => {
    const f = await render();
    expect(f.nativeElement.querySelectorAll('#m .tng-drs__tick').length).toBe(3);
    f.componentInstance.off.set(true);
    f.detectChanges();
    const [a] = handles(f, 'm');
    expect(a.getAttribute('aria-disabled')).toBe('true');
    key(a, 'ArrowRight');
    f.detectChanges();
    expect(f.componentInstance.model).toEqual([10, 90]);
  });
});

@Component({
  imports: [TngDateRangeSlider],
  template: `<tng-date-range-slider [type]="t" [ticks]="ticks" [histogram]="hist" locale="not a locale!!" [value]="v" [step]="st" [min]="mn" [max]="mx" />`,
})
// eslint-disable-next-line @typescript-eslint/no-explicit-any
class HostileHost {
  t: any = 'date';
  ticks: any = 1e9;
  hist: any = new Array(300_000).fill(1);
  v: any = ['<b>x</b>', NaN];
  st: any = NaN;
  mn: any = 'junk';
  mx: any = new Date(NaN);
}

describe('TngDateRangeSlider hostile input', () => {
  it('handles a huge histogram, a huge tick count, a malformed locale and junk values', () => {
    expect(histogramHeights(new Array(300_000).fill(2)).length).toBe(300_000);
    expect(histogramBars(new Array(300_000).fill(2)).length).toBe(MAX_BARS);
    for (const t of ['date', 'time', 'number']) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [HostileHost] });
      const f = TestBed.createComponent(HostileHost);
      f.componentInstance.t = t;
      expect(() => f.detectChanges()).not.toThrow();
      expect((f.nativeElement as HTMLElement).querySelectorAll('b').length).toBe(0);
      expect((f.nativeElement as HTMLElement).querySelectorAll('.tng-drs__ticklabel').length).toBeLessThanOrEqual(200);
    }
  });
});
