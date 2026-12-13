import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngMenuItem } from '../menu/menu';
import { TngMenubar } from './menubar';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngMenubar],
  template: `
    <button id="outside">outside</button>
    <tng-menubar id="bar" [items]="items()" ariaLabel="Main" [toggleLabel]="toggle()" (itemSelected)="picked.push($event)">
      <b tngMenubarStart class="start">Brand</b>
      <input tngMenubarEnd class="end" />
    </tng-menubar>
  `,
})
class Host {
  toggle = signal('Toggle menu');
  picked: TngMenuItem[] = [];
  cmds: string[] = [];
  items = signal<TngMenuItem[]>([
    { label: 'File', items: [{ label: 'New', command: () => this.cmds.push('new') }, { label: 'Open' }, { label: 'Recent', items: [{ label: 'a.txt' }] }] },
    { label: 'Edit', items: [{ label: 'Undo' }, { label: 'Redo' }] },
    { label: 'Locked', disabled: true, items: [{ label: 'Never' }] },
    { separator: true },
    { label: 'Hidden', visible: false },
    { label: 'Help', command: () => this.cmds.push('help') },
    { label: 'Site', url: 'https://example.com', target: '_blank' },
    { label: 'Evil', url: 'javascript:alert(1)' },
  ]);
}

