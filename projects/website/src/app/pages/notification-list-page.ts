import { Component, computed, signal } from '@angular/core';
import { TngButton, TngNotificationBell, TngNotificationFilter, TngNotificationItem, TngNotificationList, tngToBellNotifications } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

const ago = (minutes: number) => new Date(Date.now() - minutes * 60000);

@Component({
  imports: [TngNotificationList, TngNotificationBell, TngButton, DemoBlock],
  template: `
    <h1>Notification list</h1>
    <p class="lead">
      A notification centre: items grouped by day, read and unread state, mark all as read, dismiss, an All and Unread filter, an empty state and a Load more
      button.
    </p>

    <web-demo title="Notification centre" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
      <div class="bar">
        <button tng-button size="sm" variant="outline" (click)="addOne()">Simulate a new notification</button>
        <span class="muted">{{ unread() }} unread · {{ events() }}</span>
      </div>
      <div class="box">
        <tng-notification-list
          [(items)]="items"
          [(filter)]="filter"
          [hasMore]="hasMore()"
          [loading]="loading()"
          locale="en"
          (loadMore)="more()"
          (unreadCountChange)="unread.set($event)"
          (itemClicked)="events.set('clicked ' + $event.title)"
          (dismissed)="events.set('dismissed ' + $event.title)"
          (markAllRead)="events.set('marked all read')"
        />
      </div>
      </div>
    </web-demo>

    <web-demo title="Same data in the header bell" [code]="bellCode" [ts]="bellTs">
      <tng-notification-bell [items]="bellItems()" (markAllRead)="markAll()" />
    </web-demo>

    <web-demo title="Empty state" [code]="emptyCode">
      <div class="box"><tng-notification-list [items]="[]" /></div>
    </web-demo>

    <h2>Notes</h2>
    <ul>
      <li><code>TngNotificationItem</code> extends the bell's <code>TngNotification</code> (same <code>id</code>, <code>title</code>, <code>text</code>, <code>link</code>, <code>data</code>); <code>time</code> is a Date, a timestamp or a date string and <code>read</code> is required. <code>tngToBellNotifications</code> converts a list for the bell.</li>
      <li>Items group under Today, Yesterday and Earlier (the labels are inputs). An item with <code>group</code> set goes under that heading instead.</li>
      <li>Clicking an item marks it read and emits <code>itemClicked</code>; an item with <code>link</code> is an anchor. Items read while the Unread filter is on stay until the filter changes.</li>
      <li><code>items</code> is replaced immutably; use <code>markedRead</code>, <code>dismissed</code> and <code>unreadCountChange</code> to sync with your server.</li>
    </ul>
    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>Each group is a heading with a list; unread items carry hidden text "Unread" and a dot that is not the only cue (bold title).</li>
      <li>A polite live region announces newly arrived items ("1 new notifications", translatable).</li>
      <li>Everything is a native button or link: Tab, Enter and Space. After a dismiss, focus moves to the next item.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin-bottom: 1rem; }
    .box { width: 100%; max-width: 32rem; }
    .stack { width: 100%; }
  `,
})
export class NotificationListPage {
  protected readonly events = signal('no events yet');
  protected readonly unread = signal(0);
  protected readonly filter = signal<TngNotificationFilter>('all');
  protected readonly loading = signal(false);
  protected readonly hasMore = signal(true);
  private n = 100;

  protected readonly items = signal<TngNotificationItem[]>([
    { id: 1, title: 'Invoice 1042 was paid', text: 'Acme Ltd paid $1,200.00.', time: ago(12), read: false, severity: 'success' },
    { id: 2, title: 'New sign-in from Chrome on Windows', text: 'If this was not you, change your password.', time: ago(95), read: false, severity: 'warning' },
    { id: 3, title: 'Weekly report is ready', time: ago(60 * 26), read: true, link: '#reports', icon: 'chart' },
    { id: 4, title: 'Payment failed', text: 'The card ending 4242 was declined.', time: ago(60 * 30), read: false, severity: 'danger' },
    { id: 5, title: 'Welcome to Tesserang', time: ago(60 * 24 * 9), read: true },
  ]);

  protected readonly bellItems = computed(() => tngToBellNotifications(this.items(), Date.now(), 'en'));

  protected addOne(): void {
    this.items.set([{ id: ++this.n, title: 'New comment on Roadmap', text: 'Asha Rao: shall we move this to Q3?', time: new Date(), read: false }, ...this.items()]);
  }

  protected more(): void {
    this.loading.set(true);
    setTimeout(() => {
      this.items.update((l) => [...l, { id: ++this.n, title: 'Archived export finished', time: ago(60 * 24 * 14), read: true }]);
      this.loading.set(false);
      this.hasMore.set(false);
    }, 600);
  }

  protected markAll(): void {
    this.items.update((l) => l.map((i) => ({ ...i, read: true })));
  }

  protected readonly basicCode = `<tng-notification-list
  [(items)]="items"
  [(filter)]="filter"
  [hasMore]="hasMore()"
  [loading]="loading()"
  (loadMore)="loadOlder()"
  (itemClicked)="open($event)"
  (dismissed)="remove($event)"
  (unreadCountChange)="badge.set($event)" />`;
  protected readonly basicTs = `import { TngNotificationItem, TngNotificationList } from 'tesserang';

@Component({ imports: [TngNotificationList], templateUrl: './inbox.html' })
export class Inbox {
  items = signal<TngNotificationItem[]>([
    { id: 1, title: 'Invoice 1042 was paid', text: 'Acme Ltd paid $1,200.00.', time: new Date(), read: false, severity: 'success' },
    { id: 2, title: 'Weekly report is ready', time: new Date(Date.now() - 26 * 3600000), read: true, link: '/reports' },
  ]);
}`;
  protected readonly bellCode = `<tng-notification-bell [items]="bellItems()" (markAllRead)="markAll()" />`;
  protected readonly bellTs = `import { tngToBellNotifications } from 'tesserang';

// the bell shows an already formatted time, the list a real date
bellItems = computed(() => tngToBellNotifications(this.items(), Date.now()));`;
  protected readonly emptyCode = `<tng-notification-list [items]="[]" emptyLabel="You have no notifications" />`;
}
