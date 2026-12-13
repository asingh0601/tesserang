import { ChangeDetectionStrategy, Component, PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, vi } from 'vitest';
import { TngToast, TngToastHost, TngToastPosition } from './toast';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngToastHost],
  template: `<tng-toast [position]="position()" [max]="max()" [label]="label()" [closeLabel]="closeLabel()" />`,
})
class Host {
  position = signal<TngToastPosition>('top-right');
  max = signal(6);
  label = signal('Notifications');
  closeLabel = signal('Dismiss');
}

describe('TngToast service', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }));
  afterEach(() => vi.useRealTimers());

  const svc = () => TestBed.inject(TngToast);

  it('add() returns increasing ids, defaults the severity to info and stores the message', () => {
    const t = svc();
    const a = t.add({ summary: 'One' });
    const b = t.add({ summary: 'Two', severity: 'error' });
    expect(b).toBeGreaterThan(a);
    expect(t.messages().map((m) => m.severity)).toEqual(['info', 'error']);
    expect(t.messages()[0].id).toBe(a);
  });

  it('addAll adds each message in order and returns the ids', () => {
    const t = svc();
    const ids = t.addAll([{ summary: 'a' }, { summary: 'b' }, { summary: 'c' }]);
    expect(ids.length).toBe(3);
    expect(t.messages().map((m) => m.summary)).toEqual(['a', 'b', 'c']);
    expect(t.addAll([])).toEqual([]);
  });

  it('dismisses after the default 4000 ms', () => {
    const t = svc();
    t.add({ summary: 'x' });
    vi.advanceTimersByTime(3999);
    expect(t.messages().length).toBe(1);
    vi.advanceTimersByTime(1);
    expect(t.messages().length).toBe(0);
  });

  it('honours a custom life', () => {
    const t = svc();
    t.add({ summary: 'x', life: 1000 });
    vi.advanceTimersByTime(999);
    expect(t.messages().length).toBe(1);
    vi.advanceTimersByTime(1);
    expect(t.messages().length).toBe(0);
  });

  it('sticky and life 0 stay until removed', () => {
    const t = svc();
    const s = t.add({ summary: 's', sticky: true });
    t.add({ summary: 'z', life: 0 });
    vi.advanceTimersByTime(10 * 60_000);
    expect(t.messages().length).toBe(2);
    t.remove(s);
    expect(t.messages().map((m) => m.summary)).toEqual(['z']);
  });

  it('messages expire independently', () => {
    const t = svc();
    t.add({ summary: 'short', life: 500 });
    t.add({ summary: 'long', life: 3000 });
    vi.advanceTimersByTime(600);
    expect(t.messages().map((m) => m.summary)).toEqual(['long']);
  });

  it('pause stops the countdown and resume continues with the remaining time', () => {
    const t = svc();
    const id = t.add({ summary: 'x', life: 4000 });
    vi.advanceTimersByTime(1000);
    t.pause(id);
    vi.advanceTimersByTime(60_000);
    expect(t.messages().length).toBe(1);
    t.resume(id);
    vi.advanceTimersByTime(2999);
    expect(t.messages().length).toBe(1);
    vi.advanceTimersByTime(1);
    expect(t.messages().length).toBe(0);
  });

  it('pause late in the countdown leaves at least 600 ms', () => {
    const t = svc();
    const id = t.add({ summary: 'x', life: 4000 });
    vi.advanceTimersByTime(3950);
    t.pause(id);
    t.resume(id);
    vi.advanceTimersByTime(599);
    expect(t.messages().length).toBe(1);
    vi.advanceTimersByTime(1);
    expect(t.messages().length).toBe(0);
  });

  it('pause twice, resume twice and unknown ids are harmless', () => {
    const t = svc();
    const id = t.add({ summary: 'x', life: 1000 });
    t.pause(id);
    t.pause(id);
    t.resume(id);
    t.resume(id);
    t.pause(99999);
    t.resume(99999);
    t.remove(99999);
    vi.advanceTimersByTime(1000);
    expect(t.messages().length).toBe(0);
  });

  it('remove cancels the timer so nothing fires later', () => {
    const t = svc();
    const id = t.add({ summary: 'x', life: 1000 });
    t.remove(id);
    expect(vi.getTimerCount()).toBe(0);
    t.remove(id);
  });

  it('clear removes everything and all timers', () => {
    const t = svc();
    t.addAll([{ summary: 'a' }, { summary: 'b', life: 100 }, { summary: 'c', sticky: true }]);
    t.clear();
    expect(t.messages()).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
    t.clear();
  });

  it('rapid repeated adds and removals keep a consistent list', () => {
    const t = svc();
    const ids: number[] = [];
    for (let i = 0; i < 500; i++) ids.push(t.add({ summary: String(i), life: 100 + i }));
    for (let i = 0; i < 500; i += 2) t.remove(ids[i]);
    expect(t.messages().length).toBe(250);
    vi.advanceTimersByTime(10_000);
    expect(t.messages().length).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('NaN or negative life never auto-dismisses and does not throw', () => {
    const t = svc();
    t.add({ summary: 'nan', life: NaN });
    t.add({ summary: 'neg', life: -5 });
    vi.advanceTimersByTime(60_000);
    expect(t.messages().length).toBe(2);
  });

  it('a life above the 32 bit timer limit does not fire immediately', () => {
    const t = svc();
    t.add({ summary: 'huge', life: 1e10 });
    vi.advanceTimersByTime(1000);
    expect(t.messages().length).toBe(1);
  });

  it('empty message object and hostile markup are accepted as data', () => {
    const t = svc();
    t.add({});
    t.add({ summary: '<img src=x onerror=alert(1)>', detail: '</div><script>1</script>' });
    expect(t.messages().length).toBe(2);
  });

  it('on the server no timers are created (messages stay)', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const t = TestBed.inject(TngToast);
    t.add({ summary: 'ssr' });
    expect(vi.getTimerCount()).toBe(0);
    expect(t.messages().length).toBe(1);
  });
});

