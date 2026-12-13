import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TngNavItem, TngSidebar } from './sidebar';

@Component({ template: '' })
class Page {}

const NAV: TngNavItem[] = [
  { label: 'Home', link: '/', icon: 'home', category: 'General' },
  { label: 'Notification bell', link: '/bell', keywords: 'alerts inbox', category: 'General', badge: 3 },
  {
    label: 'Data',
    category: 'Components',
    icon: 'grid',
    children: [
      { label: 'Data grid', link: '/data/grid', keywords: 'table' },
      { label: 'Pivot', link: '/data/pivot' },
    ],
  },
  {
    label: 'Forms',
    link: '/forms',
    category: 'Components',
    children: [{ label: 'Input', link: '/forms/input' }],
  },
  { label: 'Settings', link: '/settings', category: 'Account', badge: '' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngSidebar],
  template: `<tng-sidebar [items]="items()" [visible]="visible()" [label]="label()" [filterable]="filterable()" [filterPlaceholder]="ph()" [variant]="variant()" />`,
})
class Host {
  readonly items = signal<TngNavItem[]>(NAV);
  readonly visible = signal<(i: TngNavItem) => boolean>(() => true);
  readonly label = signal('Main navigation');
  readonly filterable = signal(false);
  readonly ph = signal('Filter');
  readonly variant = signal<'default' | 'rail'>('default');
}

