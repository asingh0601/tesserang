import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngSwitchChange, TngToggleSwitch } from './toggle-switch';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngToggleSwitch, FormsModule, ReactiveFormsModule],
  template: `
    <tng-toggle-switch id="plain" [inputId]="inputId()" [ariaLabel]="label()" [disabled]="disabled()" (changed)="events.push($event)" />
    <tng-toggle-switch id="ngm" [ngModel]="model()" (ngModelChange)="model.set($event)" />
    <tng-toggle-switch id="rf" [formControl]="control" />
  `,
})
class Host {
  inputId = signal<string | undefined>(undefined);
  label = signal<string | undefined>('Alerts');
  disabled = signal(false);
  model = signal<unknown>(true);
  control = new FormControl<boolean | null>(false);
  events: TngSwitchChange[] = [];
}

describe('TngToggleSwitch', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const host = (fx: Fx, id: string) => (fx.nativeElement as HTMLElement).querySelector(`#${id}`) as HTMLElement;
  const input = (fx: Fx, id: string) => host(fx, id).querySelector('input') as HTMLInputElement;
  async function flip(fx: Fx, id: string) {
    input(fx, id).click();
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }

  it('renders a checkbox with role=switch, unchecked by default, with the track decoration hidden from AT', async () => {
    const fx = await render();
    const i = input(fx, 'plain');
    expect(i.type).toBe('checkbox');
    expect(i.getAttribute('role')).toBe('switch');
    expect(i.checked).toBe(false);
    expect(host(fx, 'plain').classList.contains('tng-switch')).toBe(true);
    expect(host(fx, 'plain').classList.contains('tng-switch--checked')).toBe(false);
    expect(host(fx, 'plain').querySelector('.tng-switch__track')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('inputId and ariaLabel go to the inner input', async () => {
    const fx = await render();
    expect(input(fx, 'plain').getAttribute('aria-label')).toBe('Alerts');
    expect(input(fx, 'plain').hasAttribute('id')).toBe(false);
    fx.componentInstance.inputId.set('alerts-switch');
    fx.componentInstance.label.set(undefined);
    fx.detectChanges();
    expect(input(fx, 'plain').id).toBe('alerts-switch');
    expect(input(fx, 'plain').hasAttribute('aria-label')).toBe(false);
  });

  it('user flip toggles the state, adds the checked class and emits changed with the event', async () => {
    const fx = await render();
    await flip(fx, 'plain');
    expect(input(fx, 'plain').checked).toBe(true);
    expect(host(fx, 'plain').classList.contains('tng-switch--checked')).toBe(true);
    expect(fx.componentInstance.events.length).toBe(1);
    expect(fx.componentInstance.events[0].checked).toBe(true);
    expect(fx.componentInstance.events[0].originalEvent.type).toBe('change');
    await flip(fx, 'plain');
    expect(fx.componentInstance.events.map((e) => e.checked)).toEqual([true, false]);
  });

  it('disabled input blocks interaction and sets the disabled class', async () => {
    const fx = await render();
    fx.componentInstance.disabled.set(true);
    fx.detectChanges();
    expect(input(fx, 'plain').disabled).toBe(true);
    expect(host(fx, 'plain').classList.contains('tng-disabled')).toBe(true);
    await flip(fx, 'plain');
    expect(fx.componentInstance.events.length).toBe(0);
  });

  it('ngModel: initial true shows on; flipping writes false back', async () => {
    const fx = await render();
    expect(input(fx, 'ngm').checked).toBe(true);
    expect(host(fx, 'ngm').classList.contains('tng-switch--checked')).toBe(true);
    await flip(fx, 'ngm');
    expect(fx.componentInstance.model()).toBe(false);
    await flip(fx, 'ngm');
    expect(fx.componentInstance.model()).toBe(true);
  });

  it('only a real true counts as on: other truthy values and junk show off without throwing', async () => {
    const fx = await render();
    for (const v of ['true', 1, 'on', {}, [], NaN, 0, '', null, undefined]) {
      fx.componentInstance.model.set(v);
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
      expect(input(fx, 'ngm').checked, String(v)).toBe(false);
    }
  });

  it('reactive forms: programmatic value, user flip, disable and enable, touched on blur', async () => {
    const fx = await render();
    const c = fx.componentInstance.control;
    expect(input(fx, 'rf').checked).toBe(false);
    c.setValue(true);
    fx.detectChanges();
    expect(input(fx, 'rf').checked).toBe(true);
    await flip(fx, 'rf');
    expect(c.value).toBe(false);
    expect(c.dirty).toBe(true);
    c.disable();
    fx.detectChanges();
    expect(input(fx, 'rf').disabled).toBe(true);
    expect(host(fx, 'rf').classList.contains('tng-disabled')).toBe(true);
    c.enable();
    fx.detectChanges();
    expect(input(fx, 'rf').disabled).toBe(false);
    expect(c.touched).toBe(false);
    input(fx, 'rf').dispatchEvent(new FocusEvent('blur'));
    expect(c.touched).toBe(true);
  });

  it('setValue without emitting and reset do not fire changed or throw', async () => {
    const fx = await render();
    fx.componentInstance.control.setValue(true, { emitEvent: false });
    fx.componentInstance.control.reset();
    fx.detectChanges();
    expect(input(fx, 'rf').checked).toBe(false);
    expect(fx.componentInstance.events.length).toBe(0);
  });

  it('rapid repeated flips end in a consistent state', async () => {
    const fx = await render();
    for (let i = 0; i < 51; i++) await flip(fx, 'rf');
    expect(fx.componentInstance.control.value).toBe(true);
    expect(input(fx, 'rf').checked).toBe(true);
  });

  it('destroying then writing a value does not throw', async () => {
    const fx = await render();
    fx.destroy();
    expect(() => fx.componentInstance.control.setValue(true)).not.toThrow();
  });
});
