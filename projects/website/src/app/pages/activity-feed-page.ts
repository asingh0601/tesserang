import { Component, signal } from '@angular/core';
import { TngActivity, TngActivityFeed } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

const ago = (minutes: number) => new Date(Date.now() - minutes * 60000);

@Component({
  imports: [TngActivityFeed, DemoBlock],
  template: `
    <h1>Activity feed</h1>
    <p class="lead">A vertical history of who did what and when, grouped by day, with collapsible detail and a Show more limit.</p>

    <web-demo title="Grouped by day with a limit" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
        <div class="box"><tng-activity-feed [items]="items" [limit]="5" [(expanded)]="expanded" locale="en" /></div>
        <p class="muted">Expanded: <code>{{ expanded() }}</code></p>
      </div>
    </web-demo>

    <web-demo title="Flat list without day headings" [code]="flatCode">
      <div class="box"><tng-activity-feed [items]="items.slice(0, 3)" [groupByDay]="false" [limit]="0" label="Recent changes" /></div>
    </web-demo>

    <h2>Notes</h2>
    <ul>
      <li>Each entry reads "actor action target" with a relative time; the tooltip and the <code>datetime</code> attribute carry the full date.</li>
      <li><code>tone</code> colours the marker and <code>icon</code> sets its icon (a built in name or an icon font class).</li>
      <li><code>detail</code> is plain text, hidden until Show details is pressed. It is never rendered as HTML.</li>
      <li><code>limit</code> shows the newest entries first; <code>expanded</code> is two-way so you can control it. <code>limit="0"</code> shows everything.</li>
    </ul>
    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>Days are headings above ordered lists; markers are decorative, and the tone is never the only cue because the text states the action.</li>
      <li>Show details and Show more are buttons with <code>aria-expanded</code>; Show details also sets <code>aria-controls</code> while open.</li>
      <li>All labels (Today, Yesterday, Show more with a count placeholder) are inputs you can translate.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); margin: 1rem 0 0; }
    .stack { width: 100%; }
    .box { width: 100%; max-width: 36rem; }
  `,
})
export class ActivityFeedPage {
  protected readonly expanded = signal(false);

  protected readonly items: TngActivity[] = [
    { id: 1, actor: 'Asha Rao', action: 'merged', target: 'PR #212 Improve onboarding', time: ago(14), icon: 'check', tone: 'success', detail: 'Squashed 4 commits into main.\nAll 128 checks passed.' },
    { id: 2, actor: 'Ben Ito', action: 'commented on', target: 'Issue #98', time: ago(70), icon: 'file', detail: 'Can we reproduce this on Safari 18 before we close it?' },
    { id: 3, actor: 'Priya Nair', action: 'invited', target: 'cy.lund@example.com', time: ago(60 * 5), icon: 'user', tone: 'primary' },
    { id: 4, actor: 'Deploy bot', action: 'failed to deploy', target: 'production', time: ago(60 * 27), icon: 'zap', tone: 'danger', detail: 'Health check timed out after 60 seconds. Rolled back to build 4811.' },
    { id: 5, actor: 'Cy Lund', action: 'changed the plan to', target: 'Pro', time: ago(60 * 29), icon: 'layers', tone: 'warning' },
    { id: 6, actor: 'Dee Park', action: 'uploaded', target: 'Q3-report.pdf', time: ago(60 * 24 * 6), icon: 'download' },
    { id: 7, actor: 'Asha Rao', action: 'created the project', target: 'Atlas', time: ago(60 * 24 * 6 + 30), icon: 'folder' },
  ];

  protected readonly basicCode = `<tng-activity-feed [items]="items" [limit]="5" [(expanded)]="expanded" />`;
  protected readonly basicTs = `import { TngActivity, TngActivityFeed } from 'tesserang';

@Component({ imports: [TngActivityFeed], templateUrl: './history.html' })
export class History {
  expanded = signal(false);
  items: TngActivity[] = [
    { id: 1, actor: 'Asha Rao', action: 'merged', target: 'PR #212', time: new Date(), icon: 'check', tone: 'success',
      detail: 'Squashed 4 commits into main.' },
    { id: 2, actor: 'Deploy bot', action: 'failed to deploy', target: 'production', time: new Date(Date.now() - 27 * 3600000), tone: 'danger' },
  ];
}`;
  protected readonly flatCode = `<tng-activity-feed [items]="items" [groupByDay]="false" [limit]="0" label="Recent changes" />`;
}
