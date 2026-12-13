import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngHotkeyService } from '../hotkey/hotkey';
import { TngShortcutEntry, TngShortcutRow, TngShortcutsDialog, tngShortcutCaps, tngShortcutGroups } from './shortcuts-dialog';

describe('tngShortcutCaps', () => {
  it('draws Ctrl on other platforms and Cmd symbols on Apple platforms', () => {
    expect(tngShortcutCaps('mod+k', false)).toEqual([['Ctrl', 'K']]);
    expect(tngShortcutCaps('mod+k', true)).toEqual([['⌘', 'K']]);
    expect(tngShortcutCaps('mod+shift+p', false)).toEqual([['Ctrl', 'Shift', 'P']]);
    expect(tngShortcutCaps('mod+shift+p', true)).toEqual([['⇧', '⌘', 'P']]);
  });

  it('splits a sequence into steps and names special keys', () => {
    expect(tngShortcutCaps('g then h', false)).toEqual([['G'], ['H']]);
    expect(tngShortcutCaps('esc', false)).toEqual([['Esc']]);
    expect(tngShortcutCaps('?', false)).toEqual([['?']]);
    expect(tngShortcutCaps('alt+arrowleft', false)).toEqual([['Alt', '←']]);
  });

  it('shows text that is not a key combo as typed', () => {
    expect(tngShortcutCaps('Click', false)).toEqual([['Click']]);
    expect(tngShortcutCaps('Shift + Click', false)).toEqual([['Shift', 'Click']]);
    expect(tngShortcutCaps('', false)).toEqual([]);
  });
});

describe('tngShortcutGroups', () => {
  const row = (description: string, group: string, caps = ''): TngShortcutRow => ({
    steps: [[caps]],
    description,
    group,
    haystack: `${description} ${group} ${caps}`.toLowerCase(),
  });
  const rows = [row('Open search', 'Navigation', 'Ctrl K'), row('Go home', 'Navigation', 'G H'), row('Save', 'Editing', 'Ctrl S')];

  it('groups in order of first appearance', () => {
    expect(tngShortcutGroups(rows, '').map((g) => [g.name, g.rows.length])).toEqual([
      ['Navigation', 2],
      ['Editing', 1],
    ]);
  });

  it('filters by every word, in description, group or keys, ignoring case', () => {
    expect(tngShortcutGroups(rows, 'SEARCH').flatMap((g) => g.rows.map((r) => r.description))).toEqual(['Open search']);
    expect(tngShortcutGroups(rows, 'editing').length).toBe(1);
    expect(tngShortcutGroups(rows, 'ctrl').flatMap((g) => g.rows).length).toBe(2);
    expect(tngShortcutGroups(rows, 'ctrl k').flatMap((g) => g.rows).length).toBe(1);
    expect(tngShortcutGroups(rows, '  navigation   home ').flatMap((g) => g.rows).length).toBe(1);
  });

  it('returns nothing when no row matches or the list is empty', () => {
    expect(tngShortcutGroups(rows, 'zzz')).toEqual([]);
    expect(tngShortcutGroups([], '')).toEqual([]);
  });
});

@Component({
  imports: [TngShortcutsDialog],
  template: `
    <input id="sd-field" />
    <button id="sd-opener" type="button">Opener</button>
    <tng-shortcuts-dialog [(open)]="open" [shortcuts]="list()" [fromRegistry]="fromRegistry" [trigger]="trigger" platform="windows" />
  `,
})
class Host {
  open = signal(false);
  fromRegistry = false;
  trigger = '?';
  list = signal<TngShortcutEntry[]>([
    { keys: 'mod+k', description: 'Open search', group: 'Navigation' },
    { keys: 'g then h', description: 'Go home', group: 'Navigation' },
    { keys: 'mod+s', description: 'Save', group: 'Editing' },
    { keys: 'Click', description: 'Select an item' },
  ]);
}

