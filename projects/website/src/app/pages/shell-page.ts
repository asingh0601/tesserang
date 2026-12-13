import { Component } from '@angular/core';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [DemoBlock],
  template: `
    <h1>App shell</h1>
    <p class="lead">
      The frame of an app: header, sidebar, body and footer, plus the tools people expect in the header. This
      whole site is built with it.
    </p>

    <web-demo title="Putting it together" [code]="shell">
      <p class="muted">Look at this page: header on top, sidebar on the left (a drawer on phones), footer below.</p>
    </web-demo>

    <web-demo title="Navigation data" [code]="nav">
      <p class="muted">Entries grouped by category. Hide what a person may not open with the <code>visible</code> function; empty groups and headings disappear on their own.</p>
    </web-demo>

    <h2>Header tools</h2>
    <table>
      <thead><tr><th>Component</th><th>Purpose</th><th>Main API</th></tr></thead>
      <tbody>
        <tr><td>tng-search</td><td>Search box with keyboard results</td><td>items, filter, (selected), query</td></tr>
        <tr><td>tng-notification-bell</td><td>Unread badge and list</td><td>items, count, (itemClicked), (markAllRead)</td></tr>
        <tr><td>tng-color-mode-switch</td><td>Light, dark or system</td><td>variant: segmented | button</td></tr>
        <tr><td>tng-theme-changer</td><td>Brand colour palette</td><td>themes, TngTheme.setBrand()</td></tr>
        <tr><td>tng-text-zoom</td><td>Page text size</td><td>min, max, step</td></tr>
        <tr><td>tng-language-switcher</td><td>Language list, stored choice</td><td>languages, [(value)], (changed)</td></tr>
      </tbody>
    </table>
    <p class="muted">Every label has an input with an English default, so you can pass translated text.</p>
  `,
  styles: `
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
