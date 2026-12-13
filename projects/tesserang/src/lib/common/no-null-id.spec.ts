import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCheckbox } from '../checkbox/checkbox';
import { TngTimePicker } from '../time-picker/time-picker';
import { TngDatepicker } from '../datepicker/datepicker';

@Component({
  selector: 'tng-test-ids',
  imports: [TngCheckbox, TngTimePicker, TngDatepicker],
  changeDetection: ChangeDetectionStrategy.Default,
  template: `
    <tng-checkbox [binary]="true" />
    <tng-time-picker />
    <tng-datepicker />
    <tng-checkbox [binary]="true" inputId="named-box" />
  `,
})
class Host {}

describe('inputId not set', () => {
  it('never renders id="null" and only uses an id when asked', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[id="null"]')).toBeNull();
    expect(el.querySelector('#named-box')).not.toBeNull();
    const ids = Array.from(el.querySelectorAll('input[id]')).map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
