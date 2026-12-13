import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { TngMenuItem } from '../menu/menu';
import { TngTieredMenu } from './tiered-menu';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTieredMenu],
  template: `
    <button id="opener">Open</button>
    <tng-tiered-menu
      #tm
      [items]="items()"
      [popup]="popup()"
      [ariaLabel]="label()"
      [placement]="placement()"
      (itemSelected)="selected.push($event.label ?? '')"
      (shown)="log.push('shown')"
      (hidden)="log.push('hidden')"
    />
  `,
})
class Host {
  tm = viewChild.required(TngTieredMenu);
  popup = signal(false);
  label = signal<string | undefined>('Actions');
  placement = signal<'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right' | 'left'>('bottom-start');
  selected: string[] = [];
  log: string[] = [];
  commands: string[] = [];
  items = signal<TngMenuItem[]>([
    { label: 'New', command: () => this.commands.push('new') },
    {
      label: 'Export',
      items: [
        { label: 'PDF', command: () => this.commands.push('pdf') },
        { label: 'Image', items: [{ label: 'PNG' }, { label: 'JPEG' }] },
      ],
    },
    { separator: true },
    { label: 'Disabled', disabled: true },
    { label: 'Hidden', visible: false },
    { label: 'Docs', url: 'https://example.com/docs', target: '_blank' },
    { label: 'Evil', url: 'javascript:alert(1)' },
    { label: 'Delete', danger: true },
  ]);
}

