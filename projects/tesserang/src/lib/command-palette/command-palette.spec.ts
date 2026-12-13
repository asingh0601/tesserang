import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCommand, TngCommandPalette } from './command-palette';
import { tngMatchCommand, tngSplitLabel } from './command-match';

const COMMANDS: TngCommand[] = [
  { id: 'new', label: 'New file', group: 'File', shortcut: 'mod+n', icon: 'file' },
  { id: 'open', label: 'Open folder', group: 'File', keywords: ['directory'] },
  { id: 'save', label: 'Save all', group: 'File', disabled: true },
  { id: 'theme', label: 'Toggle dark theme', group: 'View', keywords: ['appearance'] },
  { id: 'reload', label: 'Reload window' },
];

@Component({
  imports: [TngCommandPalette],
  template: `
    <button id="opener" (click)="open.set(true)">open</button>
    <tng-command-palette [(open)]="open" [commands]="commands" [shortcut]="shortcut()" [maxRecent]="2" (run)="ran.push($event.id)" />
  `,
})
class Host {
  open = signal(false);
  shortcut = signal('mod+k');
  commands = COMMANDS;
  ran: string[] = [];
}

describe('command matching', () => {
  it('ranks label start above word start above anywhere above fuzzy', () => {
    const t = (label: string) => tngMatchCommand('fo', { label })!.score;
    expect(t('Folder')).toBeGreaterThan(t('Open folder'));
    expect(t('Open folder')).toBeGreaterThan(t('Reform'));
    expect(t('Reform')).toBeGreaterThan(t('Find other'));
  });

  it('needs every word, uses keywords and rejects non matches', () => {
    expect(tngMatchCommand('open dir', { label: 'Open folder', keywords: ['directory'] })).not.toBeNull();
    expect(tngMatchCommand('zzz', { label: 'Open folder' })).toBeNull();
    expect(tngMatchCommand('', { label: 'x' })!.score).toBe(0);
  });

  it('returns the letters to highlight', () => {
    const m = tngMatchCommand('tdt', { label: 'Toggle dark theme' })!;
    expect(m.indices.length).toBe(3);
    expect(tngSplitLabel('Open folder', [5, 6]).map((p) => p.text + (p.hit ? '*' : ''))).toEqual(['Open ', 'fo*', 'lder']);
  });
});

describe('TngCommandPalette', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const press = (target: EventTarget, key: string, init: KeyboardEventInit = {}) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
  const input = () => document.querySelector('.tng-cmdk__input') as HTMLInputElement;
  const labels = () => Array.from(document.querySelectorAll('.tng-cmdk__option .tng-cmdk__label')).map((e) => e.textContent!.trim());
  async function type(f: { detectChanges(): void; whenStable(): Promise<unknown> }, text: string) {
    input().value = text;
    input().dispatchEvent(new Event('input', { bubbles: true }));
    f.detectChanges();
    await f.whenStable();
  }

  afterEach(() => {
    document.querySelectorAll('.tng-cmdk__mask').forEach((e) => e.remove());
    document.body.style.overflow = '';
  });

  it('opens with the global shortcut, focuses the search and lists grouped commands', async () => {
    const f = await render();
    press(document, 'k', { ctrlKey: true });
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.open()).toBe(true);
    expect(document.activeElement).toBe(input());
    expect(input().getAttribute('role')).toBe('combobox');
    expect(labels().length).toBe(5);
    expect(Array.from(document.querySelectorAll('.tng-cmdk__group')).map((e) => e.textContent!.trim())).toEqual(['File', 'View']);
    expect(document.querySelectorAll('[role=group]').length).toBe(3);
    expect(document.querySelector('.tng-cmdk__keys')?.textContent).toMatch(/N/);
  });

  it('does not listen when the shortcut is empty', async () => {
    const f = await render();
    f.componentInstance.shortcut.set('');
    f.detectChanges();
    await f.whenStable();
    press(document, 'k', { ctrlKey: true });
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(false);
  });

  it('filters, highlights and shows the empty state', async () => {
    const f = await render();
    f.componentInstance.open.set(true);
    f.detectChanges();
    await f.whenStable();
    await type(f, 'fold');
    expect(labels()).toEqual(['Open folder']);
    expect(document.querySelector('.tng-cmdk__option mark')?.textContent).toBe('fold');
    await type(f, 'appear');
    expect(labels()).toEqual(['Toggle dark theme']);
    await type(f, 'qqq');
    expect(labels().length).toBe(0);
    expect(document.querySelector('.tng-cmdk__empty')?.textContent).toContain('No matching commands');
  });

  it('moves with arrows, skips disabled, wraps, supports Home and End and updates aria-activedescendant', async () => {
    const f = await render();
    f.componentInstance.open.set(true);
    f.detectChanges();
    await f.whenStable();
    const active = () => document.querySelector('.tng-cmdk__option.is-active')?.textContent?.trim();
    const step = async (key: string) => {
      press(input(), key);
      f.detectChanges();
      await f.whenStable();
    };
    expect(active()).toContain('New file');
    await step('ArrowDown');
    expect(active()).toContain('Open folder');
    await step('ArrowDown'); // skips the disabled "Save all"
    expect(active()).toContain('Toggle dark theme');
    expect(input().getAttribute('aria-activedescendant')).toBe(document.querySelector('.is-active')!.id);
    await step('End');
    expect(active()).toContain('Reload window');
    await step('ArrowDown');
    expect(active()).toContain('New file');
    await step('ArrowUp');
    expect(active()).toContain('Reload window');
    await step('Home');
    expect(active()).toContain('New file');
  });

  it('Enter runs the active command, closes, records recents and returns focus to the opener', async () => {
    const f = await render();
    const opener = document.getElementById('opener') as HTMLElement;
    opener.focus();
    opener.click();
    f.detectChanges();
    await f.whenStable();
    await type(f, 'reload');
    press(input(), 'Enter');
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.ran).toEqual(['reload']);
    expect(f.componentInstance.open()).toBe(false);
    expect(document.querySelector('.tng-cmdk__mask')).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(document.body.style.overflow).not.toBe('hidden');

    opener.click();
    f.detectChanges();
    await f.whenStable();
    expect(document.querySelector('.tng-cmdk__group')?.textContent).toContain('Recent');
    expect(labels()[0]).toBe('Reload window');
  });

  it('does not run a disabled command, and Escape closes', async () => {
    const f = await render();
    f.componentInstance.open.set(true);
    f.detectChanges();
    await f.whenStable();
    (Array.from(document.querySelectorAll('.tng-cmdk__option')).find((e) => e.textContent!.includes('Save all')) as HTMLElement).click();
    f.detectChanges();
    expect(f.componentInstance.ran).toEqual([]);
    expect(f.componentInstance.open()).toBe(true);
    press(document, 'Escape');
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.open()).toBe(false);
  });
});
