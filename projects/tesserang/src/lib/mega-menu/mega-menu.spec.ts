import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngMegaMenu, TngMegaMenuItem } from './mega-menu';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngMegaMenu],
  template: `
    <button id="outside">outside</button>
    <tng-mega-menu id="mm" [items]="items()" [orientation]="orientation()" ariaLabel="Site" (itemSelected)="picked.push($event)" />
  `,
})
class Host {
  orientation = signal<'horizontal' | 'vertical'>('horizontal');
  picked: unknown[] = [];
  cmds: string[] = [];
  items = signal<TngMegaMenuItem[]>([
    {
      label: 'Products',
      columns: [
        { label: 'Apps', items: [{ label: 'Mail', command: () => this.cmds.push('mail') }, { label: 'Chat' }, { separator: true }, { label: 'Off', disabled: true }, { label: 'Gone', visible: false }] },
        { label: 'Tools', items: [{ label: 'Hammer', danger: true }, { label: 'Saw', url: 'https://example.com/saw', target: '_blank' }, { label: 'Evil', url: 'javascript:alert(1)' }] },
        { items: [] },
        { label: 'More', items: [{ label: 'Extra' }] },
      ],
    },
    { label: 'Company', columns: [{ items: [{ label: 'About' }] }] },
    { label: 'Locked', disabled: true, columns: [{ items: [{ label: 'Never' }] }] },
    { label: 'Hidden', visible: false },
    { label: 'Docs', url: 'https://example.com/docs', target: '_blank' },
    { label: 'Contact', command: () => this.cmds.push('contact') },
    { label: 'Bad', url: 'javascript:alert(1)' },
  ]);
}

