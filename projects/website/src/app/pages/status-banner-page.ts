import { Component, signal } from '@angular/core';
import { TngButton, TngCodeBlock, TngStatusBanner } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngStatusBanner, TngButton, TngCodeBlock, DemoBlock],
  template: `
    <h1>Status banner</h1>
    <p class="lead">
      A site-wide banner for incidents, maintenance and news. Five severities, optional action, dismissal that is remembered per announcement and a
      live countdown. The demos are drawn <strong>inline</strong> (<code>inline</code>) so nothing sticks to this page.
    </p>

    <h2>Severities</h2>
    <p>Danger and warning use <code>role="alert"</code>, which interrupts a screen reader; info, success and maintenance use <code>role="status"</code>, which waits politely. Colour is never the only signal: each severity has its own icon.</p>
    <web-demo title="Info, success, warning, danger, maintenance" [code]="severityCode">
      <div class="stack">
        <tng-status-banner inline severity="info" title="New:">Invoices can now be exported as PDF.</tng-status-banner>
        <tng-status-banner inline severity="success" title="Resolved:">Payments are working normally again.</tng-status-banner>
        <tng-status-banner inline severity="warning" title="Degraded:">Searches are slower than usual while we investigate.</tng-status-banner>
        <tng-status-banner inline severity="danger" title="Outage:">Sign-in is failing for some customers. We are working on it.</tng-status-banner>
        <tng-status-banner inline severity="maintenance" title="Maintenance:">Read-only mode between 02:00 and 02:30 UTC.</tng-status-banner>
      </div>
    </web-demo>

    <h2>Action</h2>
    <p>Project a link or button with the <code>tngAction</code> attribute. On narrow screens it drops below the message.</p>
    <web-demo title="Action slot" [code]="actionCode">
      <tng-status-banner inline severity="warning" title="Degraded:">
        Searches are slower than usual.
        <a tngAction href="/components">View status page</a>
      </tng-status-banner>
    </web-demo>

    <h2>Dismissible</h2>
    <p>
      With <code>dismissible</code> the close button remembers the dismissal in <code>localStorage</code> for this <code>id</code> and
      <code>version</code>. Publish a new announcement under a new <code>id</code>, or raise <code>version</code> to show the same banner again.
    </p>
    <web-demo title="Remembered per id and version" [code]="dismissCode">
      <div class="stack">
        <tng-status-banner
          inline
          severity="info"
          title="Heads up:"
          dismissible
          id="docs-demo-dismiss"
          storageKey="docs-demo-status"
          [version]="version()"
          (dismissed)="note.set('Dismissed version ' + version())"
        >
          Our office is closed on Monday.
        </tng-status-banner>
        <div class="row">
          <button tng-button variant="outline" size="sm" (click)="showAgain()">Show again (new version)</button>
          <span class="muted">{{ note() }}</span>
        </div>
      </div>
    </web-demo>

    <h2>Countdown</h2>
    <p>
      <code>until</code> takes a date; <code>countdownText</code> is the sentence with <code>&#123;time&#125;</code> where the remaining time goes, formatted
      with <code>Intl</code> in the visitor's language. It ticks every second in the last hour and every 15 seconds before that, stops at zero (showing
      <code>endedText</code>) and cleans up its timer when the banner goes away.
    </p>
    <web-demo title="Countdown to a date" [code]="countdownCode" [ts]="countdownTs">
      <div class="stack">
        <tng-status-banner inline severity="maintenance" title="Planned maintenance." [until]="inThreeHours" countdownText="Starts in {time}.">
          The app will be read-only for about 30 minutes.
        </tng-status-banner>
        <tng-status-banner inline severity="info" title="Live event." [until]="inHalfMinute" countdownText="Begins in {time}." endedText="We are live now.">
          Watch the product launch.
        </tng-status-banner>
      </div>
    </web-demo>
    <p class="muted">The countdown has <code>role="timer"</code>, which is not announced on every tick; only the banner itself is.</p>

    <h2>Sticky</h2>
    <p>
      <code>sticky</code> keeps the banner at the top of the viewport while the page scrolls (<code>position: sticky</code>, so it pushes the content
      down instead of covering it). Place it as the first element of your layout.
    </p>
    <tng-code-block language="html" [code]="stickyCode" />

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li><code>role="alert"</code> for danger and warning, <code>role="status"</code> otherwise; icons are decorative.</li>
      <li>The close button has an accessible name (<code>dismissLabel</code>). After dismissing, keyboard focus stays at the banner's place in the page rather than jumping to the start.</li>
      <li>Colours come from the theme tokens, so contrast follows the light and dark themes; the maintenance banner uses a dashed edge as well as grey.</li>
      <li>Text wraps on small screens and the action moves under the message.</li>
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
  protected readonly note = signal('');
  protected readonly inThreeHours = new Date(Date.now() + 3 * 3600_000 + 12 * 60_000);
  protected readonly inHalfMinute = new Date(Date.now() + 30_000);

  protected showAgain(): void {
    try {
      localStorage.removeItem('docs-demo-status');
    } catch {
      // storage blocked
    }
    this.version.update((v) => v + 1);
    this.note.set('');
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
