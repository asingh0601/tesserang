import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngSavedView, TngSavedViews, TngSavedViewsStore } from './saved-views';

interface S {
  q: string;
  sort: { f: string; o: number }[];
}

@Component({
  imports: [TngSavedViews],
  template: `
    <tng-saved-views
      [state]="state()"
      [defaultState]="empty"
      [(views)]="views"
      [(activeId)]="activeId"
      [storageKey]="key"
      [store]="store"
      allowShared
      [maxNameLength]="12"
      (viewApplied)="applied.push($event)"
      (viewSaved)="saved.push($event)"
      (viewDeleted)="deleted.push($event)"
      (viewReset)="resets = resets + 1"
    />
  `,
})
class Host {
  empty: S = { q: '', sort: [] };
  state = signal<S>({ q: '', sort: [] });
  views = signal<TngSavedView[]>([]);
  activeId = signal<string | null>(null);
  key: string | null = null;
  store: TngSavedViewsStore | null = null;
  applied: TngSavedView[] = [];
  saved: TngSavedView[] = [];
  deleted: TngSavedView[] = [];
  resets = 0;
}

const seed = (): TngSavedView[] => [
  { id: 'a', name: 'Open tasks', state: { q: 'open', sort: [] }, isDefault: false },
  { id: 'b', name: 'Mine', state: { q: 'mine', sort: [] }, shared: true },
];

async function settle(f: ComponentFixture<unknown>) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

