import { Component, signal } from '@angular/core';
import {
  TngButton,
  TngContextMenu,
  TngMegaMenu,
  TngMegaMenuItem,
  TngMenuItem,
  TngMenubar,
  TngPanelMenu,
  TngTieredMenu,
} from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngButton, TngMenubar, TngTieredMenu, TngContextMenu, TngMegaMenu, TngPanelMenu, DemoBlock],
  template: `
    <h1>Menubar, tiered, context, mega and panel menus</h1>
    <p class="lead">
      Five ways to present the same <code>TngMenuItem</code> model (label, icon, disabled, separator, command, items).
      All are keyboard operable: arrows move, Right and Left open and close levels, Escape closes, Home and End jump.
    </p>

    <h2>Menubar</h2>
    <web-demo title="Menubar" [code]="menubarCode">
      <div class="full">
        <tng-menubar [items]="items" ariaLabel="Main" (itemSelected)="last.set($event.label ?? '')">
          <strong tngMenubarStart>Acme</strong>
          <span tngMenubarEnd class="muted">Last: {{ last() || 'none' }}</span>
        </tng-menubar>
      </div>
    </web-demo>

    <h2>Tiered menu</h2>
    <web-demo title="Tiered menu" [code]="tieredCode">
      <button tng-button variant="outline" (click)="tm.toggle($event)">Open tiered menu</button>
      <tng-tiered-menu #tm [popup]="true" [items]="items" />
    </web-demo>

    <h2>Context menu</h2>
    <web-demo title="Context menu" [code]="contextCode">
      <div class="area">
        Right-click (or long-press) here
        <tng-context-menu [items]="items" ariaLabel="Context" />
      </div>
    </web-demo>

    <h2>Mega menu</h2>
    <web-demo title="Mega menu" [code]="megaCode">
      <div class="full"><tng-mega-menu [items]="mega" ariaLabel="Products" /></div>
    </web-demo>
    <web-demo title="Mega menu, vertical" [code]="megaVCode">
      <div class="vwrap"><tng-mega-menu orientation="vertical" [items]="mega" /></div>
    </web-demo>

    <h2>Panel menu</h2>
    <web-demo title="Panel menu" [code]="panelCode">
      <div class="narrow">
        <tng-panel-menu [items]="items" [(expanded)]="open" ariaLabel="Navigation" />
      </div>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Component</th><th>Inputs, outputs and methods</th></tr></thead>
      <tbody>
        <tr><td>tng-menubar</td><td>items (TngMenuItem[]), ariaLabel, toggleLabel; itemSelected. Slots <code>tngMenubarStart</code> / <code>tngMenubarEnd</code>. Collapses behind a button under 40rem.</td></tr>
        <tr><td>tng-tiered-menu</td><td>items, popup, placement, ariaLabel; itemSelected, shown, hidden; toggle(e) / show(e) / showAt(x, y) / hide()</td></tr>
        <tr><td>tng-context-menu</td><td>items, target (element, ElementRef or 'document'; default the parent), longPress (ms, 0 = off), disabled, ariaLabel; itemSelected, shown, hidden; show(mouseEvent) / showAt / hide</td></tr>
        <tr><td>tng-mega-menu</td><td>items (TngMegaMenuItem[]: label, icon, url, command, columns of {{ '{' }}label, items{{ '}' }}), orientation 'horizontal' | 'vertical', ariaLabel; itemSelected</td></tr>
        <tr><td>tng-panel-menu</td><td>items (nested), expanded (two-way, the open items), multiple (default true), ariaLabel; itemSelected; toggle(item, open?)</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); }
    .full { width: 100%; min-height: 13rem; }
    .vwrap { min-height: 13rem; }
    .narrow { width: min(100%, 20rem); }
    .area { padding: 2rem; border: 1px dashed var(--tng-border-strong); border-radius: var(--tng-radius); color: var(--tng-text-muted); text-align: center; width: 100%; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; vertical-align: top; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class MenusPage {
  protected readonly last = signal('');
  protected readonly open = signal<TngMenuItem[]>([]);

  protected readonly items: TngMenuItem[] = [
    { label: 'File', icon: 'file', items: [{ label: 'New', icon: 'file' }, { label: 'Open recent', items: [{ label: 'report.md' }, { label: 'notes.txt' }] }, { separator: true }, { label: 'Export (disabled)', disabled: true }] },
    { label: 'Edit', icon: 'copy', items: [{ label: 'Copy' }, { label: 'Paste' }, { label: 'Delete', icon: 'x', danger: true }] },
    { label: 'Help', icon: 'user' },
  ];

  protected readonly mega: TngMegaMenuItem[] = [
    {
      label: 'Products',
      icon: 'layers',
      columns: [
        { label: 'Build', items: [{ label: 'Components', icon: 'grid' }, { label: 'Charts', icon: 'chart' }, { label: 'Theming', icon: 'palette' }] },
        { label: 'Ship', items: [{ label: 'Docs', icon: 'file' }, { label: 'Downloads', icon: 'download' }] },
        { label: 'Support', items: [{ label: 'Contact', icon: 'user' }, { label: 'Status (disabled)', disabled: true }] },
      ],
    },
    { label: 'Pricing', columns: [{ items: [{ label: 'Free' }, { label: 'Team' }, { label: 'Enterprise' }] }] },
    { label: 'About', url: '#about' },
  ];

  protected readonly menubarCode = `<tng-menubar [items]="items" ariaLabel="Main" (itemSelected)="onPick($event)">
  <strong tngMenubarStart>Acme</strong>
  <input tngMenubarEnd placeholder="Search" />
</tng-menubar>

items: TngMenuItem[] = [
  { label: 'File', items: [{ label: 'New' }, { label: 'Open recent', items: [{ label: 'report.md' }] }] },
  { label: 'Edit', items: [{ label: 'Copy' }, { label: 'Delete', danger: true }] },
  { label: 'Help' },
];`;
  protected readonly tieredCode = `<button tng-button (click)="tm.toggle($event)">Open</button>
<tng-tiered-menu #tm [popup]="true" [items]="items" />`;
  protected readonly contextCode = `<!-- the target is the element the menu sits in -->
<div class="area">
  Right-click here
  <tng-context-menu [items]="items" />
</div>

<!-- or: <tng-context-menu target="document" [items]="items" /> -->`;
  protected readonly megaCode = `<tng-mega-menu [items]="mega" />

mega: TngMegaMenuItem[] = [
  { label: 'Products', columns: [
      { label: 'Build', items: [{ label: 'Components' }, { label: 'Charts' }] },
      { label: 'Ship', items: [{ label: 'Docs' }] },
  ] },
  { label: 'About', url: '/about' },
];`;
  protected readonly megaVCode = `<tng-mega-menu orientation="vertical" [items]="mega" />`;
  protected readonly panelCode = `<tng-panel-menu [items]="items" [(expanded)]="open" ariaLabel="Navigation" />

open = signal<TngMenuItem[]>([]);   // the items currently expanded`;
}
