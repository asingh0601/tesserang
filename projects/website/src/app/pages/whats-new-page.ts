import { Component, signal } from '@angular/core';
import { TngButton, TngCodeBlock, TngWhatsNew, TngWhatsNewEntry } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './whats-new-page.en.json';

registerEn('whats-new', en);

@Component({
  imports: [TngWhatsNew, TngButton, TngCodeBlock, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'whats-new.title' | t }}</h1>
    <p class="lead" [tHtml]="'whats-new.lead'"></p>

    <h2>{{ 'whats-new.trigger.heading' | t }}</h2>
    <p [tHtml]="'whats-new.trigger.intro'"></p>
    <web-demo [title]="'whats-new.trigger.demo' | t" [code]="triggerCode" [ts]="entriesTs">
      <div class="row">
        <tng-whats-new #wn [entries]="entries" storageKey="docs-demo-whatsnew" (seen)="log.set($event.join(', '))" />
        <button tng-button variant="outline" size="sm" (click)="wn.resetSeen()">{{ 'whats-new.trigger.makeUnseen' | t }}</button>
      </div>
      <p class="muted">@if (log() !== null) { {{ 'whats-new.trigger.marked' | t: { ids: log() ?? '' } }} }</p>
    </web-demo>

    <h2>{{ 'whats-new.onlyUnseen.heading' | t }}</h2>
    <p [tHtml]="'whats-new.onlyUnseen.intro'"></p>
    <web-demo title="onlyUnseen" [code]="onlyCode">
      <div class="row">
        <tng-whats-new #wn2 [entries]="entries" storageKey="docs-demo-whatsnew-unseen" [onlyUnseen]="true" triggerLabel="New for you" />
        <button tng-button variant="outline" size="sm" (click)="wn2.resetSeen()">{{ 'whats-new.trigger.makeUnseen' | t }}</button>
      </div>
    </web-demo>

    <h2>{{ 'whats-new.dialog.heading' | t }}</h2>
    <p [tHtml]="'whats-new.dialog.intro'"></p>
    <web-demo [title]="'whats-new.dialog.demo' | t" [code]="dialogCode">
      <button tng-button (click)="open.set(true)">{{ 'whats-new.dialog.button' | t }}</button>
      <tng-whats-new [entries]="entries" storageKey="docs-demo-whatsnew-dialog" [showTrigger]="false" [(open)]="open" />
    </web-demo>

    <h2>{{ 'whats-new.i18n.heading' | t }}</h2>
    <p [tHtml]="'whats-new.i18n.intro'"></p>
    <tng-code-block language="html" [code]="i18nCode" />

    <h2>{{ 'whats-new.accessibility.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'whats-new.accessibility.trigger'"></li>
      <li>{{ 'whats-new.accessibility.list' | t }}</li>
      <li [tHtml]="'whats-new.accessibility.escape'"></li>
      <li>{{ 'whats-new.accessibility.narrow' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
    .muted { margin: 0.5rem 0 0; font-size: 0.875rem; }
  `,
})
export class WhatsNewPage {
  protected readonly open = signal(false);
  protected readonly log = signal<string | null>(null);
  protected readonly entries: TngWhatsNewEntry[] = [
    {
      id: 'dark-mode',
      version: '2.4.0',
      date: '2026-12-01',
      title: 'Dark mode on every screen',
      description: 'The whole app now follows your system setting, and you can switch it from the profile menu.',
      tag: 'new',
      link: '/components',
    },
    {
      id: 'faster-export',
      version: '2.3.2',
      date: '2026-11-18',
      title: 'Exports are twice as fast',
      description: 'CSV and Excel exports of large tables now stream instead of waiting for the whole file.',
      tag: 'improved',
    },
    {
      id: 'duplicate-invoice',
      version: '2.3.1',
      date: '2026-11-04',
      title: 'No more duplicate invoices',
      description: 'Fixed a rare case where retrying a failed payment created a second invoice.',
      tag: 'fixed',
    },
    {
      id: 'shortcuts',
      version: '2.3.0',
      date: '2026-10-21',
      title: 'Keyboard shortcuts',
      description: 'Press ? anywhere to see the shortcuts. Jump to search with / and to the inbox with g then i.',
      tag: 'new',
    },
  ];

  protected readonly triggerCode = `<tng-whats-new [entries]="entries" storageKey="my-app-whats-new" (seen)="onSeen($event)" />`;
  protected readonly entriesTs = `import { TngWhatsNewEntry } from 'tesserang';

entries: TngWhatsNewEntry[] = [
  {
    id: 'dark-mode', version: '2.4.0', date: '2026-12-01', tag: 'new',
    title: 'Dark mode on every screen',
    description: 'The whole app now follows your system setting.',
    link: '/changelog#2-4-0',
  },
  { id: 'faster-export', version: '2.3.2', date: '2026-11-18', tag: 'improved', title: 'Exports are twice as fast', description: '...' },
];`;
  protected readonly onlyCode = `<tng-whats-new [entries]="entries" [onlyUnseen]="true" triggerLabel="New for you" />`;
  protected readonly dialogCode = `<button (click)="open.set(true)">Release notes</button>
<tng-whats-new [entries]="entries" [showTrigger]="false" [(open)]="open" />`;
  protected readonly i18nCode = `<tng-whats-new
  [entries]="entries"
  locale="fr-FR"
  title="Nouveautés"
  triggerLabel="Nouveautés"
  unseenText="{count} non lues"
  markAllLabel="Tout marquer comme lu"
  emptyLabel="Vous êtes à jour."
  linkLabel="En savoir plus"
  unreadLabel="Non lu"
  [tagLabels]="{ new: 'Nouveau', improved: 'Amélioré', fixed: 'Corrigé' }"
/>`;
}
