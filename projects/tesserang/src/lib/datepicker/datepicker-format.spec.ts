import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngDatePickerValue, TngDatepicker } from './datepicker';
import { TngControlSize } from '../input-text/input-text';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngDatepicker, ReactiveFormsModule],
  template: `
    <tng-datepicker locale="en-US" [dateFormat]="pattern()" [size]="size()" [formControl]="control" (changed)="changes.push($event)" />
  `,
})
class Host {
  pattern = signal<string | null>('dd/mm/yy');
  size = signal<TngControlSize>(undefined);
  control = new FormControl<Date | null>(new Date(2026, 2, 5));
  changes: TngDatePickerValue[] = [];
}

describe('TngDatepicker dateFormat and size', () => {
  async function render() {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const input = () => f.nativeElement.querySelector('input') as HTMLInputElement;
    return { f, input };
  }
  async function show(f: { detectChanges(): void; whenStable(): Promise<unknown> }) {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  }

  it('shows the date with the pattern', async () => {
    const { f, input } = await render();
    expect(input().value).toBe('05/03/2026');
    f.componentInstance.pattern.set('yy-mm-dd');
    await show(f);
    expect(input().value).toBe('2026-03-05');
    f.componentInstance.pattern.set('mm/dd/yy');
    await show(f);
    expect(input().value).toBe('03/05/2026');
    f.componentInstance.pattern.set("DD, d MM 'at' y");
    await show(f);
    expect(input().value).toBe('Thursday, 5 March at 26');
  });

  it('reads typed text with the pattern', async () => {
    const { f, input } = await render();
    input().value = '31/12/2027';
    input().dispatchEvent(new Event('change'));
    await show(f);
    expect(f.componentInstance.control.value).toEqual(new Date(2027, 11, 31));
    f.componentInstance.pattern.set('mm/dd/yy');
    await show(f);
    input().value = '02/03/2028';
    input().dispatchEvent(new Event('change'));
    await show(f);
    expect(f.componentInstance.control.value).toEqual(new Date(2028, 1, 3));
  });

  it('keeps the old display when no pattern is set', async () => {
    const { f, input } = await render();
    f.componentInstance.pattern.set(null);
    await show(f);
    expect(input().value).toBe('03/05/2026');
  });

  it('adds size classes', async () => {
    const { f } = await render();
    const host = f.nativeElement.querySelector('tng-datepicker') as HTMLElement;
    expect(host.classList.contains('tng-datepicker-host--sm')).toBe(false);
    f.componentInstance.size.set('small');
    await show(f);
    expect(host.classList.contains('tng-datepicker-host--sm')).toBe(true);
    f.componentInstance.size.set('large');
    await show(f);
    expect(host.classList.contains('tng-datepicker-host--lg')).toBe(true);
  });
});