describe('TngToastHost', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }));
  afterEach(() => vi.useRealTimers());

  function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    return { fx, svc: TestBed.inject(TngToast) };
  }
  const root = (fx: { nativeElement: HTMLElement }) => fx.nativeElement;
  const toasts = (fx: { nativeElement: HTMLElement }) => Array.from(root(fx).querySelectorAll<HTMLElement>('.tng-toast'));
  const summaries = (fx: { nativeElement: HTMLElement }) => toasts(fx).map((t) => t.querySelector('.tng-toast__summary')?.textContent);

  it('smoke: an empty region with an accessible name', () => {
    const { fx } = render();
    const region = root(fx).querySelector('[role=region]')!;
    expect(region.getAttribute('aria-label')).toBe('Notifications');
    expect(toasts(fx).length).toBe(0);
  });

  it('renders summary and detail only when given, with the severity class', () => {
    const { fx, svc } = render();
    svc.add({ severity: 'success', summary: 'Saved', detail: 'Stored.', sticky: true });
    svc.add({ summary: 'Only summary', sticky: true });
    svc.add({ detail: 'Only detail', sticky: true });
    fx.detectChanges();
    const t = toasts(fx);
    expect(t.length).toBe(3);
    expect(t.some((x) => x.classList.contains('tng-toast--success'))).toBe(true);
    expect(root(fx).querySelectorAll('.tng-toast__summary').length).toBe(2);
    expect(root(fx).querySelectorAll('.tng-toast__detail').length).toBe(2);
  });

  it('error and warn use role=alert, info and success use role=status', () => {
    const { fx, svc } = render();
    for (const s of ['info', 'success', 'warn', 'error'] as const) svc.add({ severity: s, summary: s, sticky: true });
    fx.detectChanges();
    const roleOf = (name: string) => toasts(fx).find((t) => t.textContent!.includes(name))!.getAttribute('role');
    expect(roleOf('info')).toBe('status');
    expect(roleOf('success')).toBe('status');
    expect(roleOf('warn')).toBe('alert');
    expect(roleOf('error')).toBe('alert');
  });

  it('the stack removes a toast from the DOM when it times out', () => {
    const { fx, svc } = render();
    svc.add({ summary: 'bye', life: 1000 });
    fx.detectChanges();
    expect(toasts(fx).length).toBe(1);
    vi.advanceTimersByTime(1000);
    fx.detectChanges();
    expect(toasts(fx).length).toBe(0);
  });

  it('max keeps the newest toasts only', () => {
    const { fx, svc } = render();
    fx.componentInstance.max.set(3);
    for (let i = 1; i <= 10; i++) svc.add({ summary: `m${i}`, sticky: true });
    fx.detectChanges();
    expect(toasts(fx).length).toBe(3);
    expect(summaries(fx).sort()).toEqual(['m10', 'm8', 'm9']);
    expect(svc.messages().length).toBe(10);
  });

  it('a max of 0 falls back to 6 instead of showing everything', () => {
    const { fx, svc } = render();
    fx.componentInstance.max.set(0);
    for (let i = 1; i <= 10; i++) svc.add({ summary: `m${i}`, sticky: true });
    fx.detectChanges();
    expect(toasts(fx).length).toBe(6);
  });

  it('a max of -2 falls back to 6 instead of showing everything', () => {
    const { fx, svc } = render();
    fx.componentInstance.max.set(-2);
    for (let i = 1; i <= 10; i++) svc.add({ summary: `m${i}`, sticky: true });
    fx.detectChanges();
    expect(toasts(fx).length).toBe(6);
  });

  it('a max of NaN falls back to 6 instead of showing everything', () => {
    const { fx, svc } = render();
    fx.componentInstance.max.set(NaN);
    for (let i = 1; i <= 10; i++) svc.add({ summary: `m${i}`, sticky: true });
    fx.detectChanges();
    expect(toasts(fx).length).toBe(6);
  });

  it('top positions list newest first, bottom positions newest last', () => {
    const { fx, svc } = render();
    svc.addAll([
      { summary: 'first', sticky: true },
      { summary: 'second', sticky: true },
    ]);
    fx.detectChanges();
    expect(summaries(fx)).toEqual(['second', 'first']);
    fx.componentInstance.position.set('bottom-center');
    fx.detectChanges();
    expect(summaries(fx)).toEqual(['first', 'second']);
    expect(root(fx).querySelector('.tng-toast-stack')!.className).toContain('tng-toast-stack--bottom-center');
  });

  it('every position gets its modifier class', () => {
    const { fx } = render();
    for (const p of ['top-right', 'top-left', 'top-center', 'bottom-right', 'bottom-left', 'bottom-center'] as TngToastPosition[]) {
      fx.componentInstance.position.set(p);
      fx.detectChanges();
      expect(root(fx).querySelector('.tng-toast-stack')!.className).toContain(`tng-toast-stack--${p}`);
    }
  });

  it('close button dismisses, carries the translated label, and is hidden with closable=false', () => {
    const { fx, svc } = render();
    fx.componentInstance.closeLabel.set('Schliessen');
    svc.add({ summary: 'a', sticky: true });
    svc.add({ summary: 'b', sticky: true, closable: false });
    fx.detectChanges();
    const closes = root(fx).querySelectorAll<HTMLButtonElement>('.tng-toast__close');
    expect(closes.length).toBe(1);
    expect(closes[0].getAttribute('aria-label')).toBe('Schliessen');
    closes[0].click();
    fx.detectChanges();
    expect(summaries(fx)).toEqual(['b']);
  });

  it('hovering a toast pauses its countdown, leaving resumes it', () => {
    const { fx, svc } = render();
    svc.add({ summary: 'hover', life: 2000 });
    fx.detectChanges();
    const t = toasts(fx)[0];
    vi.advanceTimersByTime(1000);
    t.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(30_000);
    expect(svc.messages().length).toBe(1);
    t.dispatchEvent(new MouseEvent('mouseleave'));
    vi.advanceTimersByTime(1000);
    expect(svc.messages().length).toBe(0);
  });

  it('keyboard focus inside a toast pauses it too', () => {
    const { fx, svc } = render();
    svc.add({ summary: 'focus', life: 2000 });
    fx.detectChanges();
    const t = toasts(fx)[0];
    t.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    vi.advanceTimersByTime(20_000);
    expect(svc.messages().length).toBe(1);
    t.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    vi.advanceTimersByTime(2000);
    expect(svc.messages().length).toBe(0);
  });

  it('markup in summary and detail is rendered as text', () => {
    const { fx, svc } = render();
    svc.add({ summary: '<img src=x onerror=alert(1)>', detail: '<b>bold</b>', sticky: true });
    fx.detectChanges();
    expect(root(fx).querySelector('img')).toBeNull();
    expect(root(fx).querySelector('.tng-toast__detail b')).toBeNull();
    expect(root(fx).querySelector('.tng-toast__detail')!.textContent).toBe('<b>bold</b>');
  });

  it('destroying the host while timers are pending does not throw when they fire', () => {
    const { fx, svc } = render();
    svc.add({ summary: 'x', life: 500 });
    fx.detectChanges();
    fx.destroy();
    expect(() => vi.advanceTimersByTime(1000)).not.toThrow();
    expect(svc.messages().length).toBe(0);
  });

  it('a flood of 1000 messages renders only the cap', () => {
    const { fx, svc } = render();
    for (let i = 0; i < 1000; i++) svc.add({ summary: String(i), sticky: true });
    fx.detectChanges();
    expect(toasts(fx).length).toBe(6);
    svc.clear();
    fx.detectChanges();
    expect(toasts(fx).length).toBe(0);
  });
});
