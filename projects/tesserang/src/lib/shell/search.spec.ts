import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, vi } from 'vitest';
import { TngSearch, TngSearchItem } from './search';

const ITEMS: TngSearchItem[] = [
  { label: 'Notification bell', description: 'Header widget', link: '/bell', icon: 'bell', badge: 'New' },
  { label: 'Bells and whistles', keywords: 'extras decoration' },
  { label: 'Data grid', description: 'Sortable table with a bell column', link: '/grid' },
  { label: 'Bell', link: '/b' },
  { label: 'Calendar', keywords: 'dates schedule' },
  { label: 'Sidebar' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngSearch],
  template: `
    <button id="outside">outside</button>
    <tng-search
      [items]="items()"
      [(query)]="query"
      [placeholder]="placeholder()"
      [label]="label()"
      [clearLabel]="clearLabel()"
      [emptyLabel]="emptyLabel()"
      [filter]="filter()"
      [maxResults]="max()"
      [minChars]="minChars()"
      [navigate]="navigate()"
      (selected)="picked.push($event)"
    />
  `,
})
class Host {
  readonly items = signal<TngSearchItem[]>(ITEMS);
  readonly query = signal('');
  readonly placeholder = signal('Search');
  readonly label = signal('Search');
  readonly clearLabel = signal('Clear search');
  readonly emptyLabel = signal('No results');
  readonly filter = signal(true);
  readonly max = signal(8);
  readonly minChars = signal(1);
  readonly navigate = signal(true);
  picked: TngSearchItem[] = [];
}