describe('TngSidebar', () => {
  async function render() {
    TestBed.configureTestingModule({
      imports: [Host],
      providers: [
        provideRouter([
          { path: 'bell', component: Page },
          { path: 'data/grid', component: Page },
          { path: 'data/pivot', component: Page },
          { path: 'forms', component: Page },
          { path: 'forms/input', component: Page },
          { path: 'settings', component: Page },
          { path: '', pathMatch: 'full', component: Page },
        ]),
      ],
    });
    const fx = TestBed.createComponent(Host);
    const router = TestBed.inject(Router);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const root = () => fx.nativeElement.querySelector('tng-sidebar') as HTMLElement;
    const sync = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const labels = () => Array.from(root().querySelectorAll('.tng-nav__label')).map((e) => e.textContent!.trim());
    const headings = () => Array.from(root().querySelectorAll('.tng-nav__heading')).map((e) => e.textContent!.trim());
    const go = async (url: string) => {
      await router.navigateByUrl(url);
      await sync();
    };
    const filter = async (text: string) => {
      const input = root().querySelector('.tng-nav__filter input') as HTMLInputElement;
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await sync();
    };
    const group = (label: string) =>
      Array.from(root().querySelectorAll('button.tng-nav__group, button.tng-nav__toggle')).find((b) => (b.textContent ?? '').includes(label) || b.getAttribute('aria-label') === label) as HTMLButtonElement;
    return { fx, host, router, root, sync, labels, headings, go, filter, group };
  }

  describe('rendering', () => {
    it('renders a named nav landmark with the top level entries', async () => {
      const { root, labels } = await render();
      expect(root().classList.contains('tng-sidebar')).toBe(true);
      expect(root().querySelector('nav')?.getAttribute('aria-label')).toBe('Main navigation');
      expect(labels()).toEqual(['Home', 'Notification bell', 'Data', 'Forms', 'Settings']);
    });

    it('label input renames the landmark', async () => {
      const { host, root, sync } = await render();
      host.label.set('Seitennavigation');
      await sync();
      expect(root().querySelector('nav')?.getAttribute('aria-label')).toBe('Seitennavigation');
    });

    it('prints a category heading once per run of entries', async () => {
      const { headings } = await render();
      expect(headings()).toEqual(['General', 'Components', 'Account']);
    });

    it('a repeated category after another one gets its heading again', async () => {
      const { host, headings, sync } = await render();
      host.items.set([
        { label: 'A', link: '/a', category: 'X' },
        { label: 'B', link: '/b', category: 'Y' },
        { label: 'C', link: '/c', category: 'X' },
      ]);
      await sync();
      expect(headings()).toEqual(['X', 'Y', 'X']);
    });

    it('shows a badge when it is a number (including 0) and hides it when empty or missing', async () => {
      const { host, root, sync } = await render();
      expect(Array.from(root().querySelectorAll('.tng-nav__badge')).map((e) => e.textContent)).toEqual(['3']);
      host.items.set([{ label: 'Zero', link: '/z', badge: 0 }, { label: 'Text', link: '/t', badge: 'New' }, { label: 'None', link: '/n' }]);
      await sync();
      expect(Array.from(root().querySelectorAll('.tng-nav__badge')).map((e) => e.textContent)).toEqual(['0', 'New']);
    });

    it('variant rail adds its class', async () => {
      const { host, root, sync } = await render();
      expect(root().classList.contains('tng-sidebar--rail')).toBe(false);
      host.variant.set('rail');
      await sync();
      expect(root().classList.contains('tng-sidebar--rail')).toBe(true);
    });

    it('links are real anchors pointing at the route', async () => {
      const { root } = await render();
      const hrefs = Array.from(root().querySelectorAll('a.tng-nav__link')).map((a) => a.getAttribute('href'));
      expect(hrefs).toContain('/bell');
      expect(hrefs).toContain('/settings');
    });
  });

  describe('active state and groups', () => {
    it('marks the current route active and nothing else', async () => {
      const { root, go } = await render();
      await go('/settings');
      const active = Array.from(root().querySelectorAll('.is-active')).map((e) => e.textContent!.trim());
      expect(active).toEqual(['Settings']);
    });

    it('"/" only matches the root exactly', async () => {
      const { root, go } = await render();
      await go('/bell');
      expect(Array.from(root().querySelectorAll('.is-active .tng-nav__label')).map((e) => e.textContent!.trim())).toEqual(['Notification bell']);
    });

    it('a group is closed by default and opens by clicking its button, with aria-expanded', async () => {
      const { root, group, sync } = await render();
      expect(root().querySelector('.tng-nav__list--sub')).toBeNull();
      const btn = group('Data');
      expect(btn.getAttribute('aria-expanded')).toBe('false');
      btn.click();
      await sync();
      expect(group('Data').getAttribute('aria-expanded')).toBe('true');
      expect(Array.from(root().querySelectorAll('.tng-nav__list--sub .tng-nav__label')).map((e) => e.textContent!.trim())).toEqual(['Data grid', 'Pivot']);
      group('Data').click();
      await sync();
      expect(root().querySelector('.tng-nav__list--sub')).toBeNull();
    });

    it('a group containing the current page starts open and is marked active', async () => {
      const { root, group, go } = await render();
      await go('/data/pivot');
      expect(group('Data').getAttribute('aria-expanded')).toBe('true');
      expect(group('Data').classList.contains('is-active')).toBe(true);
      expect(Array.from(root().querySelectorAll('.is-active')).map((e) => e.textContent!.trim())).toContain('Pivot');
    });

    it('a group with its own link renders the link and a separate toggle button', async () => {
      const { root, group, sync } = await render();
      expect(root().querySelector('a[href="/forms"]')).not.toBeNull();
      const toggle = group('Forms');
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      toggle.click();
      await sync();
      expect(root().querySelector('a[href="/forms/input"]')).not.toBeNull();
    });

    it('a hand opened group closes again after navigation', async () => {
      const { group, go, sync } = await render();
      group('Data').click();
      await sync();
      expect(group('Data').getAttribute('aria-expanded')).toBe('true');
      await go('/settings');
      expect(group('Data').getAttribute('aria-expanded')).toBe('false');
    });

    it('a manually closed group stays closed while it holds the current page until navigation', async () => {
      const { group, go, sync } = await render();
      await go('/data/grid');
      expect(group('Data').getAttribute('aria-expanded')).toBe('true');
      group('Data').click();
      await sync();
      expect(group('Data').getAttribute('aria-expanded')).toBe('false');
    });

    it('child entries get a dot icon when they have none', async () => {
      const { root, group, sync } = await render();
      group('Data').click();
      await sync();
      expect(root().querySelectorAll('.tng-nav__list--sub tng-icon').length).toBe(2);
    });
  });

  describe('visibility rules', () => {
    it('visible hides entries and children', async () => {
      const { host, labels, group, sync } = await render();
      host.visible.set((i) => i.label !== 'Settings' && i.label !== 'Pivot');
      await sync();
      expect(labels()).not.toContain('Settings');
      group('Data').click();
      await sync();
      expect(labels()).not.toContain('Pivot');
      expect(labels()).toContain('Data grid');
    });

    it('a heading disappears when all its entries are hidden', async () => {
      const { host, headings, sync } = await render();
      host.visible.set((i) => i.category !== 'Account');
      await sync();
      expect(headings()).toEqual(['General', 'Components']);
    });

    it('a group whose children are all hidden disappears unless it has its own link', async () => {
      const { host, labels, sync } = await render();
      host.visible.set((i) => !['Data grid', 'Pivot', 'Input'].includes(i.label));
      await sync();
      expect(labels()).not.toContain('Data');
      expect(labels()).toContain('Forms');
    });

    it('expandOnly with a single child shows that child directly, keepHeading keeps the heading', async () => {
      const { host, labels, group, sync } = await render();
      host.items.set([{ label: 'Docs', expandOnly: true, link: '/docs', icon: 'file', children: [{ label: 'Intro', link: '/intro' }] }]);
      await sync();
      expect(labels()).toEqual(['Intro']);
      host.items.set([{ label: 'Docs', expandOnly: true, keepHeading: true, link: '/docs', children: [{ label: 'Intro', link: '/intro' }] }]);
      await sync();
      expect(labels()).toEqual(['Docs']);
      expect(group('Docs')).toBeDefined();
    });
  });

  describe('filter', () => {
    it('is absent unless filterable, then shows a labelled search box', async () => {
      const { host, root, sync } = await render();
      expect(root().querySelector('.tng-nav__filter')).toBeNull();
      host.filterable.set(true);
      host.ph.set('Find page');
      await sync();
      const input = root().querySelector('.tng-nav__filter input') as HTMLInputElement;
      expect(input.type).toBe('search');
      expect(input.getAttribute('placeholder')).toBe('Find page');
      expect(input.getAttribute('aria-label')).toBe('Find page');
    });

    async function filterable() {
      const r = await render();
      r.host.filterable.set(true);
      await r.sync();
      return r;
    }

    it('filters by label, case insensitive and trimmed', async () => {
      const { filter, labels } = await filterable();
      await filter('  SETTINGS ');
      expect(labels()).toEqual(['Settings']);
    });

    it('matches the keywords too', async () => {
      const { filter, labels } = await filterable();
      await filter('inbox');
      expect(labels()).toEqual(['Notification bell']);
      await filter('table');
      expect(labels()).toEqual(['Data']);
    });

    it('a trailing plural s is ignored in a word longer than 3 letters', async () => {
      const { filter, labels } = await filterable();
      await filter('bells');
      expect(labels()).toEqual(['Notification bell']);
      await filter('alerts');
      expect(labels()).toEqual(['Notification bell']);
    });

    it('a short word ending in s is not stripped', async () => {
      const { host, filter, labels, sync } = await filterable();
      host.items.set([{ label: 'Gas', link: '/g' }, { label: 'Ga', link: '/ga' }]);
      await sync();
      await filter('gas');
      expect(labels()).toEqual(['Gas']);
    });

    it('every word has to be present, in any order', async () => {
      const { filter, labels } = await filterable();
      await filter('bell notification');
      expect(labels()).toEqual(['Notification bell']);
      await filter('bell inbox');
      expect(labels()).toEqual(['Notification bell']);
      await filter('bell settings');
      expect(labels()).toEqual([]);
    });

    it('a parent is kept when one of its children matches, and shown with all its children once opened', async () => {
      const { filter, labels, group, sync } = await filterable();
      await filter('pivot');
      expect(labels()).toEqual(['Data']);
      group('Data').click();
      await sync();
      expect(labels()).toEqual(['Data', 'Data grid', 'Pivot']);
    });

    it('shows "No matches" when nothing is left and recovers when cleared', async () => {
      const { root, filter, labels } = await filterable();
      await filter('zzzzzz');
      expect(root().querySelector('.tng-nav__empty')?.textContent).toBe('No matches');
      await filter('');
      expect(labels().length).toBe(5);
    });

    it('headings follow the filtered entries', async () => {
      const { filter, headings } = await filterable();
      await filter('settings');
      expect(headings()).toEqual(['Account']);
    });

    it('regex characters and odd input are matched literally and do not throw', async () => {
      const { filter, labels } = await filterable();
      for (const q of ['(', '.*', '[', '\\', 'a|b', '   ', '%', '😀']) {
        await expect(filter(q)).resolves.toBeUndefined();
      }
      await filter('   ');
      expect(labels().length).toBe(5);
    });
  });

  describe('negative cases', () => {
    it('an empty list renders an empty nav with the empty text', async () => {
      const { host, root, sync } = await render();
      host.items.set([]);
      await sync();
      expect(root().querySelector('.tng-nav__empty')).not.toBeNull();
    });

    it('entries with no link and no children render without throwing', async () => {
      const { host, labels, sync } = await render();
      host.items.set([{ label: 'Plain' }]);
      await sync();
      expect(labels()).toEqual(['Plain']);
    });

    it('a group with empty children and no link is dropped, with a link it stays', async () => {
      const { host, labels, sync } = await render();
      host.items.set([{ label: 'Empty', children: [] }, { label: 'EmptyLink', link: '/e', children: [] }]);
      await sync();
      expect(labels()).toEqual(['EmptyLink']);
    });

    it('duplicate labels render without throwing', async () => {
      const { host, labels, sync } = await render();
      host.items.set([{ label: 'Same', link: '/a' }, { label: 'Same', link: '/b' }]);
      await sync();
      expect(labels()).toEqual(['Same', 'Same']);
    });

    it('rapid toggling of one group ends consistent', async () => {
      const { group, sync } = await render();
      for (let i = 0; i < 11; i++) {
        group('Data').click();
        await sync();
      }
      expect(group('Data').getAttribute('aria-expanded')).toBe('true');
    });

    it('rapid navigation does not throw and the last page is active', async () => {
      const { root, go } = await render();
      for (const u of ['/settings', '/bell', '/data/grid', '/forms/input', '/settings']) await go(u);
      expect(Array.from(root().querySelectorAll('a.is-active')).map((e) => e.textContent!.trim())).toEqual(['Settings']);
    });

    it('destroys cleanly and stops listening to the router', async () => {
      const { fx, router } = await render();
      fx.destroy();
      await expect(router.navigateByUrl('/settings')).resolves.toBe(true);
    });
  });
});
