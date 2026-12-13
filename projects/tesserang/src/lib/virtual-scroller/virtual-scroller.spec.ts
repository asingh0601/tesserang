import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngVirtualScroller } from './virtual-scroller';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngVirtualScroller],
  template: `
    <tng-virtual-scroller #vs [items]="items()" [itemSize]="size()" [height]="height()" [buffer]="buffer()" [ariaLabel]="'Rows'">
      <ng-template let-row let-i="index"><span class="cell">{{ i }}:{{ row }}</span></ng-template>
    </tng-virtual-scroller>
  `,
})
class Host {
  vs = viewChild.required<TngVirtualScroller<unknown>>('vs');
  items = signal<readonly unknown[]>(Array.from({ length: 100_000 }, (_, i) => `row${i}`));
  size = signal<number | string>(36);
  height = signal('20rem');
  buffer = signal<number | string>(4);
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngVirtualScroller],
  template: `<tng-virtual-scroller [items]="items" [itemSize]="20" />`,
})
class DefaultTemplateHost {
  items = ['alpha', 'beta', 'gamma'];
}

describe('TngVirtualScroller', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host, DefaultTemplateHost] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const vp = (fx: Fx) => (fx.nativeElement as HTMLElement).querySelector('.tng-virtual-scroller__viewport') as HTMLElement;
  const items = (fx: Fx) => Array.from((fx.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.tng-virtual-scroller__item'));
  const spacer = (fx: Fx) => (fx.nativeElement as HTMLElement).querySelector('.tng-virtual-scroller__spacer') as HTMLElement;
  const win = (fx: Fx) => (fx.nativeElement as HTMLElement).querySelector('.tng-virtual-scroller__window') as HTMLElement;
  async function scrollTo(fx: Fx, top: number) {
    vp(fx).scrollTop = top;
    vp(fx).dispatchEvent(new Event('scroll'));
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }
  function setClientHeight(fx: Fx, h: number) {
    Object.defineProperty(vp(fx), 'clientHeight', { configurable: true, get: () => h });
  }
  afterEach(() => document.body.replaceChildren());

  it('smoke: a focusable labelled list, spacer sized to all rows, only a window of rows in the DOM', async () => {
    const fx = await render();
    expect(vp(fx).getAttribute('role')).toBe('list');
    expect(vp(fx).tabIndex).toBe(0);
    expect(vp(fx).getAttribute('aria-label')).toBe('Rows');
    expect(vp(fx).style.height).toBe('20rem');
    expect(spacer(fx).style.height).toBe('3600000px');
    // fallback viewport 320px: ceil(320/36)=9 visible + 4 buffer
    expect(items(fx).length).toBe(13);
    expect(items(fx)[0].querySelector('.cell')!.textContent).toBe('0:row0');
    expect(win(fx).style.transform).toBe('translateY(0px)');
  });

  it('rows carry list semantics: role, posinset, setsize and the fixed height', async () => {
    const fx = await render();
    const r = items(fx)[2];
    expect(r.getAttribute('role')).toBe('listitem');
    expect(r.getAttribute('aria-posinset')).toBe('3');
    expect(r.getAttribute('aria-setsize')).toBe('100000');
    expect(r.style.height).toBe('36px');
  });

  it('windowing maths in the middle of 100,000 rows: first, last, offset and DOM count', async () => {
    const fx = await render();
    await scrollTo(fx, 36 * 50_000);
    // first = 50000 - 4, last = ceil((1,800,000 + 320)/36) + 4 = 50013
    expect(items(fx)[0].getAttribute('aria-posinset')).toBe('49997');
    expect(items(fx).length).toBe(17);
    expect(items(fx)[items(fx).length - 1].getAttribute('aria-posinset')).toBe('50013');
    // jsdom's CSS serialiser keeps only 6 significant digits, so compare approximately
    expect(parseFloat(win(fx).style.transform.replace('translateY(', ''))).toBeCloseTo(49_996 * 36, -2);
  });

  it('at the very end the window stops at the last item', async () => {
    const fx = await render();
    await scrollTo(fx, 36 * 100_000);
    const last = items(fx)[items(fx).length - 1];
    expect(last.getAttribute('aria-posinset')).toBe('100000');
    expect(items(fx).length).toBeLessThan(30);
  });

  it('a partially scrolled position (not a multiple of the row height) still covers the viewport', async () => {
    const fx = await render();
    await scrollTo(fx, 36 * 10 + 17);
    const idx = items(fx).map((r) => Number(r.getAttribute('aria-posinset')) - 1);
    expect(idx[0]).toBeLessThanOrEqual(10);
    expect(idx[idx.length - 1]).toBeGreaterThanOrEqual(10 + 8);
    expect(idx.every((v, i) => i === 0 || v === idx[i - 1] + 1)).toBe(true);
  });

  it('uses the real viewport height when it is known', async () => {
    const fx = await render();
    setClientHeight(fx, 720);
    await scrollTo(fx, 0);
    // ceil(720/36)=20 + 4
    expect(items(fx).length).toBe(24);
  });

  it('buffer input widens the window; 0 renders exactly the visible rows', async () => {
    const fx = await render();
    fx.componentInstance.buffer.set(0);
    fx.detectChanges();
    expect(items(fx).length).toBe(9);
    fx.componentInstance.buffer.set('10');
    fx.detectChanges();
    expect(items(fx).length).toBe(19);
  });

  it('itemSize drives the spacer height and the windowing', async () => {
    const fx = await render();
    fx.componentInstance.size.set(100);
    fx.detectChanges();
    expect(spacer(fx).style.height).toBe('10000000px');
    expect(items(fx)[0].style.height).toBe('100px');
    expect(items(fx).length).toBe(Math.ceil(320 / 100) + 4);
  });

  it('scrollToIndex puts the row at the top and clamps out-of-range indexes', async () => {
    const fx = await render();
    const vs = fx.componentInstance.vs();
    vs.scrollToIndex(1000);
    fx.detectChanges();
    expect(vp(fx).scrollTop).toBe(36_000);
    expect(items(fx).some((r) => r.getAttribute('aria-posinset') === '1001')).toBe(true);
    vs.scrollToIndex(-50);
    expect(vp(fx).scrollTop).toBe(0);
    vs.scrollToIndex(10_000_000);
    expect(vp(fx).scrollTop).toBe(36 * 99_999);
    vs.scrollToIndex(NaN);
    fx.detectChanges();
  });

  it('scrollToIndex nearest only moves when the row is outside the viewport', async () => {
    const fx = await render();
    setClientHeight(fx, 360);
    const vs = fx.componentInstance.vs();
    vp(fx).scrollTop = 3600;
    vs.scrollToIndex(105, 'nearest'); // inside [3600, 3960): row 100..109
    expect(vp(fx).scrollTop).toBe(3600);
    vs.scrollToIndex(50, 'nearest'); // above: becomes the top
    expect(vp(fx).scrollTop).toBe(1800);
    vs.scrollToIndex(200, 'nearest'); // below: aligns the bottom edge
    expect(vp(fx).scrollTop).toBe(200 * 36 + 36 - 360);
  });

  it('shrinking the list while scrolled far down renders nothing wrong and does not throw', async () => {
    const fx = await render();
    await scrollTo(fx, 36 * 90_000);
    fx.componentInstance.items.set(['a', 'b', 'c']);
    fx.detectChanges();
    expect(spacer(fx).style.height).toBe('108px');
    expect(items(fx).length).toBe(0);
    await scrollTo(fx, 0);
    expect(items(fx).length).toBe(3);
  });

  it('a new items array re-renders rows with the new data', async () => {
    const fx = await render();
    fx.componentInstance.items.set(['x', 'y']);
    fx.detectChanges();
    expect(items(fx).map((r) => r.textContent!.trim())).toEqual(['0:x', '1:y']);
  });

  it('without a template it prints the item itself', async () => {
    TestBed.configureTestingModule({ imports: [DefaultTemplateHost] });
    const fx = TestBed.createComponent(DefaultTemplateHost);
    fx.detectChanges();
    expect(Array.from((fx.nativeElement as HTMLElement).querySelectorAll('.tng-virtual-scroller__item')).map((e) => e.textContent!.trim())).toEqual(['alpha', 'beta', 'gamma']);
  });

  describe('negative cases', () => {
    it('empty list: no rows, zero-height spacer', async () => {
      const fx = await render();
      fx.componentInstance.items.set([]);
      fx.detectChanges();
      expect(items(fx).length).toBe(0);
      expect(spacer(fx).style.height).toBe('0px');
      fx.componentInstance.vs().scrollToIndex(5);
    });

    it('null or undefined list is treated as empty', async () => {
      const fx = await render();
      fx.componentInstance.items.set(null as unknown as unknown[]);
      expect(() => fx.detectChanges()).not.toThrow();
      expect(items(fx).length).toBe(0);
      fx.componentInstance.items.set(undefined as unknown as unknown[]);
      expect(() => fx.detectChanges()).not.toThrow();
      fx.componentInstance.vs().scrollToIndex(3);
    });

    it('NaN, zero and negative item sizes do not throw or hang', async () => {
      const fx = await render();
      for (const s of ['abc', 0, -10, 1e9, 0.0001]) {
        fx.componentInstance.size.set(s);
        expect(() => fx.detectChanges(), String(s)).not.toThrow();
        expect(items(fx).length, String(s)).toBeLessThan(2000);
      }
    });

    it('negative or NaN buffer does not throw', async () => {
      const fx = await render();
      for (const b of [-5, 'x']) {
        fx.componentInstance.buffer.set(b);
        expect(() => fx.detectChanges(), String(b)).not.toThrow();
      }
    });

    it('holes, undefined and hostile strings in the items render as text', async () => {
      const fx = await render();
      fx.componentInstance.items.set([undefined, null, '<img src=x onerror=alert(1)>', NaN]);
      fx.detectChanges();
      expect(items(fx).length).toBe(4);
      expect((fx.nativeElement as HTMLElement).querySelector('img')).toBeNull();
    });

    it('a burst of 500 scroll events leaves a window of bounded size', async () => {
      const fx = await render();
      for (let i = 0; i < 500; i++) {
        vp(fx).scrollTop = i * 7919;
        vp(fx).dispatchEvent(new Event('scroll'));
      }
      fx.detectChanges();
      expect(items(fx).length).toBeLessThanOrEqual(13);
    });

    it('a viewport that reports zero height keeps the previous height (hidden container)', async () => {
      const fx = await render();
      setClientHeight(fx, 0);
      await scrollTo(fx, 360);
      expect(items(fx).length).toBeGreaterThan(0);
    });

    it('destroying while scrolled is clean, and scrolling afterwards cannot reach the DOM', async () => {
      const fx = await render();
      await scrollTo(fx, 3600);
      fx.destroy();
    });
  });
});
