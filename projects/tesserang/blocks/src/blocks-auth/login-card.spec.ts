import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngLoginCard, TngLoginField, TngLoginMode, TngLoginValue } from './login-card';

@Component({
  imports: [TngLoginCard],
  template: `
    <tng-login-card
      [(mode)]="mode"
      [loading]="loading()"
      [error]="error()"
      (submitted)="got.push($event)"
      (invalidSubmit)="bad = $event"
    >
      <button tngSocial type="button" id="social">Continue with Example</button>
    </tng-login-card>
  `,
})
class Host {
  mode = signal<TngLoginMode>('signin');
  loading = signal(false);
  error = signal<string | null>(null);
  got: TngLoginValue[] = [];
  bad: TngLoginField[] = [];
}

async function render() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  return f;
}

async function settle(f: ComponentFixture<Host>) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

function q<T extends HTMLElement>(f: ComponentFixture<Host>, sel: string): T {
  return f.nativeElement.querySelector(sel) as T;
}

function type(el: HTMLInputElement, value: string) {
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

function submit(f: ComponentFixture<Host>) {
  q<HTMLFormElement>(f, 'form').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
}

describe('tng-login-card', () => {
  it('does not emit when required fields are empty, shows messages and focuses the first invalid field', async () => {
    const f = await render();
    submit(f);
    await settle(f);
    expect(f.componentInstance.got).toEqual([]);
    expect(f.componentInstance.bad).toEqual(['email', 'password']);
    expect(f.nativeElement.querySelectorAll('.tng-login__error').length).toBe(2);
    expect(document.activeElement).toBe(q(f, 'input[type=email]'));
    expect(q(f, 'input[type=email]').getAttribute('aria-invalid')).toBe('true');
  });

  it('rejects a badly formed e-mail and accepts a good one', async () => {
    const f = await render();
    type(q(f, 'input[type=email]'), 'ana@');
    type(q(f, 'input[autocomplete="current-password"]'), 'secret');
    submit(f);
    await settle(f);
    expect(f.componentInstance.got.length).toBe(0);
    expect(q(f, '.tng-login__error').textContent).toContain('valid e-mail');
    type(q(f, 'input[type=email]'), 'ana@example.com');
    submit(f);
    await settle(f);
    expect(f.componentInstance.got).toEqual([{ mode: 'signin', email: 'ana@example.com', password: 'secret', remember: false }]);
  });

  it('uses the right autocomplete values in each mode', async () => {
    const f = await render();
    expect(q(f, 'input[type=email]').getAttribute('autocomplete')).toBe('username');
    expect(q(f, 'input[autocomplete="current-password"]')).toBeTruthy();
    f.componentInstance.mode.set('signup');
    await settle(f);
    expect(q(f, 'input[type=email]').getAttribute('autocomplete')).toBe('email');
    expect(f.nativeElement.querySelectorAll('input[autocomplete="new-password"]').length).toBe(2);
    expect(q(f, 'input[autocomplete="name"]')).toBeTruthy();
  });

  it('checks password rules live and blocks a weak password on sign up', async () => {
    const f = await render();
    f.componentInstance.mode.set('signup');
    await settle(f);
    expect(f.nativeElement.querySelectorAll('.tng-login__rule').length).toBe(4);
    const pw = f.nativeElement.querySelectorAll('input[autocomplete="new-password"]')[0] as HTMLInputElement;
    type(pw, 'abcdefgh');
    await settle(f);
    expect(f.nativeElement.querySelectorAll('.tng-login__rule--met').length).toBe(2);
    type(pw, 'Abcdefg1');
    await settle(f);
    expect(f.nativeElement.querySelectorAll('.tng-login__rule--met').length).toBe(4);
  });

  it('requires matching passwords and accepted terms before it emits', async () => {
    const f = await render();
    f.componentInstance.mode.set('signup');
    await settle(f);
    type(q(f, 'input[autocomplete="name"]'), '  Ana Pérez ');
    type(q(f, 'input[type=email]'), 'ana@example.com');
    const [pw, again] = Array.from(f.nativeElement.querySelectorAll('input[autocomplete="new-password"]')) as HTMLInputElement[];
    type(pw, 'Abcdefg1');
    type(again, 'Abcdefg2');
    submit(f);
    await settle(f);
    expect(f.componentInstance.bad).toEqual(['confirmPassword', 'terms']);
    type(again, 'Abcdefg1');
    q<HTMLInputElement>(f, '.tng-login__check input').click();
    await settle(f);
    submit(f);
    await settle(f);
    expect(f.componentInstance.got).toEqual([
      { mode: 'signup', name: 'Ana Pérez', email: 'ana@example.com', password: 'Abcdefg1', terms: true },
    ]);
  });

  it('forgot mode asks only for the e-mail address', async () => {
    const f = await render();
    f.componentInstance.mode.set('forgot');
    await settle(f);
    expect(f.nativeElement.querySelectorAll('input').length).toBe(1);
    type(q(f, 'input[type=email]'), 'ana@example.com');
    submit(f);
    await settle(f);
    expect(f.componentInstance.got).toEqual([{ mode: 'forgot', email: 'ana@example.com' }]);
  });

  it('clears passwords when the mode changes', async () => {
    const f = await render();
    type(q(f, 'input[autocomplete="current-password"]'), 'secret');
    await settle(f);
    f.componentInstance.mode.set('signup');
    await settle(f);
    const pw = q<HTMLInputElement>(f, 'input[autocomplete="new-password"]');
    expect(pw.value).toBe('');
  });

  it('shows the error banner as an alert, ignores submit while loading and switches mode with its links', async () => {
    const f = await render();
    f.componentInstance.error.set('Wrong e-mail or password.');
    await settle(f);
    expect(q(f, '[role=alert]').textContent).toContain('Wrong e-mail');
    type(q(f, 'input[type=email]'), 'ana@example.com');
    type(q(f, 'input[autocomplete="current-password"]'), 'secret');
    f.componentInstance.loading.set(true);
    await settle(f);
    submit(f);
    expect(f.componentInstance.got.length).toBe(0);
    f.componentInstance.loading.set(false);
    await settle(f);
    (Array.from(f.nativeElement.querySelectorAll('.tng-login__link')) as HTMLElement[])[0].click();
    await settle(f);
    expect(f.componentInstance.mode()).toBe('forgot');
  });

  it('projects the social slot', async () => {
    const f = await render();
    expect(q(f, '.tng-login__social #social')).toBeTruthy();
  });
});
