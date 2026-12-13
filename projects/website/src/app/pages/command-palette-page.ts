import { Component, signal } from '@angular/core';
import { TngButton, TngCommand, TngCommandPalette } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './command-palette-page.en.json';

registerEn('command-palette', en);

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
  imports: [TngButton, TngCommandPalette, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'command-palette.title' | t }}</h1>
    <p class="lead" [tHtml]="'command-palette.lead'"></p>

    <web-demo [title]="'command-palette.demos.grouped.title' | t" [code]="basicCode" [ts]="basicTs">
      <button tng-button (click)="open.set(true)">{{ 'command-palette.demos.grouped.open' | t }}</button>
      <span class="result">@if (last()) { {{ 'command-palette.demos.grouped.ran' | t: { label: last() } }} }</span>
      <tng-command-palette [(open)]="open" [commands]="commands" shortcut="mod+j" (run)="last.set($event.label)" />
    </web-demo>

    <web-demo [title]="'command-palette.demos.recent.title' | t" [code]="recentCode" [ts]="recentTs">
      <button tng-button variant="outline" (click)="openRecent.set(true)">{{ 'command-palette.demos.recent.open' | t }}</button>
      <span class="result">{{ 'command-palette.demos.recent.recent' | t: { list: recent().join(', ') || ('command-palette.demos.recent.none' | t) } }}</span>
      <tng-command-palette
        [(open)]="openRecent"
        [(recent)]="recent"
        [maxRecent]="3"
        shortcut="mod+shift+p"
        [commands]="commands"
        [placeholder]="'command-palette.demos.recent.placeholder' | t"
        [recentLabel]="'command-palette.demos.recent.recentLabel' | t"
      />
    </web-demo>

    <web-demo [title]="'command-palette.demos.plain.title' | t" [code]="plainCode" [ts]="plainTs">
      <button tng-button variant="outline" (click)="openPlain.set(true)">{{ 'command-palette.demos.plain.open' | t }}</button>
      <tng-command-palette [(open)]="openPlain" [commands]="few" shortcut="" [emptyText]="'command-palette.demos.plain.emptyText' | t" />
    </web-demo>

    <h2>{{ 'command-palette.matching.title' | t }}</h2>
    <ul>
      <li [tHtml]="'command-palette.matching.ranking'"></li>
      <li>{{ 'command-palette.matching.words' | t }}</li>
      <li>{{ 'command-palette.matching.disabled' | t }}</li>
    </ul>

    <h2>{{ 'command-palette.a11y.title' | t }}</h2>
    <ul>
      <li [tHtml]="'command-palette.a11y.combobox'"></li>
      <li [tHtml]="'command-palette.a11y.keys'"></li>
      <li>{{ 'command-palette.a11y.scroll' | t }}</li>
      <li [tHtml]="'command-palette.a11y.texts'"></li>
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
