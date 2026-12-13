import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDock, TngDockItem, TngDockPosition } from './dock';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngDock],
  template: `
    <tng-dock
      [items]="items()"
      [position]="position()"
      [size]="size()"
      [magnification]="magnification()"
      [distance]="distance()"
      ariaLabel="Apps"
      (itemSelected)="picked.push($event)"
    />
  `,
})
class Host {
  picked: TngDockItem[] = [];
  calls: string[] = [];
  position = signal<TngDockPosition>('bottom');
  size = signal(48);
  magnification = signal(1.6);
  distance = signal(110);
  items = signal<TngDockItem[]>([
    { label: 'Mail', icon: 'check', command: () => this.calls.push('mail') },
    { label: 'Files', image: '/files.png' },
    { separator: true },
    { label: 'Docs', url: 'https://example.com/docs', target: '_blank' },
    { label: 'Off', disabled: true, command: () => this.calls.push('off') },
    { label: 'Gone', visible: false },
    { label: 'Trash' },
  ]);
}

describe('TngDock', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const root = () => fx.nativeElement.querySelector('tng-dock') as HTMLElement;
    const items = () => Array.from(root().querySelectorAll<HTMLElement>('.tng-dock__item'));
    const key = (el: HTMLElement, k: string) => {
      const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
      el.dispatchEvent(e);
      fx.detectChanges();
      return e;
    };
    return { fx, host, root, items, key };
  }

  afterEach(() => vi.restoreAllMocks());

  it('renders a toolbar with a label and one control per visible, non-separator item', async () => {
    const { root, items } = await render();
    const list = root().querySelector('.tng-dock__list')!;
    expect(list.getAttribute('role')).toBe('toolbar');
    expect(list.getAttribute('aria-label')).toBe('Apps');
    expect(list.getAttribute('aria-orientation')).toBe('horizontal');
    expect(items().map((e) => e.getAttribute('aria-label'))).toEqual(['Mail', 'Files', 'Docs', 'Off', 'Trash']);
    expect(root().querySelectorAll('[role="separator"]').length).toBe(1);
  });

  it('the host carries the position class and the size variable', async () => {
    const { fx, host, root } = await render();
    expect(root().classList.contains('tng-dock--bottom')).toBe(true);
    expect(root().style.getPropertyValue('--tng-dock-size')).toBe('48px');
    host.position.set('left');
    host.size.set('64' as never);
    fx.detectChanges();
    expect(root().classList.contains('tng-dock--left')).toBe(true);
    expect(root().classList.contains('tng-dock--bottom')).toBe(false);
    expect(root().querySelector('.tng-dock__list')!.getAttribute('aria-orientation')).toBe('vertical');
    expect(root().style.getPropertyValue('--tng-dock-size')).toBe('64px');
  });

  it('shows an image instead of the icon, with empty alt text', async () => {
    const { items } = await render();
    const img = items()[1].querySelector('img')!;
    expect(img.getAttribute('src')).toBe('/files.png');
    expect(img.getAttribute('alt')).toBe('');
    expect(items()[0].querySelector('tng-icon')).not.toBeNull();
  });

  it('an item with a url is a link with target; a disabled url item is a disabled button', async () => {
    const { fx, host, items } = await render();
    const a = items()[2];
    expect(a.tagName).toBe('A');
    expect(a.getAttribute('href')).toBe('https://example.com/docs');
    expect(a.getAttribute('target')).toBe('_blank');
    host.items.set([{ label: 'Dead link', url: 'https://example.com', disabled: true }]);
    fx.detectChanges();
    expect(items()[0].tagName).toBe('BUTTON');
    expect((items()[0] as HTMLButtonElement).disabled).toBe(true);
  });

  it('a javascript: url is neutralised by the sanitiser', async () => {
    const { fx, host, items } = await render();
    host.items.set([{ label: 'Evil', url: 'javascript:alert(1)' }]);
    fx.detectChanges();
    expect(items()[0].getAttribute('href')!.startsWith('javascript:')).toBe(false);
  });

  it('click runs the item command and emits itemSelected', async () => {
    const { host, items } = await render();
    items()[0].click();
    expect(host.calls).toEqual(['mail']);
    expect(host.picked.map((i) => i.label)).toEqual(['Mail']);
    items()[3].click();
    expect(host.calls).toEqual(['mail']);
    expect(host.picked.length).toBe(1);
  });

  it('a click on an item without a command still emits', async () => {
    const { host, items } = await render();
    items()[1].click();
    expect(host.picked.map((i) => i.label)).toEqual(['Files']);
  });

  it('only one control is in the tab order and it moves with focus', async () => {
    const { fx, items } = await render();
    const tabbable = () => items().filter((e) => e.getAttribute('tabindex') === '0').map((e) => e.getAttribute('aria-label'));
    expect(tabbable()).toEqual(['Mail']);
    items()[1].focus();
    fx.detectChanges();
    expect(tabbable()).toEqual(['Files']);
  });

  it('ArrowRight/ArrowLeft move and wrap, skipping disabled items', async () => {
    const { items, key } = await render();
    items()[0].focus();
    key(items()[0], 'ArrowRight');
    expect(document.activeElement).toBe(items()[1]);
    key(items()[1], 'ArrowRight');
    expect(document.activeElement).toBe(items()[2]);
    // next enabled after Docs is Trash (Off is disabled and skipped by the :not(:disabled) query)
    key(items()[2], 'ArrowRight');
    expect((document.activeElement as HTMLElement).getAttribute('aria-label')).toBe('Trash');
    key(document.activeElement as HTMLElement, 'ArrowRight');
    expect((document.activeElement as HTMLElement).getAttribute('aria-label')).toBe('Mail');
    key(document.activeElement as HTMLElement, 'ArrowLeft');
    expect((document.activeElement as HTMLElement).getAttribute('aria-label')).toBe('Trash');
  });

  it('Home and End jump to the ends and the keys are consumed', async () => {
    const { items, key } = await render();
    items()[1].focus();
    const e = key(items()[1], 'End');
    expect(e.defaultPrevented).toBe(true);
    expect((document.activeElement as HTMLElement).getAttribute('aria-label')).toBe('Trash');
    key(document.activeElement as HTMLElement, 'Home');
    expect((document.activeElement as HTMLElement).getAttribute('aria-label')).toBe('Mail');
  });

  it('other keys are left alone', async () => {
    const { items, key } = await render();
    items()[0].focus();
    expect(key(items()[0], 'a').defaultPrevented).toBe(false);
    expect(key(items()[0], 'ArrowDown').defaultPrevented).toBe(false);
  });

  it('a vertical dock uses ArrowUp and ArrowDown', async () => {
    const { fx, host, items, key } = await render();
    host.position.set('right');
    fx.detectChanges();
    items()[0].focus();
    expect(key(items()[0], 'ArrowRight').defaultPrevented).toBe(false);
    key(items()[0], 'ArrowDown');
    expect(document.activeElement).toBe(items()[1]);
    key(items()[1], 'ArrowUp');
    expect(document.activeElement).toBe(items()[0]);
  });

  describe('magnification', () => {
    function move(el: HTMLElement, x: number, y = 0, pointerType = 'mouse') {
      const e = new Event('pointermove', { bubbles: true });
      Object.assign(e, { clientX: x, clientY: y, pointerType });
      el.dispatchEvent(e);
    }
    const scales = (root: HTMLElement) =>
      Array.from(root.querySelectorAll<HTMLElement>('.tng-dock__list > li')).map((li) => li.style.getPropertyValue('--tng-dock-scale'));

    it('sets scale variables near the pointer and clears them on leave', async () => {
      const { fx, root } = await render();
      const list = root().querySelector('.tng-dock__list') as HTMLElement;
      move(list, 10);
      fx.detectChanges();
      expect(scales(root()).every((s) => s !== '')).toBe(true);
      list.dispatchEvent(new Event('pointerleave'));
      expect(scales(root()).every((s) => s === '')).toBe(true);
    });

    it('does nothing when magnification is 1, for touch pointers or with reduced motion', async () => {
      const { fx, host, root } = await render();
      const list = root().querySelector('.tng-dock__list') as HTMLElement;
      move(list, 10, 0, 'touch');
      expect(scales(root()).every((s) => s === '')).toBe(true);
      host.magnification.set(1);
      fx.detectChanges();
      move(list, 10);
      expect(scales(root()).every((s) => s === '')).toBe(true);
      host.magnification.set(2);
      fx.detectChanges();
      const mm = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
      move(list, 10);
      expect(scales(root()).every((s) => s === '')).toBe(true);
      mm.mockRestore();
    });

    it('survives NaN size and a zero distance without throwing', async () => {
      const { fx, host, root } = await render();
      host.size.set(NaN);
      host.distance.set(0);
      fx.detectChanges();
      const list = root().querySelector('.tng-dock__list') as HTMLElement;
      expect(() => move(list, 20)).not.toThrow();
    });
  });

  describe('negative cases', () => {
    it('an empty list renders an empty toolbar', async () => {
      const { fx, host, items, root } = await render();
      host.items.set([]);
      fx.detectChanges();
      expect(items().length).toBe(0);
      expect(root().querySelector('.tng-dock__list')).not.toBeNull();
    });

    it('arrow keys on a dock whose only items are disabled do not throw', async () => {
      const { fx, host, root, key } = await render();
      host.items.set([{ label: 'A', disabled: true }]);
      fx.detectChanges();
      const li = root().querySelector('.tng-dock__item') as HTMLElement;
      expect(() => key(li, 'ArrowRight')).not.toThrow();
    });

    it('the dock is reachable by keyboard even when the first entry is a separator or disabled', async () => {
      const { fx, host, items } = await render();
      host.items.set([{ separator: true }, { label: 'First real' }, { label: 'Second' }]);
      fx.detectChanges();
      expect(items().some((e) => e.getAttribute('tabindex') === '0')).toBe(true);
      host.items.set([{ label: 'Off', disabled: true }, { label: 'On' }]);
      fx.detectChanges();
      expect(items().some((e) => e.getAttribute('tabindex') === '0' && !(e as HTMLButtonElement).disabled)).toBe(true);
    });

    it('replacing the list with fewer items keeps a tabbable control', async () => {
      const { fx, host, items } = await render();
      items()[4].focus();
      fx.detectChanges();
      host.items.set([{ label: 'Only' }]);
      fx.detectChanges();
      expect(items().some((e) => e.getAttribute('tabindex') === '0')).toBe(true);
    });
  });
});
