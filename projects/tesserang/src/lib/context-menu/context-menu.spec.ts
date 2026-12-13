import { ChangeDetectionStrategy, Component, ElementRef, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngMenuItem } from '../menu/menu';
import { TngContextMenu } from './context-menu';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngContextMenu],
  template: `
    <div id="area" style="width:100px;height:100px">
      area
      <tng-context-menu
        #cm
        [items]="items()"
        [ariaLabel]="label()"
        [longPress]="longPress()"
        [disabled]="disabled()"
        (itemSelected)="picked.push($event.label ?? '')"
        (shown)="log.push('shown')"
        (hidden)="log.push('hidden')"
      />
    </div>
    <div id="other">other</div>
    <div id="explicit" #explicit>explicit</div>
    @if (explicitMenu()) {
      <tng-context-menu [items]="items()" [target]="explicitRef()" (shown)="log.push('shown-explicit')" />
    }
    @if (docMenu()) {
      <tng-context-menu [items]="items()" target="document" (shown)="log.push('shown-doc')" />
    }
  `,
})
class Host {
  cm = viewChild.required<TngContextMenu>('cm');
  explicit = viewChild.required<ElementRef<HTMLElement>>('explicit');
  explicitMenu = signal(false);
  docMenu = signal(false);
  explicitRef = signal<ElementRef<HTMLElement> | null>(null);
  longPress = signal(600);
  disabled = signal(false);
  label = signal<string | undefined>('Actions');
  picked: string[] = [];
  log: string[] = [];
  items = signal<TngMenuItem[]>([{ label: 'Copy' }, { label: 'Paste', disabled: true }, { separator: true }, { label: 'Delete', danger: true }]);
}