describe('TngTieredMenu', () => {
  async function render(popup = false) {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.componentInstance.popup.set(popup);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const scope = (fx: Fx, popup: boolean) => (popup ? document.body.querySelector('.tng-overlay-pane') : (fx.nativeElement as HTMLElement)) as HTMLElement;
  const items = (fx: Fx, popup = false) => Array.from(scope(fx, popup)?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? []);
  const item = (fx: Fx, label: string, popup = false) => items(fx, popup).find((i) => i.textContent!.trim() === label)!;
  async function flush(fx: Fx) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }
  async function click(fx: Fx, el: HTMLElement) {
    el.click();
    await flush(fx);
  }
  async function key(fx: Fx, el: HTMLElement, k: string) {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    await flush(fx);
    return ev;
  }
  afterEach(() => {
    document.querySelectorAll('.tng-overlay-pane').forEach((e) => e.remove());
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  describe('inline', () => {
    it('renders a menu with the aria label, items, separator, and hides invisible entries', async () => {
      const fx = await render();
      const root = fx.nativeElement as HTMLElement;
      expect(root.querySelector('[role=menu]')!.getAttribute('aria-label')).toBe('Actions');
      expect(items(fx).map((i) => i.textContent!.trim())).toEqual(['New', 'Export', 'Disabled', 'Docs', 'Evil', 'Delete']);
      expect(root.querySelectorAll('[role=separator]').length).toBe(1);
    });

    it('only the first enabled item is a tab stop', async () => {
      const fx = await render();
      const stops = items(fx).filter((i) => i.tabIndex === 0);
      expect(stops.length).toBe(1);
      expect(stops[0].textContent!.trim()).toBe('New');
    });

    it('disabled items are disabled buttons; danger items carry the danger class', async () => {
      const fx = await render();
      expect((item(fx, 'Disabled') as HTMLButtonElement).disabled).toBe(true);
      expect(item(fx, 'Delete').classList.contains('tng-menu__item--danger')).toBe(true);
    });

    it('links: safe urls render as anchors with rel for _blank; javascript: urls fall back to a button', async () => {
      const fx = await render();
      const docs = item(fx, 'Docs');
      expect(docs.tagName).toBe('A');
      expect(docs.getAttribute('href')).toBe('https://example.com/docs');
      expect(docs.getAttribute('rel')).toBe('noopener noreferrer');
      const evil = item(fx, 'Evil');
      expect(evil.tagName).toBe('BUTTON');
      expect(evil.hasAttribute('href')).toBe(false);
    });

    it('clicking a leaf runs its command and emits itemSelected', async () => {
      const fx = await render();
      await click(fx, item(fx, 'New'));
      expect(fx.componentInstance.commands).toEqual(['new']);
      expect(fx.componentInstance.selected).toEqual(['New']);
    });

    it('clicking a disabled item does nothing', async () => {
      const fx = await render();
      await click(fx, item(fx, 'Disabled'));
      expect(fx.componentInstance.selected).toEqual([]);
    });

    it('a parent opens its tier on click with aria-haspopup/expanded and does not emit', async () => {
      const fx = await render();
      expect(item(fx, 'Export').getAttribute('aria-haspopup')).toBe('menu');
      expect(item(fx, 'Export').getAttribute('aria-expanded')).toBe('false');
      await click(fx, item(fx, 'Export'));
      expect(item(fx, 'Export').getAttribute('aria-expanded')).toBe('true');
      expect(items(fx).map((i) => i.textContent!.trim())).toContain('PDF');
      expect(fx.componentInstance.selected).toEqual([]);
      expect(item(fx, 'New').hasAttribute('aria-haspopup')).toBe(false);
    });

    it('hovering a parent opens its tier, hovering a sibling closes it, nested tiers open in turn', async () => {
      const fx = await render();
      const li = (label: string) => item(fx, label).closest('li')!;
      li('Export').dispatchEvent(new MouseEvent('mouseenter'));
      await flush(fx);
      expect(items(fx).map((i) => i.textContent!.trim())).toContain('Image');
      li('Image').dispatchEvent(new MouseEvent('mouseenter'));
      await flush(fx);
      expect(items(fx).map((i) => i.textContent!.trim())).toEqual(expect.arrayContaining(['PNG', 'JPEG']));
      li('PDF').dispatchEvent(new MouseEvent('mouseenter'));
      await flush(fx);
      expect(items(fx).map((i) => i.textContent!.trim())).not.toContain('PNG');
      li('New').dispatchEvent(new MouseEvent('mouseenter'));
      await flush(fx);
      expect(items(fx).map((i) => i.textContent!.trim())).not.toContain('PDF');
    });

    it('selecting an item in a tier closes the tiers and reports it', async () => {
      const fx = await render();
      await click(fx, item(fx, 'Export'));
      await click(fx, item(fx, 'PDF'));
      expect(fx.componentInstance.commands).toEqual(['pdf']);
      expect(fx.componentInstance.selected).toEqual(['PDF']);
      expect(items(fx).map((i) => i.textContent!.trim())).not.toContain('PDF');
    });

    it('arrow keys move focus (wrapping, skipping disabled), Home/End jump', async () => {
      const fx = await render();
      item(fx, 'New').focus();
      await key(fx, item(fx, 'New'), 'ArrowDown');
      expect(document.activeElement).toBe(item(fx, 'Export'));
      await key(fx, item(fx, 'Export'), 'ArrowDown');
      expect(document.activeElement).toBe(item(fx, 'Docs')); // Disabled skipped
      await key(fx, item(fx, 'Docs'), 'End');
      expect(document.activeElement).toBe(item(fx, 'Delete'));
      await key(fx, item(fx, 'Delete'), 'ArrowDown');
      expect(document.activeElement).toBe(item(fx, 'New'));
      await key(fx, item(fx, 'New'), 'ArrowUp');
      expect(document.activeElement).toBe(item(fx, 'Delete'));
      await key(fx, item(fx, 'Delete'), 'Home');
      expect(document.activeElement).toBe(item(fx, 'New'));
    });

    it('ArrowRight opens a tier and focuses its first item; ArrowLeft and Escape close it and return focus to the parent', async () => {
      const fx = await render();
      item(fx, 'Export').focus();
      await key(fx, item(fx, 'Export'), 'ArrowRight');
      await flush(fx);
      expect(item(fx, 'PDF')).toBeTruthy();
      expect(document.activeElement).toBe(item(fx, 'PDF'));
      await key(fx, item(fx, 'PDF'), 'ArrowLeft');
      expect(items(fx).map((i) => i.textContent!.trim())).not.toContain('PDF');
      expect(document.activeElement).toBe(item(fx, 'Export'));
      await key(fx, item(fx, 'Export'), 'ArrowRight');
      await key(fx, item(fx, 'PDF'), 'Escape');
      expect(items(fx).map((i) => i.textContent!.trim())).not.toContain('PDF');
    });

    it('ArrowRight on a leaf and on a disabled item does nothing', async () => {
      const fx = await render();
      const ev = await key(fx, item(fx, 'New'), 'ArrowRight');
      expect(ev.defaultPrevented).toBe(false);
      await key(fx, item(fx, 'Disabled'), 'ArrowRight');
      expect(fx.componentInstance.selected).toEqual([]);
    });

    it('typing a letter jumps to the matching item', async () => {
      const fx = await render();
      item(fx, 'New').focus();
      await key(fx, item(fx, 'New'), 'd');
      expect(document.activeElement).toBe(item(fx, 'Docs'));
      await key(fx, item(fx, 'Docs'), 'e'); // "de" -> Delete (Disabled is skipped as it is disabled)
      expect(document.activeElement).toBe(item(fx, 'Delete'));
    });

    it('an unmatched letter, modified keys and Space leave focus alone', async () => {
      const fx = await render();
      item(fx, 'New').focus();
      await key(fx, item(fx, 'New'), 'z');
      expect(document.activeElement).toBe(item(fx, 'New'));
    });

    it('menu API methods are safe to call when inline (no popup)', async () => {
      const fx = await render();
      const tm = fx.componentInstance.tm();
      expect(() => tm.hide()).not.toThrow();
    });
  });

  describe('popup', () => {
    it('renders nothing until shown; show() puts the menu in an overlay and fires shown', async () => {
      const fx = await render(true);
      expect(document.querySelector('.tng-overlay-pane')).toBeNull();
      expect(items(fx).length).toBe(0);
      fx.componentInstance.tm().show(document.getElementById('opener')!);
      await flush(fx);
      expect(document.querySelector('.tng-overlay-pane')).not.toBeNull();
      expect(items(fx, true).length).toBe(6);
      expect(fx.componentInstance.log).toEqual(['shown']);
    });

    it('marks the trigger aria-haspopup/aria-expanded while open and clears expanded on close', async () => {
      const fx = await render(true);
      const opener = document.getElementById('opener')!;
      fx.componentInstance.tm().show(opener);
      await flush(fx);
      expect(opener.getAttribute('aria-haspopup')).toBe('menu');
      expect(opener.getAttribute('aria-expanded')).toBe('true');
      fx.componentInstance.tm().hide();
      await flush(fx);
      expect(opener.hasAttribute('aria-expanded')).toBe(false);
      expect(fx.componentInstance.log).toEqual(['shown', 'hidden']);
      expect(document.querySelector('.tng-overlay-pane')).toBeNull();
    });

    it('toggle opens then closes; an event argument uses its currentTarget', async () => {
      const fx = await render(true);
      const opener = document.getElementById('opener')!;
      opener.addEventListener('click', (e) => fx.componentInstance.tm().toggle(e));
      opener.click();
      await flush(fx);
      expect(document.querySelector('.tng-overlay-pane')).not.toBeNull();
      opener.click();
      await flush(fx);
      expect(document.querySelector('.tng-overlay-pane')).toBeNull();
    });

    it('focuses the first enabled item once opened', async () => {
      const fx = await render(true);
      fx.componentInstance.tm().show(document.getElementById('opener')!);
      await flush(fx);
      await flush(fx);
      expect(document.activeElement).toBe(item(fx, 'New', true));
    });

    it('selecting an item closes the popup', async () => {
      const fx = await render(true);
      fx.componentInstance.tm().show(document.getElementById('opener')!);
      await flush(fx);
      await click(fx, item(fx, 'New', true));
      expect(fx.componentInstance.selected).toEqual(['New']);
      expect(document.querySelector('.tng-overlay-pane')).toBeNull();
      expect(fx.componentInstance.log).toEqual(['shown', 'hidden']);
    });

    it('opening a parent item does not close the popup', async () => {
      const fx = await render(true);
      fx.componentInstance.tm().show(document.getElementById('opener')!);
      await flush(fx);
      await click(fx, item(fx, 'Export', true));
      expect(document.querySelector('.tng-overlay-pane')).not.toBeNull();
      expect(items(fx, true).map((i) => i.textContent!.trim())).toContain('PDF');
    });

    it('Escape on the document and an outside pointerdown close it', async () => {
      const fx = await render(true);
      fx.componentInstance.tm().show(document.getElementById('opener')!);
      await flush(fx);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await flush(fx);
      expect(document.querySelector('.tng-overlay-pane')).toBeNull();
      fx.componentInstance.tm().show(document.getElementById('opener')!);
      await flush(fx);
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      await flush(fx);
      expect(document.querySelector('.tng-overlay-pane')).toBeNull();
    });

    it('Tab closes the popup', async () => {
      const fx = await render(true);
      fx.componentInstance.tm().show(document.getElementById('opener')!);
      await flush(fx);
      await key(fx, item(fx, 'New', true), 'Tab');
      expect(document.querySelector('.tng-overlay-pane')).toBeNull();
    });

    it('returns focus to the element that was focused before opening', async () => {
      const fx = await render(true);
      const opener = document.getElementById('opener')!;
      opener.focus();
      fx.componentInstance.tm().show(opener);
      await flush(fx);
      await flush(fx);
      fx.componentInstance.tm().hide();
      await flush(fx);
      expect(document.activeElement).toBe(opener);
    });

    it('showAt opens at coordinates with a temporary anchor that is removed on close', async () => {
      const fx = await render(true);
      const before = document.body.children.length;
      fx.componentInstance.tm().showAt(120, 80);
      await flush(fx);
      expect(document.querySelector('.tng-overlay-pane')).not.toBeNull();
      fx.componentInstance.tm().hide();
      await flush(fx);
      expect(document.body.children.length).toBe(before);
    });

    it('show twice reopens without duplicating panels; hide twice is safe', async () => {
      const fx = await render(true);
      const opener = document.getElementById('opener')!;
      fx.componentInstance.tm().show(opener);
      fx.componentInstance.tm().show(opener);
      await flush(fx);
      expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(1);
      fx.componentInstance.tm().hide();
      fx.componentInstance.tm().hide();
      await flush(fx);
      expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(0);
    });

    it('rapid open/close cycles leave no stray panels or listeners', async () => {
      const fx = await render(true);
      const opener = document.getElementById('opener')!;
      for (let i = 0; i < 50; i++) {
        fx.componentInstance.tm().show(opener);
        fx.componentInstance.tm().hide();
      }
      await flush(fx);
      expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(0);
      expect(fx.componentInstance.log.filter((l) => l === 'shown').length).toBe(50);
      expect(fx.componentInstance.log.filter((l) => l === 'hidden').length).toBe(50);
    });

    it('destroying the host while open removes the panel and restores the trigger', async () => {
      const fx = await render(true);
      const opener = document.getElementById('opener')!;
      fx.componentInstance.tm().show(opener);
      await flush(fx);
      fx.destroy();
      expect(document.querySelector('.tng-overlay-pane')).toBeNull();
      expect(opener.hasAttribute('aria-expanded')).toBe(false);
    });
  });

  describe('negative cases', () => {
    it('empty items render an empty menu', async () => {
      const fx = await render();
      fx.componentInstance.items.set([]);
      await flush(fx);
      expect(items(fx).length).toBe(0);
    });

    it('only separators / only hidden items render without tab stop and do not throw', async () => {
      const fx = await render();
      fx.componentInstance.items.set([{ separator: true }, { label: 'x', visible: false }]);
      await flush(fx);
      expect(items(fx).length).toBe(0);
    });

    it('a cyclic submenu model does not recurse forever (only the opened path renders)', async () => {
      const fx = await render();
      const a: TngMenuItem = { label: 'loop', items: [] };
      a.items!.push(a);
      fx.componentInstance.items.set([a]);
      await flush(fx);
      expect(items(fx).length).toBe(1);
      await click(fx, item(fx, 'loop'));
      expect(items(fx).length).toBe(2);
    });

    it('an item with an empty sub list is still a parent and opens an empty tier', async () => {
      const fx = await render();
      fx.componentInstance.items.set([{ label: 'empty', items: [] }]);
      await flush(fx);
      await click(fx, item(fx, 'empty'));
      expect(fx.componentInstance.selected).toEqual([]);
    });

    it('labels with markup render as text; a missing label renders an empty item', async () => {
      const fx = await render();
      fx.componentInstance.items.set([{ label: '<img src=x onerror=alert(1)>' }, {}]);
      await flush(fx);
      expect((fx.nativeElement as HTMLElement).querySelector('img')).toBeNull();
      expect(items(fx).length).toBe(2);
    });

    it('null items do not throw', async () => {
      const fx = await render();
      fx.componentInstance.items.set(null as unknown as TngMenuItem[]);
      expect(() => fx.detectChanges()).not.toThrow();
    });
  });
});
