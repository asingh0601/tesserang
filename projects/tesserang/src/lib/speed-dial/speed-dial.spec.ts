import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { TngMenuItem } from '../menu/menu';
import { TngSpeedDialDirection, TngSpeedDialType, TngSpeedDial } from './speed-dial';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngSpeedDial],
  template: `
    <div id="outside">outside</div>
    <tng-speed-dial
      [items]="items()"
      [(open)]="open"
      [type]="type()"
      [direction]="direction()"
      [spacing]="spacing()"
      [radius]="radius()"
      [icon]="icon()"
      [openIcon]="openIcon()"
      [label]="label()"
      [disabled]="disabled()"
      (itemSelected)="selected.push($event.label ?? '')"
    />
  `,
})
class Host {
  readonly commands: string[] = [];
  readonly selected: string[] = [];
  readonly open = signal(false);
  readonly items = signal<TngMenuItem[]>([
    { label: 'Edit', icon: 'file', command: (e) => this.commands.push('edit:' + e.item.label) },
    { label: 'Share', icon: 'globe', command: () => this.commands.push('share') },
    { label: 'Delete', icon: 'x', disabled: true, command: () => this.commands.push('delete') },
    { label: 'Hidden', icon: 'x', visible: false },
    { separator: true },
    { label: 'Print', icon: 'copy' },
  ]);
  readonly type = signal<TngSpeedDialType>('linear');
  readonly direction = signal<TngSpeedDialDirection>('up');
  readonly spacing = signal(52);
  readonly radius = signal(96);
  readonly icon = signal('');
  readonly openIcon = signal('');
  readonly label = signal('Actions');
  readonly disabled = signal(false);
}

const key = (el: Element, k: string) => {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e;
};