describe('TngContextMenu', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.querySelectorAll('.tng-overlay-pane').forEach((e) => e.remove());
  });

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const flush = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const area = () => document.getElementById('area') as HTMLElement;
    const pane = () => document.body.querySelector('.tng-overlay-pane') as HTMLElement | null;
    const rows = () => Array.from(document.body.querySelectorAll<HTMLElement>('.tng-overlay-pane [role=menuitem]'));
    const ctx = (el: EventTarget, x = 12, y = 34) => {
      const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y });
      el.dispatchEvent(e);
      return e;
    };
    const ptr = (el: EventTarget, type: string, x: number, y: number, pointerType = 'touch') => {
      const e = new Event(type, { bubbles: true });
      Object.assign(e, { clientX: x, clientY: y, pointerType });
      el.dispatchEvent(e);
    };
    const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    return { fx, host, flush, area, pane, rows, ctx, ptr, esc };
  }

  it('is invisible by default and renders no popup', async () => {
    const { fx, pane } = await render();
    expect(fx.nativeElement.querySelector('tng-context-menu')!.classList.contains('tng-context-menu')).toBe(true);
    expect(pane()).toBeNull();
  });

  it('right click on the parent opens the menu, prevents the browser menu and emits shown', async () => {
    const { host, flush, area, ctx, pane, rows } = await render();
    const e = ctx(area());
    await flush();
    expect(e.defaultPrevented).toBe(true);
    expect(pane()).not.toBeNull();
    expect(rows().map((r) => r.textContent!.trim())).toEqual(['Copy', 'Paste', 'Delete']);
    expect(pane()!.querySelector('[role=menu]')!.getAttribute('aria-label')).toBe('Actions');
    expect(host.log).toEqual(['shown']);
  });

  it('opens at the pointer position', async () => {
    const { flush, area, ctx } = await render();
    ctx(area(), 120, 80);
    await flush();
    const anchors = Array.from(document.body.children).filter((e) => (e as HTMLElement).style.left === '120px');
    expect(anchors.length).toBe(1);
    expect((anchors[0] as HTMLElement).style.top).toBe('80px');
  });

  it('a right click outside the target does not open it', async () => {
    const { flush, ctx, pane } = await render();
    const e = ctx(document.getElementById('other')!);
    await flush();
    expect(pane()).toBeNull();
    expect(e.defaultPrevented).toBe(false);
  });

  it('choosing an item emits itemSelected and closes the menu', async () => {
    const { host, flush, area, ctx, rows, pane } = await render();
    ctx(area());
    await flush();
    rows()[0].click();
    await flush();
    expect(host.picked).toEqual(['Copy']);
    expect(pane()).toBeNull();
    expect(host.log).toEqual(['shown', 'hidden']);
  });

  it('a disabled item cannot be chosen', async () => {
    const { host, flush, area, ctx, rows, pane } = await render();
    ctx(area());
    await flush();
    expect((rows()[1] as HTMLButtonElement).disabled).toBe(true);
    rows()[1].click();
    await flush();
    expect(host.picked).toEqual([]);
    expect(pane()).not.toBeNull();
  });

  it('Escape closes it and emits hidden', async () => {
    const { host, flush, area, ctx, esc, pane } = await render();
    ctx(area());
    await flush();
    esc();
    await flush();
    expect(pane()).toBeNull();
    expect(host.log).toEqual(['shown', 'hidden']);
  });

  it('a press outside closes it', async () => {
    const { flush, area, ctx, pane } = await render();
    ctx(area());
    await flush();
    document.getElementById('other')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(pane()).toBeNull();
  });

  it('a second right click moves the menu instead of stacking panels', async () => {
    const { flush, area, ctx } = await render();
    ctx(area(), 10, 10);
    await flush();
    ctx(area(), 50, 50);
    await flush();
    expect(document.body.querySelectorAll('.tng-overlay-pane').length).toBe(1);
  });

  it('keyboard: the first enabled item receives the focus', async () => {
    const { flush, area, ctx, rows } = await render();
    ctx(area());
    await flush();
    expect(document.activeElement).toBe(rows()[0]);
  });

  describe('disabled', () => {
    it('leaves the browser menu alone', async () => {
      const { host, flush, area, ctx, pane } = await render();
      host.disabled.set(true);
      await flush();
      const e = ctx(area());
      await flush();
      expect(e.defaultPrevented).toBe(false);
      expect(pane()).toBeNull();
    });

    it('can be turned on again', async () => {
      const { host, flush, area, ctx, pane } = await render();
      host.disabled.set(true);
      await flush();
      host.disabled.set(false);
      await flush();
      ctx(area());
      await flush();
      expect(pane()).not.toBeNull();
    });
  });

  describe('targets', () => {
    it('an ElementRef target replaces the parent', async () => {
      const { host, flush, area, ctx, pane } = await render();
      host.explicitRef.set(host.explicit());
      host.explicitMenu.set(true);
      await flush();
      ctx(document.getElementById('explicit')!);
      await flush();
      expect(host.log).toContain('shown-explicit');
      host.cm().hide();
      await flush();
      ctx(area());
      await flush();
      expect(pane()).not.toBeNull();
    });

    it('target "document" opens from anywhere on the page', async () => {
      const { host, flush, ctx } = await render();
      host.docMenu.set(true);
      await flush();
      ctx(document.getElementById('other')!);
      await flush();
      expect(host.log).toContain('shown-doc');
    });

    it('destroying a menu removes its listeners', async () => {
      const { host, flush, ctx } = await render();
      host.docMenu.set(true);
      await flush();
      host.docMenu.set(false);
      await flush();
      host.log.length = 0;
      const e = ctx(document.getElementById('other')!);
      await flush();
      expect(host.log).toEqual([]);
      expect(e.defaultPrevented).toBe(false);
    });
  });

  describe('programmatic API', () => {
    it('showAt opens, hide closes', async () => {
      const { host, flush, pane } = await render();
      host.cm().showAt(5, 6);
      await flush();
      expect(pane()).not.toBeNull();
      host.cm().hide();
      await flush();
      expect(pane()).toBeNull();
    });

    it('hide with nothing open does not throw', async () => {
      const { host } = await render();
      expect(() => host.cm().hide()).not.toThrow();
    });

    it('show(event) prevents the default and opens', async () => {
      const { host, flush, pane } = await render();
      const e = new MouseEvent('contextmenu', { cancelable: true, clientX: 1, clientY: 2 });
      host.cm().show(e);
      await flush();
      expect(e.defaultPrevented).toBe(true);
      expect(pane()).not.toBeNull();
    });
  });

  describe('long press on touch screens', () => {
    it('opens after the delay', async () => {
      vi.useFakeTimers();
      const { flush, area, ptr, pane } = await render();
      ptr(area(), 'pointerdown', 20, 30);
      vi.advanceTimersByTime(599);
      expect(pane()).toBeNull();
      vi.advanceTimersByTime(2);
      await vi.runOnlyPendingTimersAsync();
      await flush();
      expect(pane()).not.toBeNull();
    });

    it('is cancelled by lifting the finger, moving away or cancelling', async () => {
      vi.useFakeTimers();
      const { flush, area, ptr, pane } = await render();
      for (const end of ['pointerup', 'pointercancel']) {
        ptr(area(), 'pointerdown', 20, 30);
        ptr(area(), end, 20, 30);
        vi.advanceTimersByTime(1000);
      }
      ptr(area(), 'pointerdown', 20, 30);
      ptr(area(), 'pointermove', 20, 45);
      vi.advanceTimersByTime(1000);
      await flush();
      expect(pane()).toBeNull();
    });

    it('a small movement keeps the timer running', async () => {
      vi.useFakeTimers();
      const { flush, area, ptr, pane } = await render();
      ptr(area(), 'pointerdown', 20, 30);
      ptr(area(), 'pointermove', 23, 33);
      await vi.advanceTimersByTimeAsync(700);
      await flush();
      expect(pane()).not.toBeNull();
    });

    it('mouse pointers never start a long press', async () => {
      vi.useFakeTimers();
      const { flush, area, ptr, pane } = await render();
      ptr(area(), 'pointerdown', 20, 30, 'mouse');
      await vi.advanceTimersByTimeAsync(2000);
      await flush();
      expect(pane()).toBeNull();
    });

    it('longPress 0 turns it off and disabled blocks it', async () => {
      vi.useFakeTimers();
      const { host, flush, area, ptr, pane } = await render();
      host.longPress.set(0);
      await flush();
      ptr(area(), 'pointerdown', 20, 30);
      await vi.advanceTimersByTimeAsync(2000);
      expect(pane()).toBeNull();
      host.longPress.set(300);
      host.disabled.set(true);
      await flush();
      ptr(area(), 'pointerdown', 20, 30);
      await vi.advanceTimersByTimeAsync(2000);
      expect(pane()).toBeNull();
    });

    it('destroying while a press is pending does not open or throw', async () => {
      vi.useFakeTimers();
      const { fx, area, ptr, pane } = await render();
      ptr(area(), 'pointerdown', 20, 30);
      fx.destroy();
      await vi.advanceTimersByTimeAsync(2000);
      expect(pane()).toBeNull();
    });
  });

  describe('negative cases', () => {
    it('an empty item list still opens an empty menu without throwing', async () => {
      const { host, flush, area, ctx, pane } = await render();
      host.items.set([]);
      await flush();
      expect(() => ctx(area())).not.toThrow();
      await flush();
      expect(pane()).not.toBeNull();
    });

    it('no aria label is fine', async () => {
      const { host, flush, area, ctx, pane } = await render();
      host.label.set(undefined);
      await flush();
      ctx(area());
      await flush();
      expect(pane()!.querySelector('[role=menu]')!.hasAttribute('aria-label')).toBe(false);
    });

    it('destroying while open removes the panel and the anchor', async () => {
      const { fx, flush, area, ctx } = await render();
      ctx(area());
      await flush();
      fx.destroy();
      expect(document.body.querySelector('.tng-overlay-pane')).toBeNull();
    });

    it('rapid repeated right clicks end with exactly one open menu', async () => {
      const { flush, area, ctx } = await render();
      for (let i = 0; i < 8; i++) ctx(area(), i, i);
      await flush();
      expect(document.body.querySelectorAll('.tng-overlay-pane').length).toBe(1);
    });
  });
});
