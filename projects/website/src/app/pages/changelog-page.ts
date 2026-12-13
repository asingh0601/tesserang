import { Component, signal } from '@angular/core';
import { TngChangelog, TngChangelogEntry, tngChangelogSort } from 'tesserang/editors';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './changelog-page.en.json';

registerEn('changelog', en);

const day = (offset: number) => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);

@Component({
  imports: [TngChangelog, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'changelog.title' | t }}</h1>
    <p class="lead">{{ 'changelog.lead' | t }}</p>

    <web-demo [title]="'changelog.main.title' | t" [code]="mainCode" [ts]="mainTs">
      <div class="wide">
        <label class="field">
          {{ 'changelog.main.lastSeen' | t }}
          <select [value]="seen()" (change)="seen.set(\$any(\$event.target).value)">
            <option value="">{{ 'changelog.main.nothingSeen' | t }}</option>
            <option value="2.2.0">2.2.0</option>
            <option value="2.3.0">2.3.0</option>
            <option value="3.0.0-rc.1">3.0.0-rc.1</option>
          </select>
        </label>
        <tng-changelog [entries]="entries" [lastSeen]="seen() || null" [collapseAfter]="2" [markdown]="true" locale="en" />
      </div>
    </web-demo>

    <web-demo [title]="'changelog.plain.title' | t" [code]="plainCode" [ts]="plainTs">
      <div class="wide">
        <tng-changelog [entries]="hostile" [searchable]="false" [filterable]="false" dateMode="absolute" locale="en" />
      </div>
    </web-demo>

    <web-demo [title]="'changelog.empty.title' | t" [code]="emptyCode" [ts]="emptyTs">
      <div class="wide">
        <tng-changelog [entries]="[]" emptyLabel="Nothing has shipped yet. Check back soon." />
      </div>
    </web-demo>

    <web-demo [title]="'changelog.sort.title' | t" [code]="sortCode" [ts]="sortTs">
      <p class="mono">{{ sorted }}</p>
    </web-demo>

    <h2>{{ 'changelog.notes.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'changelog.notes.sort'"></li>
      <li [tHtml]="'changelog.notes.lastSeen'"></li>
      <li [tHtml]="'changelog.notes.markdown'"></li>
      <li [tHtml]="'changelog.notes.collapse'"></li>
      <li [tHtml]="'changelog.notes.dates'"></li>
    </ul>
    <h2>{{ 'changelog.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'changelog.a11y.list'"></li>
      <li>{{ 'changelog.a11y.labels' | t }}</li>
      <li>{{ 'changelog.a11y.search' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .wide { width: 100%; min-width: 0; }
    .field { display: inline-flex; gap: 0.5rem; align-items: center; margin-bottom: 1rem; color: var(--tng-text-muted); }
    .field select { height: 2.2rem; border: 1px solid var(--tng-border-strong); border-radius: 8px; background: var(--tng-surface); color: var(--tng-text); font: inherit; padding: 0 0.5rem; }
    .mono { font-family: ui-monospace, Menlo, Consolas, monospace; overflow-wrap: anywhere; margin: 0; }
  `,
})
export class ChangelogPage {
  protected readonly seen = signal('2.2.0');

  protected readonly entries: TngChangelogEntry[] = [
    {
      version: '3.0.0-rc.1',
      date: day(2),
      title: 'Signal forms and a new grid',
      breaking: 'The **rows** input of the data grid was renamed to **value**.',
      changes: [
        { type: 'added', text: 'Signal Forms support on every form control (`[formField]`).' },
        { type: 'added', text: 'Column pinning and **keyboard** range selection in the data grid.' },
        { type: 'changed', text: 'The dialog now traps focus without a wrapper element.' },
        { type: 'removed', text: 'The deprecated `tng-legacy-table`.' },
        { type: 'security', text: 'Escape cell text in the CSV export to stop formula injection.' },
      ],
    },
    {
      version: '2.3.1',
      date: day(9),
      changes: [
        { type: 'fixed', text: 'Calendar: the selected day was off by one in time zones west of UTC.' },
        { type: 'fixed', text: 'Select: clearing with the keyboard left the old label visible.' },
      ],
    },
    {
      version: '2.3.0',
      date: day(24),
      title: 'Reactions and polls',
      changes: [
        { type: 'added', text: 'New `tng-poll`, `tng-reactions` and `tng-comment-editor`.' },
        { type: 'deprecated', text: '`tng-chips` will be removed in 3.0; use `tng-tag-input`.' },
        { type: 'fixed', text: 'Tooltip stayed open after a route change.' },
      ],
    },
    {
      version: '2.2.0',
      date: day(70),
      changes: [
        { type: 'added', text: 'Kanban board with drag and keyboard moves.' },
        { type: 'changed', text: 'Toast stacks newest on top.' },
      ],
    },
    {
      version: '2.1.0',
      date: day(140),
      changes: [{ type: 'added', text: 'Dark mode tokens for every component.' }],
    },
    {
      version: '2.0.0',
      date: day(300),
      title: 'Standalone only',
      breaking: true,
      changes: [
        { type: 'removed', text: 'All NgModules. Import the standalone components directly.' },
        { type: 'changed', text: 'Inputs are signal based.' },
      ],
    },
    { version: '1.10.0', date: '2025-03-01', changes: [{ type: 'added', text: 'Tree select.' }] },
    { version: '1.9.0', date: '2025-01-15', changes: [{ type: 'added', text: 'Stepper.' }] },
    { version: 'nightly', date: day(0), changes: [{ type: 'changed', text: 'Not a version number: listed last.' }] },
  ];

  protected readonly hostile: TngChangelogEntry[] = [
    {
      version: '1.0.1',
      date: '2026-01-05',
      title: 'Fix <img src=x onerror=alert(1)>',
      changes: [
        { type: 'fixed', text: '<script>alert("not run")</script> shown as text' },
        { type: 'security', text: 'Links like [x](javascript:alert(1)) stay plain text here.' },
      ],
    },
    { version: '1.0.0', changes: [{ type: 'added', text: 'A release with no date shows no date.' }] },
  ];

  protected readonly sorted = tngChangelogSort([
    { version: '1.9.0' },
    { version: 'v1.10.0' },
    { version: '2.0.0-rc.1' },
    { version: '2.0.0' },
    { version: '2.0.0-beta.11' },
    { version: '2.0.0-beta.2' },
    { version: 'weird' },
  ])
    .map((e) => e.version)
    .join('  >  ');

  protected readonly mainCode = `<tng-changelog [entries]="entries" lastSeen="2.2.0" [collapseAfter]="2" [markdown]="true" />`;
  protected readonly mainTs = `import { TngChangelog, TngChangelogEntry } from 'tesserang/editors';

entries: TngChangelogEntry[] = [
  {
    version: '3.0.0-rc.1',
    date: '2026-12-11',
    title: 'Signal forms and a new grid',
    breaking: 'The **rows** input was renamed to **value**.',
    changes: [
      { type: 'added', text: 'Signal Forms support (\`[formField]\`).' },
      { type: 'security', text: 'Escape cell text in the CSV export.' },
    ],
  },
  // type: added | changed | fixed | removed | security | deprecated
];`;
  protected readonly plainCode = `<tng-changelog [entries]="entries" [searchable]="false" [filterable]="false" dateMode="absolute" />`;
  protected readonly plainTs = `// markdown is off by default: tags and links in text stay visible as typed.`;
  protected readonly emptyCode = `<tng-changelog [entries]="[]" emptyLabel="Nothing has shipped yet. Check back soon." />`;
  protected readonly emptyTs = `// With entries but no match for a search, a "No releases match your search." state with a Clear filters button shows.`;
  protected readonly sortCode = `<p>{{ sorted }}</p>`;
  protected readonly sortTs = `import { tngChangelogSort } from 'tesserang/editors';

tngChangelogSort([{ version: '1.9.0' }, { version: 'v1.10.0' }, { version: '2.0.0-rc.1' }, { version: '2.0.0' }, { version: 'weird' }]);
// 2.0.0, 2.0.0-rc.1, v1.10.0, 1.9.0, weird`;
}
