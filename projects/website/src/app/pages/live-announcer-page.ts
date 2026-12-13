import { Component, inject, signal } from '@angular/core';
import { TngAnnounce, TngButton, TngLiveAnnouncer } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngButton, TngAnnounce, DemoBlock],
  template: `
    <h1>Live announcer</h1>
    <p class="lead">
      Tell screen reader users what changed without moving focus. <code>TngLiveAnnouncer</code> keeps one visually hidden live region
      (created the first time it is needed), queues messages so none is lost, repeats the same text when asked to, and clears itself.
    </p>

    <web-demo title="Polite and assertive messages with a visible log" [code]="basicCode" [ts]="basicTs">
      <div class="row">
        <button tng-button (click)="save()">Save draft (polite)</button>
        <button tng-button variant="danger" (click)="lost()">Connection lost (assertive)</button>
        <button tng-button variant="outline" (click)="save()">Same message again</button>
        <button tng-button variant="outline" (click)="burst()">Queue three</button>
      </div>
      <ol class="log" aria-label="What was announced">
        @for (h of announcer.history(); track h.id) {
          <li [class.assertive]="h.politeness === 'assertive'">
            <span class="tag">{{ h.politeness }}</span> {{ h.message }}
          </li>
        } @empty {
          <li class="empty">Nothing announced yet. Screen readers speak these; the list shows them to everyone.</li>
        }
      </ol>
      <button tng-button variant="outline" size="sm" (click)="announcer.clearHistory()">Clear the log</button>
    </web-demo>

    <web-demo title="The tngAnnounce directive" [code]="directiveCode" [ts]="directiveTs">
      <div class="row">
        <button tng-button (click)="add()">Add to cart</button>
        <button tng-button variant="outline" (click)="reset()">Empty the cart</button>
        <span [tngAnnounce]="status()" class="status">{{ status() || 'Cart is empty' }}</span>
      </div>
      <p class="muted">The text changes, so it is announced; clearing it to nothing announces nothing. The log above shows each one.</p>
    </web-demo>

    <h2>How it behaves</h2>
    <ul>
      <li>
        A <code>role="status"</code> (polite) and a <code>role="alert"</code> (assertive) region are added to <code>body</code> on first use. They are
        clipped to one pixel instead of hidden with <code>display:none</code>, so assistive technology still reads them.
      </li>
      <li>
        A message stays alone in its region for 150 ms before the next queued one replaces it, so a burst is heard in order. Pass
        <code>replace: true</code> to drop what is still waiting (the sortable list does this for rapid keyboard moves).
      </li>
      <li>Announcing the same text twice in a row toggles a trailing non-breaking space, so the second one is spoken too.</li>
      <li>The region is emptied four seconds after the last message. The delays, the history size and the queue size come from <code>TNG_LIVE_ANNOUNCER_CONFIG</code>.</li>
      <li>On the server nothing touches the document; messages are only recorded in <code>history</code>.</li>
      <li>Use <code>assertive</code> for errors and lost connections only; it interrupts what the user is hearing.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem; }
    .log { margin: 0 0 0.75rem; padding: 0.5rem 0.75rem 0.5rem 2rem; max-height: 11rem; overflow: auto; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface-raised); font-size: 0.875rem; }
    .log li { padding: 0.15rem 0; overflow-wrap: anywhere; }
    .log .empty { color: var(--tng-text-muted); list-style: none; margin-left: -1.25rem; }
    .tag { display: inline-block; min-width: 4.6rem; padding: 0 0.4rem; margin-right: 0.35rem; border-radius: 999px; background: color-mix(in srgb, var(--tng-primary) 16%, transparent); font-size: 0.75rem; text-align: center; }
    .assertive .tag { background: color-mix(in srgb, var(--tng-danger) 20%, transparent); }
    .status { font-weight: 600; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class LiveAnnouncerPage {
  protected readonly announcer = inject(TngLiveAnnouncer);
  protected readonly status = signal('');
  private count = 0;

  protected save(): void {
    this.announcer.polite('Draft saved');
  }

  protected lost(): void {
    this.announcer.assertive('Connection lost. Changes are kept on this device.');
  }

  protected burst(): void {
    this.announcer.polite('Uploading file 1 of 3');
    this.announcer.polite('Uploading file 2 of 3');
    this.announcer.polite('Upload complete');
  }

  protected add(): void {
    this.count++;
    this.status.set(this.count === 1 ? '1 item in your cart' : `${this.count} items in your cart`);
  }

  protected reset(): void {
    this.count = 0;
    this.status.set('');
  }

  protected readonly basicCode = `<button tng-button (click)="save()">Save draft</button>
<button tng-button variant="danger" (click)="lost()">Connection lost</button>

<!-- show what was announced to sighted users too -->
<ol>
  @for (h of announcer.history(); track h.id) {
    <li>{{ h.politeness }}: {{ h.message }}</li>
  }
</ol>`;
  protected readonly basicTs = `import { Component, inject } from '@angular/core';
import { TngLiveAnnouncer } from 'tesserang';

@Component({ /* ... */ })
export class Editor {
  protected announcer = inject(TngLiveAnnouncer);

  save() {
    this.announcer.polite('Draft saved');
  }

  lost() {
    // interrupts the screen reader: errors only
    this.announcer.assertive('Connection lost. Changes are kept on this device.');
  }
}

// optional settings, provided once in app.config.ts:
// { provide: TNG_LIVE_ANNOUNCER_CONFIG, useValue: { gap: 200, clearAfter: 6000, historySize: 0 } }`;

  protected readonly directiveCode = `<button tng-button (click)="add()">Add to cart</button>
<span [tngAnnounce]="status()">{{ status() || 'Cart is empty' }}</span>

<!-- assertive, and also announce the value it starts with -->
<p [tngAnnounce]="error()" tngAnnouncePoliteness="assertive" tngAnnounceInitial>{{ error() }}</p>`;
  protected readonly directiveTs = `status = signal('');

add() {
  this.count++;
  this.status.set(this.count === 1 ? '1 item in your cart' : this.count + ' items in your cart');
}`;
}
