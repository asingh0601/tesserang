import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngInfiniteScroll, tngNearEnd, tngRestoreScrollTop } from './infinite-scroll';

describe('tngNearEnd', () => {
  const m = (scrollTop: number) => ({ scrollTop, clientHeight: 400, scrollHeight: 2000 });

  it('is true within the threshold of the bottom', () => {
    expect(tngNearEnd(m(1400), 200)).toBe(true); // 2000 - 1400 - 400 = 200
    expect(tngNearEnd(m(1399), 200)).toBe(false);
    expect(tngNearEnd(m(1600), 0)).toBe(true);
  });

  it('is true when the content is shorter than the viewport', () => {
    expect(tngNearEnd({ scrollTop: 0, clientHeight: 400, scrollHeight: 300 }, 0)).toBe(true);
  });

  it('measures from the top when going up', () => {
    expect(tngNearEnd(m(150), 200, 'up')).toBe(true);
    expect(tngNearEnd(m(201), 200, 'up')).toBe(false);
    expect(tngNearEnd(m(0), 0, 'up')).toBe(true);
  });
});

describe('tngRestoreScrollTop', () => {
  it('adds the height that was prepended', () => {
    expect(tngRestoreScrollTop({ top: 10, height: 1000 }, 10, 1600)).toBe(610);
  });

  it('keeps the position when the browser already adjusted it', () => {
    expect(tngRestoreScrollTop({ top: 10, height: 1000 }, 610, 1600)).toBe(610);
  });

  it('never moves backwards when the content shrank', () => {
    expect(tngRestoreScrollTop({ top: 10, height: 1000 }, 10, 900)).toBe(10);
  });
});

@Component({
  imports: [TngInfiniteScroll],
  template: `<div id="box" tngInfiniteScroll [threshold]="100" [loading]="loading()" [disabled]="done()" (loadMore)="more()"></div>`,
})
class Host {
  readonly loading = signal(false);
  readonly done = signal(false);
  count = 0;
  more(): void {
    this.count++;
  }
}

describe('TngInfiniteScroll (scroll fallback)', () => {
  let original: unknown;
  beforeEach(() => {
    // the test DOM may or may not have IntersectionObserver; force the fallback path
    original = (window as unknown as { IntersectionObserver?: unknown }).IntersectionObserver;
    (window as unknown as { IntersectionObserver?: unknown }).IntersectionObserver = undefined;
  });
  afterEach(() => {
    (window as unknown as { IntersectionObserver?: unknown }).IntersectionObserver = original;
  });

  const m = { scrollTop: 0, clientHeight: 400, scrollHeight: 2000 };
  function metrics(_el: HTMLElement, o: { scrollTop: number; clientHeight: number; scrollHeight: number }) {
    Object.assign(m, o);
  }
  beforeEach(() => {
    Object.assign(m, { scrollTop: 0, clientHeight: 400, scrollHeight: 2000 });
    for (const k of ['scrollTop', 'clientHeight', 'scrollHeight'] as const) {
      Object.defineProperty(HTMLElement.prototype, k, {
        configurable: true,
        get: () => m[k],
        set: (v: number) => (m[k] = v),
      });
    }
  });
  afterEach(() => {
    for (const k of ['scrollTop', 'clientHeight', 'scrollHeight']) delete (HTMLElement.prototype as unknown as Record<string, unknown>)[k];
  });

  async function setup() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement.querySelector('#box') as HTMLElement;
    return { f, el };
  }

  it('emits once when scrolled near the end and not again while loading', async () => {
    const { f, el } = await setup();
    expect(f.componentInstance.count).toBe(0);
    metrics(el, { scrollTop: 1500, clientHeight: 400, scrollHeight: 2000 });
    el.dispatchEvent(new Event('scroll'));
    expect(f.componentInstance.count).toBe(1);
    f.componentInstance.loading.set(true);
    f.detectChanges();
    el.dispatchEvent(new Event('scroll'));
    el.dispatchEvent(new Event('scroll'));
    expect(f.componentInstance.count).toBe(1);
  });

  it('emits again after loading ended and the content grew', async () => {
    const { f, el } = await setup();
    metrics(el, { scrollTop: 1500, clientHeight: 400, scrollHeight: 2000 });
    el.dispatchEvent(new Event('scroll'));
    f.componentInstance.loading.set(true);
    f.detectChanges();
    metrics(el, { scrollTop: 1500, clientHeight: 400, scrollHeight: 4000 });
    f.componentInstance.loading.set(false);
    f.detectChanges();
    await f.whenStable();
    el.dispatchEvent(new Event('scroll'));
    expect(f.componentInstance.count).toBe(1);
    metrics(el, { scrollTop: 3500, clientHeight: 400, scrollHeight: 4000 });
    el.dispatchEvent(new Event('scroll'));
    expect(f.componentInstance.count).toBe(2);
  });

  it('does not repeat when the consumer never sets loading and nothing was added', async () => {
    const { f, el } = await setup();
    metrics(el, { scrollTop: 1600, clientHeight: 400, scrollHeight: 2000 });
    el.dispatchEvent(new Event('scroll'));
    el.dispatchEvent(new Event('scroll'));
    expect(f.componentInstance.count).toBe(1);
    metrics(el, { scrollTop: 3600, clientHeight: 400, scrollHeight: 4000 });
    el.dispatchEvent(new Event('scroll'));
    expect(f.componentInstance.count).toBe(2);
  });

  it('stops when disabled and removes its sentinel and listener on destroy', async () => {
    const { f, el } = await setup();
    expect(el.querySelector('[data-tng-sentinel]')).not.toBeNull();
    f.componentInstance.done.set(true);
    f.detectChanges();
    await f.whenStable();
    expect(el.querySelector('[data-tng-sentinel]')).toBeNull();
    metrics(el, { scrollTop: 1600, clientHeight: 400, scrollHeight: 2000 });
    el.dispatchEvent(new Event('scroll'));
    expect(f.componentInstance.count).toBe(0);
    f.destroy();
  });
});
