import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { TngRangeCalendar, TngRangeCalendarValue, TngRangeDayRule } from './range-calendar';

const d = (m: number, day: number) => new Date(2027, m - 1, day, 12);

@Component({
  imports: [TngRangeCalendar],
  template: `
    <tng-range-calendar
      [(value)]="value"
      [(month)]="month"
      [months]="months()"
      [minRange]="minRange()"
      [maxRange]="maxRange()"
      [dayRules]="rules()"
      [disabledDates]="disabled()"
      [min]="min()"
      (rangeSelect)="ranges.push($event)"
      (startSelect)="starts.push($event)"
      (visibleMonthChange)="monthChanges = monthChanges + 1"
    >
      @if (custom()) {
        <ng-template #day let-date let-ctx="ctx"><span class="mine" [attr.data-pos]="ctx.position">{{ ctx.day }}*</span></ng-template>
      }
    </tng-range-calendar>
  `,
})
class Host {
  value = signal<TngRangeCalendarValue>([null, null]);
  month = signal<Date | null>(new Date(2027, 2, 10));
  months = signal(2);
  minRange = signal(1);
  maxRange = signal(0);
  custom = signal(false);
  min = signal<Date | null>(null);
  disabled = signal<readonly (Date | { date: Date; reason?: string })[]>([]);
  rules = signal<((x: Date) => TngRangeDayRule | null) | null>(null);
  ranges: [Date, Date][] = [];
  starts: Date[] = [];
  monthChanges = 0;
}

