import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngOtpVerify } from './otp-verify';

@Component({
  imports: [TngOtpVerify],
  template: `
    <tng-otp-verify
      [length]="len()"
      [resendSeconds]="30"
      [attemptsLeft]="attempts()"
      [error]="error()"
      [autoSubmit]="auto()"
      [webOtp]="false"
      (verify)="codes.push($event)"
      (resend)="resends = resends + 1"
    />
  `,
})
class Host {
  len = signal(6);
  attempts = signal<number | null>(3);
  error = signal<string | null>(null);
  auto = signal(true);
  codes: string[] = [];
  resends = 0;
}

async function render() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}

function boxes(f: ComponentFixture<Host>) {
  return Array.from(f.nativeElement.querySelectorAll('.tng-input-otp__box')) as HTMLInputElement[];
}

function paste(el: HTMLInputElement, text: string) {
  const e = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData?: unknown };
  e.clipboardData = { getData: () => text };
  el.dispatchEvent(e);
}

async function settle(f: ComponentFixture<Host>) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

describe('tng-otp-verify', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] }));
  afterEach(() => vi.useRealTimers());

  it('keeps the length between 4 and 8 and uses the one time code autocomplete', async () => {
    const f = await render();
    expect(boxes(f).length).toBe(6);
    expect(boxes(f)[0].getAttribute('autocomplete')).toBe('one-time-code');
    f.componentInstance.len.set(12);
    await settle(f);
    expect(boxes(f).length).toBe(8);
    f.componentInstance.len.set(2);
    await settle(f);
    expect(boxes(f).length).toBe(4);
  });

  it('submits once when a full code is pasted', async () => {
    const f = await render();
    paste(boxes(f)[0], '123 456');
    await settle(f);
    expect(f.componentInstance.codes).toEqual(['123456']);
  });

  it('does not submit a partial code from typing, and the button reports it', async () => {
    const f = await render();
    paste(boxes(f)[0], '12');
    await settle(f);
    expect(f.componentInstance.codes).toEqual([]);
    (f.nativeElement.querySelector('.tng-otp-verify__verify') as HTMLElement).click();
    await settle(f);
    expect(f.componentInstance.codes).toEqual([]);
    expect(f.nativeElement.querySelector('[role=alert]').textContent).toContain('all 6');
  });

  it('with auto submit off waits for the button', async () => {
    const f = await render();
    f.componentInstance.auto.set(false);
    await settle(f);
    paste(boxes(f)[0], '123456');
    await settle(f);
    expect(f.componentInstance.codes).toEqual([]);
    (f.nativeElement.querySelector('.tng-otp-verify__verify') as HTMLElement).click();
    await settle(f);
    expect(f.componentInstance.codes).toEqual(['123456']);
  });

  it('counts the resend cooldown down, then allows resend and restarts the cooldown', async () => {
    const f = await render();
    const link = () => f.nativeElement.querySelector('.tng-otp-verify__link') as HTMLButtonElement;
    expect(link().disabled).toBe(true);
    expect(link().textContent).toContain('30s');
    vi.advanceTimersByTime(10_000);
    await settle(f);
    expect(link().textContent).toContain('20s');
    link().click();
    expect(f.componentInstance.resends).toBe(0);
    vi.advanceTimersByTime(20_000);
    await settle(f);
    expect(link().disabled).toBe(false);
    expect(link().textContent).toContain('Resend code');
    link().click();
    await settle(f);
    expect(f.componentInstance.resends).toBe(1);
    expect(link().disabled).toBe(true);
    expect(link().textContent).toContain('30s');
  });

  it('stops its timer when destroyed', async () => {
    const f = await render();
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    f.destroy();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('shows attempts left and locks the boxes at zero', async () => {
    const f = await render();
    expect(f.nativeElement.querySelector('.tng-otp-verify__attempts').textContent).toContain('3 attempts left');
    f.componentInstance.attempts.set(0);
    await settle(f);
    expect(boxes(f).every((b) => b.disabled)).toBe(true);
  });

  it('shows an error as an alert, shakes and clears the code', async () => {
    const f = await render();
    paste(boxes(f)[0], '123456');
    await settle(f);
    f.componentInstance.error.set('That code is not right.');
    await settle(f);
    await Promise.resolve();
    await settle(f);
    expect(f.nativeElement.querySelector('[role=alert]').textContent).toContain('not right');
    expect(boxes(f).every((b) => b.value === '')).toBe(true);
    expect(f.nativeElement.querySelector('.tng-otp-verify__code--shake')).toBeTruthy();
  });
});
