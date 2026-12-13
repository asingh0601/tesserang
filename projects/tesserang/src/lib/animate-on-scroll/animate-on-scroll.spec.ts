import { ChangeDetectionStrategy, Component, PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngAnimateOnScroll } from './animate-on-scroll';

interface Fake {
  cb: (entries: { isIntersecting: boolean }[]) => void;
  opts: IntersectionObserverInit;
  observed: Element[];
  disconnected: boolean;
}
const observers: Fake[] = [];

class FakeIO {
  private readonly rec: Fake;
  constructor(cb: Fake['cb'], opts: IntersectionObserverInit) {
    this.rec = { cb, opts, observed: [], disconnected: false };
    observers.push(this.rec);
  }
  observe(el: Element) {
    this.rec.observed.push(el);
  }
  disconnect() {
    this.rec.disconnected = true;
  }
  unobserve() {}
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngAnimateOnScroll],
  template: `
    @if (show()) {
      <div id="t" [tngAnimateOnScroll]="cls()" [threshold]="threshold()" [rootMargin]="margin()" [once]="once()" (visibleChange)="events.push($event)">x</div>
    }
  `,
})
class Host {
  show = signal(true);
  cls = signal('');
  threshold = signal<number | string>(0.15);
  margin = signal('0px');
  once = signal(true);
  events: boolean[] = [];
}

describe('TngAnimateOnScroll', () => {
  beforeEach(() => {
    observers.length = 0;
    document.getElementById('tng-aos-style')?.remove();
    vi.stubGlobal('IntersectionObserver', FakeIO);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function render(setup?: (h: Host) => void) {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    setup?.(fx.componentInstance);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const el = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#t') as HTMLElement;
  const fire = (isIntersecting: boolean, i = 0) => observers[i].cb([{ isIntersecting }]);

  it('starts hidden (tng-aos), observes the element and injects the stylesheet once', async () => {
    const fx = await render();
    expect(el(fx).classList.contains('tng-aos')).toBe(true);
    expect(el(fx).classList.contains('tng-aos--in')).toBe(false);
    expect(observers.length).toBe(1);
    expect(observers[0].observed).toEqual([el(fx)]);
    expect(document.querySelectorAll('#tng-aos-style').length).toBe(1);
  });

  it('passes threshold and rootMargin to the observer (numeric strings accepted)', async () => {
    await render((h) => {
      h.threshold.set('0.4');
      h.margin.set('10px 0px');
    });
    expect(observers[0].opts.threshold).toBe(0.4);
    expect(observers[0].opts.rootMargin).toBe('10px 0px');
  });

  it('entering adds tng-aos--in plus extra classes, emits true and disconnects when once', async () => {
    const fx = await render((h) => h.cls.set('fade-up  slow'));
    fire(true);
    expect(['tng-aos--in', 'fade-up', 'slow'].every((c) => el(fx).classList.contains(c))).toBe(true);
    expect(fx.componentInstance.events).toEqual([true]);
    expect(observers[0].disconnected).toBe(true);
  });

  it('once=true ignores later exits', async () => {
    const fx = await render();
    fire(true);
    fire(false);
    expect(el(fx).classList.contains('tng-aos--in')).toBe(true);
    expect(fx.componentInstance.events).toEqual([true]);
  });

  it('once=false removes the classes again on exit and emits false, and repeats', async () => {
    const fx = await render((h) => {
      h.once.set(false);
      h.cls.set('x');
    });
    fire(true);
    expect(observers[0].disconnected).toBe(false);
    fire(false);
    expect(el(fx).classList.contains('tng-aos--in')).toBe(false);
    expect(el(fx).classList.contains('x')).toBe(false);
    fire(true);
    expect(el(fx).classList.contains('tng-aos--in')).toBe(true);
    expect(fx.componentInstance.events).toEqual([true, false, true]);
  });

  it('an exit before any entry with once=false emits false and is harmless', async () => {
    const fx = await render((h) => h.once.set(false));
    expect(() => fire(false)).not.toThrow();
    expect(fx.componentInstance.events).toEqual([false]);
  });

  it('a callback with an empty entries array does nothing', async () => {
    const fx = await render();
    observers[0].cb([]);
    expect(fx.componentInstance.events).toEqual([]);
  });

  it('without IntersectionObserver the element is shown at once', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const fx = await render();
    expect(el(fx).classList.contains('tng-aos--in')).toBe(true);
    expect(fx.componentInstance.events).toEqual([true]);
    expect(observers.length).toBe(0);
  });

  it('reduced motion adds the instant class', async () => {
    const original = window.matchMedia;
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    try {
      const fx = await render();
      expect(el(fx).classList.contains('tng-aos--instant')).toBe(true);
    } finally {
      window.matchMedia = original;
    }
  });

  it('no instant class when motion is allowed', async () => {
    const fx = await render();
    expect(el(fx).classList.contains('tng-aos--instant')).toBe(false);
  });

  it('destroying the element disconnects the observer', async () => {
    const fx = await render();
    fx.componentInstance.show.set(false);
    fx.detectChanges();
    expect(observers[0].disconnected).toBe(true);
  });

  it('destroying the fixture before any intersection does not throw', async () => {
    const fx = await render();
    expect(() => fx.destroy()).not.toThrow();
  });

  it('two elements share one injected style and each get an observer', async () => {
    await render();
    document.getElementById('tng-aos-style');
    const fx2 = TestBed.createComponent(Host);
    fx2.detectChanges();
    expect(document.querySelectorAll('#tng-aos-style').length).toBe(1);
    expect(observers.length).toBe(2);
  });
});

describe('TngAnimateOnScroll on the server', () => {
  it('does nothing outside the browser: no classes, no observer', async () => {
    observers.length = 0;
    vi.stubGlobal('IntersectionObserver', FakeIO);
    TestBed.configureTestingModule({ imports: [Host], providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    const el = fx.nativeElement.querySelector('#t') as HTMLElement;
    expect(el.classList.contains('tng-aos')).toBe(false);
    expect(observers.length).toBe(0);
    vi.unstubAllGlobals();
  });
});
