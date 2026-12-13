import { Component, signal } from '@angular/core';
import { TngButton, TngCodeBlock, TngStatusBanner } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './status-banner-page.en.json';

registerEn('status-banner', en);

@Component({
  imports: [TngStatusBanner, TngButton, TngCodeBlock, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'status-banner.title' | t }}</h1>
    <p class="lead" [tHtml]="'status-banner.lead'"></p>

    <h2>{{ 'status-banner.severities.heading' | t }}</h2>
    <p [tHtml]="'status-banner.severities.text'"></p>
    <web-demo [title]="'status-banner.severities.demo' | t" [code]="severityCode">
      <div class="stack">
        <tng-status-banner inline severity="info" title="New:">Invoices can now be exported as PDF.</tng-status-banner>
        <tng-status-banner inline severity="success" title="Resolved:">Payments are working normally again.</tng-status-banner>
        <tng-status-banner inline severity="warning" title="Degraded:">Searches are slower than usual while we investigate.</tng-status-banner>
        <tng-status-banner inline severity="danger" title="Outage:">Sign-in is failing for some customers. We are working on it.</tng-status-banner>
        <tng-status-banner inline severity="maintenance" title="Maintenance:">Read-only mode between 02:00 and 02:30 UTC.</tng-status-banner>
      </div>
    </web-demo>

    <h2>{{ 'status-banner.action.heading' | t }}</h2>
    <p [tHtml]="'status-banner.action.text'"></p>
    <web-demo [title]="'status-banner.action.demo' | t"[code]="actionCode">
      <tng-status-banner inline severity="warning" title="Degraded:">
        Searches are slower than usual.
        <a tngAction href="/components">View status page</a>
      </tng-status-banner>
    </web-demo>

    <h2>{{ 'status-banner.dismiss.heading' | t }}</h2>
    <p [tHtml]="'status-banner.dismiss.text'"></p>
    <web-demo [title]="'status-banner.dismiss.demo' | t"[code]="dismissCode">
      <div class="stack">
        <tng-status-banner
          inline
          severity="info"
          title="Heads up:"
          dismissible
          id="docs-demo-dismiss"
          storageKey="docs-demo-status"
          [version]="version()"
          (dismissed)="dismissedVersion.set(version())"
        >
          Our office is closed on Monday.
        </tng-status-banner>
        <div class="row">
          <button tng-button variant="outline" size="sm" (click)="showAgain()">{{ 'status-banner.dismiss.showAgain' | t }}</button>
          <span class="muted">@if (dismissedVersion() > 0) { {{ 'status-banner.dismiss.dismissed' | t: { version: dismissedVersion() } }} }</span>
        </div>
      </div>
    </web-demo>

    <h2>{{ 'status-banner.countdown.heading' | t }}</h2>
    <p [tHtml]="'status-banner.countdown.text'"></p>
    <web-demo [title]="'status-banner.countdown.demo' | t"[code]="countdownCode" [ts]="countdownTs">
      <div class="stack">
        <tng-status-banner inline severity="maintenance" title="Planned maintenance." [until]="inThreeHours" countdownText="Starts in {time}.">
          The app will be read-only for about 30 minutes.
        </tng-status-banner>
        <tng-status-banner inline severity="info" title="Live event." [until]="inHalfMinute" countdownText="Begins in {time}." endedText="We are live now.">
          Watch the product launch.
        </tng-status-banner>
      </div>
    </web-demo>
    <p class="muted" [tHtml]="'status-banner.countdown.note'"></p>

    <h2>{{ 'status-banner.sticky.heading' | t }}</h2>
    <p [tHtml]="'status-banner.sticky.text'"></p>
    <tng-code-block language="html" [code]="stickyCode" />

    <h2>{{ 'status-banner.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'status-banner.a11y.roles'"></li>
      <li [tHtml]="'status-banner.a11y.close'"></li>
      <li>{{ 'status-banner.a11y.colours' | t }}</li>
      <li>{{ 'status-banner.a11y.wrap' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; width: 100%; min-width: 0; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
    .row .muted { margin: 0; font-size: 0.875rem; }
  `,
})
export class StatusBannerPage {
  protected readonly version = signal(1);
  protected readonly dismissedVersion = signal(0);
  protected readonly inThreeHours = new Date(Date.now() + 3 * 3600_000 + 12 * 60_000);
  protected readonly inHalfMinute = new Date(Date.now() + 30_000);

  protected showAgain(): void {
    try {
      localStorage.removeItem('docs-demo-status');
    } catch {
      // storage blocked
    }
    this.version.update((v) => v + 1);
    this.dismissedVersion.set(0);
  }

  protected readonly severityCode = `<tng-status-banner severity="info" title="New:">Invoices can now be exported as PDF.</tng-status-banner>
<tng-status-banner severity="success" title="Resolved:">Payments are working normally again.</tng-status-banner>
<tng-status-banner severity="warning" title="Degraded:">Searches are slower than usual.</tng-status-banner>
<tng-status-banner severity="danger" title="Outage:">Sign-in is failing for some customers.</tng-status-banner>
<tng-status-banner severity="maintenance" title="Maintenance:">Read-only between 02:00 and 02:30 UTC.</tng-status-banner>`;
  protected readonly actionCode = `<tng-status-banner severity="warning" title="Degraded:">
  Searches are slower than usual.
  <a tngAction href="/status">View status page</a>
</tng-status-banner>`;
  protected readonly dismissCode = `<tng-status-banner
  severity="info"
  title="Heads up:"
  dismissible
  id="office-closed-2026-12"
  [version]="1"
  (dismissed)="analytics.track('banner dismissed')"
>
  Our office is closed on Monday.
</tng-status-banner>`;
  protected readonly countdownCode = `<tng-status-banner
  severity="maintenance"
  title="Planned maintenance."
  [until]="start"
  countdownText="Starts in {time}."
  endedText="Maintenance has started."
>
  The app will be read-only for about 30 minutes.
</tng-status-banner>`;
  protected readonly countdownTs = `start = new Date('2026-12-20T02:00:00Z');   // a Date, a timestamp or an ISO string`;
  protected readonly stickyCode = `<tng-status-banner sticky severity="danger" title="Outage:">Sign-in is failing for some customers.</tng-status-banner>
<main>...</main>`;
}
