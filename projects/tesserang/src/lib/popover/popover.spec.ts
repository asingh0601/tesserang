import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { TngPopover, TngPopoverPlacement } from './popover';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngPopover],
  template: `
    <button id="a" type="button" (click)="popRef().toggle($event)">A</button>
    <button id="b" type="button" (click)="popRef().toggle($event)">B</button>
    <div id="outside">outside</div>
    @if (alive()) {
      <tng-popover
        [placement]="placement()"
        [width]="width()"
        [ariaLabel]="label()"
        [dismissable]="dismissable()"
        [offset]="offset()"
        (shown)="shown = shown + 1"
        (hidden)="hidden = hidden + 1"
      >
        <input id="inner" />
        <span id="txt">Hello</span>
      </tng-popover>
    }
  `,
})
class Host {
  readonly popRef = viewChild.required(TngPopover);
  readonly alive = signal(true);
  readonly placement = signal<TngPopoverPlacement>('bottom-start');
  readonly width = signal<string | undefined>(undefined);
  readonly label = signal<string | undefined>(undefined);
  readonly dismissable = signal(true);
  readonly offset = signal(8);
  shown = 0;
  hidden = 0;
}

describe('TngPopover', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const el = (id: string) => fx.nativeElement.querySelector('#' + id) as HTMLElement;
    const panel = () => document.body.querySelector('.tng-popover') as HTMLElement | null;
    const sync = async () => {
      fx.detectChanges();
      await fx.whenStable();
    };
    return { fx, el, panel, sync, host: fx.componentInstance };
  }

  afterEach(() => {
    document.body.querySelectorAll('.tng-overlay-pane').forEach((n) => n.remove());
  });

  it('is closed on first render and renders nothing in the page', async () => {
    const { panel, host } = await render();
    expect(host.popRef().isOpen()).toBe(false);
    expect(panel()).toBeNull();
  });

  it('a click on the anchor opens a dialog panel on the body and emits shown', async () => {
    const { el, panel, host, sync } = await render();
    el('a').focus();
    el('a').click();
    await sync();
    expect(host.popRef().isOpen()).toBe(true);
    expect(host.shown).toBe(1);
    const p = panel()!;
    expect(p.getAttribute('role')).toBe('dialog');
    expect(p.closest('.tng-overlay-pane')!.parentElement).toBe(document.body);
    expect(p.querySelector('#txt')?.textContent).toBe('Hello');
  });

  it('wires aria-expanded and aria-controls on the anchor and removes them on close', async () => {
    const { el, panel, host, sync } = await render();
    el('a').click();
    await sync();
    expect(el('a').getAttribute('aria-expanded')).toBe('true');
    const id = el('a').getAttribute('aria-controls')!;
    expect(panel()!.closest('.tng-overlay-pane')!.id).toBe(id);
    host.popRef().hide();
    await sync();
    expect(el('a').hasAttribute('aria-expanded')).toBe(false);
    expect(el('a').hasAttribute('aria-controls')).toBe(false);
  });

  it('a second click on the same anchor closes it and emits hidden', async () => {
    const { el, panel, host, sync } = await render();
    el('a').click();
    await sync();
    el('a').click();
    await sync();
    expect(host.popRef().isOpen()).toBe(false);
    expect(panel()).toBeNull();
    expect(host.hidden).toBe(1);
  });

  it('a click on another anchor moves the panel to it and counts a close plus an open', async () => {
    const { el, host, sync } = await render();
    el('a').click();
    await sync();
    el('b').click();
    await sync();
    expect(host.popRef().isOpen()).toBe(true);
    expect(el('b').getAttribute('aria-expanded')).toBe('true');
    expect(el('a').hasAttribute('aria-expanded')).toBe(false);
    expect(host.shown).toBe(2);
    expect(host.hidden).toBe(1);
  });

  it('show on an already open popover for the same anchor does nothing', async () => {
    const { el, host, sync } = await render();
    host.popRef().show(el('a'));
    host.popRef().show(el('a'));
    await sync();
    expect(host.shown).toBe(1);
    expect(document.querySelectorAll('.tng-popover').length).toBe(1);
  });

  it('works when called with no target (anchors to its own host)', async () => {
    const { host, sync, panel } = await render();
    host.popRef().toggle();
    await sync();
    expect(panel()).not.toBeNull();
    host.popRef().toggle();
    await sync();
    expect(panel()).toBeNull();
  });

  it('width and ariaLabel reach the panel', async () => {
    const { el, panel, host, sync } = await render();
    host.width.set('16rem');
    host.label.set('Account');
    await sync();
    el('a').click();
    await sync();
    expect(panel()!.style.width).toBe('16rem');
    expect(panel()!.getAttribute('aria-label')).toBe('Account');
  });

  it('without a label the aria-label attribute is absent', async () => {
    const { el, panel, sync } = await render();
    el('a').click();
    await sync();
    expect(panel()!.hasAttribute('aria-label')).toBe(false);
  });

  it('moves focus into the panel when opened from a focused control, and back on Escape', async () => {
    const { el, panel, host, sync } = await render();
    el('a').focus();
    el('a').click();
    await sync();
    expect(document.activeElement).toBe(panel());
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sync();
    expect(host.popRef().isOpen()).toBe(false);
    expect(document.activeElement).toBe(el('a'));
  });

  it('Escape does nothing while closed', async () => {
    const { host, sync } = await render();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sync();
    expect(host.hidden).toBe(0);
  });

  it('other keys do not close it', async () => {
    const { el, host, sync } = await render();
    el('a').click();
    await sync();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await sync();
    expect(host.popRef().isOpen()).toBe(true);
  });

  it('closes on a press outside, but not on a press inside or on the anchor', async () => {
    const { el, panel, host, sync } = await render();
    el('a').click();
    await sync();
    panel()!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    el('a').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    expect(host.popRef().isOpen()).toBe(true);
    el('outside').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await sync();
    expect(host.popRef().isOpen()).toBe(false);
    expect(host.hidden).toBe(1);
  });

  it('dismissable false ignores outside presses but still honours Escape', async () => {
    const { el, host, sync } = await render();
    host.dismissable.set(false);
    await sync();
    el('a').click();
    await sync();
    el('outside').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await sync();
    expect(host.popRef().isOpen()).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sync();
    expect(host.popRef().isOpen()).toBe(false);
  });

  it('closes itself when the window width changes, and only repositions on a height-only resize', async () => {
    const { el, host, sync } = await render();
    el('a').click();
    await sync();
    window.dispatchEvent(new Event('resize'));
    expect(host.popRef().isOpen()).toBe(true);
    const w = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { value: w + 100, configurable: true, writable: true });
    window.dispatchEvent(new Event('resize'));
    await sync();
    expect(host.popRef().isOpen()).toBe(false);
    expect(host.hidden).toBe(1);
    Object.defineProperty(window, 'innerWidth', { value: w, configurable: true, writable: true });
  });

  it('closes when the anchor scrolls out of view', async () => {
    const { el, host, sync } = await render();
    el('a').click();
    await sync();
    vi.spyOn(el('a'), 'getBoundingClientRect').mockReturnValue({ top: -500, bottom: -460, left: 0, right: 10, width: 10, height: 40, x: 0, y: -500, toJSON: () => ({}) });
    document.dispatchEvent(new Event('scroll'));
    await sync();
    expect(host.popRef().isOpen()).toBe(false);
  });

  it('every placement and offset renders without throwing', async () => {
    const { el, host, sync } = await render();
    const all: TngPopoverPlacement[] = ['bottom-start', 'bottom-end', 'top-start', 'top-end', 'right', 'left', 'top', 'bottom'];
    for (const p of all) {
      host.placement.set(p);
      await sync();
      el('a').click();
      await sync();
      expect(host.popRef().isOpen(), p).toBe(true);
      host.popRef().reposition();
      host.popRef().hide();
      await sync();
    }
  });

  describe('negative cases', () => {
    it('hide and reposition while closed are harmless', async () => {
      const { host } = await render();
      expect(() => {
        host.popRef().hide();
        host.popRef().reposition();
      }).not.toThrow();
      expect(host.hidden).toBe(0);
    });

    it('rapid toggling ends consistent with no leftover panels', async () => {
      const { el, panel, host, sync } = await render();
      for (let i = 0; i < 25; i++) el('a').click();
      await sync();
      expect(host.popRef().isOpen()).toBe(true);
      expect(document.querySelectorAll('.tng-popover').length).toBe(1);
      el('a').click();
      await sync();
      expect(panel()).toBeNull();
      expect(host.shown).toBe(host.hidden);
      expect(host.shown).toBeGreaterThan(0);
    });

    it('destroying the host while open removes the panel and does not throw', async () => {
      const { fx, el, panel, host, sync } = await render();
      el('a').click();
      await sync();
      host.alive.set(false);
      await sync();
      expect(panel()).toBeNull();
      expect(() => fx.destroy()).not.toThrow();
    });

    it('an empty, odd placement or negative offset does not throw', async () => {
      const { el, host, sync } = await render();
      host.offset.set(-9999);
      host.placement.set('nonsense' as TngPopoverPlacement);
      await sync();
      expect(() => el('a').click()).not.toThrow();
    });
  });
});

