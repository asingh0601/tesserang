import { Component, inject, signal } from '@angular/core';
import { TngAnnounce, TngButton, TngLiveAnnouncer } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteI18n, SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './live-announcer-page.en.json';

registerEn('live-announcer', en);

@Component({
  imports: [TngButton, TngAnnounce, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'live-announcer.title' | t }}</h1>
    <p class="lead" [tHtml]="'live-announcer.lead'"></p>

    <web-demo [title]="'live-announcer.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <div class="row">
        <button tng-button (click)="save()">{{ 'live-announcer.basic.save' | t }}</button>
        <button tng-button variant="danger" (click)="lost()">{{ 'live-announcer.basic.lost' | t }}</button>
        <button tng-button variant="outline" (click)="save()">{{ 'live-announcer.basic.same' | t }}</button>
        <button tng-button variant="outline" (click)="burst()">{{ 'live-announcer.basic.queue' | t }}</button>
      </div>
      <ol class="log" [attr.aria-label]="'live-announcer.basic.logLabel' | t">
        @for (h of announcer.history(); track h.id) {
          <li [class.assertive]="h.politeness === 'assertive'">
            <span class="tag">{{ h.politeness }}</span> {{ h.message }}
          </li>
        } @empty {
          <li class="empty">{{ 'live-announcer.basic.empty' | t }}</li>
        }
      </ol>
      <button tng-button variant="outline" size="sm" (click)="announcer.clearHistory()">{{ 'live-announcer.basic.clear' | t }}</button>
    </web-demo>

    <web-demo [title]="'live-announcer.directive.title' | t" [code]="directiveCode" [ts]="directiveTs">
      <div class="row">
        <button tng-button (click)="add()">{{ 'live-announcer.directive.add' | t }}</button>
        <button tng-button variant="outline" (click)="reset()">{{ 'live-announcer.directive.empty' | t }}</button>
        <span [tngAnnounce]="status()" class="status">{{ status() || ('live-announcer.directive.cartEmpty' | t) }}</span>
      </div>
      <p class="muted">{{ 'live-announcer.directive.note' | t }}</p>
    </web-demo>

    <h2>{{ 'live-announcer.behaviour.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'live-announcer.behaviour.regions'"></li>
      <li [tHtml]="'live-announcer.behaviour.queue'"></li>
      <li>{{ 'live-announcer.behaviour.repeat' | t }}</li>
      <li [tHtml]="'live-announcer.behaviour.clear'"></li>
      <li [tHtml]="'live-announcer.behaviour.server'"></li>
      <li [tHtml]="'live-announcer.behaviour.assertive'"></li>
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
  private readonly site = inject(SiteI18n);
  private count = 0;

  protected save(): void {
    this.announcer.polite(this.site.t('live-announcer.messages.draftSaved'));
  }

  protected lost(): void {
    this.announcer.assertive(this.site.t('live-announcer.messages.connectionLost'));
  }

  protected burst(): void {
    this.announcer.polite(this.site.t('live-announcer.messages.upload1'));
    this.announcer.polite(this.site.t('live-announcer.messages.upload2'));
    this.announcer.polite(this.site.t('live-announcer.messages.uploadDone'));
  }

  protected add(): void {
    this.count++;
    this.status.set(this.count === 1 ? this.site.t('live-announcer.directive.one') : this.site.t('live-announcer.directive.many', { count: this.count }));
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
