import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngGalleria, TngGalleriaImage } from './galleria';

const IMAGES: TngGalleriaImage[] = [
  { src: 'a.jpg', thumb: 'a-t.jpg', alt: 'Alpha', title: 'First', description: 'The first one' },
  { src: 'b.jpg', alt: 'Beta' },
  { src: 'c.jpg', title: 'Third only' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngGalleria],
  template: `
    <tng-galleria
      id="g"
      [value]="images()"
      [(activeIndex)]="index"
      [(fullscreen)]="full"
      [showThumbnails]="thumbs()"
      [thumbnailsPosition]="pos()"
      [showIndicators]="dots()"
      [showNavigators]="navs()"
      [showCaption]="caption()"
      [showFullscreenButton]="fsButton()"
      [circular]="circular()"
      [autoplayInterval]="autoplay()"
      [ariaLabel]="aria()"
    />
  `,
})
class Host {
  readonly images = signal<TngGalleriaImage[] | null | undefined>(IMAGES);
  readonly index = signal(0);
  readonly full = signal(false);
  readonly thumbs = signal<unknown>(true);
  readonly pos = signal<'bottom' | 'top' | 'left' | 'right'>('bottom');
  readonly dots = signal<unknown>(false);
  readonly navs = signal<unknown>(true);
  readonly caption = signal<unknown>(true);
  readonly fsButton = signal<unknown>(true);
  readonly circular = signal<unknown>(false);
  readonly autoplay = signal<unknown>(0);
  readonly aria = signal('Image gallery');
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngGalleria],
  template: `
    <tng-galleria id="t" [value]="images">
      <ng-template #item let-img let-i="index"><figure class="big" [attr.data-i]="i">{{ img.src }}</figure></ng-template>
      <ng-template #thumbnail let-img let-i="index"><em class="tiny">{{ i }}:{{ img.alt }}</em></ng-template>
    </tng-galleria>
  `,
})
class TemplateHost {
  images = IMAGES;
}