describe('TngMegaMenu', () => {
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
  const root = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#mm') as HTMLElement;
  const tops = (fx: { nativeElement: HTMLElement }) => Array.from(root(fx).querySelectorAll<HTMLElement>('.tng-mega__top'));
  const top = (fx: { nativeElement: HTMLElement }, label: string) => tops(fx).find((t) => t.textContent?.trim() === label)!;
  const panel = (fx: { nativeElement: HTMLElement }) => root(fx).querySelector('.tng-mega__panel') as HTMLElement | null;
  const link = (fx: { nativeElement: HTMLElement }, label: string) =>
    Array.from(root(fx).querySelectorAll<HTMLElement>('.tng-mega__link')).find((l) => l.textContent?.trim() === label)!;
  const focused = () => document.activeElement?.textContent?.trim();
  function key(el: Element, k: string) {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    el.dispatchEvent(e);
    return e;
  }
  async function openProducts(fx: Awaited<ReturnType<typeof render>>) {
    top(fx, 'Products').focus();
    key(top(fx, 'Products'), 'Enter');
    await settle(fx);
  }

  it('renders a labelled menubar, skipping hidden entries', async () => {
    const fx = await render();
    const list = root(fx).querySelector('[role=menubar]')!;
    expect(list.getAttribute('aria-label')).toBe('Site');
    expect(list.getAttribute('aria-orientation')).toBe('horizontal');
    expect(tops(fx).map((t) => t.textContent?.trim())).toEqual(['Products', 'Company', 'Locked', 'Docs', 'Contact', 'Bad']);
    expect(panel(fx)).toBeNull();
  });

  it('vertical orientation sets the class and aria-orientation', async () => {
    const fx = await render();
    fx.componentInstance.orientation.set('vertical');
    await settle(fx);
    expect(root(fx).classList.contains('tng-mega--vertical')).toBe(true);
    expect(root(fx).querySelector('[role=menubar]')!.getAttribute('aria-orientation')).toBe('vertical');
  });

  it('entries with columns advertise haspopup and expanded state; one tab stop', async () => {
    const fx = await render();
    expect(top(fx, 'Products').getAttribute('aria-haspopup')).toBe('menu');
    expect(top(fx, 'Products').getAttribute('aria-expanded')).toBe('false');
    expect(top(fx, 'Contact').hasAttribute('aria-haspopup')).toBe(false);
    expect(tops(fx).filter((t) => t.tabIndex === 0).length).toBe(1);
  });

  it('click opens the panel with grouped columns, headings and separators; click again closes', async () => {
    const fx = await render();
    top(fx, 'Products').click();
    await settle(fx);
    expect(panel(fx)).toBeTruthy();
    expect(top(fx, 'Products').getAttribute('aria-expanded')).toBe('true');
    const groups = panel(fx)!.querySelectorAll('[role=group]');
    expect(groups.length).toBe(4);
    expect(groups[0].getAttribute('aria-label')).toBe('Apps');
    expect(groups[2].hasAttribute('aria-label')).toBe(false);
    expect(panel(fx)!.querySelectorAll('.tng-mega__heading').length).toBe(3);
    expect(panel(fx)!.querySelectorAll('[role=separator]').length).toBe(1);
    expect(link(fx, 'Gone')).toBeUndefined();
    expect((link(fx, 'Off') as HTMLButtonElement).disabled).toBe(true);
    expect(link(fx, 'Hammer').classList.contains('tng-mega__link--danger')).toBe(true);
    top(fx, 'Products').click();
    await settle(fx);
    expect(panel(fx)).toBeNull();
  });

  it('Enter, Space and the open key (ArrowDown horizontal) open the panel and focus the first link', async () => {
    const fx = await render();
    for (const k of ['Enter', ' ', 'ArrowDown']) {
      top(fx, 'Products').focus();
      expect(key(top(fx, 'Products'), k).defaultPrevented, k).toBe(true);
      await settle(fx);
      expect(focused(), k).toBe('Mail');
      key(link(fx, 'Mail'), 'Escape');
      await settle(fx);
      expect(panel(fx), k).toBeNull();
    }
  });

  it('vertical: ArrowRight opens, ArrowDown and ArrowUp move along the list, ArrowLeft from the first column closes', async () => {
    const fx = await render();
    fx.componentInstance.orientation.set('vertical');
    await settle(fx);
    top(fx, 'Products').focus();
    key(top(fx, 'Products'), 'ArrowDown');
    expect(focused()).toBe('Company');
    key(top(fx, 'Company'), 'ArrowUp');
    expect(focused()).toBe('Products');
    key(top(fx, 'Products'), 'ArrowRight');
    await settle(fx);
    expect(focused()).toBe('Mail');
    key(link(fx, 'Mail'), 'ArrowLeft');
    await settle(fx);
    expect(panel(fx)).toBeNull();
    expect(focused()).toBe('Products');
  });

  it('horizontal: ArrowRight, ArrowLeft, Home and End move along the bar, wrap and skip disabled entries', async () => {
    const fx = await render();
    top(fx, 'Products').focus();
    key(top(fx, 'Products'), 'ArrowRight');
    expect(focused()).toBe('Company');
    key(top(fx, 'Company'), 'ArrowRight');
    expect(focused()).toBe('Docs'); // Locked skipped
    key(top(fx, 'Docs'), 'End');
    expect(focused()).toBe('Bad');
    key(top(fx, 'Bad'), 'ArrowRight');
    expect(focused()).toBe('Products');
    key(top(fx, 'Products'), 'ArrowLeft');
    expect(focused()).toBe('Bad');
    key(top(fx, 'Bad'), 'Home');
    expect(focused()).toBe('Products');
  });

  it('Left and Right walk across columns keeping the row, Up and Down wrap inside a column, Home and End jump', async () => {
    const fx = await render();
    await openProducts(fx);
    key(link(fx, 'Mail'), 'ArrowDown');
    expect(focused()).toBe('Chat'); // separator and disabled skipped next
    key(link(fx, 'Chat'), 'ArrowDown');
    expect(focused()).toBe('Mail'); // Off and Gone are not focusable so it wraps
    key(link(fx, 'Mail'), 'ArrowUp');
    expect(focused()).toBe('Chat');
    key(link(fx, 'Chat'), 'ArrowRight');
    expect(focused()).toBe('Saw'); // row 1 of the next column
    key(link(fx, 'Saw'), 'ArrowRight');
    expect(focused()).toBe('Extra'); // empty column skipped, row clamped
    key(link(fx, 'Extra'), 'ArrowLeft');
    expect(focused()).toBe('Hammer'); // row 0 of the nearest non-empty column on the left
    key(link(fx, 'Hammer'), 'End');
    expect(focused()).toBe('Evil');
    key(link(fx, 'Evil'), 'Home');
    expect(focused()).toBe('Hammer');
    key(link(fx, 'Hammer'), 'End');
    expect(focused()).toBe('Evil');
  });

  it('Left in the first column of a horizontal bar does nothing; Right in the last column does nothing', async () => {
    const fx = await render();
    await openProducts(fx);
    expect(key(link(fx, 'Mail'), 'ArrowLeft').defaultPrevented).toBe(false);
    expect(panel(fx)).toBeTruthy();
    key(link(fx, 'Mail'), 'ArrowRight');
    key(link(fx, 'Saw'), 'ArrowRight');
    expect(key(link(fx, 'Extra'), 'ArrowRight').defaultPrevented).toBe(false);
    expect(focused()).toBe('Extra');
  });

  it('Escape in the panel closes it and returns focus to the top entry; Tab closes it', async () => {
    const fx = await render();
    await openProducts(fx);
    key(link(fx, 'Mail'), 'Escape');
    await settle(fx);
    expect(panel(fx)).toBeNull();
    expect(focused()).toBe('Products');
    await openProducts(fx);
    key(link(fx, 'Mail'), 'Tab');
    await settle(fx);
    expect(panel(fx)).toBeNull();
  });

  it('Escape on a closed bar does not prevent default', async () => {
    const fx = await render();
    expect(key(top(fx, 'Products'), 'Escape').defaultPrevented).toBe(false);
  });

  it('moving along the bar while open switches panels; moving onto a leaf closes', async () => {
    const fx = await render();
    top(fx, 'Products').click();
    await settle(fx);
    top(fx, 'Products').focus();
    key(top(fx, 'Products'), 'ArrowRight');
    await settle(fx);
    expect(top(fx, 'Company').getAttribute('aria-expanded')).toBe('true');
    key(top(fx, 'Company'), 'ArrowRight');
    await settle(fx);
    expect(panel(fx)).toBeNull();
  });

  it('hover switches only while a panel is open', async () => {
    const fx = await render();
    top(fx, 'Company').dispatchEvent(new MouseEvent('mouseenter'));
    await settle(fx);
    expect(panel(fx)).toBeNull();
    top(fx, 'Products').click();
    await settle(fx);
    top(fx, 'Company').dispatchEvent(new MouseEvent('mouseenter'));
    await settle(fx);
    expect(top(fx, 'Company').getAttribute('aria-expanded')).toBe('true');
  });

  it('choosing a link runs the command, emits and closes the panel', async () => {
    const fx = await render();
    top(fx, 'Products').click();
    await settle(fx);
    link(fx, 'Mail').click();
    await settle(fx);
    expect(fx.componentInstance.cmds).toEqual(['mail']);
    expect(fx.componentInstance.picked.length).toBe(1);
    expect(panel(fx)).toBeNull();
  });

  it('a disabled link is inert', async () => {
    const fx = await render();
    top(fx, 'Products').click();
    await settle(fx);
    link(fx, 'Off').click();
    expect(fx.componentInstance.picked.length).toBe(0);
    expect(panel(fx)).toBeTruthy();
  });

  it('a leaf top entry runs its command and emits', async () => {
    const fx = await render();
    top(fx, 'Contact').click();
    expect(fx.componentInstance.cmds).toEqual(['contact']);
    expect(fx.componentInstance.picked.length).toBe(1);
  });

  it('safe URLs render links (with rel for _blank), unsafe ones become buttons, both at the top and in the panel', async () => {
    const fx = await render();
    expect(top(fx, 'Docs').tagName).toBe('A');
    expect(top(fx, 'Docs').getAttribute('rel')).toBe('noopener noreferrer');
    expect(top(fx, 'Bad').tagName).toBe('BUTTON');
    top(fx, 'Products').click();
    await settle(fx);
    expect(link(fx, 'Saw').tagName).toBe('A');
    expect(link(fx, 'Saw').getAttribute('href')).toBe('https://example.com/saw');
    expect(link(fx, 'Evil').tagName).toBe('BUTTON');
  });

  it('a disabled top entry cannot open', async () => {
    const fx = await render();
    (top(fx, 'Locked') as HTMLButtonElement).click();
    await settle(fx);
    expect(panel(fx)).toBeNull();
  });

  it('outside press and focus leaving close the panel, window blur does not', async () => {
    const fx = await render();
    top(fx, 'Products').click();
    await settle(fx);
    link(fx, 'Mail').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    expect(panel(fx)).toBeTruthy();
    root(fx).dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    await settle(fx);
    expect(panel(fx)).toBeTruthy();
    root(fx).dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: fx.nativeElement.querySelector('#outside') }));
    await settle(fx);
    expect(panel(fx)).toBeNull();
    top(fx, 'Products').click();
    await settle(fx);
    fx.nativeElement.querySelector('#outside')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await settle(fx);
    expect(panel(fx)).toBeNull();
  });

  it('empty, null and undefined items render an empty bar without throwing', async () => {
    const fx = await render();
    for (const v of [[], null, undefined]) {
      fx.componentInstance.items.set(v as unknown as TngMegaMenuItem[]);
      await expect(settle(fx)).resolves.toBeUndefined();
      expect(tops(fx).length).toBe(0);
    }
  });

  it('an entry with an empty columns array opens an empty panel without throwing; one without items in a column is safe', async () => {
    const fx = await render();
    fx.componentInstance.items.set([{ label: 'Empty', columns: [] }, { label: 'NoItems', columns: [{ label: 'x', items: [] }] }]);
    await settle(fx);
    top(fx, 'Empty').click();
    await settle(fx);
    top(fx, 'Empty').focus();
    expect(() => key(top(fx, 'Empty'), 'Enter')).not.toThrow();
    top(fx, 'NoItems').click();
    await settle(fx);
    expect(() => key(top(fx, 'NoItems'), 'ArrowDown')).not.toThrow();
  });

  it('keyboard in a panel with no focusable links does not throw', async () => {
    const fx = await render();
    fx.componentInstance.items.set([{ label: 'X', columns: [{ items: [{ label: 'a', disabled: true }] }] }]);
    await settle(fx);
    top(fx, 'X').click();
    await settle(fx);
    const col = panel(fx)!;
    for (const k of ['ArrowDown', 'ArrowUp', 'Home', 'End', 'ArrowLeft', 'ArrowRight']) expect(() => key(col, k), k).not.toThrow();
  });

  it('removing the open entry while open does not throw', async () => {
    const fx = await render();
    top(fx, 'Products').click();
    await settle(fx);
    fx.componentInstance.items.set([{ label: 'Only' }]);
    await expect(settle(fx)).resolves.toBeUndefined();
    expect(panel(fx)).toBeNull();
  });

  it('duplicate labels across columns render separately', async () => {
    const fx = await render();
    fx.componentInstance.items.set([{ label: 'D', columns: [{ items: [{ label: 'Same' }, { label: 'Same' }] }, { items: [{ label: 'Same' }] }] }]);
    await settle(fx);
    top(fx, 'D').click();
    await settle(fx);
    expect(root(fx).querySelectorAll('.tng-mega__link').length).toBe(3);
  });

  it('rapid repeated clicks leave one consistent panel; destroying while open does not throw', async () => {
    const fx = await render();
    for (let i = 0; i < 25; i++) top(fx, 'Products').click();
    await settle(fx);
    expect(root(fx).querySelectorAll('.tng-mega__panel').length).toBe(1);
    expect(() => fx.destroy()).not.toThrow();
  });
});
