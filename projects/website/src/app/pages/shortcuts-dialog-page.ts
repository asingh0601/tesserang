import { Component, DestroyRef, inject, signal } from '@angular/core';
import { TngButton, TngHotkeyService, TngShortcutEntry, TngShortcutsDialog } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './shortcuts-dialog-page.en.json';

registerEn('shortcuts-dialog', en);

@Component({
  imports: [TngShortcutsDialog, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'shortcuts-dialog.title' | t }}</h1>
    <p class="lead" [tHtml]="'shortcuts-dialog.lead'"></p>

    <web-demo [title]="'shortcuts-dialog.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <div class="row">
        <button tng-button (click)="open.set(true)">{{ 'shortcuts-dialog.demos.basic.show' | t }}</button>
        <span class="muted" [tHtml]="'shortcuts-dialog.demos.basic.orPress'"></span>
      </div>
      <tng-shortcuts-dialog [(open)]="open" [shortcuts]="entries" trigger="mod+/" header="Keyboard shortcuts of the mail demo" />
      <p class="muted" [tHtml]="open() ? 'shortcuts-dialog.demos.basic.isOpen' : 'shortcuts-dialog.demos.basic.isClosed'"></p>
    </web-demo>

    <web-demo [title]="'shortcuts-dialog.demos.registry.title' | t" [code]="registryCode" [ts]="registryTs">
      <p class="muted" [tHtml]="'shortcuts-dialog.demos.registry.text'"></p>
      <button tng-button variant="outline" (click)="registryOpen.set(true)">{{ 'shortcuts-dialog.demos.registry.show' | t }}</button>
      <tng-shortcuts-dialog [(open)]="registryOpen" [shortcuts]="[]" [fromRegistry]="true" trigger="" header="Registered on this page" />
    </web-demo>

    <web-demo [title]="'shortcuts-dialog.demos.platform.title' | t" [code]="platformCode">
      <div class="row">
        <button tng-button variant="outline" (click)="show('mac')">{{ 'shortcuts-dialog.demos.platform.mac' | t }}</button>
        <button tng-button variant="outline" (click)="show('windows')">{{ 'shortcuts-dialog.demos.platform.windows' | t }}</button>
      </div>
      <tng-shortcuts-dialog [(open)]="platformOpen" [shortcuts]="entries" [platform]="platform()" trigger="" [showTrigger]="false" [header]="'Shortcuts, ' + platform()" />
    </web-demo>

    <h2>{{ 'shortcuts-dialog.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'shortcuts-dialog.a11y.trigger'"></li>
      <li [tHtml]="'shortcuts-dialog.a11y.dialog'"></li>
      <li [tHtml]="'shortcuts-dialog.a11y.search'"></li>
      <li [tHtml]="'shortcuts-dialog.a11y.keys'"></li>
      <li>{{ 'shortcuts-dialog.a11y.texts' | t }}</li>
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
