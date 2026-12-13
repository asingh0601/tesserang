import { Component, signal } from '@angular/core';
import { TngButton, TngMenu, TngMenuItem } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngButton, TngMenu, DemoBlock],
  template: `
    <h1>Menu</h1>
    <p class="lead">
      A list of actions with icons, separators, disabled items and nested sub menus. Inline in the page, as a dropdown
      from a button, or as a context menu. Arrow keys, Home, End, typing a letter, Right and Left for sub menus.
    </p>

    <web-demo title="Dropdown" [code]="popupCode">
      <button tng-button variant="outline" aria-haspopup="menu" (click)="menu.toggle($event)">Actions</button>
      <tng-menu #menu [popup]="true" [items]="items" ariaLabel="Actions" (itemSelected)="last.set($event.label ?? '')" />
      <span class="out">Last: {{ last() || 'none' }}</span>
    </web-demo>

    <web-demo title="Context menu" [code]="contextCode">
      <div class="area" (contextmenu)="ctx.onContextMenu($event)">Right-click here</div>
      <tng-menu #ctx [popup]="true" [items]="items" />
    </web-demo>

    <web-demo title="Inline" [code]="inlineCode">
      <tng-menu [items]="items" ariaLabel="Inline actions" />
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Member</th><th>Description</th></tr></thead>
      <tbody>
        <tr><td>items</td><td>TngMenuItem[]: label, icon, disabled, separator, visible, danger, command, items (sub menu), url, target</td></tr>
        <tr><td>popup</td><td>Float next to a trigger instead of rendering inline.</td></tr>
        <tr><td>toggle(eventOrEl) / show(...) / hide()</td><td>Open at a button or close.</td></tr>
        <tr><td>showAt(x, y) / onContextMenu(event)</td><td>Open at viewport coordinates, for context menus.</td></tr>
        <tr><td>placement</td><td>'bottom-start' (default), 'bottom-end', 'top-start', 'top-end', 'left', 'right'</td></tr>
        <tr><td>itemSelected, shown, hidden</td><td>Outputs. An item's <code>command</code> also runs.</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .out { margin-left: 0.75rem; color: var(--tng-text-muted); }
    .area { padding: 2rem; border: 1px dashed var(--tng-border-strong); border-radius: var(--tng-radius); color: var(--tng-text-muted); text-align: center; width: 100%; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class MenuPage {
  protected readonly last = signal('');

  protected readonly items: TngMenuItem[] = [
    { label: 'New file', icon: 'file' },
    {
      label: 'Open recent',
      icon: 'folder',
      items: [{ label: 'report.md' }, { label: 'notes.txt' }, { separator: true }, { label: 'More', items: [{ label: 'archive.zip' }] }],
    },
    { label: 'Copy', icon: 'copy' },
    { label: 'Download (disabled)', icon: 'download', disabled: true },
    { separator: true },
    { label: 'Delete', icon: 'x', danger: true },
  ];

  protected readonly popupCode = `<button tng-button (click)="menu.toggle($event)">Actions</button>
<tng-menu #menu [popup]="true" [items]="items" (itemSelected)="onPick($event)" />

items: TngMenuItem[] = [
  { label: 'New file', icon: 'file', command: () => this.create() },
  { label: 'Open recent', items: [{ label: 'report.md' }, { label: 'notes.txt' }] },
  { label: 'Download', disabled: true },
  { separator: true },
  { label: 'Delete', icon: 'x', danger: true },
];`;
  protected readonly contextCode = `<div (contextmenu)="ctx.onContextMenu($event)">Right-click here</div>
<tng-menu #ctx [popup]="true" [items]="items" />`;
  protected readonly inlineCode = `<tng-menu [items]="items" ariaLabel="Inline actions" />`;
}
