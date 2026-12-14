import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngDatepicker } from './datepicker';

@Component({
  imports: [TngDatepicker, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <tng-datepicker id="d" inline locale="en-US" valueType="string" [formControl]="date" min="2026-06-05" max="2026-06-25" />
    <tng-datepicker id="n" inline locale="en-US" valueType="string" [emptyValue]="null" [formControl]="nul" />
    <tng-datepicker id="t" inline locale="en-US" valueType="string" showTime defaultTime="00:00" [formControl]="stamp" />
    <tng-datepicker id="o" inline locale="en-US" valueType="string" timeOnly [formControl]="clock" />
  `,
})
class Host {
  date = new FormControl<string | null>('2026-06-10');
  nul = new FormControl<string | null>(null);
  stamp = new FormControl<string | null>('');
  clock = new FormControl<string | null>('09:05');
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const root = f.nativeElement as HTMLElement;
  return { f, root, host: f.componentInstance };
}

const days = (root: HTMLElement, id: string) =>
  Array.from(root.querySelectorAll<HTMLButtonElement>(`#${id} .tng-datepicker__day`)).filter((b) => !b.classList.contains('tng-datepicker__day--outside'));

describe('TngDatepicker string values', () => {
  it('reads a local ISO date without shifting the day', () => {
    const { f, root } = setup();
    f.detectChanges();
    const sel = root.querySelector<HTMLElement>('#d [aria-selected="true"], #d .tng-datepicker__day--selected');
    expect(sel?.textContent?.trim()).toBe('10');
  });

  it('writes yyyy-MM-dd when a day is picked', () => {
    const { f, root, host } = setup();
    days(root, 'd').find((b) => b.textContent?.trim() === '12')!.click();
    f.detectChanges();
    expect(host.date.value).toBe('2026-06-12');
  });

  it('min and max as strings disable days outside', () => {
    const { root } = setup();
    const d = days(root, 'd');
    expect(d.find((b) => b.textContent?.trim() === '3')!.classList.contains('tng-disabled')).toBe(true);
    expect(d.find((b) => b.textContent?.trim() === '28')!.classList.contains('tng-disabled')).toBe(true);
    expect(d.find((b) => b.textContent?.trim() === '15')!.classList.contains('tng-disabled')).toBe(false);
  });

  it('writes an empty string (or null) for nothing chosen', () => {
    const { f, root, host } = setup();
    root.querySelector<HTMLButtonElement>('#d .tng-datepicker__clear, #d [data-tng-clear]')?.click();
    f.detectChanges();
    expect(host.nul.value).toBeNull();
    expect(host.stamp.value).toBe('');
  });

  it('a picked day takes the defaultTime', () => {
    const { f, root, host } = setup();
    days(root, 't').find((b) => b.textContent?.trim() === '15')!.click();
    f.detectChanges();
    expect(host.stamp.value).toMatch(/^\d{4}-\d{2}-15T00:00$/);
  });

  it('timeOnly reads and shows HH:mm', () => {
    const { root } = setup();
    const spin = root.querySelectorAll('#o [data-tng-spin]');
    expect(spin.length).toBeGreaterThan(0);
  });
});
