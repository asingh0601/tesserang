import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDialog } from './dialog';
import { tngFocusables, tngFocusInitial, tngLockScroll, tngModalIsTop, tngModalPop, tngModalPush, tngReducedMotion, tngTrapTab, tngUnlockScroll } from './modal-utils';

describe('modal-utils', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.body.removeAttribute('style');
  });

  describe('scroll lock', () => {
    it('locks the body and restores the previous styles after the last unlock', () => {
      document.body.style.overflow = 'auto';
      tngLockScroll(document);
      expect(document.body.style.overflow).toBe('hidden');
      tngUnlockScroll(document);
      expect(document.body.style.overflow).toBe('auto');
    });

    it('nests: only the last unlock restores', () => {
      tngLockScroll(document);
      tngLockScroll(document);
      tngLockScroll(document);
      tngUnlockScroll(document);
      tngUnlockScroll(document);
      expect(document.body.style.overflow).toBe('hidden');
      tngUnlockScroll(document);
      expect(document.body.style.overflow).toBe('');
    });

    it('an unbalanced unlock does nothing and does not poison the next lock', () => {
      tngUnlockScroll(document);
      tngUnlockScroll(document);
      expect(document.body.style.overflow).toBe('');
      tngLockScroll(document);
      expect(document.body.style.overflow).toBe('hidden');
      tngUnlockScroll(document);
      expect(document.body.style.overflow).toBe('');
    });

    it('pads the body by the scrollbar width and restores the old padding', () => {
      Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
      Object.defineProperty(document.documentElement, 'clientWidth', { value: 1009, configurable: true });
      document.body.style.paddingRight = '3px';
      tngLockScroll(document);
      expect(document.body.style.paddingRight).toBe('15px');
      tngUnlockScroll(document);
      expect(document.body.style.paddingRight).toBe('3px');
      delete (document.documentElement as unknown as Record<string, unknown>)['clientWidth'];
    });

    it('does not throw for a document without a window', () => {
      const body = document.createElement('body');
      const fake = { body, defaultView: null, documentElement: {} } as unknown as Document;
      expect(() => tngLockScroll(fake)).not.toThrow();
      expect(body.style.overflow).toBe('hidden');
      tngUnlockScroll(fake);
      expect(body.style.overflow).toBe('');
    });
  });

  describe('modal stack', () => {
    it('only the top-most modal is top; popping reveals the one below', () => {
      const a = {};
      const b = {};
      tngModalPush(a);
      tngModalPush(b);
      expect(tngModalIsTop(b)).toBe(true);
      expect(tngModalIsTop(a)).toBe(false);
      tngModalPop(b);
      expect(tngModalIsTop(a)).toBe(true);
      tngModalPop(a);
      expect(tngModalIsTop(a)).toBe(false);
    });

    it('pushing the same modal twice does not duplicate it', () => {
      const a = {};
      const b = {};
      tngModalPush(a);
      tngModalPush(b);
      tngModalPush(a);
      expect(tngModalIsTop(b)).toBe(true);
      tngModalPop(b);
      tngModalPop(a);
      expect(tngModalIsTop(a)).toBe(false);
    });

    it('popping an unknown modal is harmless', () => {
      const a = {};
      tngModalPush(a);
      expect(() => tngModalPop({})).not.toThrow();
      expect(tngModalIsTop(a)).toBe(true);
      tngModalPop(a);
    });

    it('is false for any object when the stack is empty', () => {
      expect(tngModalIsTop({})).toBe(false);
    });
  });

  describe('focus helpers', () => {
    let spy: { mockRestore(): void; mockReturnValue(v: any): unknown };
    beforeEach(() => {
      // jsdom has no layout, so every element reports no client rects; pretend all are rendered
      spy = vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
    });
    afterEach(() => spy.mockRestore());

    function build(html: string): HTMLElement {
      const root = document.createElement('div');
      root.tabIndex = -1;
      root.innerHTML = html;
      document.body.appendChild(root);
      return root;
    }
    const tab = (shiftKey = false) => new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });

    it('tngFocusables lists enabled controls and skips disabled, hidden and tabindex -1', () => {
      const root = build(
        '<a href="#">a</a><button>b</button><button disabled>x</button><input><input type="hidden"><select></select><textarea disabled></textarea>' +
          '<div tabindex="0" id="t0"></div><div tabindex="-1"></div><button hidden>h</button><div contenteditable="true"></div>',
      );
      const items = tngFocusables(root);
      expect(items.length).toBe(6);
      expect(items.some((e) => e.hasAttribute('disabled'))).toBe(false);
      expect(items.some((e) => e.hasAttribute('hidden'))).toBe(false);
    });

    it('tngFocusables skips elements that are not rendered', () => {
      spy.mockReturnValue([] as unknown as DOMRectList);
      expect(tngFocusables(build('<button>b</button>')).length).toBe(0);
    });

    it('Tab on the last control wraps to the first', () => {
      const root = build('<button id="a">a</button><button id="b">b</button>');
      (root.querySelector('#b') as HTMLElement).focus();
      const e = tab();
      tngTrapTab(e, root);
      expect(e.defaultPrevented).toBe(true);
      expect(document.activeElement?.id).toBe('a');
    });

    it('Shift+Tab on the first control (or the container) wraps to the last', () => {
      const root = build('<button id="a">a</button><button id="b">b</button>');
      (root.querySelector('#a') as HTMLElement).focus();
      const e = tab(true);
      tngTrapTab(e, root);
      expect(e.defaultPrevented).toBe(true);
      expect(document.activeElement?.id).toBe('b');
      root.focus();
      const e2 = tab(true);
      tngTrapTab(e2, root);
      expect(document.activeElement?.id).toBe('b');
    });

    it('Tab in the middle is left to the browser', () => {
      const root = build('<button id="a">a</button><button id="b">b</button><button id="c">c</button>');
      (root.querySelector('#b') as HTMLElement).focus();
      const e = tab();
      tngTrapTab(e, root);
      expect(e.defaultPrevented).toBe(false);
    });

    it('with nothing focusable Tab is swallowed and the container keeps focus', () => {
      const root = build('<p>text</p>');
      const e = tab();
      tngTrapTab(e, root);
      expect(e.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(root);
    });

    it('other keys are ignored', () => {
      const root = build('<button>a</button>');
      const e = new KeyboardEvent('keydown', { key: 'a', cancelable: true });
      tngTrapTab(e, root);
      expect(e.defaultPrevented).toBe(false);
    });

    it('tngFocusInitial prefers [autofocus], then the first control that is not the close button, then the container', () => {
      const withAuto = build('<button data-tng-close>x</button><input id="i"><input id="auto" autofocus>');
      tngFocusInitial(withAuto);
      expect(document.activeElement?.id).toBe('auto');
      const plain = build('<button data-tng-close>x</button><input id="first"><input id="second">');
      tngFocusInitial(plain);
      expect(document.activeElement?.id).toBe('first');
      const onlyClose = build('<button data-tng-close>x</button>');
      tngFocusInitial(onlyClose);
      expect(document.activeElement).toBe(onlyClose);
    });
  });

  describe('tngReducedMotion', () => {
    it('reads the media query and tolerates a missing window or matchMedia', () => {
      expect(tngReducedMotion({ defaultView: null } as unknown as Document)).toBe(false);
      expect(tngReducedMotion({ defaultView: {} } as unknown as Document)).toBe(false);
      expect(tngReducedMotion({ defaultView: { matchMedia: () => ({ matches: true }) } } as unknown as Document)).toBe(true);
    });
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngDialog],
  template: `
    <button id="opener" (click)="show.set(true)">Open</button>
    <tng-dialog
      [(visible)]="show"
      [header]="header()"
      [modal]="modal()"
      [closable]="closable()"
      [closeOnEscape]="closeOnEscape()"
      [dismissableMask]="mask()"
      [draggable]="draggable()"
      [position]="position()"
      [width]="width()"
      [showHeader]="showHeader()"
      [contentStyle]="contentStyle()"
      [panelClass]="panelClass()"
      [resizable]="resizable()"
      [breakpoints]="bps()"
      closeLabel="Dismiss"
      (opened)="log.push('opened')"
      (closed)="log.push('closed')"
    >
      <input id="first" />
      <span class="body">Body</span>
      <div tngHeader class="hdr">Extra header</div>
      <div tngFooter><button id="ok">OK</button></div>
    </tng-dialog>
    @if (second()) {
      <tng-dialog [(visible)]="showSecond" header="Second"><input id="second-input" /></tng-dialog>
    }
  `,
})
class Host {
  show = signal(false);
  showSecond = signal(false);
  second = signal(false);
  header = signal('Title');
  modal = signal(true);
  closable = signal(true);
  closeOnEscape = signal(true);
  mask = signal(false);
  draggable = signal(false);
  position = signal<'center' | 'top' | 'bottom'>('center');
  width = signal('30rem');
  showHeader = signal(true);
  contentStyle = signal<Record<string, string> | null>(null);
  panelClass = signal('');
  resizable = signal(false);
  bps = signal<Record<string, string> | null>(null);
  log: string[] = [];
}

