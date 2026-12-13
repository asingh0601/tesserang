import { Component } from '@angular/core';
import { TngButton, TngEmptyState, TngResult } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngButton, TngEmptyState, TngResult, DemoBlock],
  template: `
    <h1>Empty state and result</h1>
    <p class="lead">
      <code>tng-empty-state</code> fills a region that has nothing to show yet; <code>tng-result</code> reports the outcome of an
      operation or stands in for a status page.
    </p>

    <h2>Empty state</h2>
    <web-demo title="With a built-in illustration and an action" [code]="basicCode">
      <tng-empty-state title="No invoices yet" description="Invoices you create will appear here. Start with your first one." illustration="no-data">
        <button tngActions tng-button>Create invoice</button>
        <button tngActions tng-button variant="outline">Import from CSV</button>
      </tng-empty-state>
    </web-demo>

    <web-demo title="All illustrations" [code]="artCode">
      <div class="grid">
        <tng-empty-state size="sm" title="No data" description="Nothing recorded for this period." illustration="no-data" />
        <tng-empty-state size="sm" title="No results" description="Try a different search term." illustration="no-results" />
        <tng-empty-state size="sm" title="Inbox zero" description="You have read everything." illustration="inbox" />
        <tng-empty-state size="sm" title="Could not load" description="Something went wrong on our side." illustration="error" />
        <tng-empty-state size="sm" title="You are offline" description="Reconnect to see the latest." illustration="offline" />
      </div>
    </web-demo>

    <web-demo title="Sizes and a projected icon" [code]="sizeCode">
      <div class="grid">
        <tng-empty-state size="sm" title="Small" description="For cards and table cells." illustration="inbox" />
        <tng-empty-state title="Medium" description="The default size." illustration="inbox" />
        <tng-empty-state title="Your picture" description="Any element can be the illustration.">
          <span tngIllustration class="emoji" aria-hidden="true">&#128225;</span>
        </tng-empty-state>
      </div>
    </web-demo>

    <h2>Result</h2>
    <web-demo title="Success, error, warning and info" [code]="resultCode">
      <div class="grid">
        <tng-result size="sm" status="success" title="Payment received" subtitle="A receipt was sent to your email.">
          <button tngActions tng-button size="sm">View receipt</button>
        </tng-result>
        <tng-result size="sm" status="error" title="Upload failed" subtitle="The file is larger than 10 MB.">
          <button tngActions tng-button size="sm" variant="outline">Try again</button>
        </tng-result>
        <tng-result size="sm" status="warning" title="Almost there" subtitle="Two required fields are still empty." />
        <tng-result size="sm" status="info" title="Scheduled" subtitle="Your report will run tonight at 22:00." />
      </div>
    </web-demo>

    <web-demo title="Status pages: 404, 403 and 500" [code]="pagesCode">
      <div class="grid">
        <tng-result size="sm" status="404">
          <button tngActions tng-button size="sm">Back to home</button>
        </tng-result>
        <tng-result size="sm" status="403" subtitle="Ask a workspace admin for access." />
        <tng-result size="sm" status="500">
          <button tngActions tng-button size="sm" variant="outline">Reload</button>
        </tng-result>
      </div>
    </web-demo>

    <h2>Accessibility</h2>
    <ul>
      <li>Illustrations and status icons are decorative (<code>aria-hidden</code>); the title and text carry the meaning.</li>
      <li>A result with status <code>error</code> or <code>500</code> has <code>role="alert"</code> so a failure that appears after an action is announced; success, info and warning use <code>role="status"</code>.</li>
      <li>The status icon draws itself in; the animation is off when the system asks for reduced motion.</li>
      <li>Every text has an English default and can be replaced with an input, so it can be translated. When a result's title or subtitle is empty a default for the status is shown.</li>
    </ul>
  `,
  styles: `
    h1, h2 { margin: 0 0 0.5rem; }
    h2 { margin-top: 2rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .grid { width: 100%; display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 1rem; align-items: start; }
    .emoji { font-size: 3rem; line-height: 1; }
  `,
})
export class EmptyStatePage {
  protected readonly basicCode = `<tng-empty-state title="No invoices yet"
  description="Invoices you create will appear here."
  illustration="no-data">
  <button tngActions tng-button>Create invoice</button>
</tng-empty-state>`;
  protected readonly artCode = `<tng-empty-state illustration="no-data" title="No data" />
<tng-empty-state illustration="no-results" title="No results" />
<tng-empty-state illustration="inbox" title="Inbox zero" />
<tng-empty-state illustration="error" title="Could not load" />
<tng-empty-state illustration="offline" title="You are offline" />`;
  protected readonly sizeCode = `<tng-empty-state size="sm" illustration="inbox" title="Small" />
<tng-empty-state illustration="inbox" title="Medium" />
<tng-empty-state title="Your picture">
  <span tngIllustration>&#128225;</span>
</tng-empty-state>`;
  protected readonly resultCode = `<tng-result status="success" title="Payment received" subtitle="A receipt was sent to your email.">
  <button tngActions tng-button>View receipt</button>
</tng-result>
<tng-result status="error" title="Upload failed" subtitle="The file is larger than 10 MB." />
<tng-result status="warning" title="Almost there" subtitle="Two required fields are still empty." />
<tng-result status="info" title="Scheduled" />`;
  protected readonly pagesCode = `<tng-result status="404">
  <button tngActions tng-button>Back to home</button>
</tng-result>
<tng-result status="403" subtitle="Ask a workspace admin for access." />
<tng-result status="500" />`;
}
