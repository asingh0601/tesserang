import { Component, signal } from '@angular/core';
import { TngButton, TngCommand, TngCommandPalette } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

const COMMANDS: TngCommand[] = [
  { id: 'new-file', label: 'New file', icon: 'file', shortcut: 'mod+n', group: 'File', keywords: ['create', 'add'] },
  { id: 'open-folder', label: 'Open folder', icon: 'folder', shortcut: 'mod+o', group: 'File', keywords: ['directory', 'project'] },
  { id: 'save-all', label: 'Save all', icon: 'download', shortcut: 'mod+shift+s', group: 'File', disabled: true },
  { id: 'toggle-theme', label: 'Toggle dark theme', icon: 'moon', shortcut: 'mod+shift+d', group: 'View', keywords: ['appearance', 'light', 'mode'] },
  { id: 'text-size', label: 'Increase text size', icon: 'text-size', shortcut: 'mod+plus', group: 'View', keywords: ['zoom', 'font'] },
  { id: 'columns', label: 'Show columns', icon: 'columns', group: 'View' },
  { id: 'go-home', label: 'Go to home', icon: 'home', group: 'Navigate', keywords: ['dashboard'] },
  { id: 'go-settings', label: 'Go to settings', icon: 'sliders', shortcut: 'mod+,', group: 'Navigate', keywords: ['preferences', 'options'] },
  { id: 'profile', label: 'Open profile', icon: 'user', group: 'Navigate', keywords: ['account'] },
  { id: 'shortcuts', label: 'Keyboard shortcuts', icon: 'zap' },
];

@Component({
  imports: [TngButton, TngCommandPalette, DemoBlock],
  template: `
    <h1>Command palette</h1>
    <p class="lead">
      A modal list of commands. The default shortcut is <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> on Apple devices); this
      site already uses that key for its own search, so the demos below use <kbd>Ctrl</kbd>+<kbd>J</kbd> and <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>. Type to filter,
      use the arrow keys to move and Enter to run.
    </p>

    <web-demo title="Grouped commands with shortcut hints" [code]="basicCode" [ts]="basicTs">
      <button tng-button (click)="open.set(true)">Open command palette</button>
      <span class="result">{{ last() }}</span>
      <tng-command-palette [(open)]="open" [commands]="commands" shortcut="mod+j" (run)="last.set('Ran: ' + $event.label)" />
    </web-demo>

    <web-demo title="Recent commands and another shortcut" [code]="recentCode" [ts]="recentTs">
      <button tng-button variant="outline" (click)="openRecent.set(true)">Open (Ctrl+Shift+P)</button>
      <span class="result">Recent: {{ recent().join(', ') || 'none yet' }}</span>
      <tng-command-palette
        [(open)]="openRecent"
        [(recent)]="recent"
        [maxRecent]="3"
        shortcut="mod+shift+p"
        [commands]="commands"
        placeholder="Search commands…"
        recentLabel="Recently used"
      />
    </web-demo>

    <web-demo title="No global shortcut (button only), empty state" [code]="plainCode" [ts]="plainTs">
      <button tng-button variant="outline" (click)="openPlain.set(true)">Open with no shortcut</button>
      <tng-command-palette [(open)]="openPlain" [commands]="few" shortcut="" emptyText="Nothing here. Try another word." />
    </web-demo>

    <h2>How matching works</h2>
    <ul>
      <li>Results are ranked: the start of the label first, then the start of a word, then anywhere in the label, then keywords, then the group, then letters in order (so <code>tdt</code> finds "Toggle dark theme").</li>
      <li>Every word you type has to match. Matched letters are underlined in the label. Groups are ordered by their best match.</li>
      <li>Disabled commands stay visible, dimmed. The keyboard skips them and Enter cannot run them.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The search box is a <code>combobox</code> that controls a <code>listbox</code>; the highlighted row is announced through <code>aria-activedescendant</code>, and the number of results is announced in a polite live region.</li>
      <li><kbd>↑</kbd> <kbd>↓</kbd> move (wrapping), <kbd>Home</kbd> and <kbd>End</kbd> jump to the first and last, <kbd>Enter</kbd> runs, <kbd>Esc</kbd> closes. Typing always goes to the search box. Tab stays inside the palette.</li>
      <li>The page behind cannot scroll while it is open, and focus returns to whatever had it before.</li>
      <li>All visible text (<code>placeholder</code>, <code>emptyText</code>, <code>recentLabel</code>, <code>resultsText</code>, <code>label</code>) is an input so you can translate it.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .result { margin-left: 0.75rem; color: var(--tng-text-muted); }
    kbd { padding: 0.05rem 0.35rem; border: 1px solid var(--tng-border-strong); border-bottom-width: 2px; border-radius: 5px; background: var(--tng-surface-raised); font: inherit; font-size: 0.8em; }
  `,
})
export class CommandPalettePage {
  protected readonly commands = COMMANDS;
  protected readonly few = COMMANDS.slice(0, 3);
  protected readonly open = signal(false);
  protected readonly openRecent = signal(false);
  protected readonly openPlain = signal(false);
  protected readonly last = signal('');
  protected readonly recent = signal<string[]>([]);

  protected readonly basicCode = `<button tng-button (click)="open.set(true)">Open command palette</button>
<tng-command-palette [(open)]="open" [commands]="commands" shortcut="mod+j" (run)="onRun($event)" />`;
  protected readonly basicTs = `commands: TngCommand[] = [
  { id: 'new-file', label: 'New file', icon: 'file', shortcut: 'mod+n', group: 'File', keywords: ['create'] },
  { id: 'save-all', label: 'Save all', group: 'File', disabled: true },
  { id: 'toggle-theme', label: 'Toggle dark theme', icon: 'moon', group: 'View', keywords: ['appearance'] },
];
open = signal(false);
onRun(command: TngCommand) { /* run command.id */ }`;
  protected readonly recentCode = `<tng-command-palette
  [(open)]="open" [(recent)]="recent" [maxRecent]="3"
  shortcut="mod+shift+p" [commands]="commands" recentLabel="Recently used" />`;
  protected readonly recentTs = `recent = signal<string[]>(JSON.parse(localStorage.getItem('recent') ?? '[]'));
// save: effect(() => localStorage.setItem('recent', JSON.stringify(this.recent())));`;
  protected readonly plainCode = `<tng-command-palette [(open)]="open" [commands]="commands" shortcut="" emptyText="Nothing here." />`;
  protected readonly plainTs = `// shortcut="" removes the global key listener; open it from a button or your own handler.
open = signal(false);`;
}