describe('TngPopover menu, hover, groups and scroll', () => {
  @Component({
    imports: [TngPopover],
    template: `
      <button id="a" (click)="p.toggle($event)">open</button>
      <tng-popover #p menu closeOnItemClick keepMounted>
        <button role="menuitem" id="i1">One</button>
        <button role="menuitem" id="i2">Two</button>
        <a href="/x" id="i3">Three</a>
      </tng-popover>
      <button id="b" (mouseenter)="h.hoverEnter($event)" (mouseleave)="h.hoverLeave()">hover</button>
      <tng-popover #h [autoFocus]="false" [openDelay]="10" [closeDelay]="10" group="g">hover card</tng-popover>
      <button id="c" (click)="o.toggle($event)">other</button>
      <tng-popover #o group="g">other</tng-popover>
    `,
  })
  class Host {}

  it('keeps hidden content mounted while closed and uses role=menu with roving focus', async () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    expect(root.querySelector('.tng-popover-mounted #i1')).not.toBeNull();
    (root.querySelector('#a') as HTMLElement).focus();
    (root.querySelector('#a') as HTMLElement).click();
    f.detectChanges();
    const menu = document.querySelector('.tng-overlay-pane .tng-popover[role=menu]') as HTMLElement;
    expect(menu).not.toBeNull();
    expect(document.activeElement?.id).toBe('i1');
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement?.id).toBe('i2');
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(document.activeElement?.id).toBe('i3');
    (document.querySelector('.tng-overlay-pane #i2') as HTMLElement).click();
    f.detectChanges();
    expect(document.querySelector('.tng-overlay-pane .tng-popover')).toBeNull();
    expect(root.querySelector('.tng-popover-mounted #i1')).not.toBeNull();
    f.destroy();
  });

  it('hover opens after the delay without taking focus, and a group allows one open popover', async () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    const b = root.querySelector('#b') as HTMLElement;
    b.focus();
    b.dispatchEvent(new MouseEvent('mouseenter'));
    await new Promise((r) => setTimeout(r, 30));
    f.detectChanges();
    expect(document.body.textContent).toContain('hover card');
    expect(document.activeElement?.id).toBe('b');
    (root.querySelector('#c') as HTMLElement).click();
    f.detectChanges();
    expect(document.body.textContent).not.toContain('hover card');
    f.destroy();
  });
});