describe('TngSearch', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host], providers: [provideRouter([])] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const router = TestBed.inject(Router);
    const nav = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const input = () => fx.nativeElement.querySelector('input') as HTMLInputElement;
    const sync = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const type = async (text: string) => {
      input().dispatchEvent(new FocusEvent('focus'));
      input().value = text;
      input().dispatchEvent(new Event('input', { bubbles: true }));
      await sync();
    };
    const rows = () => Array.from(fx.nativeElement.querySelectorAll('.tng-search__row')) as HTMLButtonElement[];
    const labels = () => rows().map((r) => r.querySelector('.tng-search__label')!.textContent);
    const key = async (k: string, init: KeyboardEventInit = {}, target: EventTarget = input()) => {
      const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
      target.dispatchEvent(e);
      await sync();
      return e;
    };
    return { fx, host, nav, input, sync, type, rows, labels, key };
  }

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.querySelectorAll('tng-search').forEach((n) => n.parentElement?.remove());
  });

  describe('rendering and ARIA', () => {
    it('renders a combobox with label, placeholder and a closed list', async () => {
      const { input, fx } = await render();
      expect(input().getAttribute('role')).toBe('combobox');
      expect(input().type).toBe('search');
      expect(input().getAttribute('aria-label')).toBe('Search');
      expect(input().placeholder).toBe('Search');
      expect(input().getAttribute('aria-expanded')).toBe('false');
      expect(input().getAttribute('aria-autocomplete')).toBe('list');
      expect(input().hasAttribute('aria-activedescendant')).toBe(false);
      expect(fx.nativeElement.querySelector('[role="listbox"]')).toBeNull();
      expect(fx.nativeElement.querySelector('.tng-search__clear')).toBeNull();
    });

    it('placeholder and label are translatable', async () => {
      const { host, input, sync } = await render();
      host.placeholder.set('Suchen');
      host.label.set('Suche');
      await sync();
      expect(input().placeholder).toBe('Suchen');
      expect(input().getAttribute('aria-label')).toBe('Suche');
    });

    it('opening the list wires aria-expanded, aria-controls and aria-activedescendant to real elements', async () => {
      const { fx, input, type } = await render();
      await type('bell');
      const list = fx.nativeElement.querySelector('[role="listbox"]') as HTMLElement;
      expect(input().getAttribute('aria-expanded')).toBe('true');
      expect(input().getAttribute('aria-controls')).toBe(list.id);
      const active = fx.nativeElement.querySelector('#' + input().getAttribute('aria-activedescendant')) as HTMLElement;
      expect(active.getAttribute('role')).toBe('option');
      expect(active.getAttribute('aria-selected')).toBe('true');
    });

    it('each search box has its own list id', async () => {
      const { fx } = await render();
      const other = TestBed.createComponent(TngSearch);
      other.componentRef.setInput('items', ITEMS);
      other.detectChanges();
      const a = fx.nativeElement.querySelector('input').getAttribute('aria-controls');
      const b = other.nativeElement.querySelector('input').getAttribute('aria-controls');
      expect(a).not.toBe(b);
    });
  });

  describe('filtering and ranking', () => {
    it('matches label, description, keywords and badge', async () => {
      const { type, labels } = await render();
      await type('decoration');
      expect(labels()).toEqual(['Bells and whistles']);
      await type('header');
      expect(labels()).toEqual(['Notification bell']);
      await type('new');
      expect(labels()).toEqual(['Notification bell']);
      await type('schedule');
      expect(labels()).toEqual(['Calendar']);
    });

    it('ranks label-prefix first, then label-contains, then the rest, keeping source order inside a rank', async () => {
      const { type, labels } = await render();
      await type('bell');
      // prefix: "Bells and whistles", "Bell" (source order); contains: "Notification bell"; description only: "Data grid"
      expect(labels()).toEqual(['Bells and whistles', 'Bell', 'Notification bell', 'Data grid']);
    });

    it('is case insensitive and trims the query', async () => {
      const { type, labels } = await render();
      await type('  CALENDAR  ');
      expect(labels()).toEqual(['Calendar']);
    });

    it('a trailing plural s is ignored so "bells" finds "bell"', async () => {
      const { type, labels } = await render();
      await type('bells');
      expect(labels()).toContain('Notification bell');
      expect(labels()).toContain('Bell');
    });

    it('every word has to match, in any order', async () => {
      const { type, labels } = await render();
      await type('grid bell');
      expect(labels()).toEqual(['Data grid']);
      await type('grid zebra');
      expect(labels()).toEqual([]);
    });

    it('a short word ending in s keeps its s (length 3 or less)', async () => {
      const { host, type, labels, sync } = await render();
      host.items.set([{ label: 'Gas' }, { label: 'Ga' }]);
      await sync();
      await type('gas');
      expect(labels()).toEqual(['Gas']);
    });

    it('maxResults limits the list', async () => {
      const { host, type, labels, sync } = await render();
      host.max.set(2);
      await sync();
      await type('bell');
      expect(labels().length).toBe(2);
    });

    it('minChars delays the list until enough has been typed', async () => {
      const { host, type, rows, sync } = await render();
      host.minChars.set(3);
      await sync();
      await type('be');
      expect(rows().length).toBe(0);
      await type('bel');
      expect(rows().length).toBeGreaterThan(0);
    });

    it('filter off shows the items as given (server side), limited by maxResults', async () => {
      const { host, type, labels, sync } = await render();
      host.filter.set(false);
      host.items.set([{ label: 'Zebra' }, { label: 'Yak' }]);
      host.max.set(1);
      await sync();
      await type('anything');
      expect(labels()).toEqual(['Zebra']);
    });

    it('shows the empty label when nothing matches and it can be translated', async () => {
      const { host, fx, type, sync } = await render();
      await type('qqqq');
      expect(fx.nativeElement.querySelector('.tng-search__empty').textContent).toBe('No results');
      host.emptyLabel.set('Nichts gefunden');
      await sync();
      expect(fx.nativeElement.querySelector('.tng-search__empty').textContent).toBe('Nichts gefunden');
    });

    it('rows show icon, description and badge when given', async () => {
      const { type, rows } = await render();
      await type('notification');
      const row = rows()[0];
      expect(row.querySelector('tng-icon')).not.toBeNull();
      expect(row.querySelector('.tng-search__desc')?.textContent).toBe('Header widget');
      expect(row.querySelector('.tng-search__badge')?.textContent).toBe('New');
    });

    it('item text is rendered as text, not HTML', async () => {
      const { host, type, fx, sync } = await render();
      host.items.set([{ label: '<img src=x onerror=alert(1)>' }]);
      await sync();
      await type('img');
      expect(fx.nativeElement.querySelector('.tng-search__label img')).toBeNull();
      expect(fx.nativeElement.querySelector('.tng-search__label').textContent).toBe('<img src=x onerror=alert(1)>');
    });
  });

  describe('keyboard', () => {
    it('ArrowDown and ArrowUp move the highlight and wrap', async () => {
      const { type, key, rows, input } = await render();
      await type('bell');
      const n = rows().length;
      expect(rows()[0].classList.contains('is-active')).toBe(true);
      expect((await key('ArrowDown')).defaultPrevented).toBe(true);
      expect(rows()[1].classList.contains('is-active')).toBe(true);
      await key('ArrowUp');
      await key('ArrowUp');
      expect(rows()[n - 1].classList.contains('is-active')).toBe(true);
      expect(input().getAttribute('aria-activedescendant')).toMatch(new RegExp(`-${n - 1}$`));
    });

    it('arrows do nothing without results', async () => {
      const { type, key } = await render();
      await type('qqqq');
      expect((await key('ArrowDown')).defaultPrevented).toBe(false);
    });

    it('Enter chooses the highlighted result: emits, navigates, clears and blurs', async () => {
      const { host, nav, type, key, input } = await render();
      await type('calendar');
      input().focus();
      await key('Enter');
      expect(host.picked.map((p) => p.label)).toEqual(['Calendar']);
      expect(nav).not.toHaveBeenCalled(); // no link
      expect(host.query()).toBe('');
      expect(document.activeElement).not.toBe(input());
    });

    it('Enter navigates to the link of the highlighted result', async () => {
      const { nav, type, key } = await render();
      await type('bell');
      await key('ArrowDown');
      await key('Enter');
      expect(nav).toHaveBeenCalledWith('/b');
    });

    it('Enter with no results or a closed list does nothing', async () => {
      const { host, type, key } = await render();
      await type('qqqq');
      expect((await key('Enter')).defaultPrevented).toBe(false);
      expect(host.picked.length).toBe(0);
    });

    it('Escape closes the list and blurs', async () => {
      const { type, key, fx, input } = await render();
      await type('bell');
      input().focus();
      await key('Escape');
      expect(fx.nativeElement.querySelector('[role="listbox"]')).toBeNull();
      expect(document.activeElement).not.toBe(input());
    });

    it('"/" focuses the search from anywhere but not while typing in a field', async () => {
      const { key, input, fx } = await render();
      const other = document.createElement('input');
      document.body.appendChild(other);
      other.focus();
      const typing = await key('/', {}, other);
      expect(typing.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(other);
      const out = fx.nativeElement.querySelector('#outside') as HTMLElement;
      out.focus();
      const e = await key('/', {}, out);
      expect(e.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(input());
      other.remove();
    });

    it('Ctrl+K and Cmd+K focus the search even while typing elsewhere', async () => {
      const { key, input } = await render();
      const other = document.createElement('textarea');
      document.body.appendChild(other);
      other.focus();
      const e = await key('k', { ctrlKey: true }, other);
      expect(e.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(input());
      other.focus();
      await key('K', { metaKey: true }, other);
      expect(document.activeElement).toBe(input());
      other.remove();
    });

    it('a plain k key does not steal focus', async () => {
      const { key, input, fx } = await render();
      const out = fx.nativeElement.querySelector('#outside') as HTMLElement;
      out.focus();
      await key('k', {}, out);
      expect(document.activeElement).not.toBe(input());
    });
  });

  describe('mouse', () => {
    it('clicking a row chooses it; mousedown keeps focus in the input', async () => {
      const { host, nav, type, rows } = await render();
      await type('notification');
      const md = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      rows()[0].dispatchEvent(md);
      expect(md.defaultPrevented).toBe(true);
      rows()[0].click();
      expect(host.picked[0].label).toBe('Notification bell');
      expect(nav).toHaveBeenCalledWith('/bell');
    });

    it('navigate off only emits', async () => {
      const { host, nav, type, rows, sync } = await render();
      host.navigate.set(false);
      await sync();
      await type('notification');
      rows()[0].click();
      expect(host.picked.length).toBe(1);
      expect(nav).not.toHaveBeenCalled();
    });

    it('hovering a row highlights it', async () => {
      const { type, rows, sync } = await render();
      await type('bell');
      rows()[2].dispatchEvent(new MouseEvent('mouseenter'));
      await sync();
      expect(rows()[2].classList.contains('is-active')).toBe(true);
    });

    it('the clear button appears with text, empties the query and refocuses the input', async () => {
      const { host, fx, type, input, sync } = await render();
      await type('bell');
      const btn = fx.nativeElement.querySelector('.tng-search__clear') as HTMLButtonElement;
      expect(btn.getAttribute('aria-label')).toBe('Clear search');
      host.clearLabel.set('Leeren');
      await sync();
      expect(btn.getAttribute('aria-label')).toBe('Leeren');
      btn.click();
      await sync();
      expect(host.query()).toBe('');
      expect(document.activeElement).toBe(input());
      expect(fx.nativeElement.querySelector('.tng-search__clear')).toBeNull();
    });

    it('a click outside closes the list, a click inside the box keeps it', async () => {
      const { fx, type, sync, input } = await render();
      await type('bell');
      input().click();
      await sync();
      expect(fx.nativeElement.querySelector('[role="listbox"]')).not.toBeNull();
      (fx.nativeElement.querySelector('#outside') as HTMLElement).click();
      await sync();
      expect(fx.nativeElement.querySelector('[role="listbox"]')).toBeNull();
    });

    it('clicking the field box focuses the input', async () => {
      const { fx, input } = await render();
      (fx.nativeElement.querySelector('.tng-search__field') as HTMLElement).click();
      expect(document.activeElement).toBe(input());
    });
  });

  describe('two-way query', () => {
    it('typing updates the bound query and an outside change updates the input', async () => {
      const { host, type, input, sync } = await render();
      await type('cal');
      expect(host.query()).toBe('cal');
      host.query.set('grid');
      await sync();
      expect(input().value).toBe('grid');
    });
  });

  describe('phone layout', () => {
    it('ships a rule that opens the focused search as a full width bar on small screens, and an icon-only resting state', async () => {
      await render();
      const css = Array.from(document.head.querySelectorAll('style'))
        .map((s) => s.textContent ?? '')
        .find((t) => t.includes('.tng-search:focus-within'));
      expect(css).toBeDefined();
      const phone = css!.slice(css!.indexOf('@media (max-width: 40rem)'));
      expect(phone).toContain('.tng-search:focus-within');
      expect(phone).toMatch(/\.tng-search:focus-within\s*\{[^}]*position:\s*fixed/);
      expect(phone).toMatch(/\.tng-search:focus-within\s*\{[^}]*left:\s*0\.5rem[^}]*right:\s*0\.5rem/);
      expect(phone).toMatch(/\.tng-search:not\(:focus-within\)\s*\{[^}]*width:\s*2\.25rem/);
    });
    // jsdom evaluates no media queries or :focus-within layout, so the computed bar width itself is not testable here.
  });

  describe('negative cases', () => {
    it('null or empty items, null query and missing fields do not throw', async () => {
      const { host, type, labels, sync } = await render();
      host.items.set(null as unknown as TngSearchItem[]);
      await sync();
      await type('bell');
      expect(labels()).toEqual([]);
      host.items.set([{} as TngSearchItem, { label: 'Ok' }]);
      await sync();
      await type('ok');
      expect(labels()).toEqual(['Ok']);
      host.query.set(null as unknown as string);
      await expect(sync()).resolves.toBeUndefined();
    });

    it('an empty query with minChars 0 lists the first items', async () => {
      const { host, type, rows, sync } = await render();
      host.minChars.set(0);
      await sync();
      await type('');
      expect(rows().length).toBe(ITEMS.length);
    });

    it('maxResults 0, negative or NaN does not throw', async () => {
      const { host, type, sync } = await render();
      for (const n of [0, -1, NaN, 1e9]) {
        host.max.set(n);
        await sync();
        await expect(type('bell')).resolves.toBeUndefined();
      }
    });

    it('regex characters in the query are matched literally', async () => {
      const { host, type, labels, sync } = await render();
      host.items.set([{ label: 'C++ (beta) [x]' }, { label: 'plain' }]);
      await sync();
      await type('c++ (');
      expect(labels()).toEqual(['C++ (beta) [x]']);
      await type('.*');
      expect(labels()).toEqual([]);
    });

    it('Enter after the results shrank under the highlight picks the first row instead of throwing', async () => {
      const { host, type, key, sync } = await render();
      await type('bell');
      await key('ArrowUp'); // highlight the last row
      host.filter.set(false);
      host.items.set([{ label: 'Only' }]);
      await sync();
      await expect(key('Enter')).resolves.toBeDefined();
      expect(host.picked.map((p) => p.label)).toEqual(['Only']);
    });

    it('rapid typing ends with the results for the last text', async () => {
      const { type, labels } = await render();
      for (const t of ['b', 'be', 'bel', 'bell', 'cal']) await type(t);
      expect(labels()).toEqual(['Calendar']);
    });

    it('works without a Router (optional) and destroys cleanly', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [Host] });
      const fx = TestBed.createComponent(Host);
      document.body.appendChild(fx.nativeElement);
      fx.detectChanges();
      await fx.whenStable();
      const input = fx.nativeElement.querySelector('input') as HTMLInputElement;
      input.dispatchEvent(new FocusEvent('focus'));
      input.value = 'calendar';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fx.detectChanges();
      (fx.nativeElement.querySelector('.tng-search__row') as HTMLElement).click();
      expect(fx.componentInstance.picked.length).toBe(1);
      expect(() => fx.destroy()).not.toThrow();
    });
  });
});
