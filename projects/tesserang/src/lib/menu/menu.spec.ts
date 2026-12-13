import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { TngMenu, TngMenuCommandEvent, TngMenuItem } from './menu';
import { tngSafeUrl } from './safe-url';

describe('tngSafeUrl', () => {
  it('keeps relative, http, https, mailto and tel URLs', () => {
    for (const u of ['/a/b', 'page.html', '#x', '?q=1', 'http://a.b', 'HTTPS://a.b', 'mailto:a@b.c', 'tel:+123']) expect(tngSafeUrl(u), u).toBe(u);
  });
  it('rejects script-like and unknown schemes, including obfuscated ones', () => {
    for (const u of ['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'java\tscript:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x', 'vbscript:x', 'file:///etc/passwd', '\u0001javascript:x'])
      expect(tngSafeUrl(u), JSON.stringify(u)).toBeNull();
  });
  it('returns null for empty, blank, null and undefined', () => {
    for (const u of ['', '   ', null, undefined]) expect(tngSafeUrl(u)).toBeNull();
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngMenu],
  template: `
    <tng-menu id="inline" [items]="items()" ariaLabel="Actions" (itemSelected)="picked.push($event)" />
    <button id="trigger" (click)="m.toggle($event)">Open</button>
    <div id="area" (contextmenu)="m.onContextMenu($event)">area</div>
    <tng-menu
      #m
      id="popup"
      [popup]="true"
      [items]="items()"
      [placement]="placement()"
      (itemSelected)="picked.push($event)"
      (shown)="shown = shown + 1"
      (hidden)="hiddenCount = hiddenCount + 1"
    />
  `,
})
class Host {
  pop = viewChild.required<TngMenu>("m");
  placement = signal<'bottom-start' | 'top-end'>('bottom-start');
  calls: TngMenuCommandEvent[] = [];
  picked: TngMenuItem[] = [];
  shown = 0;
  hiddenCount = 0;
  items = signal<TngMenuItem[]>([
    { label: 'Open', icon: 'check', command: (e) => this.calls.push(e) },
    { label: 'Rename' },
    { separator: true },
    { label: 'Share', items: [{ label: 'Email' }, { label: 'Link', items: [{ label: 'Copy' }] }] },
    { label: 'Disabled', disabled: true, command: (e) => this.calls.push(e) },
    { label: 'Hidden', visible: false },
    { label: 'Docs', url: 'https://example.com/docs', target: '_blank' },
    { label: 'Evil', url: 'javascript:alert(1)' },
    { label: 'Delete', danger: true },
  ]);
}

describe('TngMenu', () => {
  afterEach(() => vi.useRealTimers());

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  async function settle(fx: Awaited<ReturnType<typeof render>>) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }
  const inline = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#inline') as HTMLElement;
  const rows = (root: ParentNode) => Array.from(root.querySelectorAll<HTMLElement>('[role=menuitem]'));
  const row = (root: ParentNode, label: string) => rows(root).find((r) => r.textContent?.trim() === label)!;
  const pane = () => document.querySelector('.tng-overlay-pane') as HTMLElement | null;
  function key(el: Element, k: string, init: KeyboardEventInit = {}) {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(e);
    return e;
  }
  const focused = () => document.activeElement?.textContent?.trim();

  describe('inline', () => {
    it('renders a labelled menu with items, skipping hidden ones and drawing separators', async () => {
      const fx = await render();
      const root = inline(fx);
      expect(root.querySelector('[role=menu]')?.getAttribute('aria-label')).toBe('Actions');
      expect(rows(root).map((r) => r.textContent?.trim())).toEqual(['Open', 'Rename', 'Share', 'Disabled', 'Docs', 'Evil', 'Delete']);
      expect(root.querySelectorAll('[role=separator]').length).toBe(1);
      expect(root.querySelector('tng-icon')).toBeTruthy();
      expect(row(root, 'Delete').classList.contains('tng-menu__item--danger')).toBe(true);
    });

    it('only the first enabled item is the tab stop', async () => {
      const fx = await render();
      const tabs = rows(inline(fx)).map((r) => r.tabIndex);
      expect(tabs.filter((t) => t === 0).length).toBe(1);
      expect(rows(inline(fx))[0].tabIndex).toBe(0);
      fx.componentInstance.items.update((i) => [{ label: 'Off', disabled: true }, ...i]);
      await settle(fx);
      expect(row(inline(fx), 'Off').tabIndex).toBe(-1);
      expect(row(inline(fx), 'Open').tabIndex).toBe(0);
    });

    it('url items render links with safe attributes; unsafe URLs fall back to a button', async () => {
      const fx = await render();
      const link = row(inline(fx), 'Docs') as HTMLAnchorElement;
      expect(link.tagName).toBe('A');
      expect(link.getAttribute('href')).toBe('https://example.com/docs');
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
      expect(link.getAttribute('target')).toBe('_blank');
      const evil = row(inline(fx), 'Evil');
      expect(evil.tagName).toBe('BUTTON');
      expect(evil.getAttribute('href')).toBeNull();
    });

    it('click runs the command with the event and item, emits itemSelected', async () => {
      const fx = await render();
      row(inline(fx), 'Open').click();
      const h = fx.componentInstance;
      expect(h.calls.length).toBe(1);
      expect(h.calls[0].item.label).toBe('Open');
      expect(h.calls[0].originalEvent.type).toBe('click');
      expect(h.picked.map((p) => p.label)).toEqual(['Open']);
    });

    it('a disabled item cannot be activated', async () => {
      const fx = await render();
      const d = row(inline(fx), 'Disabled') as HTMLButtonElement;
      expect(d.disabled).toBe(true);
      d.click();
      expect(fx.componentInstance.calls.length).toBe(0);
    });

    it('items without a command still emit itemSelected', async () => {
      const fx = await render();
      row(inline(fx), 'Rename').click();
      expect(fx.componentInstance.picked.map((p) => p.label)).toEqual(['Rename']);
    });

    it('ArrowDown and ArrowUp move focus and wrap, Home and End jump, disabled items are skipped', async () => {
      const fx = await render();
      const root = inline(fx);
      row(root, 'Open').focus();
      expect(key(row(root, 'Open'), 'ArrowDown').defaultPrevented).toBe(true);
      expect(focused()).toBe('Rename');
      key(row(root, 'Rename'), 'ArrowDown');
      expect(focused()).toBe('Share');
      key(row(root, 'Share'), 'ArrowDown');
      expect(focused()).toBe('Docs'); // Disabled skipped
      key(row(root, 'Docs'), 'End');
      expect(focused()).toBe('Delete');
      key(row(root, 'Delete'), 'ArrowDown');
      expect(focused()).toBe('Open'); // wraps
      key(row(root, 'Open'), 'ArrowUp');
      expect(focused()).toBe('Delete');
      key(row(root, 'Delete'), 'Home');
      expect(focused()).toBe('Open');
    });

    it('type-ahead jumps to the next item starting with the typed letters', async () => {
      const fx = await render();
      const root = inline(fx);
      row(root, 'Open').focus();
      key(row(root, 'Open'), 'D');
      expect(focused()).toBe('Docs');
      key(row(root, 'Docs'), 'd');
      // the second keystroke inside 700 ms extends the prefix to "dd": nothing matches, focus stays
      expect(focused()).toBe('Docs');
      key(row(root, 'Docs'), 'x', { ctrlKey: true });
      expect(focused()).toBe('Docs');
    });

    it('type-ahead resets after a pause', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const fx = await render();
      const root = inline(fx);
      row(root, 'Open').focus();
      key(row(root, 'Open'), 'r');
      expect(focused()).toBe('Rename');
      vi.setSystemTime(Date.now() + 2000);
      key(row(root, 'Rename'), 'd');
      expect(focused()).toBe('Docs');
    });

    it('click on a branch opens its submenu with aria-expanded and aria-haspopup', async () => {
      const fx = await render();
      const root = inline(fx);
      const share = row(root, 'Share');
      expect(share.getAttribute('aria-haspopup')).toBe('menu');
      expect(share.getAttribute('aria-expanded')).toBe('false');
      share.click();
      await settle(fx);
      expect(share.getAttribute('aria-expanded')).toBe('true');
      expect(root.querySelectorAll('[role=menu]').length).toBe(2);
      expect(fx.componentInstance.picked.length).toBe(0);
    });

    it('ArrowRight opens and focuses the submenu, ArrowLeft and Escape close it and return focus', async () => {
      const fx = await render();
      const root = inline(fx);
      row(root, 'Share').focus();
      key(row(root, 'Share'), 'ArrowRight');
      await settle(fx);
      expect(focused()).toBe('Email');
      key(row(root, 'Email'), 'ArrowLeft');
      await settle(fx);
      expect(focused()).toBe('Share');
      expect(row(root, 'Share').getAttribute('aria-expanded')).toBe('false');
      key(row(root, 'Share'), 'ArrowRight');
      await settle(fx);
      const esc = key(row(root, 'Email'), 'Escape');
      await settle(fx);
      expect(esc.defaultPrevented).toBe(true);
      expect(focused()).toBe('Share');
    });

    it('ArrowRight on a leaf or disabled item does nothing', async () => {
      const fx = await render();
      const e = key(row(inline(fx), 'Open'), 'ArrowRight');
      expect(e.defaultPrevented).toBe(false);
      expect(inline(fx).querySelectorAll('[role=menu]').length).toBe(1);
    });

    it('nested submenus open to the third level and selecting a leaf emits and closes them all', async () => {
      const fx = await render();
      const root = inline(fx);
      row(root, 'Share').click();
      await settle(fx);
      row(root, 'Link').click();
      await settle(fx);
      expect(root.querySelectorAll('[role=menu]').length).toBe(3);
      row(root, 'Copy').click();
      await settle(fx);
      expect(fx.componentInstance.picked.map((p) => p.label)).toEqual(['Copy']);
      expect(root.querySelectorAll('[role=menu]').length).toBe(1);
    });

    it('hover opens a branch and hovering a sibling leaf closes it', async () => {
      const fx = await render();
      const root = inline(fx);
      row(root, 'Share').closest('li')!.dispatchEvent(new MouseEvent('mouseenter'));
      await settle(fx);
      expect(root.querySelectorAll('[role=menu]').length).toBe(2);
      row(root, 'Open').closest('li')!.dispatchEvent(new MouseEvent('mouseenter'));
      await settle(fx);
      expect(root.querySelectorAll('[role=menu]').length).toBe(1);
    });

    it('hovering a disabled branch does not open it', async () => {
      const fx = await render();
      fx.componentInstance.items.set([{ label: 'Nope', disabled: true, items: [{ label: 'Child' }] }]);
      await settle(fx);
      inline(fx).querySelector('li')!.dispatchEvent(new MouseEvent('mouseenter'));
      await settle(fx);
      expect(inline(fx).querySelectorAll('[role=menu]').length).toBe(1);
    });

    it('empty items renders an empty menu without throwing', async () => {
      const fx = await render();
      fx.componentInstance.items.set([]);
      await settle(fx);
      expect(rows(inline(fx)).length).toBe(0);
    });

    it('null or undefined items do not throw', async () => {
      const fx = await render();
      for (const v of [null, undefined]) {
        fx.componentInstance.items.set(v as unknown as TngMenuItem[]);
        await expect(settle(fx), String(v)).resolves.toBeUndefined();
        expect(rows(inline(fx)).length).toBe(0);
      }
    });

    it('items without labels and only separators render safely', async () => {
      const fx = await render();
      fx.componentInstance.items.set([{ separator: true }, { separator: true }, {}]);
      await settle(fx);
      expect(inline(fx).querySelectorAll('[role=separator]').length).toBe(2);
      expect(rows(inline(fx)).length).toBe(1);
    });

    it('a cyclic menu model opens level by level without recursing forever', async () => {
      const fx = await render();
      const loop: TngMenuItem = { label: 'Loop' };
      loop.items = [loop];
      fx.componentInstance.items.set([loop]);
      await settle(fx);
      for (let n = 0; n < 4; n++) {
        const last = rows(inline(fx)).at(-1)!;
        last.click();
        await settle(fx);
      }
      expect(inline(fx).querySelectorAll('[role=menu]').length).toBeLessThan(10);
    });

    it('the same object twice in the list renders both and does not throw', async () => {
      const fx = await render();
      const dup: TngMenuItem = { label: 'Dup' };
      fx.componentInstance.items.set([dup, dup]);
      await settle(fx);
      expect(rows(inline(fx)).length).toBe(2);
    });

    it('rapid clicks emit once per click', async () => {
      const fx = await render();
      const r = row(inline(fx), 'Rename');
      for (let i = 0; i < 50; i++) r.click();
      expect(fx.componentInstance.picked.length).toBe(50);
    });
  });

  describe('popup', () => {
    const trigger = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#trigger') as HTMLButtonElement;
    async function open(fx: Awaited<ReturnType<typeof render>>) {
      trigger(fx).focus();
      trigger(fx).click();
      await settle(fx);
    }

    it('renders nothing inline and nothing in the body until opened', async () => {
      const fx = await render();
      expect(fx.nativeElement.querySelector('#popup [role=menu]')).toBeNull();
      expect(pane()).toBeNull();
    });

    it('toggle opens a pane on the body, marks the trigger, emits shown and focuses the first item', async () => {
      const fx = await render();
      await open(fx);
      expect(pane()).toBeTruthy();
      expect(pane()!.querySelector('[role=menu]')).toBeTruthy();
      expect(trigger(fx).getAttribute('aria-haspopup')).toBe('menu');
      expect(trigger(fx).getAttribute('aria-expanded')).toBe('true');
      expect(fx.componentInstance.shown).toBe(1);
      expect(fx.componentInstance.pop().isOpenPopup()).toBe(true);
      expect(document.activeElement?.textContent?.trim()).toBe('Open');
    });

    it('a second toggle closes it and removes aria-expanded, emitting hidden once', async () => {
      const fx = await render();
      await open(fx);
      trigger(fx).click();
      await settle(fx);
      expect(pane()).toBeNull();
      expect(trigger(fx).hasAttribute('aria-expanded')).toBe(false);
      expect(fx.componentInstance.hiddenCount).toBe(1);
    });

    it('choosing an item runs it, closes the popup and returns focus to the opener', async () => {
      const fx = await render();
      await open(fx);
      row(pane()!, 'Open').click();
      await settle(fx);
      expect(fx.componentInstance.calls.length).toBe(1);
      expect(pane()).toBeNull();
      expect(document.activeElement).toBe(trigger(fx));
    });

    it('Escape on the document closes the popup; Escape with nothing open does nothing', async () => {
      const fx = await render();
      expect(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))).not.toThrow();
      expect(fx.componentInstance.hiddenCount).toBe(0);
      await open(fx);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await settle(fx);
      expect(pane()).toBeNull();
      expect(fx.componentInstance.hiddenCount).toBe(1);
    });

    it('a press outside closes it, a press inside does not', async () => {
      const fx = await render();
      await open(fx);
      pane()!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      expect(pane()).toBeTruthy();
      fx.nativeElement.querySelector('#area')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      await settle(fx);
      expect(pane()).toBeNull();
    });

    it('Tab inside the popup closes it', async () => {
      const fx = await render();
      await open(fx);
      key(row(pane()!, 'Open'), 'Tab');
      await settle(fx);
      expect(pane()).toBeNull();
    });

    it('keyboard navigation works inside the popup including submenus', async () => {
      const fx = await render();
      await open(fx);
      key(row(pane()!, 'Open'), 'ArrowDown');
      expect(focused()).toBe('Rename');
      key(row(pane()!, 'Rename'), 'ArrowDown');
      key(row(pane()!, 'Share'), 'ArrowRight');
      await settle(fx);
      expect(focused()).toBe('Email');
    });

    it('context menu opens at the pointer, prevents the default menu and cleans its anchor', async () => {
      const fx = await render();
      const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 30, clientY: 40 });
      fx.nativeElement.querySelector('#area')!.dispatchEvent(e);
      await settle(fx);
      expect(e.defaultPrevented).toBe(true);
      expect(pane()).toBeTruthy();
      const anchors = Array.from(document.body.children).filter((c) => (c as HTMLElement).style.cssText.includes('width: 1px'));
      expect(anchors.length).toBe(1);
      fx.componentInstance.pop().hide();
      await settle(fx);
      expect(pane()).toBeNull();
      expect(Array.from(document.body.children).filter((c) => (c as HTMLElement).style.cssText.includes('width: 1px')).length).toBe(0);
    });

    it('a second context menu replaces the first instead of stacking', async () => {
      const fx = await render();
      const area = fx.nativeElement.querySelector('#area')!;
      area.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 1, clientY: 1 }));
      await settle(fx);
      area.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 }));
      await settle(fx);
      expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(1);
    });

    it('hide() when closed is a harmless no-op; repeated show closes the previous pane first', async () => {
      const fx = await render();
      const pop = fx.componentInstance.pop();
      expect(() => pop.hide()).not.toThrow();
      pop.show(trigger(fx));
      pop.show(trigger(fx));
      await settle(fx);
      expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(1);
    });

    it('rapid open and close cycles leave no panes behind', async () => {
      const fx = await render();
      for (let i = 0; i < 20; i++) {
        trigger(fx).click();
        trigger(fx).click();
      }
      await settle(fx);
      expect(pane()).toBeNull();
      expect(fx.componentInstance.shown).toBe(fx.componentInstance.hiddenCount);
    });

    it('destroying while open removes the pane and the trigger state', async () => {
      const fx = await render();
      await open(fx);
      const t = trigger(fx);
      fx.destroy();
      expect(pane()).toBeNull();
      expect(t.hasAttribute('aria-expanded')).toBe(false);
    });

    it('works without a window (SSR style document) by not opening', async () => {
      const fx = await render();
      const pop = fx.componentInstance.pop();
      const fake = { ownerDocument: { defaultView: null, createElement: () => document.createElement('div'), body: document.body }, setAttribute() {}, removeAttribute() {}, getBoundingClientRect: () => ({}) } as unknown as HTMLElement;
      expect(() => pop.show(fake)).not.toThrow();
      expect(pane()).toBeNull();
    });
  });
});