describe('TngPopover tabWalk', () => {
  @Component({
    imports: [TngPopover],
    template: `<button id="o" (click)="p.toggle($event)">o</button><tng-popover #p menu [tabWalk]="walk"><a href="#a" id="a">A</a><a href="#b" id="b">B</a></tng-popover>`,
  })
  class WalkHost {
    walk = true;
  }
  afterEach(() => document.querySelectorAll('.tng-overlay-pane').forEach((e) => e.remove()));

  const open = async (walk: boolean) => {
    const f = TestBed.createComponent(WalkHost);
    f.componentInstance.walk = walk;
    f.detectChanges();
    (f.nativeElement.querySelector('#o') as HTMLElement).focus();
    (f.nativeElement.querySelector('#o') as HTMLElement).click();
    f.detectChanges();
    await f.whenStable();
    return f;
  };
  const tab = (shift = false) => {
    const e = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: shift, bubbles: true, cancelable: true });
    (document.activeElement ?? document.body).dispatchEvent(e);
    return e;
  };

  it('Tab moves to the next item and keeps the panel open', async () => {
    await open(true);
    expect(document.activeElement?.id).toBe('a');
    const e = tab();
    expect(e.defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('b');
    expect(document.querySelector('.tng-overlay-pane .tng-popover')).not.toBeNull();
  });

  it('Tab past the last item closes the panel', async () => {
    await open(true);
    tab();
    tab();
    expect(document.querySelector('.tng-overlay-pane .tng-popover')).toBeNull();
  });

  it('without tabWalk Tab closes at once', async () => {
    await open(false);
    tab();
    expect(document.querySelector('.tng-overlay-pane .tng-popover')).toBeNull();
  });
});