describe('TngSavedViews', () => {
  afterEach(() => {
    document.querySelectorAll('.tng-overlay-pane').forEach((e) => e.remove());
    localStorage.clear();
  });

  async function render(setup?: (h: Host) => void) {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    setup?.(f.componentInstance);
    await settle(f);
    const root = f.nativeElement as HTMLElement;
    const trigger = () => root.querySelector('.tng-saved-views__trigger') as HTMLButtonElement;
    const menu = () => document.querySelector('.tng-saved-views__panel') as HTMLElement | null;
    const item = (text: string) => Array.from(document.querySelectorAll<HTMLButtonElement>('.tng-saved-views__item')).find((b) => (b.textContent ?? '').includes(text));
    const open = async () => {
      trigger().click();
      await settle(f);
    };
    const click = async (text: string) => {
      const b = item(text);
      if (!b) throw new Error(`no menu item "${text}"`);
      b.click();
      await settle(f);
    };
    const type = async (value: string) => {
      const input = root.querySelector('.tng-saved-views__input') as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await settle(f);
    };
    const submit = async () => {
      (root.querySelector('.tng-saved-views__form') as HTMLFormElement).dispatchEvent(new Event('submit', { cancelable: true }));
      await settle(f);
      await new Promise((r) => setTimeout(r, 0));
      await settle(f);
    };
    return { f, root, host: f.componentInstance, trigger, menu, item, open, click, type, submit };
  }

  it('lists views with personal, shared and default flags and applies one', async () => {
    const t = await render((h) => {
      h.views.set([{ ...seed()[0], isDefault: true }, seed()[1]]);
    });
    await t.open();
    expect(t.menu()!.getAttribute('role')).toBe('menu');
    const views = document.querySelectorAll('[role="menuitemradio"]');
    expect(views.length).toBe(2);
    expect(views[0].textContent).toContain('Default');
    expect(views[0].textContent).toContain('Personal');
    expect(views[1].textContent).toContain('Shared');
    await t.click('Mine');
    expect(t.host.applied.map((v) => v.id)).toEqual(['a', 'b']); // the default view is applied on load first
    expect(t.host.activeId()).toBe('b');
    expect(t.trigger().textContent).toContain('Mine');
    expect(t.menu()).toBeNull();
  });

  it('shows a dot while the state differs from the applied view and hides it when equal', async () => {
    const t = await render((h) => {
      h.views.set(seed());
      h.state.set({ q: 'open', sort: [] });
    });
    await t.open();
    await t.click('Open tasks');
    expect(t.root.querySelector('.tng-saved-views__dot')).toBeNull();
    t.host.state.set({ q: 'changed', sort: [] });
    await settle(t.f);
    expect(t.root.querySelector('.tng-saved-views__dot')).not.toBeNull();
    t.host.state.set({ sort: [], q: 'open' }); // same content, other key order
    await settle(t.f);
    expect(t.root.querySelector('.tng-saved-views__dot')).toBeNull();
  });

  it('updates the applied view with the current state', async () => {
    const t = await render((h) => h.views.set(seed()));
    await t.open();
    await t.click('Open tasks');
    t.host.state.set({ q: 'new', sort: [{ f: 'name', o: 1 }] });
    await settle(t.f);
    await t.open();
    await t.click('Save changes');
    expect(t.host.views().find((v) => v.id === 'a')!.state).toEqual({ q: 'new', sort: [{ f: 'name', o: 1 }] });
    expect(t.host.saved.length).toBe(1);
    expect(t.root.querySelector('.tng-saved-views__dot')).toBeNull();
  });

  it('saves a new view from a named dialog and persists it in localStorage', async () => {
    const t = await render((h) => (h.key = 'tng-test-views'));
    t.host.state.set({ q: 'fresh', sort: [] });
    await settle(t.f);
    await t.open();
    await t.click('Save as new');
    await t.type('Fresh');
    await t.submit();
    expect(t.host.views().length).toBe(1);
    expect(t.host.views()[0].name).toBe('Fresh');
    expect(t.host.views()[0].state).toEqual({ q: 'fresh', sort: [] });
    expect(t.host.activeId()).toBe(t.host.views()[0].id);
    expect(t.host.saved.length).toBe(1);
    const stored = JSON.parse(localStorage.getItem('tng-test-views')!);
    expect(stored.length).toBe(1);
    expect(stored[0].name).toBe('Fresh');
  });

  it('loads views from localStorage and applies the default view once', async () => {
    localStorage.setItem('tng-test-views', JSON.stringify([{ ...seed()[0], isDefault: true }, seed()[1]]));
    const t = await render((h) => (h.key = 'tng-test-views'));
    await new Promise((r) => setTimeout(r, 0));
    await settle(t.f);
    expect(t.host.views().length).toBe(2);
    expect(t.host.applied.map((v) => v.id)).toEqual(['a']);
    expect(t.host.activeId()).toBe('a');
  });

  it('does not throw when localStorage fails', async () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const t = await render((h) => (h.key = 'tng-test-views'));
    expect(t.trigger()).not.toBeNull();
    spy.mockRestore();
  });

  it('works with an async store', async () => {
    let saved: TngSavedView[] = seed();
    const t = await render((h) => {
      h.store = { get: () => Promise.resolve(saved), set: (v) => new Promise<void>((r) => setTimeout(() => ((saved = v), r()), 0)) };
    });
    await new Promise((r) => setTimeout(r, 0));
    await settle(t.f);
    expect(t.host.views().length).toBe(2);
    await t.open();
    await t.click('Save as new');
    await t.type('Server view');
    await t.submit();
    await new Promise((r) => setTimeout(r, 5));
    expect(saved.map((v) => v.name)).toContain('Server view');
  });

  it('survives a store that rejects, and junk in storage', async () => {
    localStorage.setItem('tng-test-views', JSON.stringify([null, 5, { id: 1 }, { id: 'ok', name: 'Fine', state: {} }]));
    const a = await render((h) => (h.key = 'tng-test-views'));
    await new Promise((r) => setTimeout(r, 0));
    await settle(a.f);
    expect(a.host.views().map((v) => v.id)).toEqual(['ok']);
    localStorage.setItem('tng-test-views', '{not json');
    TestBed.resetTestingModule();
    const b = await render((h) => (h.key = 'tng-test-views'));
    expect(b.trigger()).not.toBeNull();
    TestBed.resetTestingModule();
    const c = await render((h) => {
      h.store = { get: () => Promise.reject(new Error('offline')), set: () => Promise.reject(new Error('offline')) };
    });
    await new Promise((r) => setTimeout(r, 0));
    await settle(c.f);
    await c.open();
    await c.click('Save as new');
    await c.type('Kept locally');
    await c.submit();
    expect(c.host.views().map((v) => v.name)).toEqual(['Kept locally']);
  });

  it('validates the name: empty, too long and duplicate', async () => {
    const t = await render((h) => h.views.set(seed()));
    await t.open();
    await t.click('Save as new');
    await t.submit();
    expect(t.root.querySelector('.tng-saved-views__error')!.textContent).toBe('Enter a name');
    expect(t.host.views().length).toBe(2);
    await t.type('a name longer than twelve');
    expect(t.root.querySelector('.tng-saved-views__error')!.textContent).toContain('at most 12');
    await t.type('open TASKS');
    expect(t.root.querySelector('.tng-saved-views__error')!.textContent).toContain('already exists');
    expect(t.root.querySelector('.tng-saved-views__input')!.getAttribute('aria-invalid')).toBe('true');
    await t.submit();
    expect(t.host.views().length).toBe(2);
    await t.type('Fine');
    await t.submit();
    expect(t.host.views().length).toBe(3);
  });

  it('renames, duplicates and sets the default on the applied view', async () => {
    const t = await render((h) => h.views.set(seed()));
    await t.open();
    await t.click('Open tasks');
    await t.open();
    await t.click('Rename');
    await t.type('Tasks');
    await t.submit();
    expect(t.host.views().find((v) => v.id === 'a')!.name).toBe('Tasks');
    await t.open();
    await t.click('Duplicate');
    expect((t.root.querySelector('.tng-saved-views__input') as HTMLInputElement).value).toBe('Tasks (copy)');
    await t.submit();
    expect(t.host.views().length).toBe(3);
    expect(t.host.views()[2].name).toBe('Tasks (copy)');
    await t.open();
    await t.click('Make default');
    expect(t.host.views().filter((v) => v.isDefault).map((v) => v.id)).toEqual([t.host.activeId()]);
  });

  it('asks before deleting and emits viewDeleted', async () => {
    const t = await render((h) => h.views.set(seed()));
    await t.open();
    await t.click('Mine');
    await t.open();
    await t.click('Delete');
    expect(t.root.querySelector('.tng-saved-views__title')!.textContent).toContain('Delete “Mine”?');
    expect(t.host.views().length).toBe(2);
    await t.submit();
    expect(t.host.views().map((v) => v.id)).toEqual(['a']);
    expect(t.host.deleted.map((v) => v.id)).toEqual(['b']);
    expect(t.host.activeId()).toBeNull();
  });

  it('resets to the default state', async () => {
    const t = await render((h) => h.views.set(seed()));
    await t.open();
    await t.click('Mine');
    await t.open();
    await t.click('Reset to default');
    expect(t.host.resets).toBe(1);
    expect(t.host.activeId()).toBeNull();
  });

  it('moves focus with the arrow keys and closes with Escape', async () => {
    const t = await render((h) => h.views.set(seed()));
    await t.open();
    const buttons = Array.from(document.querySelectorAll<HTMLElement>('.tng-saved-views__item'));
    expect(document.activeElement).toBe(buttons[0]);
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(buttons[1]);
    buttons[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);
    buttons[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle(t.f);
    expect(t.menu()).toBeNull();
    expect(document.activeElement).toBe(t.trigger());
  });
});
