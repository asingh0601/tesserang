import { Component, signal } from '@angular/core';
import { TngButton, TngCommentDraft, TngCommentThread, TngComment, TngSlotGenerator, TngSlotVisibleRange, TngSlotPicker, tngSlotDayKey } from 'tesserang';
import { TngLightbox, TngLightboxItem } from 'tesserang/media';
import { TngScheduler, TngSchedulerEvent, TngSchedulerEventPick } from 'tesserang/planning';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './scheduler-extras-page.en.json';

registerEn('scheduler-extras', en);

const at = (dayOffset: number, hour: number, minutes = 0): Date => {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minutes, 0, 0);
  return d;
};
const ago = (minutes: number) => new Date(Date.now() - minutes * 60000);

@Component({
  imports: [TngScheduler, TngSlotPicker, TngLightbox, TngCommentThread, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'scheduler-extras.title' | t }}</h1>
    <p class="lead">{{ 'scheduler-extras.lead' | t }}</p>

    <h2>{{ 'scheduler-extras.scheduler.heading' | t }}</h2>
    <p [tHtml]="'scheduler-extras.scheduler.intro'"></p>
    <web-demo [title]="'scheduler-extras.scheduler.demo' | t" [code]="schedulerCode" [ts]="schedulerTs">
      <div class="box">
        <div class="row">
          <button tng-button size="sm" [variant]="resources() === null ? 'solid' : 'outline'" (click)="resources.set(null)">{{ 'scheduler-extras.scheduler.all' | t }}</button>
          <button tng-button size="sm" [variant]="resources()?.[0] === 'court' ? 'solid' : 'outline'" (click)="resources.set(['court'])">{{ 'scheduler-extras.scheduler.court' | t }}</button>
          <button tng-button size="sm" [variant]="resources()?.[0] === 'office' ? 'solid' : 'outline'" (click)="resources.set(['office'])">{{ 'scheduler-extras.scheduler.office' | t }}</button>
        </div>
        <tng-scheduler
          view="month"
          [events]="events"
          [resources]="resources()"
          [resourceColors]="{ court: '#7c3aed', office: '#0d9488' }"
          [views]="['month', 'agenda']"
          [ariaLabel]="'scheduler-extras.scheduler.label' | t"
          (eventPick)="onPick($event)"
        >
          <ng-template #event let-e let-compact="compact">
            <span class="chip">{{ e.title }}@if (!compact) { <small> {{ e.start.getHours() }}:00</small> }</span>
          </ng-template>
        </tng-scheduler>
        <p class="note" aria-live="polite">{{ 'scheduler-extras.scheduler.picked' | t: { title: picked() || '-' } }}</p>
      </div>
    </web-demo>

    <h2>{{ 'scheduler-extras.slot.heading' | t }}</h2>
    <p [tHtml]="'scheduler-extras.slot.intro'"></p>
    <web-demo [title]="'scheduler-extras.slot.demo' | t" [code]="slotCode" [ts]="slotTs">
      <div class="box">
        <tng-slot-picker [generator]="generator" [loading]="loading()" (visibleRangeChange)="onRange($event)" />
        <p class="note" aria-live="polite">{{ 'scheduler-extras.slot.range' | t: { range: range() || '-' } }}</p>
      </div>
    </web-demo>

    <h2>{{ 'scheduler-extras.lightbox.heading' | t }}</h2>
    <p [tHtml]="'scheduler-extras.lightbox.intro'"></p>
    <web-demo [title]="'scheduler-extras.lightbox.demo' | t" [code]="lightboxCode" [ts]="lightboxTs">
      <button tng-button variant="outline" (click)="lbOpen.set(true)">{{ 'scheduler-extras.lightbox.open' | t }}</button>
      <tng-lightbox [items]="embedItems" [(open)]="lbOpen" />
    </web-demo>

    <h2>{{ 'scheduler-extras.comments.heading' | t }}</h2>
    <p [tHtml]="'scheduler-extras.comments.intro'"></p>
    <web-demo [title]="'scheduler-extras.comments.demo' | t" [code]="commentsCode" [ts]="commentsTs">
      <div class="box">
        <tng-comment-thread [(comments)]="comments" [(draftData)]="draft" currentUserId="me" currentUserName="Priya Nair" locale="en" [flat]="true" [submitHandler]="save">
          <ng-template #composerExtras let-data let-set="set">
            <label class="check"><input type="checkbox" [checked]="data?.internal === true" (change)="set({ internal: $any($event.target).checked })" /> {{ 'scheduler-extras.comments.internal' | t }}</label>
          </ng-template>
          <ng-template #author let-c let-a="author"><strong>{{ a.name }}</strong></ng-template>
        </tng-comment-thread>
      </div>
    </web-demo>

    <h2>{{ 'scheduler-extras.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'scheduler-extras.a11y.scheduler' | t }}</li>
      <li [tHtml]="'scheduler-extras.a11y.eventPick'"></li>
      <li>{{ 'scheduler-extras.a11y.slot' | t }}</li>
      <li>{{ 'scheduler-extras.a11y.lightbox' | t }}</li>
      <li [tHtml]="'scheduler-extras.a11y.comments'"></li>
      <li>{{ 'scheduler-extras.a11y.dark' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .box { width: 100%; min-width: 0; }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.6rem; }
    .note { color: var(--tng-text-muted); margin: 0.5rem 0 0; }
    .chip { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .check { display: inline-flex; gap: 0.4rem; align-items: center; color: var(--tng-text); }
  `,
})
export class SchedulerExtrasPage {
  protected readonly resources = signal<string[] | null>(null);
  protected readonly picked = signal('');
  protected readonly loading = signal(false);
  protected readonly range = signal('');
  protected readonly lbOpen = signal(false);
  protected readonly draft = signal<unknown>(undefined);

  protected readonly events: TngSchedulerEvent[] = [
    { id: 1, title: 'Hearing', start: at(1, 10), end: at(1, 11), resource: 'court', icon: 'check' },
    { id: 2, title: 'Client call', start: at(2, 14), end: at(2, 15), resource: 'office' },
    { id: 3, title: 'Filing deadline', start: at(3, 9), end: at(3, 10), resource: 'court', className: 'needs-ack' },
    { id: 4, title: 'Intake', start: at(3, 13), end: at(3, 14), resource: 'office', muted: true },
  ];

  protected readonly generator: TngSlotGenerator = {
    from: tngSlotDayKey(Date.now(), 'America/New_York'),
    days: 28,
    workingHours: [{ from: '09:00', to: '12:00' }],
    durationMin: 30,
    timeZone: 'America/New_York',
  };

  protected readonly embedItems: TngLightboxItem[] = [
    { src: 'https://www.youtube.com/watch?v=M7lc1UVf-VE', type: 'embed', caption: 'Hosted video (YouTube, privacy mode)' },
  ];

  protected readonly comments = signal<TngComment[]>([
    { id: 1, author: { id: 'u-asha', name: 'Asha Rao' }, text: 'Client confirmed the filing date.', createdAt: ago(120) },
    { id: 2, author: { id: 'u-li', name: 'Li Wei' }, text: 'Waiting on the court clerk, do not tell the client yet.', createdAt: ago(45), badge: 'Internal', flagged: true },
  ]);

  protected onPick(p: TngSchedulerEventPick): void {
    this.picked.set(`${p.event.title} (${Math.round(p.anchor.width)}px chip)`);
  }

  protected onRange(r: TngSlotVisibleRange): void {
    this.range.set(`${r.start} to ${r.end}`);
    this.loading.set(true);
    setTimeout(() => this.loading.set(false), 600);
  }

  protected readonly save = (d: TngCommentDraft): Promise<TngComment> =>
    new Promise((resolve) =>
      setTimeout(() => {
        const internal = (d.data as { internal?: boolean } | undefined)?.internal === true;
        resolve({ ...d.comment, badge: internal ? 'Internal' : undefined, flagged: internal });
      }, 400),
    );

  protected readonly schedulerCode = `<tng-scheduler view="month" [events]="events" [resources]="resources()"
  [resourceColors]="{ court: '#7c3aed', office: '#0d9488' }" (eventPick)="open($event)">
  <ng-template #event let-e let-compact="compact">
    <span>{{ e.title }}@if (!compact) { <small> {{ e.start.getHours() }}:00</small> }</span>
  </ng-template>
</tng-scheduler>`;
  protected readonly schedulerTs = `resources = signal<string[] | null>(null);   // null shows everything
events: TngSchedulerEvent[] = [
  { id: 1, title: 'Hearing', start, end, resource: 'court', className: 'needs-ack', muted: false },
];
open(p: TngSchedulerEventPick) { /* p.event and p.anchor (a DOMRect) to place a popover */ }`;
  protected readonly slotCode = `<tng-slot-picker [generator]="generator" [loading]="loading()" (visibleRangeChange)="load($event)" />`;
  protected readonly slotTs = `load(r: TngSlotVisibleRange) {   // { start, end, anchor, view }
  this.loading.set(true);
  this.api.slots(r.start, r.end).subscribe((s) => { this.slots.set(s); this.loading.set(false); });
}`;
  protected readonly lightboxCode = `<tng-lightbox [items]="items" [(open)]="open" />
<!-- items: [{ src: 'https://www.youtube.com/watch?v=ID', type: 'embed', caption: 'Hosted video' }] -->`;
  protected readonly lightboxTs = `items: TngLightboxItem[] = [
  { src: 'https://www.youtube.com/watch?v=ID', type: 'embed', caption: 'Hosted video' },
  // embedUrl: 'https://www.youtube.com/embed/ID' when it differs from src
];
// allowedEmbedHosts defaults to YouTube and Vimeo; embedPrivacy is on by default.`;
  protected readonly commentsCode = `<tng-comment-thread [(comments)]="comments" [(draftData)]="draft" [flat]="true" [submitHandler]="save" currentUserId="me">
  <ng-template #composerExtras let-data let-set="set">
    <label><input type="checkbox" [checked]="data?.internal === true" (change)="set({ internal: $any($event.target).checked })" /> Internal note</label>
  </ng-template>
  <ng-template #author let-c let-a="author"><strong>{{ a.name }}</strong></ng-template>
</tng-comment-thread>`;
  protected readonly commentsTs = `save = (d: TngCommentDraft) => this.api.post(d.text, d.data);   // resolve a comment, false to cancel, reject to keep the text
// comments carry badge ('Internal') and flagged (tinted) fields`;
}
