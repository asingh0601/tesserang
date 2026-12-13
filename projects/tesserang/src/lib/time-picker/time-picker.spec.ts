import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngTimePicker } from './time-picker';
import { TngDatepicker } from '../datepicker/datepicker';
import { tngFormatTime, tngParseTime } from './time-utils';

@Component({
  imports: [TngTimePicker, TngDatepicker, FormsModule, ReactiveFormsModule],
  template: `
    <tng-time-picker id="a" inline [(ngModel)]="date" [hourFormat]="fmt()" [showSeconds]="secs()" [stepMinute]="step()" [min]="min()" [max]="max()" />
    <tng-time-picker id="s" inline valueType="string" [formControl]="str" />
    <tng-time-picker id="p" [(ngModel)]="typed" />
    <tng-datepicker id="d" inline showTime [(ngModel)]="dt" />
    <tng-datepicker id="plain" inline [(ngModel)]="plain" />
  `,
})
class Host {
  date: Date | null = new Date(2024, 0, 15, 9, 5, 0);
  fmt = signal<12 | 24>(24);
  secs = signal(false);
  step = signal(1);
  min = signal<string | null>(null);
  max = signal<string | null>(null);
  str = new FormControl<string | null>('08:30');
  typed: Date | null = null;
  dt: Date | null = new Date(2024, 2, 10, 14, 45, 0);
  plain: Date | null = null;
}