describe('TngRangeCalendar', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    const flush = async () => {
      f.detectChanges();
      await f.whenStable();
      f.detectChanges();
    };
    const day = (key: string) => root.querySelector<HTMLElement>(`[data-key="${key}"]`)!;
    return { f, root, flush, day, h: f.componentInstance };
  }

  it('shows the configured number of months starting at the month input', async () => {
    const { root, h, flush } = await render();
    expect(root.querySelectorAll('.tng-rcal__month').length).toBe(2);
    expect(root.querySelector('.tng-rcal__title')?.textContent).toContain('March 2027');
    h.months.set(3);
    await flush();
    expect(root.querySelectorAll('.tng-rcal__month').length).toBe(3);
    expect(root.querySelectorAll('.tng-rcal__day').length).toBe(31 + 30 + 31);
  });

  it('click start then end sets the range, emits, and marks start, inside and end', async () => {
    const { day, h, flush } = await render();
    day('2027-03-10').click();
    await flush();
    expect(h.starts.length).toBe(1);
    expect(h.value()[0]?.getDate()).toBe(10);
    expect(h.value()[1]).toBeNull();
    day('2027-03-14').click();
    await flush();
    expect(h.ranges.length).toBe(1);
    expect(h.value()[1]?.getDate()).toBe(14);
    expect(day('2027-03-10').classList.contains('is-start')).toBe(true);
    expect(day('2027-03-12').classList.contains('is-inside')).toBe(true);
    expect(day('2027-03-14').classList.contains('is-end')).toBe(true);
    expect(day('2027-03-10').getAttribute('aria-label')).toContain('start');
  });

  it('an earlier day moves the start; the start again clears it; a third click starts anew', async () => {
    const { day, h, flush } = await render();
    day('2027-03-10').click();
    day('2027-03-08').click();
    await flush();
    expect(h.value()[0]?.getDate()).toBe(8);
    day('2027-03-08').click();
    await flush();
    expect(h.value()).toEqual([null, null]);
    day('2027-03-10').click();
    day('2027-03-12').click();
    day('2027-03-20').click();
    await flush();
    expect(h.value()[0]?.getDate()).toBe(20);
    expect(h.value()[1]).toBeNull();
  });

  it('minRange and maxRange refuse an end that is too near or too far and say why', async () => {
    const { day, h, root, flush } = await render();
    h.minRange.set(2);
    h.maxRange.set(4);
    await flush();
    day('2027-03-10').click();
    day('2027-03-11').click();
    await flush();
    expect(h.ranges.length).toBe(0);
    expect(root.querySelector('.tng-rcal__sr')?.textContent).toContain('between 2 and 4');
    day('2027-03-17').click();
    await flush();
    expect(h.ranges.length).toBe(0);
    day('2027-03-13').click();
    await flush();
    expect(h.ranges.length).toBe(1);
  });

  it('a disabled day cannot be picked and blocks a range across it (the end then becomes a new start)', async () => {
    const { day, h, flush } = await render();
    h.disabled.set([{ date: d(3, 12), reason: 'Booked' }]);
    await flush();
    expect(day('2027-03-12').classList.contains('is-disabled')).toBe(true);
    expect(day('2027-03-12').getAttribute('aria-label')).toContain('Booked');
    expect(day('2027-03-12').getAttribute('title')).toBe('Booked');
    day('2027-03-12').click();
    await flush();
    expect(h.starts.length).toBe(0);
    day('2027-03-10').click();
    day('2027-03-14').click();
    await flush();
    expect(h.ranges.length).toBe(0);
    expect(h.value()[0]?.getDate()).toBe(14);
  });

  it('noStart and noEnd rules: a turnover day can end a stay but not start one', async () => {
    const { day, h, flush } = await render();
    h.rules.set((x) => (x.getDate() === 15 ? { noStart: true, className: 'turnover' } : x.getDate() === 9 ? { noEnd: true } : null));
    await flush();
    expect(day('2027-03-15').classList.contains('turnover')).toBe(true);
    day('2027-03-15').click();
    await flush();
    expect(h.starts.length).toBe(0);
    day('2027-03-12').click();
    day('2027-03-15').click();
    await flush();
    expect(h.ranges.length).toBe(1);
  });

  it('min disables earlier days', async () => {
    const { day, h, flush } = await render();
    h.min.set(d(3, 10));
    await flush();
    expect(day('2027-03-09').classList.contains('is-disabled')).toBe(true);
    expect(day('2027-03-10').classList.contains('is-disabled')).toBe(false);
  });

  it('a hover after the start previews the days in between', async () => {
    const { day, flush, root } = await render();
    day('2027-03-10').click();
    await flush();
    day('2027-03-13').dispatchEvent(new MouseEvent('mouseenter'));
    await flush();
    expect(root.querySelectorAll('.tng-rcal__day.is-preview').length).toBe(3);
    root.querySelector('.tng-rcal__months')!.dispatchEvent(new MouseEvent('mouseleave'));
    await flush();
    expect(root.querySelectorAll('.tng-rcal__day.is-preview').length).toBe(0);
  });

  it('the #day template draws the cell content with the context', async () => {
    const { h, flush, day } = await render();
    h.custom.set(true);
    day('2027-03-10').click();
    await flush();
    expect(day('2027-03-10').querySelector('.mine')?.textContent).toBe('10*');
    expect(day('2027-03-10').querySelector<HTMLElement>('.mine')!.dataset['pos']).toBe('start');
    expect(day('2027-03-11').querySelector('.tng-rcal__num')).toBeNull();
  });

  it('next and previous move the month group and report it', async () => {
    const { root, flush, h } = await render();
    const [prev, next] = Array.from(root.querySelectorAll<HTMLButtonElement>('.tng-rcal__navbtn'));
    next.click();
    await flush();
    expect(root.querySelector('.tng-rcal__title')?.textContent).toContain('May 2027');
    expect(h.monthChanges).toBe(1);
    prev.click();
    prev.click();
    await flush();
    expect(root.querySelector('.tng-rcal__title')?.textContent).toContain('January 2027');
  });

  it('Escape drops a pending start; arrow keys move the roving focus', async () => {
    const { root, day, h, flush } = await render();
    day('2027-03-10').click();
    await flush();
    day('2027-03-10').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await flush();
    expect(day('2027-03-11').getAttribute('tabindex')).toBe('0');
    root.querySelector('.tng-rcal__months')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await flush();
    expect(h.value()).toEqual([null, null]);
  });

  it('a reversed or invalid value does not break rendering', async () => {
    const { h, flush, day } = await render();
    h.value.set([d(3, 14), d(3, 10)]);
    await flush();
    expect(day('2027-03-10').classList.contains('is-start')).toBe(true);
    h.value.set([new Date('x'), null]);
    await flush();
    expect(day('2027-03-10').classList.contains('is-start')).toBe(false);
  });
});
