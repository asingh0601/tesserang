# Activity feed

> A step by step history of what happened and who did it.

- Docs page: https://tesserang.dev/activity-feed
- Category: Display
- Selectors: `tng-activity-feed`
- Classes: `TngActivityFeed`
- Import from: `tesserang`

## Overview

A vertical history of who did what and when, grouped by day, with collapsible detail and a Show more limit.

## When to use

Use activity feed when you need this: a step by step history of what happened and who did it.

## When not to use

If this is not quite what you need, look at: [Order tracking](https://tesserang.dev/components/order-tracking.md) (a shipment timeline with status, dates and carrier events); [Changelog](https://tesserang.dev/components/changelog.md) (a release notes timeline with versions, change types and filters); [Notification list](https://tesserang.dev/components/notification-list.md) (a notification centre list with read, unread and grouping).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngActivityFeed } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-activity-feed [items]="items" [groupByDay]="false" [limit]="0" label="Recent changes" />
```

```ts
import { Component } from '@angular/core';
import { TngActivityFeed } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngActivityFeed],
  template: `
    <tng-activity-feed [items]="items" [groupByDay]="false" [limit]="0" label="Recent changes" />
  `,
})
export class Example {
  protected readonly items = []; // your data
}
```

## More examples

### Grouped by day with a limit

```html
<tng-activity-feed [items]="items" [limit]="5" [(expanded)]="expanded" />
```

```ts
import { TngActivity, TngActivityFeed } from 'tesserang';

@Component({ imports: [TngActivityFeed], templateUrl: './history.html' })
export class History {
  expanded = signal(false);
  items: TngActivity[] = [
    { id: 1, actor: 'Asha Rao', action: 'merged', target: 'PR #212', time: new Date(), icon: 'check', tone: 'success',
      detail: 'Squashed 4 commits into main.' },
    { id: 2, actor: 'Deploy bot', action: 'failed to deploy', target: 'production', time: new Date(Date.now() - 27 * 3600000), tone: 'danger' },
  ];
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngActivityFeed (`tng-activity-feed`)

Import: `import { TngActivityFeed } from 'tesserang';`

A vertical history of who did what and when, grouped by day, with collapsible details and a Show more limit.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngActivity[]` | `[]` | The activities, newest first. |
| `limit` | `number` | `10` | How many activities show before the Show more button; 0 shows all. |
| `groupByDay` | `boolean` | `true` | Groups the list under day headings (Today, Yesterday, then the date). |
| `now` | `TngTimeValue` | `undefined` | The current time, for grouping and relative times; defaults to the real clock. |
| `locale` | `string` | `undefined` | Locale for dates and relative times, for example en-GB; defaults to the browser locale. |
| `label` | `string` | `'Activity'` | Accessible name of the feed. |
| `todayLabel` | `string` | `'Today'` | Heading of today's group. |
| `yesterdayLabel` | `string` | `'Yesterday'` | Heading of yesterday's group. |
| `showMoreLabel` | `string` | `'Show {count} more'` | Label of the Show more button; `{count}` is replaced by the number of hidden activities. |
| `showLessLabel` | `string` | `'Show less'` | Label of the button that collapses the list again. |
| `showDetailsLabel` | `string` | `'Show details'` | Label of the button that reveals the detail of an activity. |
| `hideDetailsLabel` | `string` | `'Hide details'` | Label of the button that hides the detail of an activity. |
| `emptyLabel` | `string` | `'No activity yet'` | Text shown when there is no activity. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(expanded)]` | `boolean` | `false` | Two-way flag: true while all activities are shown. |

## Accessibility and keyboard

- Days are headings above ordered lists; markers are decorative, and the tone is never the only cue because the text states the action.
- Show details and Show more are buttons with `aria-expanded`; Show details also sets `aria-controls` while open.
- All labels (Today, Yesterday, Show more with a count placeholder) are inputs you can translate.

## Related

- [Order tracking](https://tesserang.dev/components/order-tracking.md): A shipment timeline with status, dates and carrier events.
- [Changelog](https://tesserang.dev/components/changelog.md): A release notes timeline with versions, change types and filters.
- [Notification list](https://tesserang.dev/components/notification-list.md): A notification centre list with read, unread and grouping.

---

Source of truth: https://tesserang.dev/activity-feed (this file is generated by `tools/gen-llm.mjs`).
