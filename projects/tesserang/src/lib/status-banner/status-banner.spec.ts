import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngStatusBanner, TngStatusSeverity } from './status-banner';

@Component({
  imports: [TngStatusBanner],
  template: `<tng-status-banner
    [severity]="severity"
    title="Heads up"
    [dismissible]="dismissible"
    id="maint"
    [version]="version"
    storageKey="spec-status"
    [until]="until"
    countdownText="Starts in {time}"
    endedText="Starting now"
    (dismissed)="n = n + 1"
    >Planned maintenance tonight.<a tngAction href="/status">Details</a></tng-status-banner
  >`,
})
class Host {
  severity: TngStatusSeverity = 'info';
  dismissible = true;
  version: string | number = 1;
  until: Date | null = null;
  n = 0;
}

async function render(setup?: (h: Host) => void) {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  setup?.(f.componentInstance);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const q = (f: { nativeElement: unknown }, s: string) => (f.nativeElement as HTMLElement).querySelector(s) as HTMLElement | null;

describe('TngStatusBanner', () => {
  beforeEach(() => localStorage.clear());

  it('projects the message and the action and uses role status for info', async () => {
    const f = await render();
    const b = q(f, '.tng-status')!;
    expect(b.getAttribute('role')).toBe('status');
    expect(b.textContent).toContain('Planned maintenance tonight.');
    expect(q(f, '.tng-status__action a')!.textContent).toBe('Details');
    expect(q(f, '.tng-status__title')!.textContent).toBe('Heads up');
  });

  it('uses role alert for danger and warning', async () => {
    for (const s of ['danger', 'warning'] as const) {
      TestBed.resetTestingModule();
      const f = await render((h) => (h.severity = s));
      expect(q(f, '.tng-status')!.getAttribute('role')).toBe('alert');
      expect(q(f, '.tng-status')!.classList.contains('tng-status--' + s)).toBe(true);
    }
  });

  it('remembers a dismissal per id and version', async () => {
    const f = await render();
    q(f, '.tng-status__close')!.click();
    f.detectChanges();
    expect(q(f, '.tng-status')).toBeNull();
    expect(f.componentInstance.n).toBe(1);
    expect(JSON.parse(localStorage.getItem('spec-status')!)).toEqual({ maint: '1' });

    TestBed.resetTestingModule();
    const g = await render();
    expect(q(g, '.tng-status')).toBeNull();

    TestBed.resetTestingModule();
    const h = await render((x) => (x.version = 2));
    expect(q(h, '.tng-status')).not.toBeNull();
  });

  it('has no close button unless dismissible', async () => {
    const f = await render((h) => (h.dismissible = false));
    expect(q(f, '.tng-status__close')).toBeNull();
  });

  it('counts down to a date with a timer role and the {time} template', async () => {
    const f = await render((h) => (h.until = new Date(Date.now() + 2 * 3600_000 + 5 * 60_000 + 30_000)));
    const c = q(f, '.tng-status__count')!;
    expect(c.getAttribute('role')).toBe('timer');
    expect(c.textContent).toMatch(/^Starts in 2.*5/);
  });

  it('updates the countdown as time passes and shows the ended text at zero', async () => {
    vi.useFakeTimers();
    try {
      const f = await render((h) => (h.until = new Date(Date.now() + 3000)));
      expect(q(f, '.tng-status__count')!.textContent).toMatch(/Starts in .*3/);
      vi.advanceTimersByTime(1000);
      f.detectChanges();
      expect(q(f, '.tng-status__count')!.textContent).toMatch(/Starts in .*2/);
      vi.advanceTimersByTime(2500);
      f.detectChanges();
      expect(q(f, '.tng-status__count')!.textContent).toBe('Starting now');
    } finally {
      vi.useRealTimers();
    }
  });

  it('stops its timer when destroyed', async () => {
    vi.useFakeTimers();
    try {
      const f = await render((h) => (h.until = new Date(Date.now() + 60_000)));
      const running = vi.getTimerCount();
      expect(running).toBeGreaterThan(0);
      f.destroy();
      expect(vi.getTimerCount()).toBeLessThan(running);
      vi.advanceTimersByTime(5000);
      expect(vi.getTimerCount()).toBeLessThan(running);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('TngStatusBanner options', () => {
  beforeEach(() => localStorage.clear());
  @Component({
    imports: [TngStatusBanner],
    template: `<tng-status-banner [severity]="severity()" [icon]="icon()" [dismissible]="true" [remember]="remember()" [snoozeDays]="days()" id="o" storageKey="spec-opt" (dismissed)="n = n + 1"
      >Test environment</tng-status-banner
    >`,
  })
  class H2 {
    severity = signal<TngStatusSeverity>('neutral');
    icon = signal('');
    remember = signal(true);
    days = signal(0);
    n = 0;
  }
  async function r2(setup?: (h: H2) => void) {
    TestBed.configureTestingModule({ imports: [H2] });
    const f = TestBed.createComponent(H2);
    setup?.(f.componentInstance);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }

  it('has a neutral tone and a custom icon', async () => {
    const f = await r2((h) => h.icon.set('search'));
    expect(q(f, '.tng-status')!.classList.contains('tng-status--neutral')).toBe(true);
    expect(q(f, 'tng-icon.tng-status__icon')).not.toBeNull();
    expect(q(f, 'svg.tng-status__icon')).toBeNull();
  });

  it('dismisses without storage when remember is off', async () => {
    const f = await r2((h) => h.remember.set(false));
    q(f, '.tng-status__close')!.click();
    f.detectChanges();
    expect(q(f, '.tng-status')).toBeNull();
    expect(f.componentInstance.n).toBe(1);
    expect(localStorage.getItem('spec-opt')).toBeNull();
  });

  it('snoozes for the given days and shows again once they have passed', async () => {
    const f = await r2((h) => h.days.set(14));
    q(f, '.tng-status__close')!.click();
    expect(JSON.parse(localStorage.getItem('spec-opt')!).o).toMatch(/^1\|\d+$/);
    TestBed.resetTestingModule();
    expect(q(await r2(), '.tng-status')).toBeNull();
    TestBed.resetTestingModule();
    localStorage.setItem('spec-opt', JSON.stringify({ o: `1|${Date.now() - 1000}` }));
    expect(q(await r2(), '.tng-status')).not.toBeNull();
  });
});