describe('TngGalleria', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host, TemplateHost] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const g = (fx: Fx) => fx.nativeElement.querySelector('#g') as HTMLElement;
  const stage = (fx: Fx) => g(fx).querySelector('.tng-galleria__stage') as HTMLElement;
  const q = (fx: Fx, s: string) => g(fx).querySelector(s) as HTMLElement | null;
  const qa = (fx: Fx, s: string) => Array.from(g(fx).querySelectorAll(s)) as HTMLElement[];
  const bigSrc = (fx: Fx) => q(fx, '.tng-galleria__img')?.getAttribute('src');
  const count = (fx: Fx) => q(fx, '.tng-galleria__count')?.textContent?.replace(/\s+/g, ' ').trim();
  const key = (fx: Fx, k: string) => {
    const e = new KeyboardEvent('keydown', { key: k, cancelable: true, bubbles: true });
    stage(fx).dispatchEvent(e);
    fx.detectChanges();
    return e;
  };
  function ptr(el: HTMLElement, type: string, x: number) {
    const e = new MouseEvent(type, { clientX: x, bubbles: true, cancelable: true });
    Object.defineProperty(e, 'pointerId', { value: 1 });
    el.dispatchEvent(e);
  }

  afterEach(() => vi.useRealTimers());

  it('smoke: stage, thumbnails, counter and accessibility attributes', async () => {
    const fx = await render();
    expect(bigSrc(fx)).toBe('a.jpg');
    expect(q(fx, '.tng-galleria__img')!.getAttribute('alt')).toBe('Alpha');
    expect(count(fx)).toBe('1 / 3');
    expect(stage(fx).getAttribute('role')).toBe('group');
    expect(stage(fx).getAttribute('aria-roledescription')).toBe('gallery');
    expect(stage(fx).getAttribute('aria-label')).toBe('Image gallery');
    expect(stage(fx).tabIndex).toBe(0);
    const th = qa(fx, '.tng-galleria__thumb');
    expect(th.length).toBe(3);
    expect(th[0].querySelector('img')!.getAttribute('src')).toBe('a-t.jpg');
    expect(th[1].querySelector('img')!.getAttribute('src')).toBe('b.jpg');
    expect(th.map((t) => t.getAttribute('aria-label'))).toEqual(['Alpha', 'Beta', 'Third only']);
    expect(th[0].getAttribute('aria-current')).toBe('true');
    expect(th[1].hasAttribute('aria-current')).toBe(false);
    expect(g(fx).classList.contains('tng-galleria')).toBe(true);
    expect(g(fx).classList.contains('tng-galleria--thumbs-bottom')).toBe(true);
    expect(g(fx).hasAttribute('role')).toBe(false);
  });

  it('thumbnail position classes and hiding the strip', async () => {
    const fx = await render();
    for (const p of ['top', 'left', 'right', 'bottom'] as const) {
      fx.componentInstance.pos.set(p);
      fx.detectChanges();
      expect(g(fx).classList.contains('tng-galleria--thumbs-' + p), p).toBe(true);
    }
    fx.componentInstance.thumbs.set(false);
    fx.detectChanges();
    expect(q(fx, '.tng-galleria__thumbs')).toBeNull();
    expect(g(fx).classList.contains('tng-galleria--no-thumbs')).toBe(true);
    fx.componentInstance.thumbs.set('false');
    fx.detectChanges();
    expect(q(fx, '.tng-galleria__thumbs')).toBeNull();
  });

  it('clicking a thumbnail selects it (two-way activeIndex)', async () => {
    const fx = await render();
    qa(fx, '.tng-galleria__thumb')[2].click();
    fx.detectChanges();
    expect(fx.componentInstance.index()).toBe(2);
    expect(bigSrc(fx)).toBe('c.jpg');
    expect(count(fx)).toBe('3 / 3');
    expect(qa(fx, '.tng-galleria__thumb')[2].getAttribute('aria-current')).toBe('true');
  });

  it('the bound activeIndex drives the display', async () => {
    const fx = await render();
    fx.componentInstance.index.set(1);
    fx.detectChanges();
    expect(bigSrc(fx)).toBe('b.jpg');
  });

  it('previous and next buttons: labelled, disabled at the ends, move one step', async () => {
    const fx = await render();
    const prev = () => q(fx, '.tng-galleria__prev') as HTMLButtonElement;
    const next = () => q(fx, '.tng-galleria__next') as HTMLButtonElement;
    expect(prev().getAttribute('aria-label')).toBe('Previous image');
    expect(next().getAttribute('aria-label')).toBe('Next image');
    expect(prev().disabled).toBe(true);
    expect(next().disabled).toBe(false);
    next().click();
    fx.detectChanges();
    expect(fx.componentInstance.index()).toBe(1);
    expect(prev().disabled).toBe(false);
    next().click();
    fx.detectChanges();
    expect(next().disabled).toBe(true);
    next().click();
    expect(fx.componentInstance.index()).toBe(2);
    prev().click();
    fx.detectChanges();
    expect(fx.componentInstance.index()).toBe(1);
  });

  it('circular wraps in both directions and keeps both buttons enabled', async () => {
    const fx = await render();
    fx.componentInstance.circular.set(true);
    fx.detectChanges();
    expect((q(fx, '.tng-galleria__prev') as HTMLButtonElement).disabled).toBe(false);
    (q(fx, '.tng-galleria__prev') as HTMLButtonElement).click();
    fx.detectChanges();
    expect(fx.componentInstance.index()).toBe(2);
    (q(fx, '.tng-galleria__next') as HTMLButtonElement).click();
    fx.detectChanges();
    expect(fx.componentInstance.index()).toBe(0);
  });

  it('navigators can be hidden and are absent for a single image', async () => {
    const fx = await render();
    fx.componentInstance.navs.set(false);
    fx.detectChanges();
    expect(q(fx, '.tng-galleria__nav')).toBeNull();
    fx.componentInstance.navs.set(true);
    fx.componentInstance.images.set([IMAGES[0]]);
    fx.detectChanges();
    expect(q(fx, '.tng-galleria__nav')).toBeNull();
    expect(count(fx)).toBe('1 / 1');
  });

  it('indicators: tablist with labelled tabs that select', async () => {
    const fx = await render();
    expect(q(fx, '.tng-galleria__dots')).toBeNull();
    fx.componentInstance.dots.set(true);
    fx.detectChanges();
    expect(q(fx, '.tng-galleria__dots')!.getAttribute('role')).toBe('tablist');
    const tabs = qa(fx, '.tng-galleria__dot');
    expect(tabs.length).toBe(3);
    expect(tabs.map((t) => t.getAttribute('aria-label'))).toEqual(['Image 1', 'Image 2', 'Image 3']);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    tabs[1].click();
    fx.detectChanges();
    expect(fx.componentInstance.index()).toBe(1);
    expect(qa(fx, '.tng-galleria__dot')[1].getAttribute('aria-selected')).toBe('true');
    expect(qa(fx, '.tng-galleria__dot')[0].getAttribute('aria-selected')).toBe('false');
  });

  it('caption shows title and description, only what exists, and can be turned off', async () => {
    const fx = await render();
    expect(q(fx, '.tng-galleria__caption strong')!.textContent).toBe('First');
    expect(q(fx, '.tng-galleria__caption span')!.textContent).toBe('The first one');
    fx.componentInstance.index.set(1);
    fx.detectChanges();
    expect(q(fx, '.tng-galleria__caption')).toBeNull();
    fx.componentInstance.index.set(2);
    fx.detectChanges();
    expect(q(fx, '.tng-galleria__caption strong')!.textContent).toBe('Third only');
    expect(q(fx, '.tng-galleria__caption span')).toBeNull();
    fx.componentInstance.caption.set(false);
    fx.detectChanges();
    expect(q(fx, '.tng-galleria__caption')).toBeNull();
  });

  it('keyboard: arrows, Home and End on the stage', async () => {
    const fx = await render();
    expect(key(fx, 'ArrowRight').defaultPrevented).toBe(true);
    expect(fx.componentInstance.index()).toBe(1);
    key(fx, 'ArrowRight');
    key(fx, 'ArrowRight');
    expect(fx.componentInstance.index()).toBe(2);
    key(fx, 'ArrowLeft');
    expect(fx.componentInstance.index()).toBe(1);
    key(fx, 'Home');
    expect(fx.componentInstance.index()).toBe(0);
    key(fx, 'ArrowLeft');
    expect(fx.componentInstance.index()).toBe(0);
    key(fx, 'End');
    expect(fx.componentInstance.index()).toBe(2);
    expect(key(fx, 'x').defaultPrevented).toBe(false);
  });

  it('keyboard circular: arrows wrap', async () => {
    const fx = await render();
    fx.componentInstance.circular.set(true);
    fx.detectChanges();
    key(fx, 'ArrowLeft');
    expect(fx.componentInstance.index()).toBe(2);
    key(fx, 'ArrowRight');
    expect(fx.componentInstance.index()).toBe(0);
  });

  it('full screen: button toggles, host becomes a modal dialog, Escape leaves', async () => {
    const fx = await render();
    const btn = () => q(fx, '.tng-galleria__tool') as HTMLButtonElement;
    expect(btn().getAttribute('aria-label')).toBe('Full screen');
    expect(btn().getAttribute('aria-pressed')).toBe('false');
    btn().click();
    fx.detectChanges();
    expect(fx.componentInstance.full()).toBe(true);
    expect(g(fx).classList.contains('tng-galleria--full')).toBe(true);
    expect(g(fx).getAttribute('role')).toBe('dialog');
    expect(g(fx).getAttribute('aria-modal')).toBe('true');
    expect(g(fx).getAttribute('aria-label')).toBe('Image gallery');
    expect(btn().getAttribute('aria-label')).toBe('Exit full screen');
    expect(btn().getAttribute('aria-pressed')).toBe('true');
    const esc = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true, bubbles: true });
    stage(fx).dispatchEvent(esc);
    fx.detectChanges();
    expect(esc.defaultPrevented).toBe(true);
    expect(fx.componentInstance.full()).toBe(false);
    expect(g(fx).hasAttribute('role')).toBe(false);
  });

  it('Escape outside full screen is ignored', async () => {
    const fx = await render();
    const esc = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true, bubbles: true });
    stage(fx).dispatchEvent(esc);
    expect(esc.defaultPrevented).toBe(false);
  });

  it('F toggles full screen only when the button is allowed', async () => {
    const fx = await render();
    key(fx, 'f');
    expect(fx.componentInstance.full()).toBe(true);
    key(fx, 'F');
    expect(fx.componentInstance.full()).toBe(false);
    fx.componentInstance.fsButton.set(false);
    fx.detectChanges();
    expect(q(fx, '.tng-galleria__tool')).toBeNull();
    key(fx, 'f');
    expect(fx.componentInstance.full()).toBe(false);
  });

  it('full screen moves focus to the stage', async () => {
    const fx = await render();
    fx.componentInstance.full.set(true);
    fx.detectChanges();
    await new Promise((r) => setTimeout(r, 5));
    expect(document.activeElement).toBe(stage(fx));
  });

  it('swipe: a long drag left goes next, right goes previous, a short one does nothing', async () => {
    const fx = await render();
    ptr(stage(fx), 'pointerdown', 200);
    ptr(stage(fx), 'pointerup', 100);
    fx.detectChanges();
    expect(fx.componentInstance.index()).toBe(1);
    ptr(stage(fx), 'pointerdown', 100);
    ptr(stage(fx), 'pointerup', 130);
    expect(fx.componentInstance.index()).toBe(1);
    ptr(stage(fx), 'pointerdown', 100);
    ptr(stage(fx), 'pointermove', 140);
    ptr(stage(fx), 'pointerup', 160);
    fx.detectChanges();
    expect(fx.componentInstance.index()).toBe(0);
    ptr(stage(fx), 'pointerup', 400);
    ptr(stage(fx), 'pointerup', 0);
    expect(fx.componentInstance.index()).toBe(0);
  });

  it('a pointer that starts on a button is not a swipe', async () => {
    const fx = await render();
    ptr(q(fx, '.tng-galleria__next')!, 'pointerdown', 300);
    ptr(stage(fx), 'pointerup', 0);
    expect(fx.componentInstance.index()).toBe(0);
  });

  it('custom item and thumbnail templates get image and index', async () => {
    TestBed.configureTestingModule({ imports: [TemplateHost] });
    const fx = TestBed.createComponent(TemplateHost);
    fx.detectChanges();
    await fx.whenStable();
    const el = fx.nativeElement as HTMLElement;
    expect(el.querySelector('.big')!.textContent).toBe('a.jpg');
    expect(el.querySelector('.big')!.getAttribute('data-i')).toBe('0');
    expect(el.querySelector('.tng-galleria__img')).toBeNull();
    const t = Array.from(el.querySelectorAll('.tiny')).map((e) => e.textContent);
    expect(t).toEqual(['0:Alpha', '1:Beta', '2:']);
  });

  it('empty, null and undefined value render an empty gallery without throwing', async () => {
    const fx = await render();
    for (const v of [[], null, undefined]) {
      fx.componentInstance.images.set(v);
      expect(() => fx.detectChanges(), String(v)).not.toThrow();
      expect(q(fx, '.tng-galleria__img')).toBeNull();
      expect(q(fx, '.tng-galleria__nav')).toBeNull();
      key(fx, 'ArrowRight');
      key(fx, 'End');
      key(fx, 'ArrowLeft');
      expect(count(fx)).toBe(`${fx.componentInstance.index() + 1} / 0`);
      fx.componentInstance.index.set(0);
    }
  });

  it('an index past the end shows the last image; a negative index shows none; neither throws', async () => {
    const fx = await render();
    fx.componentInstance.index.set(99);
    expect(() => fx.detectChanges()).not.toThrow();
    expect(bigSrc(fx)).toBe('c.jpg');
    fx.componentInstance.index.set(-3);
    expect(() => fx.detectChanges()).not.toThrow();
    expect(q(fx, '.tng-galleria__img')).toBeNull();
    fx.componentInstance.index.set(NaN);
    expect(() => fx.detectChanges()).not.toThrow();
  });

  it('shrinking the list below the active index keeps the last image visible', async () => {
    const fx = await render();
    fx.componentInstance.index.set(2);
    fx.detectChanges();
    fx.componentInstance.images.set(IMAGES.slice(0, 1));
    fx.detectChanges();
    expect(bigSrc(fx)).toBe('a.jpg');
  });

  it('images with hostile text render as text only', async () => {
    const fx = await render();
    fx.componentInstance.images.set([{ src: 'x.jpg', alt: '"><img src=x onerror=alert(1)>', title: '<b>bold</b>', description: '<i>it</i>' }]);
    fx.detectChanges();
    expect(g(fx).querySelector('.tng-galleria__caption b')).toBeNull();
    expect(g(fx).querySelector('.tng-galleria__caption i')).toBeNull();
    expect(q(fx, '.tng-galleria__caption strong')!.textContent).toBe('<b>bold</b>');
  });

  it('custom labels and aria-label flow through', async () => {
    const fx = await render();
    fx.componentInstance.aria.set('Holiday photos');
    fx.detectChanges();
    expect(stage(fx).getAttribute('aria-label')).toBe('Holiday photos');
    expect(q(fx, '.tng-galleria__thumbs')!.getAttribute('aria-label')).toBe('Thumbnails');
  });

  describe('autoplay (fake timers)', () => {
    async function renderTimed(ms: unknown) {
      vi.useFakeTimers();
      TestBed.configureTestingModule({ imports: [Host] });
      const fx = TestBed.createComponent(Host);
      fx.componentInstance.autoplay.set(ms);
      fx.detectChanges();
      return fx;
    }

    it('advances on the interval and wraps to the start', async () => {
      const fx = await renderTimed(1000);
      vi.advanceTimersByTime(1000);
      fx.detectChanges();
      expect(fx.componentInstance.index()).toBe(1);
      vi.advanceTimersByTime(2000);
      fx.detectChanges();
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('pauses while the pointer is over the gallery and resumes after', async () => {
      const fx = await renderTimed(1000);
      g(fx).dispatchEvent(new MouseEvent('mouseenter'));
      fx.detectChanges();
      vi.advanceTimersByTime(5000);
      expect(fx.componentInstance.index()).toBe(0);
      g(fx).dispatchEvent(new MouseEvent('mouseleave'));
      fx.detectChanges();
      vi.advanceTimersByTime(1000);
      expect(fx.componentInstance.index()).toBe(1);
    });

    it('pauses while focus is inside', async () => {
      const fx = await renderTimed(1000);
      stage(fx).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      fx.detectChanges();
      vi.advanceTimersByTime(5000);
      expect(fx.componentInstance.index()).toBe(0);
      stage(fx).dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      fx.detectChanges();
      vi.advanceTimersByTime(1000);
      expect(fx.componentInstance.index()).toBe(1);
    });

    it('stays off for 0, negative, NaN or text intervals and for a single image', async () => {
      for (const ms of [0, -100, NaN, 'abc', Infinity, 1e12]) {
        TestBed.resetTestingModule();
        const fx = await renderTimed(ms);
        vi.advanceTimersByTime(10000);
        expect(fx.componentInstance.index(), String(ms)).toBe(0);
        vi.useRealTimers();
      }
      TestBed.resetTestingModule();
      const fx = await renderTimed(500);
      fx.componentInstance.images.set([IMAGES[0]]);
      fx.detectChanges();
      vi.advanceTimersByTime(5000);
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('a changed interval replaces the old timer', async () => {
      const fx = await renderTimed(1000);
      fx.componentInstance.autoplay.set(100);
      fx.detectChanges();
      vi.advanceTimersByTime(250);
      expect(fx.componentInstance.index()).toBe(2);
    });

    it('destroying the gallery stops the timer', async () => {
      const fx = await renderTimed(1000);
      const idx = fx.componentInstance.index;
      fx.destroy();
      vi.advanceTimersByTime(10000);
      expect(idx()).toBe(0);
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
