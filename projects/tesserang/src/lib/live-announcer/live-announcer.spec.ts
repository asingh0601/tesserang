import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngAnnounce, TngLiveAnnouncer, tngAnnounceText, TNG_LIVE_ANNOUNCER_CONFIG } from './live-announcer';

const NBSP = String.fromCharCode(0xa0);

describe('tngAnnounceText', () => {
  it('returns a new text unchanged and trims trailing space', () => {
    expect(tngAnnounceText('Saved', '')).toBe('Saved');
    expect(tngAnnounceText('Saved  ', 'Other')).toBe('Saved');
  });

  it('adds a non-breaking space to a repeat and removes it on the next repeat', () => {
    expect(tngAnnounceText('Saved', 'Saved')).toBe('Saved' + NBSP);
    expect(tngAnnounceText('Saved', 'Saved' + NBSP)).toBe('Saved');
  });
});

describe('TngLiveAnnouncer', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.querySelectorAll('[data-tng-live-announcer]').forEach((n) => n.remove());
  });

  const setup = (config = {}) => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [{ provide: TNG_LIVE_ANNOUNCER_CONFIG, useValue: config }] });
    return TestBed.inject(TngLiveAnnouncer);
  };
  const region = (kind: 'polite' | 'assertive') => document.querySelector(`[data-tng-live="${kind}"]`) as HTMLElement | null;

  it('creates no region until the first message', () => {
    setup();
    expect(document.querySelector('[data-tng-live-announcer]')).toBeNull();
  });

  it('creates one visually hidden region with polite and assertive children, and reuses it', () => {
    const a = setup();
    a.polite('One');
    a.assertive('Two');
    a.polite('Three');
    expect(document.querySelectorAll('[data-tng-live-announcer]').length).toBe(1);
    expect(region('polite')?.getAttribute('role')).toBe('status');
    expect(region('polite')?.getAttribute('aria-live')).toBe('polite');
    expect(region('assertive')?.getAttribute('role')).toBe('alert');
    expect(region('assertive')?.getAttribute('aria-live')).toBe('assertive');
  });

  it('writes the message after the region has had a moment to exist', () => {
    const a = setup();
    a.polite('Saved');
    expect(region('polite')!.textContent).toBe('');
    vi.advanceTimersByTime(70);
    expect(region('polite')!.textContent).toBe('Saved');
  });

  it('queues messages so each is shown alone, in order', () => {
    const a = setup({ gap: 100 });
    a.polite('First');
    a.polite('Second');
    a.polite('Third');
    vi.advanceTimersByTime(70);
    expect(region('polite')!.textContent).toBe('First');
    vi.advanceTimersByTime(100);
    expect(region('polite')!.textContent).toBe('Second');
    vi.advanceTimersByTime(100);
    expect(region('polite')!.textContent).toBe('Third');
  });

  it('announces the same message twice in a row by changing the text', () => {
    const a = setup({ gap: 100, clearAfter: 10000 });
    a.polite('Saved');
    vi.advanceTimersByTime(70);
    expect(region('polite')!.textContent).toBe('Saved');
    a.polite('Saved');
    vi.advanceTimersByTime(100);
    expect(region('polite')!.textContent).toBe('Saved' + NBSP);
  });

  it('empties the region after the clear delay', () => {
    const a = setup({ gap: 50, clearAfter: 1000 });
    a.polite('Saved');
    vi.advanceTimersByTime(70);
    vi.advanceTimersByTime(50);
    expect(region('polite')!.textContent).toBe('Saved');
    vi.advanceTimersByTime(1000);
    expect(region('polite')!.textContent).toBe('');
  });

  it('honours clearAfter per message', () => {
    const a = setup({ gap: 50, clearAfter: 10000 });
    a.polite('Quick', { clearAfter: 200 });
    vi.advanceTimersByTime(70 + 50 + 200);
    expect(region('polite')!.textContent).toBe('');
  });

  it('keeps polite and assertive messages apart', () => {
    const a = setup();
    a.polite('Calm');
    a.assertive('Alarm');
    vi.advanceTimersByTime(70);
    expect(region('polite')!.textContent).toBe('Calm');
    expect(region('assertive')!.textContent).toBe('Alarm');
  });

  it('ignores empty and blank messages', () => {
    const a = setup();
    a.polite('');
    a.polite('   ');
    a.announce(undefined as unknown as string);
    expect(a.history().length).toBe(0);
    expect(document.querySelector('[data-tng-live-announcer]')).toBeNull();
  });

  it('keeps a capped history for a visible log', () => {
    const a = setup({ historySize: 3 });
    for (const m of ['a', 'b', 'c', 'd']) a.polite(m);
    expect(a.history().map((h) => h.message)).toEqual(['b', 'c', 'd']);
    expect(a.history()[0].politeness).toBe('polite');
    a.clearHistory();
    expect(a.history()).toEqual([]);
  });

  it('keeps no history when historySize is 0', () => {
    const a = setup({ historySize: 0 });
    a.polite('x');
    expect(a.history()).toEqual([]);
  });

  it('drops the oldest queued messages beyond maxQueue', () => {
    const a = setup({ gap: 10, maxQueue: 2 });
    for (const m of ['1', '2', '3', '4', '5']) a.polite(m);
    vi.advanceTimersByTime(61);
    expect(region('polite')!.textContent).toBe('4');
    vi.advanceTimersByTime(10);
    expect(region('polite')!.textContent).toBe('5');
  });

  it('replace drops the messages still waiting', () => {
    const a = setup({ gap: 100 });
    a.polite('One');
    a.polite('Two');
    a.polite('Three');
    vi.advanceTimersByTime(70);
    expect(region('polite')!.textContent).toBe('One');
    a.polite('Latest', { replace: true });
    vi.advanceTimersByTime(100);
    expect(region('polite')!.textContent).toBe('Latest');
    vi.advanceTimersByTime(100);
    expect(region('polite')!.textContent).toBe('Latest');
  });

  it('clear() empties the regions and the queue', () => {
    const a = setup({ gap: 100 });
    a.polite('One');
    a.polite('Two');
    vi.advanceTimersByTime(70);
    a.clear();
    expect(region('polite')!.textContent).toBe('');
    vi.advanceTimersByTime(1000);
    expect(region('polite')!.textContent).toBe('');
  });

  it('prepare() creates the regions without a message', () => {
    const a = setup();
    a.prepare();
    expect(region('polite')).not.toBeNull();
    expect(region('assertive')).not.toBeNull();
  });

  it('removes its region when the injector is destroyed', () => {
    const a = setup();
    a.polite('x');
    expect(document.querySelector('[data-tng-live-announcer]')).not.toBeNull();
    TestBed.resetTestingModule();
    expect(document.querySelector('[data-tng-live-announcer]')).toBeNull();
  });
});