describe('TngShortcutsDialog', () => {
  afterEach(() => document.body.querySelectorAll('.tng-dialog__mask').forEach((n) => n.remove()));

  async function render(setup: (h: Host) => void = () => undefined) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    setup(f.componentInstance);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const press = async (f: any, key: string, target: EventTarget = document.body) => {
    const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    target.dispatchEvent(e);
    await settle(f);
    return e;
  };
  const descriptions = (f: any) => Array.from(document.querySelectorAll('.tng-shortcuts__desc') as NodeListOf<HTMLElement>).map((e) => e.textContent);

  it('is closed at first and opens when ? is pressed', async () => {
    const f = await render();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    const e = await press(f, '?');
    expect(e.defaultPrevented).toBe(true);
    expect(f.componentInstance.open()).toBe(true);
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    f.nativeElement.remove();
  });

  it('does not open while typing in a field, nor for other keys, nor with a changed trigger', async () => {
    const f = await render();
    await press(f, '?', document.getElementById('sd-field')!);
    expect(f.componentInstance.open()).toBe(false);
    await press(f, 'x');
    expect(f.componentInstance.open()).toBe(false);
    f.nativeElement.remove();

    const g = await render((h) => (h.trigger = 'mod+/'));
    await press(g, '?');
    expect(g.componentInstance.open()).toBe(false);
    g.nativeElement.remove();
  });

  it('an empty trigger turns the key off', async () => {
    const f = await render((h) => (h.trigger = ''));
    await press(f, '?');
    expect(f.componentInstance.open()).toBe(false);
    f.nativeElement.remove();
  });

  it('lists the shortcuts grouped, with key caps and the trigger key itself', async () => {
    const f = await render((h) => h.open.set(true));
    await settle(f);
    const headings = Array.from(document.querySelectorAll('.tng-shortcuts__heading') as NodeListOf<HTMLElement>).map((e) => e.textContent);
    expect(headings).toEqual(['Navigation', 'Editing', 'General', 'Help']);
    expect(descriptions(f)).toContain('Show keyboard shortcuts');
    const first = document.querySelector('.tng-shortcuts__row') as HTMLElement;
    expect(Array.from(first.querySelectorAll('kbd')).map((k) => k.textContent)).toEqual(['Ctrl', 'K']);
    const seq = document.querySelectorAll('.tng-shortcuts__row')[1] as HTMLElement;
    expect(seq.querySelector('.tng-shortcuts__then')?.textContent).toBe('then');
    f.nativeElement.remove();
  });

  it('filters while typing in the search box and says how many are left', async () => {
    const f = await render((h) => h.open.set(true));
    await settle(f);
    const input = document.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = 'save';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(f);
    expect(descriptions(f)).toEqual(['Save']);
    expect(document.querySelector('[role="status"]')!.textContent).toBe('1 shortcuts shown');
    input.value = 'nothing like this';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(f);
    expect(document.querySelector('.tng-shortcuts__empty')?.textContent).toContain('No shortcuts match');
    f.nativeElement.remove();
  });

  it('typing ? in the search box does not reopen or close anything', async () => {
    const f = await render((h) => h.open.set(true));
    await settle(f);
    const input = document.querySelector('input[type="search"]') as HTMLInputElement;
    const e = await press(f, '?', input);
    expect(e.defaultPrevented).toBe(false);
    expect(f.componentInstance.open()).toBe(true);
    f.nativeElement.remove();
  });

  it('closes on Escape and the next visit starts with an empty search', async () => {
    const f = await render((h) => h.open.set(true));
    await settle(f);
    const input = document.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = 'save';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(f);
    await press(f, 'Escape');
    expect(f.componentInstance.open()).toBe(false);
    await press(f, '?');
    await settle(f);
    expect((document.querySelector('input[type="search"]') as HTMLInputElement).value).toBe('');
    expect(descriptions(f).length).toBeGreaterThan(1);
    f.nativeElement.remove();
  });

  it('adds shortcuts registered with the hotkey service when fromRegistry is set', async () => {
    const f = await render((h) => ((h.fromRegistry = true), h.open.set(true)));
    const off = TestBed.inject(TngHotkeyService).register('mod+shift+e', () => undefined, { description: 'Export data', group: 'Data' });
    await settle(f);
    expect(descriptions(f)).toContain('Export data');
    const row = Array.from(document.querySelectorAll('.tng-shortcuts__row') as NodeListOf<HTMLElement>).find((r) => r.textContent!.includes('Export data'))!;
    expect(Array.from(row.querySelectorAll('kbd')).map((k) => k.textContent)).toEqual(['Ctrl', 'Shift', 'E']);
    off();
    await settle(f);
    expect(descriptions(f)).not.toContain('Export data');
    f.nativeElement.remove();
  });

  it('does not list duplicates or registry shortcuts without a description', async () => {
    const f = await render((h) => ((h.fromRegistry = true), h.open.set(true)));
    const hk = TestBed.inject(TngHotkeyService);
    const a = hk.register('mod+k', () => undefined, { description: 'Open search', group: 'Navigation' });
    const b = hk.register('mod+j', () => undefined);
    await settle(f);
    expect(descriptions(f).filter((d) => d === 'Open search').length).toBe(1);
    a();
    b();
    f.nativeElement.remove();
  });

  it('shows a message when there is nothing to list', async () => {
    const f = await render((h) => {
      h.list.set([]);
      h.trigger = '';
      h.open.set(true);
    });
    await settle(f);
    expect(document.querySelector('.tng-shortcuts__empty')?.textContent).toContain('No keyboard shortcuts');
    f.nativeElement.remove();
  });
});