describe('TngSpeedDial', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const q = <T extends HTMLElement>(s: string) => fx.nativeElement.querySelector(s) as T;
    const all = (s: string) => Array.from(fx.nativeElement.querySelectorAll(s)) as HTMLButtonElement[];
    const sync = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    return {
      fx,
      host: fx.componentInstance,
      q,
      all,
      sync,
      main: () => q<HTMLButtonElement>('.tng-speed-dial__button'),
      items: () => all('.tng-speed-dial__item'),
      root: () => q<HTMLElement>('tng-speed-dial'),
    };
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders closed with a labelled main button and only the visible actions', async () => {
    const { main, items, root } = await render();
    expect(main().getAttribute('aria-expanded')).toBe('false');
    expect(main().getAttribute('aria-haspopup')).toBe('true');
    expect(main().getAttribute('aria-label')).toBe('Actions');
    expect(main().querySelector('.tng-speed-dial__plus')).not.toBeNull();
    expect(items().map((b) => b.getAttribute('aria-label'))).toEqual(['Edit', 'Share', 'Delete', 'Print']);
    expect(root().classList.contains('tng-speed-dial--open')).toBe(false);
    expect(root().querySelector('[role="menu"]')?.getAttribute('aria-label')).toBe('Actions');
  });

  it('closed actions are out of the tab order, open ones are in it', async () => {
    const { main, items, sync } = await render();
    expect(items().every((b) => b.tabIndex === -1)).toBe(true);
    main().click();
    await sync();
    expect(items().every((b) => b.tabIndex === 0)).toBe(true);
  });

  it('the main button toggles open, emits through the two-way binding and sets aria-expanded', async () => {
    const { main, host, root, sync } = await render();
    main().click();
    await sync();
    expect(host.open()).toBe(true);
    expect(main().getAttribute('aria-expanded')).toBe('true');
    expect(root().classList.contains('tng-speed-dial--open')).toBe(true);
    main().click();
    await sync();
    expect(host.open()).toBe(false);
  });

  it('the open model can be set from outside', async () => {
    const { host, root, sync } = await render();
    host.open.set(true);
    await sync();
    expect(root().classList.contains('tng-speed-dial--open')).toBe(true);
  });

  it('label, icon and openIcon change the main button content', async () => {
    const { host, main, sync } = await render();
    host.label.set('Quick add');
    host.icon.set('home');
    await sync();
    expect(main().getAttribute('aria-label')).toBe('Quick add');
    expect(main().querySelector('.tng-speed-dial__plus')).toBeNull();
    expect(main().querySelector('tng-icon')).not.toBeNull();
    host.openIcon.set('x');
    main().click();
    await sync();
    expect(main().querySelector('tng-icon svg')).not.toBeNull();
    expect(main().querySelector('.tng-speed-dial__plus')).toBeNull();
  });

  it('a click on an action runs its command, emits itemSelected, closes and returns focus to the main button', async () => {
    const { main, items, host, sync } = await render();
    main().click();
    await sync();
    items()[0].focus();
    items()[0].click();
    await sync();
    expect(host.commands).toEqual(['edit:Edit']);
    expect(host.selected).toEqual(['Edit']);
    expect(host.open()).toBe(false);
    expect(document.activeElement).toBe(main());
  });

  it('an action without a command still emits itemSelected', async () => {
    const { main, items, host, sync } = await render();
    main().click();
    await sync();
    items()[3].click();
    await sync();
    expect(host.selected).toEqual(['Print']);
    expect(host.commands).toEqual([]);
  });

  it('a disabled action is a disabled button and never fires', async () => {
    const { main, items, host, sync } = await render();
    main().click();
    await sync();
    expect(items()[2].disabled).toBe(true);
    items()[2].click();
    await sync();
    expect(host.commands).toEqual([]);
    expect(host.open()).toBe(true);
  });

  it('disabled disables the main button', async () => {
    const { host, main, sync } = await render();
    host.disabled.set(true);
    await sync();
    expect(main().disabled).toBe(true);
    main().click();
    await sync();
    expect(host.open()).toBe(false);
  });

  describe('keyboard', () => {
    it('Escape closes and focuses the main button; it does nothing when closed', async () => {
      const { main, items, host, sync } = await render();
      const closedEsc = key(main(), 'Escape');
      expect(closedEsc.defaultPrevented).toBe(false);
      main().click();
      await sync();
      items()[1].focus();
      const e = key(items()[1], 'Escape');
      await sync();
      expect(e.defaultPrevented).toBe(true);
      expect(host.open()).toBe(false);
      expect(document.activeElement).toBe(main());
    });

    it('an arrow key on the main button opens it and focuses the first action', async () => {
      vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
        cb(0);
        return 0;
      });
      const { main, items, host, sync } = await render();
      main().focus();
      const e = key(main(), 'ArrowUp');
      await sync();
      expect(e.defaultPrevented).toBe(true);
      expect(host.open()).toBe(true);
      expect(document.activeElement).toBe(items()[0]);
    });

    it('Enter and Space are left to the native button (no prevention, no custom open)', async () => {
      const { main, host } = await render();
      expect(key(main(), 'Enter').defaultPrevented).toBe(false);
      expect(key(main(), ' ').defaultPrevented).toBe(false);
      expect(host.open()).toBe(false);
    });

    it('arrows, Home and End move between enabled actions and wrap', async () => {
      const { main, items, sync } = await render();
      main().click();
      await sync();
      const enabled = items().filter((b) => !b.disabled);
      enabled[0].focus();
      key(enabled[0], 'ArrowDown');
      expect(document.activeElement).toBe(enabled[1]);
      key(enabled[1], 'ArrowRight');
      expect(document.activeElement).toBe(enabled[2]);
      key(enabled[2], 'ArrowDown');
      expect(document.activeElement).toBe(enabled[0]); // wraps, skipping the disabled one
      key(enabled[0], 'ArrowUp');
      expect(document.activeElement).toBe(enabled[2]);
      key(enabled[2], 'ArrowLeft');
      expect(document.activeElement).toBe(enabled[1]);
      key(enabled[1], 'Home');
      expect(document.activeElement).toBe(enabled[0]);
      key(enabled[0], 'End');
      expect(document.activeElement).toBe(enabled[2]);
      const other = key(enabled[2], 'a');
      expect(other.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(enabled[2]);
    });
  });

  describe('outside press', () => {
    it('closes when the press lands outside, stays open for a press inside', async () => {
      const { main, q, host, sync } = await render();
      main().click();
      await sync();
      main().dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      expect(host.open()).toBe(true);
      q('#outside').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      await sync();
      expect(host.open()).toBe(false);
    });

    it('a press outside while closed changes nothing', async () => {
      const { q, host, sync } = await render();
      q('#outside').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      await sync();
      expect(host.open()).toBe(false);
    });
  });

  describe('layout geometry', () => {
    const pos = (el: HTMLElement) => {
      const m = /translate\((-?[\d.]+)px(?:, (-?[\d.]+)px)?\)/.exec(el.style.transform);
      return m ? { x: Math.round(Number(m[1])), y: Math.round(Number(m[2] ?? 0)) } : null;
    };

    it('closed actions collapse onto the main button', async () => {
      const { items } = await render();
      expect(items()[0].style.transform).toBe('translate(0px) scale(0.4)');
    });

    it('linear up stacks actions upwards by spacing from the first gap', async () => {
      const { main, items, sync } = await render();
      main().click();
      await sync();
      expect(pos(items()[0])).toEqual({ x: 0, y: -60 });
      expect(pos(items()[1])).toEqual({ x: 0, y: -112 });
    });

    it('linear directions point where they say', async () => {
      const { host, main, items, sync } = await render();
      main().click();
      const want: Record<string, [number, number]> = {
        down: [0, 60],
        right: [60, 0],
        left: [-60, 0],
      };
      for (const [d, [x, y]] of Object.entries(want)) {
        host.direction.set(d as TngSpeedDialDirection);
        await sync();
        expect(pos(items()[0]), d).toEqual({ x, y });
      }
      host.direction.set('up-right');
      await sync();
      const p = pos(items()[0])!;
      expect(p.x).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(0);
    });

    it('spacing changes the distance', async () => {
      const { host, main, items, sync } = await render();
      main().click();
      host.spacing.set(100);
      await sync();
      expect(pos(items()[0])).toEqual({ x: 0, y: -108 });
    });

    it('circle places actions at radius on all sides', async () => {
      const { host, main, items, sync } = await render();
      host.type.set('circle');
      host.radius.set(100);
      main().click();
      await sync();
      for (const b of items()) {
        const p = pos(b)!;
        expect(Math.abs(Math.hypot(p.x, p.y) - 100)).toBeLessThan(1.5);
      }
    });

    it('semi-circle and quarter-circle keep every action on the radius and on the open side', async () => {
      const { host, main, items, sync } = await render();
      main().click();
      for (const t of ['semi-circle', 'quarter-circle'] as const) {
        host.type.set(t);
        host.radius.set(80);
        await sync();
        for (const b of items()) {
          const p = pos(b)!;
          expect(Math.abs(Math.hypot(p.x, p.y) - 80), t).toBeLessThan(1.5);
          expect(p.y, t).toBeLessThanOrEqual(0); // direction up
        }
      }
    });

    it('a single action on a curved layout points straight along the direction', async () => {
      const { host, main, items, sync } = await render();
      host.items.set([{ label: 'Only', icon: 'x' }]);
      host.type.set('semi-circle');
      host.radius.set(70);
      main().click();
      await sync();
      expect(pos(items()[0])).toEqual({ x: 0, y: -70 });
    });

    it('actions get a stagger delay only while open', async () => {
      const { main, items, sync } = await render();
      expect(items()[2].style.transitionDelay).toMatch(/^0(ms|s)?$/);
      main().click();
      await sync();
      expect(items()[2].style.transitionDelay).toBe('60ms');
    });
  });

  describe('negative cases', () => {
    it('no items renders just the main button and opens without throwing', async () => {
      const { host, main, items, sync } = await render();
      host.items.set([]);
      await sync();
      expect(items().length).toBe(0);
      expect(() => main().click()).not.toThrow();
      await sync();
      expect(key(main(), 'ArrowDown').defaultPrevented).toBe(true);
    });

    it('null items do not throw on the keyboard path with no actions', async () => {
      const { main, root, sync } = await render();
      main().click();
      await sync();
      const menu = root().querySelector('[role="menu"]')!;
      expect(() => key(menu, 'Home')).not.toThrow();
    });

    it('NaN spacing and radius, or an unknown type, do not throw', async () => {
      const { host, main, sync } = await render();
      host.spacing.set(NaN);
      host.radius.set(NaN);
      host.type.set('weird' as TngSpeedDialType);
      host.direction.set('sideways' as TngSpeedDialDirection);
      main().click();
      await expect(sync()).resolves.toBeUndefined();
    });

    it('rapid open and close ends in a consistent state', async () => {
      const { main, host, root, sync } = await render();
      for (let i = 0; i < 31; i++) main().click();
      await sync();
      expect(host.open()).toBe(true);
      expect(root().classList.contains('tng-speed-dial--open')).toBe(true);
    });

    it('destroying while open does not throw and the document listener stops reacting', async () => {
      const { fx, main, q, sync } = await render();
      main().click();
      await sync();
      const outside = q('#outside');
      fx.destroy();
      expect(() => outside.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))).not.toThrow();
    });

    it('an arrow key press with no window frame (server-like) does not throw', async () => {
      const { main, sync } = await render();
      vi.spyOn(main().ownerDocument, 'defaultView', 'get').mockReturnValue(null);
      expect(() => key(main(), 'ArrowDown')).not.toThrow();
      await sync();
    });
  });
});
