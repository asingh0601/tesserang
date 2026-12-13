import { ChangeDetectionStrategy, Component, PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngRipple } from './ripple';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngRipple],
  template: `
    <button id="b" tngRipple [tngRippleDisabled]="off()">Press</button>
    <button id="dis" tngRipple disabled>Disabled</button>
    <div id="cls" class="tng-disabled" tngRipple>Disabled by class</div>
  `,
})
class Host {
  readonly off = signal(false);
}

function down(el: HTMLElement, init: MouseEventInit = {}) {
  // jsdom has no PointerEvent in every version; the directive only reads clientX, clientY and button.
  el.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 5, ...init }));
}

describe('TngRipple', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    const q = (id: string) => fx.nativeElement.querySelector('#' + id) as HTMLElement;
    return { fx, q };
  }

  afterEach(() => {
    document.getElementById('tng-ripple-style')?.remove();
    vi.restoreAllMocks();
  });

  it('marks the host and injects its style once', async () => {
    const { q } = await render();
    expect(q('b').classList.contains('tng-ripple-host')).toBe(true);
    expect(document.querySelectorAll('#tng-ripple-style').length).toBe(1);
  });

  it('a pointer press adds an aria-hidden wave sized to cover the element and positioned at the press', async () => {
    const { q } = await render();
    vi.spyOn(q('b'), 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 100, height: 40, right: 100, bottom: 40, x: 0, y: 0, toJSON: () => ({}) });
    down(q('b'), { clientX: 10, clientY: 5 });
    const dot = q('b').querySelector('.tng-ripple') as HTMLElement;
    expect(dot).not.toBeNull();
    expect(dot.getAttribute('aria-hidden')).toBe('true');
    const size = Math.hypot(90, 35) * 2;
    expect(parseFloat(dot.style.width)).toBeCloseTo(size, 3);
    expect(parseFloat(dot.style.height)).toBeCloseTo(size, 3);
    expect(parseFloat(dot.style.left)).toBeCloseTo(10 - size / 2, 3);
    expect(parseFloat(dot.style.top)).toBeCloseTo(5 - size / 2, 3);
  });

  it('removes the wave when its animation ends', async () => {
    const { q } = await render();
    down(q('b'));
    const dot = q('b').querySelector('.tng-ripple') as HTMLElement;
    dot.dispatchEvent(new Event('animationend'));
    expect(q('b').querySelector('.tng-ripple')).toBeNull();
  });

  it('rapid presses stack independent waves', async () => {
    const { q } = await render();
    for (let i = 0; i < 5; i++) down(q('b'));
    expect(q('b').querySelectorAll('.tng-ripple').length).toBe(5);
  });

  it('ignores a non-primary mouse button', async () => {
    const { q } = await render();
    down(q('b'), { button: 2 });
    expect(q('b').querySelector('.tng-ripple')).toBeNull();
  });

  it('does nothing when tngRippleDisabled is set, and works again when cleared', async () => {
    const { fx, q } = await render();
    fx.componentInstance.off.set(true);
    fx.detectChanges();
    down(q('b'));
    expect(q('b').querySelector('.tng-ripple')).toBeNull();
    fx.componentInstance.off.set(false);
    fx.detectChanges();
    down(q('b'));
    expect(q('b').querySelector('.tng-ripple')).not.toBeNull();
  });

  it('does nothing on a disabled button or a tng-disabled element', async () => {
    const { q } = await render();
    down(q('dis'));
    down(q('cls'));
    expect(q('dis').querySelector('.tng-ripple')).toBeNull();
    expect(q('cls').querySelector('.tng-ripple')).toBeNull();
  });

  it('draws nothing under prefers-reduced-motion', async () => {
    const orig = window.matchMedia;
    window.matchMedia = ((query: string) => ({ matches: query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    try {
      const { q } = await render();
      down(q('b'));
      expect(q('b').querySelector('.tng-ripple')).toBeNull();
    } finally {
      window.matchMedia = orig;
    }
  });

  it('stops listening after destroy', async () => {
    const { fx, q } = await render();
    const b = q('b');
    fx.destroy();
    down(b);
    expect(b.querySelector('.tng-ripple')).toBeNull();
  });

  it('a press at the very corner or on a zero-size element does not throw', async () => {
    const { q } = await render();
    // jsdom measures everything as 0x0
    expect(() => down(q('b'), { clientX: 0, clientY: 0 })).not.toThrow();
    expect(() => down(q('b'), { clientX: -50, clientY: 1e9 })).not.toThrow();
  });
});

describe('TngRipple on the server', () => {
  it('does not touch the DOM when the platform is not a browser', async () => {
    TestBed.configureTestingModule({ imports: [Host], providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const fx = TestBed.createComponent(Host);
    expect(() => fx.detectChanges()).not.toThrow();
    const b = fx.nativeElement.querySelector('#b') as HTMLElement;
    expect(b.classList.contains('tng-ripple-host')).toBe(false);
    down(b);
    expect(b.querySelector('.tng-ripple')).toBeNull();
  });
});
