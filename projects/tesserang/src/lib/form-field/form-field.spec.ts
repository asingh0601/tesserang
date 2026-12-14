import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, FormGroupDirective, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { form, required, email, FormField } from '@angular/forms/signals';
import { TngInputText } from '../input-text/input-text';
import { TngInputNumber } from '../input-number/input-number';
import { provideTngValidationMessages, TngFieldHint, TngFieldPrefix, TngFieldSuffix, TngFormField, TngFormFieldLabelVariant, TngShowErrorOn, TngValidationMessages } from './form-field';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TngFormField, TngInputText, TngFieldPrefix, TngFieldSuffix, TngFieldHint, ReactiveFormsModule, FormsModule],
  template: `
    <tng-form-field id="a" label="Email" hint="We never share it" [control]="ctrl" [showErrorOn]="on()" [submitted]="submitted()" [error]="server()" [messages]="messages()" [showValid]="showValid()" validMessage="Looks good" [labelVariant]="variant()" [required]="req()">
      <input tngInputText [formControl]="ctrl" />
    </tng-form-field>

    <tng-form-field id="b" label="Amount">
      <span tngFieldPrefix>$</span>
      <input tngInputText id="own" />
      <span tngFieldSuffix>USD</span>
      <span tngFieldHint>rich hint</span>
    </tng-form-field>

    <form id="f" [formGroup]="group" novalidate (ngSubmit)="sent = true">
      <tng-form-field id="g1" label="First"><input tngInputText formControlName="first" /></tng-form-field>
      <tng-form-field id="g2" label="Second"><input tngInputText formControlName="second" /></tng-form-field>
      <button id="go" type="submit">Go</button>
    </form>

    <tng-form-field id="n" label="Name"><input tngInputText name="nm" [(ngModel)]="nm" required /></tng-form-field>
  `,
})
class Host {
  ctrl = new FormControl('', [Validators.required, Validators.email]);
  on = signal<TngShowErrorOn>('touched');
  submitted = signal(false);
  server = signal('');
  messages = signal<TngValidationMessages>({});
  showValid = signal(false);
  variant = signal<TngFormFieldLabelVariant>('top');
  req = signal(false);
  group = new FormGroup({ first: new FormControl('', Validators.required), second: new FormControl('', Validators.required) });
  sent = false;
  nm = '';
  fgd = viewChild.required(FormGroupDirective);
}

