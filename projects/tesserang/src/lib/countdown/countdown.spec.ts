import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCountdown } from './countdown';
import {
  addCalendarDays,
  calendarDaysBetween,
  formatRemaining,
  parseTarget,
  pluralLabel,
  splitRemaining,
  unitsInFormat,
} from './countdown-math';

describe('countdown maths', () => {
  it('splits a span into days, hours, minutes and seconds', () => {
    const from = new Date(2026, 5, 1, 8, 0, 0).getTime();
    const to = new Date(2026, 5, 3, 10, 15, 30).getTime();
    const p = splitRemaining(from, to);
    expect([p.days, p.hours, p.minutes, p.seconds]).toEqual([2, 2, 15, 30]);
    expect(p.negative).toBe(false);
  });

  it('counts calendar days across daylight-saving changes (a 23 or 25 hour day is still one day)', () => {
    // Local noon to local noon, spanning the 2026 US and EU spring and autumn changes. In a zone without DST this
    // is the same check with 24-hour days.
    for (const [from, to] of [
      [new Date(2026, 2, 7, 12), new Date(2026, 2, 10, 12)],
      [new Date(2026, 2, 28, 12), new Date(2026, 2, 31, 12)],
      [new Date(2026, 9, 24, 12), new Date(2026, 9, 28, 12)],
      [new Date(2026, 10, 1, 12), new Date(2026, 10, 3, 12)],
    ]) {
      const days = Math.round((to.getTime() - from.getTime()) / 86_400_000);
      const p = splitRemaining(from.getTime(), to.getTime(), ['days', 'hours', 'minutes', 'seconds'], true);
      expect(p.days).toBe(days);
      expect([p.hours, p.minutes, p.seconds]).toEqual([0, 0, 0]);
    }
    expect(calendarDaysBetween(new Date(2026, 2, 8, 0).getTime(), new Date(2026, 2, 9, 0).getTime())).toBe(1);
  });

  it('adds calendar days in local time', () => {
    const d = new Date(addCalendarDays(new Date(2026, 2, 7, 12).getTime(), 2));
    expect([d.getMonth(), d.getDate(), d.getHours()]).toEqual([2, 9, 12]);
  });

  it('folds hidden units into the next one and handles a past target', () => {
    const from = 0;
    const to = (49 * 3600 + 61) * 1000;
    const h = splitRemaining(from, to, ['hours', 'minutes', 'seconds'], false);
    expect([h.days, h.hours, h.minutes, h.seconds]).toEqual([0, 49, 1, 1]);
    const past = splitRemaining(to, from, ['hours', 'minutes', 'seconds'], false);
    expect(past.negative).toBe(true);
    expect(past.hours).toBe(49);
  });

  it('formats tokens and finds the units of a format', () => {
    const p = splitRemaining(0, (3 * 86400 + 5 * 3600 + 7 * 60 + 9) * 1000, undefined, false);
    expect(formatRemaining(p, '{d}d {hh}:{mm}:{ss}')).toBe('3d 05:07:09');
    expect(formatRemaining(p, '{h}h {m}m {s}s')).toBe('5h 7m 9s');
    expect(unitsInFormat('{hh}:{mm}:{ss}')).toEqual(['hours', 'minutes', 'seconds']);
    expect(unitsInFormat('no tokens')).toEqual([]);
  });

  it('parses targets', () => {
    expect(parseTarget('2026-01-01T00:00:00Z')).toBe(Date.UTC(2026, 0, 1));
    expect(parseTarget('nonsense')).toBeNull();
    expect(parseTarget(null)).toBeNull();
    expect(parseTarget(5)).toBe(5);
  });

  it('chooses plural labels with Intl.PluralRules', () => {
    expect(pluralLabel('days', 1, null, 'en')).toBe('day');
    expect(pluralLabel('days', 0, null, 'en')).toBe('days');
    expect(pluralLabel('days', 2, null, 'en')).toBe('days');
    const ru = { days: { one: 'день', few: 'дня', many: 'дней', other: 'дня' } };
    expect(pluralLabel('days', 1, ru, 'ru')).toBe('день');
    expect(pluralLabel('days', 3, ru, 'ru')).toBe('дня');
    expect(pluralLabel('days', 5, ru, 'ru')).toBe('дней');
    // Missing category falls back to `other`; a bad locale does not throw.
    expect(pluralLabel('hours', 2, { hours: { other: 'h' } }, 'en')).toBe('h');
    expect(pluralLabel('hours', 1, null, 'xx-invalid-locale-')).toBe('hour');
  });
});

@Component({
  imports: [TngCountdown],
  template: `<tng-countdown mode="inline" format="{mm}:{ss}" [duration]="secs()" [autoStart]="auto()" [countUp]="up()" finishedText="Done" (finished)="done = done + 1" (tick)="ticks = ticks + 1" />`,
})
class Host {
  secs = signal(5);
  auto = signal(true);
  up = signal(false);
  done = 0;
  ticks = 0;
}