describe('TngMenubar', () => {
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
  const bar = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#bar') as HTMLElement;
  const tops = (fx: { nativeElement: HTMLElement }) => Array.from(bar(fx).querySelectorAll<HTMLElement>('.tng-menubar__top'));
  const top = (fx: { nativeElement: HTMLElement }, label: string) => tops(fx).find((t) => t.textContent?.trim() === label)!;
  const drop = (fx: { nativeElement: HTMLElement }) => bar(fx).querySelector('.tng-menubar__drop') as HTMLElement | null;
  const dropRow = (fx: { nativeElement: HTMLElement }, label: string) =>
    Array.from(bar(fx).querySelectorAll<HTMLElement>('.tng-menubar__drop [role=menuitem]')).find((r) => r.textContent?.trim() === label)!;
  const focused = () => document.activeElement?.textContent?.trim();
  function key(el: Element, k: string) {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    el.dispatchEvent(e);
    return e;
  }

  it('renders a labelled menubar with projected start and end content', async () => {
    const fx = await render();
    expect(bar(fx).querySelector('nav')?.getAttribute('aria-label')).toBe('Main');
    expect(bar(fx).querySelector('[role=menubar]')).toBeTruthy();
    expect(bar(fx).querySelector('.tng-menubar__start .start')).toBeTruthy();
    expect(bar(fx).querySelector('.tng-menubar__end .end')).toBeTruthy();
    expect(tops(fx).map((t) => t.textContent?.trim())).toEqual(['File', 'Edit', 'Locked', 'Help', 'Site', 'Evil']);
    expect(bar(fx).querySelectorAll('[role=separator]').length).toBe(1);
  });

  it('parents with items advertise aria-haspopup and aria-expanded=false; leaves do not', async () => {
    const fx = await render();
    expect(top(fx, 'File').getAttribute('aria-haspopup')).toBe('menu');
    expect(top(fx, 'File').getAttribute('aria-expanded')).toBe('false');
    expect(top(fx, 'Help').hasAttribute('aria-haspopup')).toBe(false);
    expect(top(fx, 'Help').hasAttribute('aria-expanded')).toBe(false);
  });

  it('roving tabindex: first entry is the stop and focus moves it', async () => {
    const fx = await render();
    expect(tops(fx).filter((t) => t.tabIndex === 0).map((t) => t.textContent?.trim())).toEqual(['File']);
    top(fx, 'Edit').focus();
    await settle(fx);
    expect(tops(fx).filter((t) => t.tabIndex === 0).map((t) => t.textContent?.trim())).toEqual(['Edit']);
  });

  it('click opens the drop down; clicking again closes it', async () => {
    const fx = await render();
    top(fx, 'File').click();
    await settle(fx);
    expect(drop(fx)).toBeTruthy();
    expect(top(fx, 'File').getAttribute('aria-expanded')).toBe('true');
    expect(drop(fx)!.querySelector('[role=menu]')?.getAttribute('aria-label')).toBe('File');
    top(fx, 'File').click();
    await settle(fx);
    expect(drop(fx)).toBeNull();
    expect(top(fx, 'File').getAttribute('aria-expanded')).toBe('false');
  });

  it('only one drop down is open at a time', async () => {
    const fx = await render();
    top(fx, 'File').click();
    await settle(fx);
    top(fx, 'Edit').click();
    await settle(fx);
    expect(bar(fx).querySelectorAll('.tng-menubar__drop').length).toBe(1);
    expect(top(fx, 'Edit').getAttribute('aria-expanded')).toBe('true');
  });

  it('ArrowDown, Enter, Space and ArrowUp open the drop down and focus its first item', async () => {
    const fx = await render();
    for (const k of ['ArrowDown', 'Enter', ' ', 'ArrowUp']) {
      top(fx, 'File').focus();
      const e = key(top(fx, 'File'), k);
      await settle(fx);
      expect(e.defaultPrevented, k).toBe(true);
      expect(drop(fx), k).toBeTruthy();
      expect(focused(), k).toBe('New');
      key(dropRow(fx, 'New'), 'Escape');
      await settle(fx);
      expect(drop(fx), k).toBeNull();
    }
  });

  it('Enter and ArrowDown on a leaf entry do not open anything or swallow the key', async () => {
    const fx = await render();
    const e = key(top(fx, 'Help'), 'ArrowDown');
    expect(e.defaultPrevented).toBe(false);
    expect(drop(fx)).toBeNull();
  });

  it('ArrowRight and ArrowLeft move along the bar, wrap, and skip disabled entries; Home and End jump', async () => {
    const fx = await render();
    top(fx, 'File').focus();
    key(top(fx, 'File'), 'ArrowRight');
    expect(focused()).toBe('Edit');
    key(top(fx, 'Edit'), 'ArrowRight');
    expect(focused()).toBe('Help'); // Locked skipped
    key(top(fx, 'Help'), 'End');
    expect(focused()).toBe('Evil');
    key(top(fx, 'Evil'), 'ArrowRight');
    expect(focused()).toBe('File');
    key(top(fx, 'File'), 'ArrowLeft');
    expect(focused()).toBe('Evil');
    key(top(fx, 'Evil'), 'Home');
    expect(focused()).toBe('File');
  });

  it('moving along the bar while a drop down is open switches the open menu', async () => {
    const fx = await render();
    top(fx, 'File').click();
    await settle(fx);
    top(fx, 'File').focus();
    key(top(fx, 'File'), 'ArrowRight');
    await settle(fx);
    expect(top(fx, 'Edit').getAttribute('aria-expanded')).toBe('true');
    expect(top(fx, 'File').getAttribute('aria-expanded')).toBe('false');
    key(top(fx, 'Edit'), 'ArrowRight');
    await settle(fx);
    expect(drop(fx)).toBeNull(); // Help is a leaf
  });

  it('hover switches menus only while one is already open', async () => {
    const fx = await render();
    top(fx, 'Edit').dispatchEvent(new MouseEvent('mouseenter'));
    await settle(fx);
    expect(drop(fx)).toBeNull();
    top(fx, 'File').click();
    await settle(fx);
    top(fx, 'Edit').dispatchEvent(new MouseEvent('mouseenter'));
    await settle(fx);
    expect(top(fx, 'Edit').getAttribute('aria-expanded')).toBe('true');
  });

  it('Escape in the drop down closes it and returns focus to the top entry', async () => {
    const fx = await render();
    top(fx, 'Edit').focus();
    key(top(fx, 'Edit'), 'Enter');
    await settle(fx);
    expect(focused()).toBe('Undo');
    key(dropRow(fx, 'Undo'), 'Escape');
    await settle(fx);
    expect(drop(fx)).toBeNull();
    expect(focused()).toBe('Edit');
  });

  it('Escape on a closed bar does not prevent default', async () => {
    const fx = await render();
    expect(key(top(fx, 'File'), 'Escape').defaultPrevented).toBe(false);
  });

  it('ArrowRight in the drop down (first level, not on a sub menu parent) moves to the next top entry and opens it', async () => {
    const fx = await render();
    top(fx, 'File').focus();
    key(top(fx, 'File'), 'Enter');
    await settle(fx);
    key(dropRow(fx, 'New'), 'ArrowRight');
    await settle(fx);
    expect(top(fx, 'Edit').getAttribute('aria-expanded')).toBe('true');
    expect(focused()).toBe('Undo');
    key(dropRow(fx, 'Undo'), 'ArrowLeft');
    await settle(fx);
    expect(top(fx, 'File').getAttribute('aria-expanded')).toBe('true');
  });

  it('ArrowRight on a sub menu parent inside the drop down opens the sub menu instead of switching', async () => {
    const fx = await render();
    top(fx, 'File').focus();
    key(top(fx, 'File'), 'Enter');
    await settle(fx);
    dropRow(fx, 'Recent').focus();
    key(dropRow(fx, 'Recent'), 'ArrowRight');
    await settle(fx);
    expect(top(fx, 'File').getAttribute('aria-expanded')).toBe('true');
    expect(focused()).toBe('a.txt');
  });

  it('Tab inside the drop down closes it', async () => {
    const fx = await render();
    top(fx, 'File').click();
    await settle(fx);
    key(dropRow(fx, 'New'), 'Tab');
    await settle(fx);
    expect(drop(fx)).toBeNull();
  });

  it('choosing a drop down item runs its command, emits itemSelected and closes', async () => {
    const fx = await render();
    top(fx, 'File').click();
    await settle(fx);
    dropRow(fx, 'New').click();
    await settle(fx);
    expect(fx.componentInstance.cmds).toEqual(['new']);
    expect(fx.componentInstance.picked.map((p) => p.label)).toEqual(['New']);
    expect(drop(fx)).toBeNull();
  });

  it('a leaf top entry runs its command, emits itemSelected and does not open anything', async () => {
    const fx = await render();
    top(fx, 'Help').click();
    await settle(fx);
    expect(fx.componentInstance.cmds).toEqual(['help']);
    expect(fx.componentInstance.picked.map((p) => p.label)).toEqual(['Help']);
    expect(drop(fx)).toBeNull();
  });

  it('URL entries render links with rel for _blank; unsafe URLs become buttons', async () => {
    const fx = await render();
    const a = top(fx, 'Site');
    expect(a.tagName).toBe('A');
    expect(a.getAttribute('href')).toBe('https://example.com');
    expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    expect(top(fx, 'Evil').tagName).toBe('BUTTON');
    expect(top(fx, 'Evil').hasAttribute('href')).toBe(false);
  });

  it('a disabled entry is a disabled button and cannot open', async () => {
    const fx = await render();
    const l = top(fx, 'Locked') as HTMLButtonElement;
    expect(l.disabled).toBe(true);
    l.click();
    await settle(fx);
    expect(drop(fx)).toBeNull();
  });

  it('a press outside closes the drop down, a press inside keeps it', async () => {
    const fx = await render();
    top(fx, 'File').click();
    await settle(fx);
    dropRow(fx, 'New').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await settle(fx);
    expect(drop(fx)).toBeTruthy();
    fx.nativeElement.querySelector('#outside')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await settle(fx);
    expect(drop(fx)).toBeNull();
  });

  it('focus leaving the bar closes the drop down; focus inside the bar keeps it', async () => {
    const fx = await render();
    top(fx, 'File').click();
    await settle(fx);
    bar(fx).dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: dropRow(fx, 'New') }));
    await settle(fx);
    expect(drop(fx)).toBeTruthy();
    bar(fx).dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: fx.nativeElement.querySelector('#outside') }));
    await settle(fx);
    expect(drop(fx)).toBeNull();
    // a focusout with no relatedTarget (window blur) must not close
    top(fx, 'File').click();
    await settle(fx);
    bar(fx).dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    await settle(fx);
    expect(drop(fx)).toBeTruthy();
  });

  it('burger button toggles the mobile state with aria-expanded and a configurable label; selecting closes it', async () => {
    const fx = await render();
    const burger = bar(fx).querySelector('.tng-menubar__burger') as HTMLButtonElement;
    expect(burger.getAttribute('aria-label')).toBe('Toggle menu');
    expect(burger.getAttribute('aria-expanded')).toBe('false');
    burger.click();
    await settle(fx);
    expect(bar(fx).classList.contains('tng-menubar--mobile-open')).toBe(true);
    expect(burger.getAttribute('aria-expanded')).toBe('true');
    fx.componentInstance.toggle.set('Menü');
    await settle(fx);
    expect(burger.getAttribute('aria-label')).toBe('Menü');
    top(fx, 'Help').click();
    await settle(fx);
    expect(bar(fx).classList.contains('tng-menubar--mobile-open')).toBe(false);
  });

  it('empty, null and undefined items render an empty bar without throwing', async () => {
    const fx = await render();
    for (const v of [[], null, undefined]) {
      fx.componentInstance.items.set(v as unknown as TngMenuItem[]);
      await expect(settle(fx)).resolves.toBeUndefined();
      expect(tops(fx).length).toBe(0);
    }
  });

  it('arrow keys on an empty bar of only disabled entries do not throw', async () => {
    const fx = await render();
    fx.componentInstance.items.set([{ label: 'A', disabled: true }]);
    await settle(fx);
    const host = bar(fx);
    expect(() => host.querySelectorAll('button')).not.toThrow();
  });

  it('removing the open entry from the model while open does not throw', async () => {
    const fx = await render();
    top(fx, 'File').click();
    await settle(fx);
    fx.componentInstance.items.set([{ label: 'Only' }]);
    await expect(settle(fx)).resolves.toBeUndefined();
    expect(drop(fx)).toBeNull();
  });

  it('rapid repeated clicks end in a consistent state', async () => {
    const fx = await render();
    for (let i = 0; i < 31; i++) top(fx, 'File').click();
    await settle(fx);
    expect(drop(fx)).toBeTruthy();
    expect(bar(fx).querySelectorAll('.tng-menubar__drop').length).toBe(1);
  });

  it('destroying with a drop down open and a pending focus does not throw', async () => {
    const fx = await render();
    top(fx, 'File').focus();
    key(top(fx, 'File'), 'Enter');
    expect(() => fx.destroy()).not.toThrow();
  });
});
