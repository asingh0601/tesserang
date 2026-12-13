# Notification list

> A notification centre list with read, unread and grouping.

- Docs page: https://tesserang.dev/notification-list
- Category: Display
- Selectors: `tng-notification-list`
- Classes: `TngNotificationList`
- Import from: `tesserang`

## Overview

A notification centre: items grouped by day, read and unread state, mark all as read, dismiss, an All and Unread filter, an empty state and a Load more button.

## When to use

Use notification list when you need this: a notification centre list with read, unread and grouping.

## When not to use

If this is not quite what you need, look at: [Header tools](https://tesserang.dev/components/header-tools.md) (language switcher, colour mode, theme colour, text size and notification bell); [Activity feed](https://tesserang.dev/components/activity-feed.md) (a step by step history of what happened and who did it); [Account blocks](https://tesserang.dev/components/auth-blocks.md) (login card, code verification, profile menu, API keys and sessions); [Pricing table](https://tesserang.dev/components/pricing-table.md) (plan cards with a billing toggle and a feature list).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngNotificationList } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-notification-list [items]="[]" emptyLabel="You have no notifications" />
```

```ts
import { Component } from '@angular/core';
import { TngNotificationList } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngNotificationList],
  template: `
    <tng-notification-list [items]="[]" emptyLabel="You have no notifications" />
  `,
})
export class Example {}
```

## More examples

### Notification centre

```html
<tng-notification-list
  [(items)]="items"
  [(filter)]="filter"
  [hasMore]="hasMore()"
  [loading]="loading()"
  (loadMore)="loadOlder()"
  (itemClicked)="open($event)"
  (dismissed)="remove($event)"
  (unreadCountChange)="badge.set($event)" />
```

```ts
import { TngNotificationItem, TngNotificationList } from 'tesserang';

@Component({ imports: [TngNotificationList], templateUrl: './inbox.html' })
export class Inbox {
  items = signal<TngNotificationItem[]>([
    { id: 1, title: 'Invoice 1042 was paid', text: 'Acme Ltd paid $1,200.00.', time: new Date(), read: false, severity: 'success' },
    { id: 2, title: 'Weekly report is ready', time: new Date(Date.now() - 26 * 3600000), read: true, link: '/reports' },
  ]);
}
```

### Same data in the header bell

```html
<tng-notification-bell [items]="bellItems()" (markAllRead)="markAll()" />
```

```ts
import { tngToBellNotifications } from 'tesserang';

// the bell shows an already formatted time, the list a real date
bellItems = computed(() => tngToBellNotifications(this.items(), Date.now()));
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngNotificationList (`tng-notification-list`)

Import: `import { TngNotificationList } from 'tesserang';`

A notification centre: items grouped by day, read and unread state, mark all as read, dismiss, an All / Unread filter, an empty state and a Load more button. It writes changes to `items` immutably and reports them through outputs.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `hasMore` | `boolean` | `false` | Shows the Load more button; set it while the server has older notifications. |
| `loading` | `boolean` | `false` | Shows the loading state of the Load more button. |
| `now` | `TngTimeValue` | `undefined` | The current time, for grouping and relative times; defaults to the real clock (set it for stable screenshots and tests). |
| `locale` | `string` | `undefined` | Locale for relative times and dates, for example en-GB; defaults to the browser locale. |
| `headingLevel` | `number` | `2` | Heading level (aria-level) of the list title; day groups use the next level. |
| `label` | `string` | `'Notifications'` | Heading of the list. |
| `todayLabel` | `string` | `'Today'` | Heading of the group of today's notifications. |
| `yesterdayLabel` | `string` | `'Yesterday'` | Heading of the group of yesterday's notifications. |
| `earlierLabel` | `string` | `'Earlier'` | Heading of the group of older notifications. |
| `allLabel` | `string` | `'All'` | Label of the All filter. |
| `unreadLabel` | `string` | `'Unread'` | Label of the Unread filter and the word read by screen readers for unread items. |
| `filterLabel` | `string` | `'Filter notifications'` | Accessible name of the filter control. |
| `markAllLabel` | `string` | `'Mark all as read'` | Label of the mark all as read button. |
| `dismissLabel` | `string` | `'Dismiss'` | Accessible name of the per item dismiss button; the title is appended. |
| `emptyLabel` | `string` | `'You have no notifications'` | Text of the empty state. |
| `emptyUnreadLabel` | `string` | `'You are all caught up'` | Text of the empty state while the Unread filter hides everything. |
| `loadMoreLabel` | `string` | `'Load more'` | Label of the Load more button. |
| `loadingLabel` | `string` | `'Loading...'` | Label of the Load more button while loading. |
| `newItemsLabel` | `string` | `'{count} new notifications'` | Announcement for new items; `{count}` is replaced by the number. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(items)]` | `TngNotificationItem[]` | `[]` | Two-way list of notifications. The component writes a new array when one is read or dismissed. |
| `[(filter)]` | `TngNotificationFilter` | `'all'` | Two-way filter: all notifications or only unread ones. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemClicked)` | `TngNotificationItem` | Emits the notification when the user activates it (it is marked read first). |
| `(markedRead)` | `(string \| number)[]` | Emits the ids of the notifications that were marked read. |
| `(markAllRead)` | `void` | Emits when the user presses mark all as read. |
| `(dismissed)` | `TngNotificationItem` | Emits the notification the user dismissed (it is already removed from `items`). |
| `(loadMore)` | `void` | Emits when the user presses Load more. |
| `(unreadCountChange)` | `number` | Emits the number of unread notifications at start and whenever it changes. |

## Accessibility and keyboard

- Each group is a heading with a list; unread items carry hidden text "Unread" and a dot that is not the only cue (bold title).
- A polite live region announces newly arrived items ("1 new notifications", translatable).
- Everything is a native button or link: Tab, Enter and Space. After a dismiss, focus moves to the next item.

## Related

- [Header tools](https://tesserang.dev/components/header-tools.md): Language switcher, colour mode, theme colour, text size and notification bell.
- [Activity feed](https://tesserang.dev/components/activity-feed.md): A step by step history of what happened and who did it.
- [Account blocks](https://tesserang.dev/components/auth-blocks.md): Login card, code verification, profile menu, API keys and sessions.
- [Pricing table](https://tesserang.dev/components/pricing-table.md): Plan cards with a billing toggle and a feature list.

---

Source of truth: https://tesserang.dev/notification-list (this file is generated by `tools/gen-llm.mjs`).
