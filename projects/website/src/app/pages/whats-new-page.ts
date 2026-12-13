import { Component, signal } from '@angular/core';
import { TngButton, TngCodeBlock, TngWhatsNew, TngWhatsNewEntry } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngWhatsNew, TngButton, TngCodeBlock, DemoBlock],
  template: `
    <h1>What's new</h1>
    <p class="lead">
      A changelog popup. It lists release notes, remembers which ones the visitor has seen and puts an unseen count on its trigger button. Demos
      save under their own <code>docs-demo-*</code> keys.
    </p>

    <h2>Trigger and popover</h2>
    <p>The trigger shows the number of unseen entries. Closing the popover (or <em>Mark all as read</em>) marks them seen; the choice is kept in <code>localStorage</code>.</p>
    <web-demo title="Trigger with unseen badge" [code]="triggerCode" [ts]="entriesTs">
      <div class="row">
        <tng-whats-new #wn [entries]="entries" storageKey="docs-demo-whatsnew" (seen)="log.set('Marked seen: ' + $event.join(', '))" />
        <button tng-button variant="outline" size="sm" (click)="wn.resetSeen()">Make all unseen again</button>
      </div>
      <p class="muted">{{ log() }}</p>
    </web-demo>

    <h2>Only unseen entries</h2>
    <p>With <code>onlyUnseen</code> the list holds just what is new to this visitor, and an empty state once everything is read.</p>
    <web-demo title="onlyUnseen" [code]="onlyCode">
      <div class="row">
        <tng-whats-new #wn2 [entries]="entries" storageKey="docs-demo-whatsnew-unseen" [onlyUnseen]="true" triggerLabel="New for you" />
        <button tng-button variant="outline" size="sm" (click)="wn2.resetSeen()">Make all unseen again</button>
      </div>
    </web-demo>

    <h2>Without a trigger: open it yourself</h2>
    <p>Set <code>showTrigger</code> to false and bind <code>[(open)]</code>; the list then opens in a dialog, for example from a menu item or after an update.</p>
    <web-demo title="Dialog mode" [code]="dialogCode">
      <button tng-button (click)="open.set(true)">Release notes</button>
      <tng-whats-new [entries]="entries" storageKey="docs-demo-whatsnew-dialog" [showTrigger]="false" [(open)]="open" />
    </web-demo>

    <h2>Translating and formatting</h2>
    <p>
      Every text is an input (<code>title</code>, <code>markAllLabel</code>, <code>emptyLabel</code>, <code>linkLabel</code>, <code>tagLabels</code> and more),
      and <code>locale</code> sets the date format. Entry text is rendered as plain text, links are limited to http, https, mailto, tel and relative
      addresses, and an entry can carry an <code>image</code> with <code>imageAlt</code>.
    </p>
    <tng-code-block language="html" [code]="i18nCode" />

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The trigger is a button with <code>aria-haspopup="dialog"</code> and <code>aria-expanded</code>; its name includes the unseen count ("What's new, 2 unread"), the visible badge is hidden from assistive technology.</li>
      <li>The list is a named, focusable scroll region so keyboard users can scroll it with the arrow keys; unseen entries carry a visually hidden "Unread".</li>
      <li><kbd>Escape</kbd> closes the popover or dialog and focus returns to the trigger (or whatever opened the dialog). The dialog traps focus.</li>
      <li>On narrow screens the trigger shows only the bell and badge, and the popover fits the viewport width.</li>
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
  protected readonly log = signal('');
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
