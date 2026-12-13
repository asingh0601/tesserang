import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { disabled, form, FormField } from '@angular/forms/signals';
import { TngSlider } from '../slider/slider';
import { TngToggleSwitch } from '../toggle-switch/toggle-switch';

@Component({
  imports: [FormField, TngSlider, TngToggleSwitch],
  template: `
    <tng-slider id="vol" [formField]="f.volume" ariaLabel="Volume" />
    <tng-toggle-switch id="sw" [formField]="f.alerts" aria-label="Alerts" />
  `,
})
class Host {
  readonly model = signal({ volume: 30, alerts: false });
  readonly lock = signal(false);
  readonly f = form(this.model, (p) => {
    disabled(p.volume, () => this.lock());
  });
}

describe('Signal Forms [formField]', () => {
  it('writes the model into the control and the control back into the model, and follows disabled', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;

    const handle = fx.nativeElement.querySelector('#vol [role=slider]') as HTMLElement;
    expect(handle.getAttribute('aria-valuenow')).toBe('30');

    host.model.set({ volume: 70, alerts: false });
    fx.detectChanges();
    await fx.whenStable();
    expect(handle.getAttribute('aria-valuenow')).toBe('70');

    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
    fx.detectChanges();
    await fx.whenStable();
    expect(host.model().volume).toBe(0);

    (fx.nativeElement.querySelector('#sw input') as HTMLElement).click();
    fx.detectChanges();
    await fx.whenStable();
    expect(host.model().alerts).toBe(true);

    host.lock.set(true);
    fx.detectChanges();
    await fx.whenStable();
    expect(fx.nativeElement.querySelector('#vol').classList.contains('tng-disabled')).toBe(true);
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    fx.detectChanges();
    expect(host.model().volume).toBe(0);
  });
});
