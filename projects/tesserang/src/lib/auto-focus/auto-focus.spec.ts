import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngAutoFocus } from './auto-focus';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngAutoFocus],
  template: `
    @if (show()) {
      <input id="in" [tngAutoFocus]="on()" [tngAutoFocusDelay]="delay()" [preventScroll]="prevent()" />
    }
    @if (wrap()) {
      <div id="wrap" tngAutoFocus>
        <span id="plain">text</span>
        <textarea id="ta"></textarea>
        <button id="b2">b</button>
      </div>
    }
    @if (empty()) {
      <div id="empty" tngAutoFocus><span>nothing focusable</span></div>
    }
    @if (tabbable()) {
      <div id="tabbable" tabindex="0" tngAutoFocus>x</div>
    }
    @if (hiddenFirst()) {
      <div id="hf" tngAutoFocus><input id="h1" type="hidden" /><input id="h2" /></div>
    }
    @if (bare()) {
      <button id="bare" tngAutoFocus>go</button>
    }
  `,
})
class Host {
  show = signal(false);
  on = signal<boolean | string>(true);
  delay = signal<number | string>(0);
  prevent = signal(false);
  wrap = signal(false);
  empty = signal(false);
  tabbable = signal(false);
  hiddenFirst = signal(false);
  bare = signal(false);
}

describe('TngAutoFocus', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function create() {
    TestBed.configureTestingModule({ imports: [Host] });
    return TestBed.createComponent(Host);
  }
  async function flush(fx: ReturnType<typeof create>) {
    fx.detectChanges();
    await fx.whenStable();
  }
  const active = () => document.activeElement?.id ?? '';

  it('focuses a native input once it has rendered', async () => {
    const fx = create();
    fx.componentInstance.show.set(true);
    await flush(fx);
    expect(active()).toBe('in');
  });

  it('tngAutoFocus="false" switches it off', async () => {
    const fx = create();
    fx.componentInstance.show.set(true);
    fx.componentInstance.on.set('false');
    await flush(fx);
    expect(active()).not.toBe('in');
  });

  it('[tngAutoFocus]=false (boolean) switches it off too', async () => {
    const fx = create();
    fx.componentInstance.show.set(true);
    fx.componentInstance.on.set(false);
    await flush(fx);
    expect(active()).not.toBe('in');
  });

  it('a wrapper focuses its first focusable descendant, skipping plain text', async () => {
    const fx = create();
    fx.componentInstance.wrap.set(true);
    await flush(fx);
    expect(active()).toBe('ta');
  });

  it('skips hidden inputs inside a wrapper', async () => {
    const fx = create();
    fx.componentInstance.hiddenFirst.set(true);
    await flush(fx);
    expect(active()).toBe('h2');
  });

  it('a wrapper with nothing focusable does not throw and focuses nothing', async () => {
    const fx = create();
    fx.componentInstance.empty.set(true);
    await expect(flush(fx)).resolves.toBeUndefined();
    expect(active()).not.toBe('empty');
  });

  it('a host with its own tabindex is focused itself', async () => {
    const fx = create();
    fx.componentInstance.tabbable.set(true);
    await flush(fx);
    expect(active()).toBe('tabbable');
  });

  it('a button host is focused directly', async () => {
    const fx = create();
    fx.componentInstance.bare.set(true);
    await flush(fx);
    expect(active()).toBe('bare');
  });

  it('preventScroll is passed to focus()', async () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'focus');
    try {
      const fx = create();
      fx.componentInstance.show.set(true);
      fx.componentInstance.prevent.set(true);
      await flush(fx);
      expect(spy).toHaveBeenCalledWith({ preventScroll: true });
    } finally {
      spy.mockRestore();
    }
  });

  it('preventScroll defaults to false', async () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'focus');
    try {
      const fx = create();
      fx.componentInstance.show.set(true);
      await flush(fx);
      expect(spy).toHaveBeenCalledWith({ preventScroll: false });
    } finally {
      spy.mockRestore();
    }
  });

  it('the delay postpones focusing until the time has passed', async () => {
    vi.useFakeTimers();
    const fx = create();
    fx.componentInstance.show.set(true);
    fx.componentInstance.delay.set(40);
    fx.detectChanges();
    expect(active()).not.toBe('in');
    vi.advanceTimersByTime(39);
    expect(active()).not.toBe('in');
    vi.advanceTimersByTime(2);
    expect(active()).toBe('in');
  });

  it('a numeric string delay is accepted and a garbage delay focuses immediately', async () => {
    vi.useFakeTimers();
    let fx = create();
    fx.componentInstance.show.set(true);
    fx.componentInstance.delay.set('30');
    fx.detectChanges();
    expect(active()).not.toBe('in');
    vi.advanceTimersByTime(31);
    expect(active()).toBe('in');
    fx.destroy();
    TestBed.resetTestingModule();
    (document.activeElement as HTMLElement | null)?.blur();
    fx = create();
    fx.componentInstance.show.set(true);
    fx.componentInstance.delay.set('abc');
    fx.detectChanges();
    expect(active()).toBe('in');
  });

  it('destroying before the delay elapses cancels the pending focus', async () => {
    vi.useFakeTimers();
    const fx = create();
    fx.componentInstance.show.set(true);
    fx.componentInstance.delay.set(50);
    fx.detectChanges();
    const spy = vi.spyOn(HTMLElement.prototype, 'focus');
    fx.destroy();
    vi.advanceTimersByTime(200);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('disabling the input value after render but before the delay fires prevents focusing', async () => {
    vi.useFakeTimers();
    const fx = create();
    fx.componentInstance.show.set(true);
    fx.componentInstance.delay.set(30);
    fx.detectChanges();
    fx.componentInstance.on.set(false);
    fx.detectChanges();
    vi.advanceTimersByTime(100);
    expect(active()).not.toBe('in');
  });
});