@Component({
  imports: [TngAnnounce],
  template: `<span [tngAnnounce]="text()" [tngAnnouncePoliteness]="level()" [tngAnnounceInitial]="initial"></span>`,
})
class Host {
  text = signal('Start');
  level = signal<'polite' | 'assertive'>('polite');
  initial = false;
}

describe('TngAnnounce directive', () => {
  afterEach(() => document.querySelectorAll('[data-tng-live-announcer]').forEach((n) => n.remove()));

  it('does not announce the first value, then announces each change', async () => {
    const f = TestBed.createComponent(Host);
    const a = TestBed.inject(TngLiveAnnouncer);
    f.detectChanges();
    expect(a.history().length).toBe(0);
    f.componentInstance.text.set('Draft saved');
    f.detectChanges();
    expect(a.history().map((h) => h.message)).toEqual(['Draft saved']);
    f.componentInstance.text.set('');
    f.detectChanges();
    expect(a.history().length).toBe(1);
  });

  it('announces the first value when tngAnnounceInitial is set, with the chosen politeness', () => {
    TestBed.overrideComponent(Host, { set: { template: `<span [tngAnnounce]="'Hello'" tngAnnouncePoliteness="assertive" tngAnnounceInitial></span>` } });
    const f = TestBed.createComponent(Host);
    const a = TestBed.inject(TngLiveAnnouncer);
    f.detectChanges();
    expect(a.history()[0]).toMatchObject({ message: 'Hello', politeness: 'assertive' });
  });
});
