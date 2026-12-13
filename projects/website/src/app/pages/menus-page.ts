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
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './menus-page.en.json';

registerEn('menus', en);

@Component({
  imports: [TngButton, TngMenubar, TngTieredMenu, TngContextMenu, TngMegaMenu, TngPanelMenu, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'menus.title' | t }}</h1>
    <p class="lead" [tHtml]="'menus.lead'"></p>

    <h2>{{ 'menus.menubar' | t }}</h2>
    <web-demo [title]="'menus.menubar' | t" [code]="menubarCode">
      <div class="full">
        <tng-menubar [items]="items" [ariaLabel]="'menus.aria.main' | t" (itemSelected)="last.set($event.label ?? '')">
          <strong tngMenubarStart>Acme</strong>
          <span tngMenubarEnd class="muted">{{ 'menus.last' | t: { last: last() || ('menus.none' | t) } }}</span>
        </tng-menubar>
      </div>
    </web-demo>

    <h2>{{ 'menus.tiered' | t }}</h2>
    <web-demo [title]="'menus.tiered' | t" [code]="tieredCode">
      <button tng-button variant="outline" (click)="tm.toggle($event)">{{ 'menus.openTiered' | t }}</button>
      <tng-tiered-menu #tm [popup]="true" [items]="items" />
    </web-demo>

    <h2>{{ 'menus.context' | t }}</h2>
    <web-demo [title]="'menus.context' | t" [code]="contextCode">
      <div class="area">
        {{ 'menus.rightClick' | t }}
        <tng-context-menu [items]="items" [ariaLabel]="'menus.aria.context' | t" />
      </div>
    </web-demo>

    <h2>{{ 'menus.mega' | t }}</h2>
    <web-demo [title]="'menus.mega' | t" [code]="megaCode">
      <div class="full"><tng-mega-menu [items]="mega" [ariaLabel]="'menus.aria.products' | t" /></div>
    </web-demo>
    <web-demo [title]="'menus.megaVertical' | t" [code]="megaVCode">
      <div class="vwrap"><tng-mega-menu orientation="vertical" [items]="mega" /></div>
    </web-demo>

    <h2>{{ 'menus.panel' | t }}</h2>
    <web-demo [title]="'menus.panel' | t" [code]="panelCode">
      <div class="narrow">
        <tng-panel-menu [items]="items" [(expanded)]="open" [ariaLabel]="'menus.aria.navigation' | t" />
      </div>
    </web-demo>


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
