import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngCheckbox } from './checkbox';
import { TngToggleSwitch } from '../toggle-switch/toggle-switch';

@Component({
  imports: [TngCheckbox, TngToggleSwitch, FormsModule, ReactiveFormsModule],
  template: `
    <tng-checkbox id="ngm" binary [(ngModel)]="model" aria-label="ngModel box" />
    <tng-checkbox id="rf" binary [formControl]="control" aria-label="reactive box" />
    <tng-toggle-switch id="sw" [(ngModel)]="on" aria-label="switch" />
  `,
})
class Host {
  model = false;
  on = false;
  control = new FormControl(false, { nonNullable: true });
}

describe('form controls with ngModel and reactive forms', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }

  it('checkbox writes to ngModel on click', async () => {
    const f = await render();
    const box = f.nativeElement.querySelector('#ngm input') as HTMLElement;
    box.click();
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.model).toBe(true);
  });

  it('checkbox follows a reactive control and can be disabled', async () => {
    const f = await render();
    f.componentInstance.control.setValue(true);
    f.detectChanges();
    await f.whenStable();
    const host = f.nativeElement.querySelector('#rf') as HTMLElement;
    expect(host.classList.contains('tng-checkbox--checked')).toBe(true);
    f.componentInstance.control.disable();
    f.detectChanges();
    expect(host.classList.contains('tng-disabled')).toBe(true);
    expect((host.querySelector('input') as HTMLInputElement).disabled).toBe(true);
  });

  it('toggle switch writes to ngModel', async () => {
    const f = await render();
    (f.nativeElement.querySelector('#sw input') as HTMLElement).click();
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.on).toBe(true);
  });
});