async function render() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const spin = (root: HTMLElement, sel: string, kind: string) => root.querySelector(`${sel} [data-kind="${kind}"]`) as HTMLElement;
const key = (el: HTMLElement, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

describe('time helpers', () => {
  it('parses lenient input', () => {
    expect(tngParseTime('14:05')).toEqual({ h: 14, m: 5, s: 0 });
    expect(tngParseTime('9:30 pm')).toEqual({ h: 21, m: 30, s: 0 });
    expect(tngParseTime('930pm')).toEqual({ h: 21, m: 30, s: 0 });
    expect(tngParseTime('0930')).toEqual({ h: 9, m: 30, s: 0 });
    expect(tngParseTime('9 pm')).toEqual({ h: 21, m: 0, s: 0 });
    expect(tngParseTime('12am')).toEqual({ h: 0, m: 0, s: 0 });
    expect(tngParseTime('12:00 PM')).toEqual({ h: 12, m: 0, s: 0 });
    expect(tngParseTime('7:15:30')).toEqual({ h: 7, m: 15, s: 30 });
    expect(tngParseTime('25:00')).toBeNull();
    expect(tngParseTime('13pm')).toBeNull();
    expect(tngParseTime('9:75')).toBeNull();
    expect(tngParseTime('soon')).toBeNull();
  });

  it('formats 12 and 24 hour', () => {
    expect(tngFormatTime({ h: 0, m: 5, s: 0 }, 12)).toBe('12:05 AM');
    expect(tngFormatTime({ h: 21, m: 30, s: 9 }, 12, true)).toBe('9:30:09 PM');
    expect(tngFormatTime({ h: 21, m: 30, s: 9 }, 24)).toBe('21:30');
  });
});

describe('tng-time-picker', () => {
  it('shows the Date value in the spinner and writes spinner changes back', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    expect(spin(el, '#a', 'h').textContent?.trim()).toBe('09');
    expect(spin(el, '#a', 'm').textContent?.trim()).toBe('05');
    key(spin(el, '#a', 'm'), 'ArrowUp');
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.date?.getMinutes()).toBe(6);
    expect(f.componentInstance.date?.getHours()).toBe(9);
    // date part is kept
    expect(f.componentInstance.date?.getFullYear()).toBe(2024);
    expect(f.componentInstance.date?.getDate()).toBe(15);
  });

  it('keyboard: steps, wraps, page, Home/End and typed digits', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    f.componentInstance.step.set(15);
    f.detectChanges();
    const m = spin(el, '#a', 'm');
    key(m, 'ArrowUp');
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.date?.getMinutes()).toBe(15); // 5 -> next multiple of 15
    key(m, 'End');
    expect(f.componentInstance.date?.getMinutes()).toBe(59);
    key(m, 'ArrowUp');
    expect(f.componentInstance.date?.getMinutes()).toBe(0); // wraps without touching the hour
    expect(f.componentInstance.date?.getHours()).toBe(9);
    const h = spin(el, '#a', 'h');
    key(h, '2');
    key(h, '3');
    expect(f.componentInstance.date?.getHours()).toBe(23);
    key(h, 'Home');
    expect(f.componentInstance.date?.getHours()).toBe(0);
    key(h, 'ArrowDown');
    expect(f.componentInstance.date?.getHours()).toBe(23);
  });

  it('12 hour clock has an AM/PM column that keeps the hour', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    f.componentInstance.fmt.set(12);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(spin(el, '#a', 'h').textContent?.trim()).toBe('09');
    const p = spin(el, '#a', 'p');
    expect(p.textContent?.trim()).toBe('AM');
    key(p, 'ArrowUp');
    f.detectChanges();
    expect(f.componentInstance.date?.getHours()).toBe(21);
    expect(p.textContent?.trim()).toBe('PM');
    key(spin(el, '#a', 'h'), 'a');
    expect(f.componentInstance.date?.getHours()).toBe(9);
    key(spin(el, '#a', 'h'), 'p');
    expect(f.componentInstance.date?.getHours()).toBe(21);
    // 12 PM then up wraps to 1 PM, not into the morning
    key(spin(el, '#a', 'h'), '1');
    key(spin(el, '#a', 'h'), '2');
    expect(f.componentInstance.date?.getHours()).toBe(12);
    key(spin(el, '#a', 'h'), 'ArrowUp');
    expect(f.componentInstance.date?.getHours()).toBe(13);
  });

  it('clamps to min and max', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    f.componentInstance.min.set('08:00');
    f.componentInstance.max.set('10:30');
    f.detectChanges();
    await f.whenStable();
    key(spin(el, '#a', 'h'), 'End');
    expect(f.componentInstance.date?.getHours()).toBe(10);
    expect(f.componentInstance.date?.getMinutes()).toBe(30);
    key(spin(el, '#a', 'h'), 'Home');
    expect(f.componentInstance.date?.getHours()).toBe(8);
    expect(f.componentInstance.date?.getMinutes()).toBe(0);
  });

  it('string mode reads and writes HH:mm through a reactive control', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    expect(spin(el, '#s', 'h').textContent?.trim()).toBe('08');
    key(spin(el, '#s', 'h'), 'ArrowUp');
    f.detectChanges();
    expect(f.componentInstance.str.value).toBe('09:30');
    f.componentInstance.str.setValue('23:59');
    f.detectChanges();
    expect(spin(el, '#s', 'h').textContent?.trim()).toBe('23');
    f.componentInstance.str.disable();
    f.detectChanges();
    expect(spin(el, '#s', 'h').getAttribute('aria-disabled')).toBe('true');
  });

  it('typed text is parsed leniently and bad text reverts', async () => {
    const f = await render();
    const input = (f.nativeElement as HTMLElement).querySelector('#p input') as HTMLInputElement;
    input.value = '9:30 pm';
    input.dispatchEvent(new Event('change'));
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.typed?.getHours()).toBe(21);
    expect(f.componentInstance.typed?.getMinutes()).toBe(30);
    expect(input.value).toBe('21:30');
    input.value = 'nonsense';
    input.dispatchEvent(new Event('change'));
    f.detectChanges();
    expect(input.value).toBe('21:30');
    expect(f.componentInstance.typed?.getHours()).toBe(21);
    input.value = '';
    input.dispatchEvent(new Event('change'));
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.typed).toBeNull();
  });

  it('popup opens on click, with combobox ARIA, and closes on Escape', async () => {
    const f = await render();
    const input = (f.nativeElement as HTMLElement).querySelector('#p input') as HTMLInputElement;
    expect(input.getAttribute('role')).toBe('combobox');
    input.click();
    f.detectChanges();
    expect(input.getAttribute('aria-expanded')).toBe('true');
    const panel = document.body.querySelector(':scope > .tng-overlay-pane .tng-time-picker__panel') as HTMLElement;
    expect(panel).toBeTruthy();
    expect(panel.getAttribute('role')).toBe('dialog');
    key(panel.querySelector('[data-tng-spin]') as HTMLElement, 'Escape');
    f.detectChanges();
    expect(document.body.querySelector(':scope > .tng-overlay-pane .tng-time-picker__panel')).toBeNull();
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('tng-datepicker with time', () => {
  it('showTime shows the value date and time and writes the time back', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    expect(spin(el, '#d', 'h').textContent?.trim()).toBe('14');
    expect(spin(el, '#d', 'm').textContent?.trim()).toBe('45');
    key(spin(el, '#d', 'h'), 'ArrowUp');
    f.detectChanges();
    await f.whenStable();
    const v = f.componentInstance.dt as Date;
    expect([v.getFullYear(), v.getMonth(), v.getDate(), v.getHours(), v.getMinutes()]).toEqual([2024, 2, 10, 15, 45]);
    // picking another day keeps the time
    const day = el.querySelector('#d [data-date="2024-3-20"]') as HTMLElement;
    day.click();
    f.detectChanges();
    await f.whenStable();
    const w = f.componentInstance.dt as Date;
    expect([w.getDate(), w.getHours(), w.getMinutes()]).toEqual([20, 15, 45]);
  });

  it('without showTime the value stays a plain date and no spinner shows', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('#plain .tng-time')).toBeNull();
    const day = el.querySelector('#plain .tng-datepicker__day:not(.tng-datepicker__day--outside)') as HTMLElement;
    day.click();
    f.detectChanges();
    await f.whenStable();
    const v = f.componentInstance.plain as Date;
    expect([v.getHours(), v.getMinutes(), v.getSeconds()]).toEqual([0, 0, 0]);
  });
});