describe('TngFormField', () => {
  async function render(providers: unknown[] = []) {
    TestBed.configureTestingModule({ imports: [Host], providers: providers as never[] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  const q = (fx: { nativeElement: HTMLElement }, s: string) => fx.nativeElement.querySelector(s) as HTMLElement;
  const err = (fx: { nativeElement: HTMLElement }, id: string) => q(fx, `#${id} .tng-form-field__error`)?.textContent?.trim() ?? '';
  async function settle(fx: Awaited<ReturnType<typeof render>>) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }

  it('links the label to the control with a generated id and describes it with the hint', async () => {
    const fx = await render();
    const input = q(fx, '#a input');
    const label = q(fx, '#a label');
    expect(input.id).toBeTruthy();
    expect(label.getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('aria-describedby')).toBe(q(fx, '#a .tng-form-field__hint').id);
    expect(q(fx, '#a .tng-form-field__hint').textContent).toContain('We never share it');
  });

  it('keeps an id the control already has', async () => {
    const fx = await render();
    expect(q(fx, '#b input').id).toBe('own');
    expect(q(fx, '#b label').getAttribute('for')).toBe('own');
  });

  it('shows no error before the control is touched, then the first error with its default text', async () => {
    const fx = await render();
    expect(err(fx, 'a')).toBe('');
    fx.componentInstance.ctrl.markAsTouched();
    await settle(fx);
    expect(err(fx, 'a')).toBe('This field is required');
    const input = q(fx, '#a input');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(q(fx, '#a .tng-form-field__error').id);
    expect(q(fx, '#a .tng-form-field__hint')).toBeNull();
    expect(q(fx, '#a').classList.contains('tng-form-field--invalid')).toBe(true);
  });

  it('follows typing: email then minlength messages with parameters, then clean', async () => {
    const fx = await render();
    fx.componentInstance.ctrl.markAsTouched();
    fx.componentInstance.ctrl.setValue('abc');
    await settle(fx);
    expect(err(fx, 'a')).toBe('Enter a valid email address');
    fx.componentInstance.ctrl.clearValidators();
    fx.componentInstance.ctrl.setValidators([Validators.minLength(8)]);
    fx.componentInstance.ctrl.updateValueAndValidity();
    await settle(fx);
    expect(err(fx, 'a')).toBe('Enter at least 8 characters');
    fx.componentInstance.ctrl.setValue('long enough');
    await settle(fx);
    expect(err(fx, 'a')).toBe('');
    expect(q(fx, '#a input').getAttribute('aria-invalid')).toBeNull();
    expect(q(fx, '#a .tng-form-field__hint')).not.toBeNull();
  });

  it('showErrorOn dirty, submitted and always', async () => {
    const fx = await render();
    fx.componentInstance.on.set('dirty');
    await settle(fx);
    expect(err(fx, 'a')).toBe('');
    fx.componentInstance.ctrl.markAsDirty();
    await settle(fx);
    expect(err(fx, 'a')).toBe('This field is required');
    fx.componentInstance.ctrl.markAsPristine();
    fx.componentInstance.on.set('submitted');
    await settle(fx);
    expect(err(fx, 'a')).toBe('');
    fx.componentInstance.submitted.set(true);
    await settle(fx);
    expect(err(fx, 'a')).toBe('This field is required');
    fx.componentInstance.submitted.set(false);
    fx.componentInstance.on.set('always');
    await settle(fx);
    expect(err(fx, 'a')).toBe('This field is required');
  });

  it('a server error shows at once and wins; messages override per field; the app provider is the middle layer', async () => {
    const fx = await render([provideTngValidationMessages({ required: 'App says required', email: (e) => 'fn:' + typeof e })]);
    fx.componentInstance.server.set('Email already used');
    await settle(fx);
    expect(err(fx, 'a')).toBe('Email already used');
    fx.componentInstance.server.set('');
    fx.componentInstance.ctrl.markAsTouched();
    await settle(fx);
    expect(err(fx, 'a')).toBe('App says required');
    fx.componentInstance.messages.set({ required: 'Field says required' });
    await settle(fx);
    expect(err(fx, 'a')).toBe('Field says required');
    fx.componentInstance.ctrl.setValue('abc');
    await settle(fx);
    expect(err(fx, 'a')).toBe('fn:boolean');
  });

  it('an unknown error code uses the error own message, else the generic text', async () => {
    const fx = await render();
    fx.componentInstance.ctrl.setValidators([() => ({ unique: { message: 'Taken already' } })]);
    fx.componentInstance.ctrl.updateValueAndValidity();
    fx.componentInstance.ctrl.markAsTouched();
    await settle(fx);
    expect(err(fx, 'a')).toBe('Taken already');
    fx.componentInstance.ctrl.setValidators([() => ({ weird: true })]);
    fx.componentInstance.ctrl.updateValueAndValidity();
    await settle(fx);
    expect(err(fx, 'a')).toBe('This value is not valid');
  });

  it('required: input, and found by itself from Validators.required; the star is hidden from screen readers and replaced by text', async () => {
    const fx = await render();
    expect(q(fx, '#a').classList.contains('tng-form-field--required')).toBe(true);
    expect(q(fx, '#a .tng-form-field__req').getAttribute('aria-hidden')).toBe('true');
    expect(q(fx, '#a .tng-form-field__sr').textContent).toBe('required');
    expect(q(fx, '#a input').getAttribute('aria-required')).toBe('true');
    expect(q(fx, '#b .tng-form-field__req')).toBeNull();
    fx.componentInstance.ctrl.clearValidators();
    fx.componentInstance.ctrl.updateValueAndValidity();
    await settle(fx);
    expect(q(fx, '#a .tng-form-field__req')).toBeNull();
    fx.componentInstance.req.set(true);
    await settle(fx);
    expect(q(fx, '#a .tng-form-field__req')).not.toBeNull();
  });

  it('valid state: showValid after the control was changed, with its message', async () => {
    const fx = await render();
    fx.componentInstance.showValid.set(true);
    fx.componentInstance.ctrl.setValue('ada@example.com');
    fx.componentInstance.ctrl.markAsDirty();
    await settle(fx);
    expect(q(fx, '#a').classList.contains('tng-form-field--valid')).toBe(true);
    expect(q(fx, '#a .tng-form-field__ok').textContent).toBe('Looks good');
    fx.componentInstance.ctrl.setValue('');
    await settle(fx);
    expect(q(fx, '#a').classList.contains('tng-form-field--valid')).toBe(false);
  });

  it('prefix, suffix and hint slots are drawn; the control is in the group', async () => {
    const fx = await render();
    const addons = fx.nativeElement.querySelectorAll('#b tng-input-group-addon');
    expect(addons.length).toBe(2);
    expect(addons[0].textContent).toContain('$');
    expect(addons[1].textContent).toContain('USD');
    expect(q(fx, '#b .tng-form-field__hint').textContent).toContain('rich hint');
    expect(q(fx, '#b input').getAttribute('aria-describedby')).toBe(q(fx, '#b .tng-form-field__hint').id);
  });

  it('floating label variant wraps the control in tng-float-label and points the label at it', async () => {
    const fx = await render();
    fx.componentInstance.variant.set('in');
    await settle(fx);
    const fl = q(fx, '#a tng-float-label');
    expect(fl.classList.contains('tng-float-label--in')).toBe(true);
    expect(fl.querySelector('input')).not.toBeNull();
    expect(fl.querySelector('label')!.getAttribute('for')).toBe(fl.querySelector('input')!.id);
  });

  it('one form: submit reveals the errors of every untouched field, reset hides them', async () => {
    const fx = await render();
    expect(err(fx, 'g1')).toBe('');
    q(fx, '#f').dispatchEvent(new Event('submit', { cancelable: true }));
    await settle(fx);
    expect(err(fx, 'g1')).toBe('This field is required');
    expect(err(fx, 'g2')).toBe('This field is required');
    expect(fx.componentInstance.sent).toBe(true);
    fx.componentInstance.fgd().resetForm();
    await settle(fx);
    expect(err(fx, 'g1')).toBe('');
  });

  it('finds the control of ngModel by itself', async () => {
    const fx = await render();
    expect(q(fx, '#n')).not.toBeNull();
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TngFormField, TngInputText, FormField, TngInputNumber],
  template: `
    <tng-form-field id="s" label="Email" [fieldState]="f.email()">
      <input tngInputText [formField]="f.email" />
    </tng-form-field>
    <tng-form-field id="num" label="Count" controlId="cnt"><tng-input-number inputId="cnt" /></tng-form-field>
  `,
})
class SignalHost {
  readonly model = signal({ email: '' });
  readonly f = form(this.model, (p) => {
    required(p.email, { message: 'Email is needed' });
    email(p.email, { message: 'Not an email' });
  });
}

describe('TngFormField with Signal Forms and explicit ids', () => {
  it('reads Signal Forms state and messages', async () => {
    TestBed.configureTestingModule({ imports: [SignalHost] });
    const fx = TestBed.createComponent(SignalHost);
    fx.detectChanges();
    await fx.whenStable();
    const el = fx.nativeElement as HTMLElement;
    expect(el.querySelector('#s .tng-form-field__error')).toBeNull();
    const input = el.querySelector('#s input') as HTMLInputElement;
    input.dispatchEvent(new Event('blur'));
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    expect(el.querySelector('#s .tng-form-field__error')?.textContent).toBe('Email is needed');
    input.value = 'nope';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    expect(el.querySelector('#s .tng-form-field__error')?.textContent).toBe('Not an email');
  });

  it('controlId links the label to a custom control without searching', async () => {
    TestBed.configureTestingModule({ imports: [SignalHost] });
    const fx = TestBed.createComponent(SignalHost);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    const el = fx.nativeElement as HTMLElement;
    expect(el.querySelector('#num label')!.getAttribute('for')).toBe('cnt');
    expect(document.getElementById('cnt') ?? el.querySelector('#cnt')).not.toBeNull();
  });
});
