import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngInputMask } from './input-mask';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TngInputMask, ReactiveFormsModule],
  template: `<tng-input-mask id="m" mask="999-99-9999" [secret]="secret()" [(revealed)]="revealed" [showLabel]="show()" [formControl]="control" />`,
})
class Host {
  readonly secret = signal(true);
  readonly revealed = signal(false);
  readonly show = signal('Show value');
  control = new FormControl<string | null>(null);
}

describe('TngInputMask secret', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const input = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#m input') as HTMLInputElement;
  const toggle = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#m .tng-input-mask__toggle') as HTMLButtonElement | null;

  it('hides the characters as a password field and shows a toggle', async () => {
    const fx = await render();
    expect(input(fx).getAttribute('type')).toBe('password');
    expect(toggle(fx)).not.toBeNull();
    expect(toggle(fx)!.getAttribute('aria-pressed')).toBe('false');
    expect(toggle(fx)!.getAttribute('aria-label')).toBe('Show value');
  });

  it('reveals with the button, keeps the mask format and the model value', async () => {
    const fx = await render();
    fx.componentInstance.control.setValue('123456789');
    fx.detectChanges();
    expect(input(fx).value).toBe('123-45-6789');
    toggle(fx)!.click();
    fx.detectChanges();
    expect(fx.componentInstance.revealed()).toBe(true);
    expect(input(fx).getAttribute('type')).toBe('text');
    expect(input(fx).value).toBe('123-45-6789');
    expect(toggle(fx)!.getAttribute('aria-pressed')).toBe('true');
    expect(fx.componentInstance.control.value).toBe('123456789');
  });

  it('revealed is two-way and can be set from code', async () => {
    const fx = await render();
    fx.componentInstance.revealed.set(true);
    fx.detectChanges();
    expect(input(fx).getAttribute('type')).toBe('text');
  });

  it('typing still masks while hidden', async () => {
    const fx = await render();
    const el = input(fx);
    el.focus();
    el.dispatchEvent(new InputEvent('beforeinput', { data: '1', inputType: 'insertText', cancelable: true, bubbles: true }));
    fx.detectChanges();
    expect(fx.componentInstance.control.value).toBe('1__-__-____');
    expect(el.value.startsWith('1')).toBe(true);
    expect(el.getAttribute('type')).toBe('password');
  });

  it('the label input renames the button; without secret there is no button', async () => {
    const fx = await render();
    fx.componentInstance.show.set('Show SSN');
    fx.detectChanges();
    expect(toggle(fx)!.getAttribute('aria-label')).toBe('Show SSN');
    fx.componentInstance.secret.set(false);
    fx.detectChanges();
    expect(toggle(fx)).toBeNull();
    expect(input(fx).getAttribute('type')).toBe('text');
  });
});
