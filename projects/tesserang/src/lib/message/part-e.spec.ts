import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TngClearable } from '../clearable/clearable';
import { TngGauge } from '../sparkline/gauge';
import { TngIcon } from '../shell/icon';
import { TngTag } from '../tag/tag';
import { TngTimePicker } from '../time-picker/time-picker';
import { TngMessage } from './message';

describe('Part E: message, tag, icon, gauge, time picker, clearable', () => {
  it('message role: auto, forced and none', () => {
    const f = TestBed.createComponent(TngMessage);
    f.componentRef.setInput('severity', 'warn');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.getAttribute('role')).toBe('alert');
    f.componentRef.setInput('role', 'none');
    f.detectChanges();
    expect(el.hasAttribute('role')).toBe(false);
    f.componentRef.setInput('role', 'status');
    f.detectChanges();
    expect(el.getAttribute('role')).toBe('status');
  });

  it('message iconSpin spins the severity icon and a custom icon', () => {
    const f = TestBed.createComponent(TngMessage);
    f.componentRef.setInput('iconSpin', true);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('svg.tng-message__icon--spin')).not.toBeNull();
    f.componentRef.setInput('icon', 'search');
    f.detectChanges();
    expect(el.querySelector('tng-icon.tng-icon--spin')).not.toBeNull();
  });

  it('icon spin adds its class', () => {
    const f = TestBed.createComponent(TngIcon);
    f.componentRef.setInput('name', 'search');
    f.componentRef.setInput('spin', true);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).classList.contains('tng-icon--spin')).toBe(true);
  });

  it('tag minWidth and iconSpin', () => {
    const f = TestBed.createComponent(TngTag);
    f.componentRef.setInput('minWidth', '6rem');
    f.componentRef.setInput('icon', 'search');
    f.componentRef.setInput('iconSpin', true);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.style.minWidth).toBe('6rem');
    expect(el.classList.contains('tng-tag--fixed')).toBe(true);
    expect(el.querySelector('.tng-icon--spin')).not.toBeNull();
  });

  it('gauge width is a CSS length and defaults to the --tng-gauge-size variable', () => {
    const f = TestBed.createComponent(TngGauge);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.style.width).toContain('--tng-gauge-size');
    f.componentRef.setInput('width', '6rem');
    f.detectChanges();
    expect(el.style.width).toBe('6rem');
  });

  it('time picker emptyValue applies to string values only', () => {
    const f = TestBed.createComponent(TngTimePicker);
    f.componentRef.setInput('valueType', 'string');
    f.componentRef.setInput('emptyValue', '');
    f.detectChanges();
    const seen: unknown[] = [];
    f.componentInstance.changed.subscribe((v) => seen.push(v));
    f.componentInstance.writeValue('09:30');
    f.detectChanges();
    (f.componentInstance as unknown as { set(p: null): void }).set(null);
    expect(seen).toEqual(['']);
    f.componentRef.setInput('emptyValue', null);
    f.detectChanges();
    (f.componentInstance as unknown as { set(p: null): void }).set(null);
    expect(seen).toEqual(['', null]);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngClearable, FormsModule],
  template: `<tng-clearable (cleared)="n = n + 1"><input class="tng-inputtext" [(ngModel)]="q" /></tng-clearable>`,
})
class ClearHost {
  q = 'abc';
  n = 0;
}

describe('tng-clearable (cleared)', () => {
  it('emits only when the button is pressed', async () => {
    const f = TestBed.createComponent(ClearHost);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const input = el.querySelector('input') as HTMLInputElement;
    input.value = 'x';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(f.componentInstance.n).toBe(0);
    (el.querySelector('.tng-clearable__btn') as HTMLElement).click();
    expect(f.componentInstance.n).toBe(1);
    expect(f.componentInstance.q).toBe('');
  });
});