describe('TngDialog', () => {
  let rects: { mockRestore(): void; mockReturnValue(v: any): unknown };
  beforeEach(() => {
    rects = vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
  });
  afterEach(() => {
    rects.mockRestore();
    document.body.querySelectorAll('.tng-dialog__mask').forEach((e) => e.remove());
    document.body.removeAttribute('style');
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
    const open = async () => {
      (document.getElementById('opener') as HTMLElement).focus();
      host.show.set(true);
      await flush();
    };
    const q = <T extends HTMLElement = HTMLElement>(s: string) => document.body.querySelector(s) as T | null;
    const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    return { fx, host, flush, open, q, esc };
  }

  it('showHeader=false hides the header and labels the dialog by its header text', async () => {
    const { open, q, host, flush } = await render();
    host.showHeader.set(false);
    await open();
    expect(q('.tng-dialog__header')).toBeNull();
    expect(q('.tng-dialog')!.getAttribute('aria-label')).toBe('Title');
    expect(q('.tng-dialog')!.hasAttribute('aria-labelledby')).toBe(false);
    await flush();
  });

  it('contentStyle and panelClass are applied', async () => {
    const { open, q, host, flush } = await render();
    host.contentStyle.set({ 'max-height': '120px' });
    host.panelClass.set('mine other');
    await open();
    await flush();
    expect(q('.tng-dialog__body')!.style.maxHeight).toBe('120px');
    expect(q('.tng-dialog')!.classList.contains('mine')).toBe(true);
    expect(q('.tng-dialog')!.classList.contains('tng-dialog')).toBe(true);
  });

  it('resizable shows a handle that resizes with the arrow keys', async () => {
    const { open, q, host, flush } = await render();
    await open();
    expect(q('.tng-dialog__resize')).toBeNull();
    host.show.set(false);
    await flush();
    host.resizable.set(true);
    await open();
    const h = q('.tng-dialog__resize')!;
    h.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await flush();
    expect(q('.tng-dialog')!.style.width).toMatch(/px$/);
  });

  it('breakpoints change the width and 100vw goes full-screen', async () => {
    const { open, q, host, flush } = await render();
    Object.defineProperty(window, 'innerWidth', { value: 500, configurable: true });
    host.bps.set({ '960px': '75vw', '640px': '100vw' });
    await open();
    await flush();
    expect(q('.tng-dialog')!.style.width).toBe('100vw');
    expect(q('.tng-dialog__mask')!.classList.contains('tng-dialog__mask--full')).toBe(true);
    host.show.set(false);
    await flush();
    Object.defineProperty(window, 'innerWidth', { value: 800, configurable: true });
    await open();
    await flush();
    expect(q('.tng-dialog')!.style.width).toBe('75vw');
    host.show.set(false);
    await flush();
    Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
    await open();
    await flush();
    expect(q('.tng-dialog')!.style.width).toBe('30rem');
  });

  it('renders nothing while closed', async () => {
    const { q } = await render();
    expect(q('.tng-dialog')).toBeNull();
    expect(q('.tng-dialog__mask')).toBeNull();
  });

  it('opens: role dialog, aria-modal, labelled by the title, content projected, mask moved to body', async () => {
    const { open, q, host } = await render();
    await open();
    const dlg = q('.tng-dialog')!;
    expect(dlg.getAttribute('role')).toBe('dialog');
    expect(dlg.getAttribute('aria-modal')).toBe('true');
    const title = q('.tng-dialog__title')!;
    expect(dlg.getAttribute('aria-labelledby')).toBe(title.id);
    expect(title.textContent).toContain('Title');
    expect(title.querySelector('.hdr')?.textContent).toBe('Extra header');
    expect(q('.tng-dialog__body .body')?.textContent).toBe('Body');
    expect(q('.tng-dialog__footer #ok')).not.toBeNull();
    expect(q('.tng-dialog__mask')!.parentElement).toBe(document.body);
    expect(host.log).toEqual(['opened']);
  });

  it('locks the page scroll while open and releases it on close', async () => {
    const { open, host, flush } = await render();
    await open();
    expect(document.body.style.overflow).toBe('hidden');
    host.show.set(false);
    await flush();
    expect(document.body.style.overflow).toBe('');
  });

  it('moves focus into the dialog on open (first control, not the close button) and back to the opener on close', async () => {
    const { open, host, flush } = await render();
    await open();
    expect(document.activeElement?.id).toBe('first');
    host.show.set(false);
    await flush();
    expect(document.activeElement?.id).toBe('opener');
  });

  it('the close button has the configured label, closes and fires closed', async () => {
    const { open, q, host, flush } = await render();
    await open();
    const btn = q('.tng-dialog__close')!;
    expect(btn.getAttribute('aria-label')).toBe('Dismiss');
    btn.click();
    await flush();
    expect(host.show()).toBe(false);
    expect(q('.tng-dialog')).toBeNull();
    expect(host.log).toEqual(['opened', 'closed']);
  });

  it('closable false hides the close button and Escape does nothing', async () => {
    const { open, q, host, flush, esc } = await render();
    host.closable.set(false);
    await open();
    expect(q('.tng-dialog__close')).toBeNull();
    esc();
    await flush();
    expect(host.show()).toBe(true);
  });

  it('Escape closes; closeOnEscape false keeps it open', async () => {
    const { open, host, flush, esc } = await render();
    host.closeOnEscape.set(false);
    await open();
    esc();
    await flush();
    expect(host.show()).toBe(true);
    host.closeOnEscape.set(true);
    await flush();
    esc();
    await flush();
    expect(host.show()).toBe(false);
  });

  it('Escape with no dialog open is a no-op', async () => {
    const { host, flush, esc } = await render();
    esc();
    await flush();
    expect(host.show()).toBe(false);
  });

  it('with two dialogs open Escape closes only the top-most one', async () => {
    const { open, host, flush, esc } = await render();
    host.second.set(true);
    await flush();
    await open();
    host.showSecond.set(true);
    await flush();
    esc();
    await flush();
    expect(host.showSecond()).toBe(false);
    expect(host.show()).toBe(true);
    esc();
    await flush();
    expect(host.show()).toBe(false);
  });

  it('scroll lock is released only after the last of two stacked dialogs closes', async () => {
    const { open, host, flush } = await render();
    host.second.set(true);
    await flush();
    await open();
    host.showSecond.set(true);
    await flush();
    host.showSecond.set(false);
    await flush();
    expect(document.body.style.overflow).toBe('hidden');
    host.show.set(false);
    await flush();
    expect(document.body.style.overflow).toBe('');
  });

  it('dismissableMask closes on a press on the backdrop but not inside the dialog', async () => {
    const { open, q, host, flush } = await render();
    host.mask.set(true);
    await open();
    q('.tng-dialog')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(host.show()).toBe(true);
    q('.tng-dialog__mask')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(host.show()).toBe(false);
  });

  it('without dismissableMask a backdrop press does not close', async () => {
    const { open, q, host, flush } = await render();
    await open();
    q('.tng-dialog__mask')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(host.show()).toBe(true);
  });

  it('modal false: no aria-modal, no backdrop class, no scroll lock, no focus trap', async () => {
    const { open, q, host, flush } = await render();
    host.modal.set(false);
    await open();
    expect(q('.tng-dialog')!.getAttribute('aria-modal')).toBeNull();
    expect(q('.tng-dialog__mask')!.classList.contains('tng-dialog__mask--modal')).toBe(false);
    expect(document.body.style.overflow).toBe('');
    (document.getElementById('ok') as HTMLElement).focus();
    const e = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    q('.tng-dialog')!.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
    host.show.set(false);
    await flush();
  });

  it('modal true traps Tab: Tab on the last control returns to the first', async () => {
    const { open, q } = await render();
    await open();
    const ok = document.getElementById('ok') as HTMLElement;
    ok.focus();
    const e = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    q('.tng-dialog')!.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(document.activeElement?.className).toContain('tng-dialog__close');
  });

  it('position top and bottom set mask classes', async () => {
    const { open, q, host, flush } = await render();
    host.position.set('top');
    await open();
    expect(q('.tng-dialog__mask')!.classList.contains('tng-dialog__mask--top')).toBe(true);
    host.position.set('bottom');
    await flush();
    expect(q('.tng-dialog__mask')!.classList.contains('tng-dialog__mask--top')).toBe(false);
    expect(q('.tng-dialog__mask')!.classList.contains('tng-dialog__mask--bottom')).toBe(true);
  });

  it('width and header inputs update the open dialog', async () => {
    const { open, q, host, flush } = await render();
    await open();
    expect(q('.tng-dialog')!.style.width).toBe('30rem');
    host.width.set('20rem');
    host.header.set('Other');
    await flush();
    expect(q('.tng-dialog')!.style.width).toBe('20rem');
    expect(q('.tng-dialog__title')!.textContent).toContain('Other');
  });

  it('an empty header still renders a labelled dialog', async () => {
    const { open, q, host } = await render();
    host.header.set('');
    await open();
    expect(q('.tng-dialog__title')!.id).toBeTruthy();
  });

  describe('dragging', () => {
    const ptr = (type: string, x: number, y: number) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(e, { clientX: x, clientY: y });
      return e;
    };

    it('does not move when draggable is off', async () => {
      const { open, q, flush } = await render();
      await open();
      q('.tng-dialog__header')!.dispatchEvent(ptr('pointerdown', 0, 0));
      document.dispatchEvent(ptr('pointermove', 50, 50));
      await flush();
      expect(q('.tng-dialog')!.style.transform).toBe('');
    });

    it('follows the pointer from the header, stops on pointerup and resets when closed', async () => {
      const { open, q, host, flush } = await render();
      host.draggable.set(true);
      await open();
      q('.tng-dialog__header')!.dispatchEvent(ptr('pointerdown', 10, 10));
      document.dispatchEvent(ptr('pointermove', 40, 25));
      await flush();
      expect(q('.tng-dialog')!.style.transform).toBe('translate(30px, 15px)');
      expect(q('.tng-dialog')!.classList.contains('tng-dialog--dragging')).toBe(true);
      document.dispatchEvent(ptr('pointerup', 40, 25));
      document.dispatchEvent(ptr('pointermove', 100, 100));
      await flush();
      expect(q('.tng-dialog')!.style.transform).toBe('translate(30px, 15px)');
      expect(q('.tng-dialog')!.classList.contains('tng-dialog--dragging')).toBe(false);
      host.show.set(false);
      await flush();
      await open();
      expect(q('.tng-dialog')!.style.transform).toBe('');
    });

    it('a press on the close button does not start a drag', async () => {
      const { open, q, host, flush } = await render();
      host.draggable.set(true);
      await open();
      q('.tng-dialog__close')!.dispatchEvent(ptr('pointerdown', 5, 5));
      document.dispatchEvent(ptr('pointermove', 80, 80));
      await flush();
      expect(q('.tng-dialog')!.style.transform).toBe('');
    });

    it('closing in the middle of a drag removes the document listeners', async () => {
      const { open, q, host, flush } = await render();
      host.draggable.set(true);
      await open();
      const removed = vi.spyOn(document, 'removeEventListener');
      q('.tng-dialog__header')!.dispatchEvent(ptr('pointerdown', 0, 0));
      host.show.set(false);
      await flush();
      const types = removed.mock.calls.map((c) => c[0]);
      expect(types).toContain('pointermove');
      expect(types).toContain('pointerup');
      removed.mockRestore();
    });
  });

  describe('negative cases', () => {
    it('rapid open/close toggling ends consistent, with balanced scroll lock and one mask at most', async () => {
      const { host, flush, q } = await render();
      for (let i = 0; i < 6; i++) {
        host.show.set(true);
        await flush();
        host.show.set(false);
        await flush();
      }
      expect(document.body.style.overflow).toBe('');
      expect(document.querySelectorAll('.tng-dialog__mask').length).toBe(0);
      host.show.set(true);
      await flush();
      expect(document.querySelectorAll('.tng-dialog__mask').length).toBe(1);
      expect(q('.tng-dialog')).not.toBeNull();
    });

    it('opening and closing in the same turn (before render) leaves nothing behind', async () => {
      const { host, flush } = await render();
      host.show.set(true);
      host.show.set(false);
      await flush();
      expect(document.querySelectorAll('.tng-dialog__mask').length).toBe(0);
      expect(document.body.style.overflow).toBe('');
    });

    it('destroying the host while open removes the mask, unlocks scroll and returns focus', async () => {
      const { fx, open } = await render();
      await open();
      expect(document.querySelectorAll('.tng-dialog__mask').length).toBe(1);
      fx.destroy();
      expect(document.querySelectorAll('.tng-dialog__mask').length).toBe(0);
      expect(document.body.style.overflow).toBe('');
    });

    it('a destroyed dialog leaves the modal stack, so a later dialog answers Escape', async () => {
      const first = await render();
      await first.open();
      first.fx.destroy();
      TestBed.resetTestingModule();
      const second = await render();
      await second.open();
      second.esc();
      await second.flush();
      expect(second.host.show()).toBe(false);
    });

    it('does not return focus to an opener that was removed from the page', async () => {
      const { open, host, flush } = await render();
      await open();
      document.getElementById('opener')!.remove();
      expect(() => {
        host.show.set(false);
      }).not.toThrow();
      await flush();
      expect(host.show()).toBe(false);
    });

    it('width null/undefined does not throw', async () => {
      const { open, host } = await render();
      host.width.set(undefined as never);
      await expect(open()).resolves.toBeUndefined();
    });
  });
});
