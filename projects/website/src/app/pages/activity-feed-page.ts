import { Component, signal } from '@angular/core';
import { TngActivity, TngActivityFeed } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './activity-feed-page.en.json';

registerEn('activity-feed', en);

const ago = (minutes: number) => new Date(Date.now() - minutes * 60000);

@Component({
  imports: [TngActivityFeed, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'activity-feed.title' | t }}</h1>
    <p class="lead">{{ 'activity-feed.lead' | t }}</p>

    <web-demo [title]="'activity-feed.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
        <div class="box"><tng-activity-feed [items]="items" [limit]="5" [(expanded)]="expanded" locale="en" /></div>
        <p class="muted" [tHtml]="'activity-feed.basic.expanded'" [tHtmlParams]="{ value: expanded() ? 'true' : 'false' }"></p>
      </div>
    </web-demo>

    <web-demo [title]="'activity-feed.flat.title' | t" [code]="flatCode">
      <div class="box"><tng-activity-feed [items]="items.slice(0, 3)" [groupByDay]="false" [limit]="0" label="Recent changes" /></div>
    </web-demo>

    <h2>{{ 'activity-feed.notes.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'activity-feed.notes.entry'"></li>
      <li [tHtml]="'activity-feed.notes.tone'"></li>
      <li [tHtml]="'activity-feed.notes.detail'"></li>
      <li [tHtml]="'activity-feed.notes.limit'"></li>
    </ul>
    <h2>{{ 'activity-feed.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'activity-feed.a11y.days' | t }}</li>
      <li [tHtml]="'activity-feed.a11y.buttons'"></li>
      <li>{{ 'activity-feed.a11y.labels' | t }}</li>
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