describe('TngCountdown', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }));
  afterEach(() => vi.useRealTimers());

  function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    return f;
  }
  const text = (f: ReturnType<typeof render>) => (f.nativeElement.querySelector('.tng-countdown__text, .tng-countdown__finished') as HTMLElement)?.textContent?.trim() ?? '';

  it('counts down from the clock and finishes once', () => {
    const f = render();
    expect(text(f)).toContain('00:05');
    vi.advanceTimersByTime(2100);
    f.detectChanges();
    expect(text(f)).toContain('00:03');
    vi.advanceTimersByTime(3500);
    f.detectChanges();
    expect(f.componentInstance.done).toBe(1);
    expect(text(f)).toBe('Done');
    vi.advanceTimersByTime(5000);
    f.detectChanges();
    expect(f.componentInstance.done).toBe(1);
  });

  it('does not drift when timers are late', () => {
    const f = render();
    // One late callback: the clock jumps 4 seconds at once.
    vi.setSystemTime(Date.now() + 4000);
    vi.advanceTimersByTime(1100);
    f.detectChanges();
    expect(text(f)).toBe('Done');
    expect(f.componentInstance.done).toBe(1);
  });

  it('pauses, resumes and resets', () => {
    const f = render();
    const cd = f.debugElement.children[0].componentInstance as TngCountdown;
    vi.advanceTimersByTime(1000);
    cd.pause();
    f.detectChanges();
    const held = text(f);
    vi.advanceTimersByTime(3000);
    f.detectChanges();
    expect(text(f)).toBe(held);
    cd.resume();
    vi.advanceTimersByTime(1100);
    f.detectChanges();
    expect(text(f)).not.toBe(held);
    cd.reset();
    f.detectChanges();
    expect(text(f)).toContain('00:05');
    vi.advanceTimersByTime(3000);
    f.detectChanges();
    expect(text(f)).toContain('00:05');
    cd.restart();
    vi.advanceTimersByTime(2100);
    f.detectChanges();
    expect(text(f)).toContain('00:03');
  });

  it('stays idle without autoStart until started', () => {
    const f = render();
    f.componentInstance.auto.set(false);
    f.detectChanges();
    vi.advanceTimersByTime(3000);
    f.detectChanges();
    expect(text(f)).toContain('00:05');
    (f.debugElement.children[0].componentInstance as TngCountdown).start();
    vi.advanceTimersByTime(1100);
    f.detectChanges();
    expect(text(f)).toContain('00:04');
  });

  it('can keep counting up past the end', () => {
    const f = render();
    f.componentInstance.up.set(true);
    f.detectChanges();
    vi.advanceTimersByTime(7100);
    f.detectChanges();
    expect(text(f)).toContain('+00:02');
    expect(f.componentInstance.done).toBe(1);
  });

  it('has role timer, live off, and a separate polite announcer', () => {
    const f = render();
    const el = f.nativeElement.querySelector('tng-countdown') as HTMLElement;
    expect(el.getAttribute('role')).toBe('timer');
    expect(el.getAttribute('aria-live')).toBe('off');
    expect(el.querySelector('.tng-countdown__sr')?.getAttribute('aria-live')).toBe('polite');
    vi.advanceTimersByTime(5500);
    f.detectChanges();
    expect(el.querySelector('.tng-countdown__sr')?.textContent).toBe('Countdown finished');
  });
});

@Component({ imports: [TngCountdown], template: `<tng-countdown [target]="t" [duration]="d" [tickInterval]="ti" [size]="sz" [units]="u" [format]="fm" [labels]="lb" />` })
/* eslint-disable @typescript-eslint/no-explicit-any */
class HostileHost {
  t: any = 'not a date';
  d: unknown = -5;
  ti: unknown = 0;
  sz: unknown = NaN;
  u: any = [];
  fm = '{d}{d}{zz}<b>{s}</b>';
  lb: any = { __proto__: { x: 1 }, days: { one: '<img src=x onerror=alert(1)>', other: 'x' } };
}

describe('TngCountdown hostile input', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('renders without throwing for junk, negative, NaN and empty settings and shows no markup', () => {
    for (const t of ['not a date', NaN, 8.64e15, 1e30, -1e30, null, undefined, {}, [], '']) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [HostileHost] });
      const f = TestBed.createComponent(HostileHost);
      f.componentInstance.t = t;
      expect(() => f.detectChanges()).not.toThrow();
      vi.advanceTimersByTime(3000);
      expect(f.nativeElement.querySelectorAll('img,b').length).toBe(0);
    }
  });

  it('does not spin a hidden tab counting down to a date weeks away (delay stays below the 2^31 timer limit)', () => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    const spy = vi.spyOn(globalThis, 'setTimeout');
    try {
      TestBed.configureTestingModule({ imports: [HostileHost] });
      const f = TestBed.createComponent(HostileHost);
      f.componentInstance.t = Date.now() + 60 * 86_400_000;
      f.detectChanges();
      const delays = spy.mock.calls.map((c) => Number(c[1] ?? 0));
      expect(delays.length).toBeGreaterThan(0);
      expect(Math.max(...delays)).toBeLessThan(2 ** 31);
    } finally {
      delete (document as unknown as Record<string, unknown>)['hidden'];
      spy.mockRestore();
    }
  });
});
