import { ChangeDetectionStrategy, Component, PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, vi } from 'vitest';
import { TngTooltipPosition } from './tooltip';
import { TngTooltip } from './tooltip';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTooltip],
  template: `
    <button
      id="t1"
      [tngTooltip]="text()"
      [tooltipPosition]="pos()"
      [tooltipShowDelay]="showDelay()"
      [tooltipHideDelay]="hideDelay()"
      [tooltipDisabled]="disabled()"
    >
      One
    </button>
    <button id="t2" tngTooltip="Second" aria-describedby="existing">Two</button>
    @if (showThird()) {
      <button id="t3" tngTooltip="Third">Three</button>
    }
  `,
})
class Host {
  text = signal('Save the file');
  pos = signal<TngTooltipPosition>('top');
  showDelay = signal(250);
  hideDelay = signal(0);
  disabled = signal(false);
  showThird = signal(true);
}

describe('TngTooltip', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    return fx;
  }
  type Fx = ReturnType<typeof render>;
  const btn = (fx: Fx, id = 't1') => fx.nativeElement.querySelector(`#${id}`) as HTMLElement;
  const tips = () => Array.from(document.body.querySelectorAll<HTMLElement>('.tng-tooltip'));
  const fire = (el: HTMLElement, type: string, init: EventInit = {}) => el.dispatchEvent(new Event(type, { bubbles: false, ...init }));
  const hover = (el: HTMLElement) => fire(el, 'mouseenter');
  const leave = (el: HTMLElement) => fire(el, 'mouseleave');
  const focus = (el: HTMLElement) => el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  const blur = (el: HTMLElement) => el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  const escape = (el: HTMLElement) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

  it('shows nothing before hover; shows after the 250 ms default delay with role=tooltip and the text', () => {
    const fx = render();
    expect(tips().length).toBe(0);
    hover(btn(fx));
    vi.advanceTimersByTime(249);
    expect(tips().length).toBe(0);
    vi.advanceTimersByTime(1);
    expect(tips().length).toBe(1);
    expect(tips()[0].getAttribute('role')).toBe('tooltip');
    expect(tips()[0].textContent).toBe('Save the file');
    expect(tips()[0].classList.contains('tng-tooltip')).toBe(true);
  });

  it('links the trigger with aria-describedby while visible and removes it afterwards', () => {
    const fx = render();
    hover(btn(fx));
    vi.advanceTimersByTime(250);
    const id = tips()[0].id;
    expect(id).toBeTruthy();
    expect(btn(fx).getAttribute('aria-describedby')).toBe(id);
    leave(btn(fx));
    expect(tips().length).toBe(0);
    expect(btn(fx).hasAttribute('aria-describedby')).toBe(false);
  });

  it('keeps an existing aria-describedby and restores it', () => {
    const fx = render();
    hover(btn(fx, 't2'));
    vi.advanceTimersByTime(250);
    const id = tips()[0].id;
    expect(btn(fx, 't2').getAttribute('aria-describedby')).toBe(`existing ${id}`);
    leave(btn(fx, 't2'));
    expect(btn(fx, 't2').getAttribute('aria-describedby')).toBe('existing');
  });

  it('showDelay input changes the wait; 0 shows on the next tick', () => {
    const fx = render();
    fx.componentInstance.showDelay.set(1000);
    fx.detectChanges();
    hover(btn(fx));
    vi.advanceTimersByTime(999);
    expect(tips().length).toBe(0);
    vi.advanceTimersByTime(1);
    expect(tips().length).toBe(1);
    leave(btn(fx));
    fx.componentInstance.showDelay.set(0);
    fx.detectChanges();
    hover(btn(fx));
    vi.advanceTimersByTime(0);
    expect(tips().length).toBe(1);
  });

  it('leaving before the delay cancels the show', () => {
    const fx = render();
    hover(btn(fx));
    vi.advanceTimersByTime(100);
    leave(btn(fx));
    vi.advanceTimersByTime(1000);
    expect(tips().length).toBe(0);
  });

  it('hideDelay keeps it visible for that long, and re-entering cancels the hide', () => {
    const fx = render();
    fx.componentInstance.hideDelay.set(300);
    fx.detectChanges();
    hover(btn(fx));
    vi.advanceTimersByTime(250);
    leave(btn(fx));
    vi.advanceTimersByTime(299);
    expect(tips().length).toBe(1);
    hover(btn(fx));
    vi.advanceTimersByTime(1000);
    expect(tips().length).toBe(1);
    leave(btn(fx));
    vi.advanceTimersByTime(300);
    expect(tips().length).toBe(0);
  });

  it('keyboard focus shows it, blur hides it', () => {
    const fx = render();
    focus(btn(fx));
    vi.advanceTimersByTime(250);
    expect(tips().length).toBe(1);
    blur(btn(fx));
    expect(tips().length).toBe(0);
  });

  it('Escape hides a visible tooltip and cancels a pending one', () => {
    const fx = render();
    hover(btn(fx));
    vi.advanceTimersByTime(250);
    escape(btn(fx));
    expect(tips().length).toBe(0);
    hover(btn(fx));
    vi.advanceTimersByTime(100);
    escape(btn(fx));
    vi.advanceTimersByTime(1000);
    expect(tips().length).toBe(0);
  });

  it('a press (mouse or touch pointerdown) hides it and cancels a pending one', () => {
    const fx = render();
    hover(btn(fx));
    vi.advanceTimersByTime(250);
    btn(fx).dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(tips().length).toBe(0);
    focus(btn(fx));
    vi.advanceTimersByTime(100);
    btn(fx).dispatchEvent(new Event('pointerdown', { bubbles: true }));
    vi.advanceTimersByTime(1000);
    expect(tips().length).toBe(0);
  });

  it('hover plus focus never creates two bubbles', () => {
    const fx = render();
    hover(btn(fx));
    focus(btn(fx));
    vi.advanceTimersByTime(250);
    hover(btn(fx));
    focus(btn(fx));
    vi.advanceTimersByTime(1000);
    expect(tips().length).toBe(1);
  });

  it('rapid hover/leave cycles leave no stray bubble or timer', () => {
    const fx = render();
    for (let i = 0; i < 200; i++) {
      hover(btn(fx));
      vi.advanceTimersByTime(i % 2 ? 300 : 50);
      leave(btn(fx));
    }
    expect(tips().length).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(btn(fx).hasAttribute('aria-describedby')).toBe(false);
  });

  it('disabled input prevents showing and hides a visible tooltip', () => {
    const fx = render();
    fx.componentInstance.disabled.set(true);
    fx.detectChanges();
    hover(btn(fx));
    vi.advanceTimersByTime(1000);
    expect(tips().length).toBe(0);
    fx.componentInstance.disabled.set(false);
    fx.detectChanges();
    hover(btn(fx));
    vi.advanceTimersByTime(250);
    expect(tips().length).toBe(1);
    fx.componentInstance.disabled.set(true);
    fx.detectChanges();
    expect(tips().length).toBe(0);
  });

  it('an empty text shows nothing; clearing the text hides a visible one', () => {
    const fx = render();
    fx.componentInstance.text.set('');
    fx.detectChanges();
    hover(btn(fx));
    vi.advanceTimersByTime(1000);
    expect(tips().length).toBe(0);
    fx.componentInstance.text.set('Back');
    fx.detectChanges();
    hover(btn(fx));
    vi.advanceTimersByTime(250);
    expect(tips().length).toBe(1);
    fx.componentInstance.text.set('');
    fx.detectChanges();
    expect(tips().length).toBe(0);
  });

  it('page scroll or window resize hides it', () => {
    const fx = render();
    hover(btn(fx));
    vi.advanceTimersByTime(250);
    window.dispatchEvent(new Event('scroll'));
    expect(tips().length).toBe(0);
    hover(btn(fx));
    vi.advanceTimersByTime(250);
    expect(tips().length).toBe(1);
    window.dispatchEvent(new Event('resize'));
    expect(tips().length).toBe(0);
  });

  it('two triggers get distinct tooltip ids', () => {
    const fx = render();
    hover(btn(fx));
    hover(btn(fx, 't2'));
    vi.advanceTimersByTime(250);
    const ids = tips().map((t) => t.id);
    expect(ids.length).toBe(2);
    expect(new Set(ids).size).toBe(2);
  });

  describe('positioning', () => {
    function mockRects(trigger: Partial<DOMRect>) {
      const real = HTMLElement.prototype.getBoundingClientRect;
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        if (this.classList.contains('tng-tooltip')) return { width: 80, height: 20, top: 0, left: 0, right: 80, bottom: 20, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
        if (this.id === 't1') {
          const t = { width: 100, height: 30, top: 0, left: 0, ...trigger };
          return { ...t, right: t.left + t.width, bottom: t.top + t.height, x: t.left, y: t.top, toJSON: () => ({}) } as DOMRect;
        }
        return real.call(this);
      });
    }
    const transform = () => tips()[0].style.transform;

    it('top: centred above the trigger with an 8 px gap', () => {
      const fx = render();
      mockRects({ top: 200, left: 300 });
      hover(btn(fx));
      vi.advanceTimersByTime(250);
      expect(transform()).toBe('translate(310px, 172px)');
      expect(tips()[0].className).toContain('tng-tooltip--top');
    });

    it('bottom: below the trigger', () => {
      const fx = render();
      mockRects({ top: 200, left: 300 });
      fx.componentInstance.pos.set('bottom');
      fx.detectChanges();
      hover(btn(fx));
      vi.advanceTimersByTime(250);
      expect(transform()).toBe('translate(310px, 238px)');
      expect(tips()[0].className).toContain('tng-tooltip--bottom');
    });

    it('left and right: beside the trigger, vertically centred', () => {
      const fx = render();
      mockRects({ top: 200, left: 300 });
      fx.componentInstance.pos.set('right');
      fx.detectChanges();
      hover(btn(fx));
      vi.advanceTimersByTime(250);
      expect(transform()).toBe('translate(408px, 205px)');
      leave(btn(fx));
      fx.componentInstance.pos.set('left');
      fx.detectChanges();
      hover(btn(fx));
      vi.advanceTimersByTime(250);
      expect(transform()).toBe('translate(212px, 205px)');
    });

    it('flips to the opposite side when there is no room', () => {
      const fx = render();
      mockRects({ top: 5, left: 300 });
      hover(btn(fx));
      vi.advanceTimersByTime(250);
      expect(tips()[0].className).toContain('tng-tooltip--bottom');
      expect(transform()).toBe('translate(310px, 43px)');
    });

    it('clamps into the viewport and reports the arrow shift', () => {
      const fx = render();
      mockRects({ top: 200, left: 0, width: 10 });
      hover(btn(fx));
      vi.advanceTimersByTime(250);
      expect(transform()).toBe('translate(4px, 172px)');
      expect(tips()[0].style.getPropertyValue('--tng-tip-shift-x')).toBe('-39px');
    });
  });

  describe('lifecycle and negative cases', () => {
    it('destroying the trigger while a show is pending creates nothing', () => {
      const fx = render();
      hover(btn(fx));
      fx.destroy();
      vi.advanceTimersByTime(1000);
      expect(tips().length).toBe(0);
    });

    it('destroying while visible removes the bubble and the aria link', () => {
      const fx = render();
      hover(btn(fx));
      vi.advanceTimersByTime(250);
      expect(tips().length).toBe(1);
      fx.destroy();
      expect(tips().length).toBe(0);
    });

    it('removing one trigger from the view removes only its bubble', () => {
      const fx = render();
      hover(btn(fx, 't3'));
      hover(btn(fx));
      vi.advanceTimersByTime(250);
      expect(tips().length).toBe(2);
      fx.componentInstance.showThird.set(false);
      fx.detectChanges();
      expect(tips().length).toBe(1);
    });

    it('markup in the text is shown as text', () => {
      const fx = render();
      fx.componentInstance.text.set('<img src=x onerror=alert(1)>');
      fx.detectChanges();
      hover(btn(fx));
      vi.advanceTimersByTime(250);
      expect(tips()[0].querySelector('img')).toBeNull();
      expect(tips()[0].textContent).toBe('<img src=x onerror=alert(1)>');
    });

    it('a very long text and a null text do not throw', () => {
      const fx = render();
      fx.componentInstance.text.set('x'.repeat(50_000));
      fx.detectChanges();
      hover(btn(fx));
      vi.advanceTimersByTime(250);
      expect(tips().length).toBe(1);
      leave(btn(fx));
      fx.componentInstance.text.set(null as unknown as string);
      expect(() => fx.detectChanges()).not.toThrow();
      hover(btn(fx));
      vi.advanceTimersByTime(1000);
      expect(tips().length).toBe(0);
    });

    it('leave without a prior show and escape without a bubble are no-ops', () => {
      const fx = render();
      leave(btn(fx));
      escape(btn(fx));
      blur(btn(fx));
      expect(tips().length).toBe(0);
    });
  });

  it('does nothing on the server (no window/document work)', () => {
    TestBed.configureTestingModule({ imports: [Host], providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    hover(btn(fx));
    focus(btn(fx));
    vi.advanceTimersByTime(1000);
    expect(tips().length).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('TngTooltip multiline and class', () => {
  it('adds the multiline modifier and the extra class to the bubble', async () => {
    @Component({
      imports: [TngTooltip],
      template: `<button id="mt" tngTooltip="line one&#10;line two" tooltipMultiline tooltipClass="loc-tip" [tooltipShowDelay]="0">x</button>`,
    })
    class H {}
    TestBed.configureTestingModule({ imports: [H] });
    const f = TestBed.createComponent(H);
    f.detectChanges();
    (f.nativeElement.querySelector('#mt') as HTMLElement).dispatchEvent(new Event('mouseenter'));
    await new Promise((r) => setTimeout(r, 20));
    const tip = document.querySelector('.tng-tooltip') as HTMLElement;
    expect(tip).not.toBeNull();
    expect(tip.classList.contains('tng-tooltip--multiline')).toBe(true);
    expect(tip.classList.contains('loc-tip')).toBe(true);
    f.destroy();
  });
});
