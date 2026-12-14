import { Component, signal } from '@angular/core';
import { TngNavItem, TngSidebar } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './shell-page.en.json';

registerEn('shell', en);

@Component({
  imports: [DemoBlock, SiteTranslatePipe, TngSidebar],
  template: `
    <h1>{{ 'shell.title' | t }}</h1>
    <p class="lead">{{ 'shell.lead' | t }}</p>

    <web-demo [title]="'shell.demos.together' | t" [code]="shell">
      <p class="muted">{{ 'shell.demos.togetherNote' | t }}</p>
    </web-demo>

    <web-demo [title]="'shell.demos.nav' | t" [code]="nav">
      <p class="muted">{{ 'shell.demos.navBefore' | t }} <code>visible</code> {{ 'shell.demos.navAfter' | t }}</p>
    </web-demo>

    <web-demo [title]="'shell.demos.rail' | t" [code]="railCode">
      <div class="railbox">
        <tng-sidebar [items]="railItems" [(collapsed)]="collapsed" [collapsible]="true" [(expanded)]="open" persistKey="docs-demo" />
        <p class="muted">{{ 'shell.demos.railNote' | t }} <code>collapsed</code>: {{ collapsed() }} · <code>expanded</code>: {{ open().join(', ') || '-' }}</p>
      </div>
    </web-demo>

    <h2>{{ 'shell.tools.heading' | t }}</h2>
    <table>
      <thead><tr><th>{{ 'shell.tools.component' | t }}</th><th>{{ 'shell.tools.purpose' | t }}</th><th>{{ 'shell.tools.api' | t }}</th></tr></thead>
      <tbody>
        <tr><td>tng-search</td><td>{{ 'shell.tools.search' | t }}</td><td>items, filter, (selected), query</td></tr>
        <tr><td>tng-notification-bell</td><td>{{ 'shell.tools.bell' | t }}</td><td>items, count, itemActions, #panel, (itemClicked), (itemAction), (markAllRead)</td></tr>
        <tr><td>tng-color-mode-switch</td><td>{{ 'shell.tools.colorMode' | t }}</td><td>variant: segmented | button, (changed)</td></tr>
        <tr><td>tng-theme-changer</td><td>{{ 'shell.tools.theme' | t }}</td><td>themes, (changed), TngTheme.setBrand()</td></tr>
        <tr><td>tng-text-zoom</td><td>{{ 'shell.tools.zoom' | t }}</td><td>min, max, step, value, (changed)</td></tr>
        <tr><td>tng-language-switcher</td><td>{{ 'shell.tools.language' | t }}</td><td>languages (with flag or icon), [(value)], (changed)</td></tr>
      </tbody>
    </table>
    <p class="muted">{{ 'shell.tools.note' | t }}</p>
  `,
  styles: `
    .railbox { display: flex; flex-wrap: wrap; gap: 1rem; align-items: flex-start; width: 100%; }
    .railbox .tng-sidebar { position: static; max-width: 100%; height: 22rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); }
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); }
    .lead { margin: 0 0 1rem; }
    code { padding: 0.1rem 0.35rem; border-radius: 4px; background: var(--tng-surface-raised); font-size: 0.85em; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class ShellPage {
  protected readonly collapsed = signal(false);
  protected readonly open = signal<string[]>(['Components']);
  protected readonly railItems: TngNavItem[] = [
    { label: 'Home', link: '/', icon: 'home', exact: true },
    { label: 'Components', icon: 'grid', children: [{ label: 'Data grid', link: '/grid' }, { label: 'Kanban', link: '/kanban' }] },
    { label: 'Documentation', href: 'https://tesserang.dev', target: '_blank', icon: 'book' },
    { label: 'Billing (soon)', link: '/billing', icon: 'credit-card', disabled: true },
  ];
  protected readonly railCode = `<tng-sidebar [items]="nav" [(collapsed)]="collapsed" [collapsible]="true" persistKey="app" [(expanded)]="openGroups">
  <ng-template #item let-item let-collapsed="collapsed">...</ng-template>
</tng-sidebar>
<tng-app-shell [showSidebar]="!publicPage" [showHeader]="true" [showFooter]="!publicPage">...</tng-app-shell>`;
  protected readonly shell = `<tng-app-shell>
  <tng-header>
    <a start href="/">Brand</a>
    <tng-search [items]="searchItems" />
    <div end>
      <tng-text-zoom />
      <tng-language-switcher [languages]="languages" [(value)]="lang" />
      <tng-theme-changer />
      <tng-color-mode-switch />
      <tng-notification-bell [items]="notes" />
    </div>
  </tng-header>
  <tng-sidebar [items]="nav" />
  <tng-body><router-outlet /></tng-body>
  <tng-footer>© 2026 Acme</tng-footer>
</tng-app-shell>`;

  protected readonly nav = `const nav: TngNavItem[] = [
  { label: 'Home', link: '/', icon: 'home', category: 'Main', exact: true },
  { label: 'Cases', icon: 'folder', category: 'Work', expandOnly: true, children: [
    { label: 'Open', link: '/cases/open' },
    { label: 'Closed', link: '/cases/closed' },
  ]},
];`;
}
