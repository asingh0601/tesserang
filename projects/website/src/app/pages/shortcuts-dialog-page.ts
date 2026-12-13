import { Component, DestroyRef, inject, signal } from '@angular/core';
import { TngButton, TngHotkeyService, TngShortcutEntry, TngShortcutsDialog } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngShortcutsDialog, TngButton, DemoBlock],
  template: `
    <h1>Shortcuts dialog</h1>
    <p class="lead">
      A cheat sheet of keyboard shortcuts in a dialog. It opens on a key, never while you type in a field, lists shortcuts in groups, can be
      searched, and draws key caps for the platform you are on. This site has one too: press <kbd>?</kbd> anywhere on this page.
    </p>

    <web-demo title="Your own list, opened with a key or a button" [code]="basicCode" [ts]="basicTs">
      <div class="row">
        <button tng-button (click)="open.set(true)">Show shortcuts</button>
        <span class="muted">or press <kbd>Ctrl</kbd> + <kbd>/</kbd> (<kbd>Cmd</kbd> + <kbd>/</kbd> on a Mac)</span>
      </div>
      <tng-shortcuts-dialog [(open)]="open" [shortcuts]="entries" trigger="mod+/" header="Keyboard shortcuts of the mail demo" />
      <p class="muted">The dialog is {{ open() ? 'open' : 'closed' }} (the <code>open</code> model is two-way bound).</p>
    </web-demo>

    <web-demo title="Read the shortcuts registered with tngHotkey" [code]="registryCode" [ts]="registryTs">
      <p class="muted">
        This page registered three shortcuts with <code>TngHotkeyService</code>. With <code>fromRegistry</code> the dialog lists every registered
        shortcut that has a description, here together with the entries above.
      </p>
      <button tng-button variant="outline" (click)="registryOpen.set(true)">Show registered shortcuts</button>
      <tng-shortcuts-dialog [(open)]="registryOpen" [shortcuts]="[]" [fromRegistry]="true" trigger="" header="Registered on this page" />
    </web-demo>

    <web-demo title="Show the keys of another platform" [code]="platformCode">
      <div class="row">
        <button tng-button variant="outline" (click)="show('mac')">Show for macOS</button>
        <button tng-button variant="outline" (click)="show('windows')">Show for Windows and Linux</button>
      </div>
      <tng-shortcuts-dialog [(open)]="platformOpen" [shortcuts]="entries" [platform]="platform()" trigger="" [showTrigger]="false" [header]="'Shortcuts, ' + platform()" />
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The trigger key (<kbd>?</kbd> by default) is ignored while an input, textarea, select or editable element has focus, while an IME is composing, and when another handler already used the key. Set <code>trigger</code> to <code>mod+/</code> or any combo, or to an empty string to open it by button only.</li>
      <li>The dialog is a modal <code>role="dialog"</code> with a name: focus moves to the search box, <kbd>Tab</kbd> stays inside, <kbd>Escape</kbd> or the close button closes it and focus returns to where it was.</li>
      <li>The search matches every word you type against the description, the group and the keys (try <em>ctrl save</em>). A polite status line says how many shortcuts are shown.</li>
      <li>Keys are real <code>kbd</code> elements. <code>mod</code> is drawn as Cmd on Apple platforms and Ctrl elsewhere, and a sequence such as <code>g then h</code> shows its steps with the word between them. Text that is not a key (<code>Click</code>) is shown as written.</li>
      <li>Every text (title, search label, empty text, group names, the word "then") is an input, so the dialog can be translated.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
    kbd { padding: 0 0.35rem; border: 1px solid var(--tng-border-strong); border-radius: 4px; font-family: ui-monospace, Consolas, monospace; font-size: 0.85em; }
  `,
})
export class ShortcutsDialogPage {
  protected readonly open = signal(false);
  protected readonly registryOpen = signal(false);
  protected readonly platformOpen = signal(false);
  protected readonly platform = signal<'mac' | 'windows'>('mac');

  protected readonly entries: TngShortcutEntry[] = [
    { keys: 'c', description: 'Compose a message', group: 'Mail' },
    { keys: 'mod+enter', description: 'Send the message', group: 'Mail' },
    { keys: 'g then i', description: 'Go to the inbox', group: 'Go to' },
    { keys: 'g then s', description: 'Go to sent mail', group: 'Go to' },
    { keys: 'mod+shift+f', description: 'Search all mail', group: 'Go to' },
    { keys: 'Shift + Click', description: 'Select a range of messages', group: 'Selection' },
    { keys: 'escape', description: 'Close the open message', group: 'Selection' },
  ];

  constructor() {
    const hotkeys = inject(TngHotkeyService);
    const offs = [
      hotkeys.register('mod+shift+e', () => undefined, { description: 'Export the table', group: 'Data' }),
      hotkeys.register('mod+shift+r', () => undefined, { description: 'Refresh the data', group: 'Data' }),
      hotkeys.register('alt+t', () => undefined, { description: 'Toggle the theme', group: 'View' }),
    ];
    inject(DestroyRef).onDestroy(() => offs.forEach((off) => off()));
  }

  protected show(p: 'mac' | 'windows'): void {
    this.platform.set(p);
    this.platformOpen.set(true);
  }

  protected readonly basicCode = `<button tng-button (click)="open.set(true)">Show shortcuts</button>

<tng-shortcuts-dialog [(open)]="open" [shortcuts]="entries" trigger="mod+/" />`;
  protected readonly basicTs = `import { TngShortcutEntry, TngShortcutsDialog } from 'tesserang';

open = signal(false);
entries: TngShortcutEntry[] = [
  { keys: 'c', description: 'Compose a message', group: 'Mail' },
  { keys: 'mod+enter', description: 'Send the message', group: 'Mail' },   // mod = Cmd on a Mac, Ctrl elsewhere
  { keys: 'g then i', description: 'Go to the inbox', group: 'Go to' },    // a sequence
  { keys: 'Shift + Click', description: 'Select a range', group: 'Selection' }, // not a key: shown as written
];`;

  protected readonly registryCode = `<tng-shortcuts-dialog [(open)]="sheet" [fromRegistry]="true" />`;
  protected readonly registryTs = `import { TngHotkeyService } from 'tesserang';

// anything registered with a description is listed
hotkeys.register('mod+shift+e', () => this.export(), { description: 'Export the table', group: 'Data' });
// or on an element: <button tngHotkey="alt+t" description="Toggle the theme" group="View" (triggered)="toggle()">`;

  protected readonly platformCode = `<tng-shortcuts-dialog [(open)]="open" [shortcuts]="entries" platform="mac" />
<!-- platform: 'auto' (default, follows the device), 'mac' or 'windows' -->`;
}
