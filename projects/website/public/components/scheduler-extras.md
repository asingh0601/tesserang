# Scheduler, slot picker, lightbox and comments: extras

> #event template, resources, range-driven slot loading, embeds and comment extras.

- Docs page: https://tesserang.dev/scheduler-extras
- Category: Data
- Selectors: `tng-scheduler`, `tng-slot-picker`, `tng-lightbox`, `tng-comment-thread`
- Classes: `TngScheduler`, `TngSlotPicker`, `TngLightbox`, `TngCommentThread`
- Import from: `tesserang/planning`, `tesserang`, `tesserang/media`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use scheduler, slot picker, lightbox and comments: extras when you need this: #event template, resources, range-driven slot loading, embeds and comment extras.

## When not to use

If this is not quite what you need, look at: [Scheduler](https://tesserang.dev/components/scheduler.md) (month, week and day calendar views with events); [Comment thread](https://tesserang.dev/components/comment-thread.md) (nested comments with replies, edit and delete); [Date picker](https://tesserang.dev/components/datepicker.md) (single dates and ranges with limits, locales and inline mode); [Email builder](https://tesserang.dev/components/email-builder.md) (drag and drop blocks to design an email and export email safe HTML).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngScheduler } from 'tesserang/planning';
import { TngSlotPicker, TngCommentThread } from 'tesserang';
import { TngLightbox } from 'tesserang/media';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-scheduler [events]="events()" [date]="day" view="day" [slotMinutes]="15" [hourStart]="8" [hourEnd]="18" [views]="['day', 'agenda']" />
```

```ts
import { Component } from '@angular/core';
import { TngScheduler } from 'tesserang/planning';

@Component({
  selector: 'app-example',
  imports: [TngScheduler],
  template: `
    <tng-scheduler [events]="events()" [date]="day" view="day" [slotMinutes]="15" [hourStart]="8" [hourEnd]="18" [views]="['day', 'agenda']" />
  `,
})
export class Example {
  protected readonly day = []; // your data
}
```

## More examples

### scheduler-extras.scheduler.demo

```html
<tng-scheduler view="month" [events]="events" [resources]="resources()"
  [resourceColors]="{ court: '#7c3aed', office: '#0d9488' }" (eventPick)="open($event)">
  <ng-template #event let-e let-compact="compact">
    <span>{{ e.title }}@if (!compact) { <small> {{ e.start.getHours() }}:00</small> }</span>
  </ng-template>
</tng-scheduler>
```

```ts
resources = signal<string[] | null>(null);   // null shows everything
events: TngSchedulerEvent[] = [
  { id: 1, title: 'Hearing', start, end, resource: 'court', className: 'needs-ack', muted: false },
];
open(p: TngSchedulerEventPick) { /* p.event and p.anchor (a DOMRect) to place a popover */ }
```

### scheduler-extras.slot.demo

```html
<tng-slot-picker [generator]="generator" [loading]="loading()" (visibleRangeChange)="load($event)" />
```

```ts
load(r: TngSlotVisibleRange) {   // { start, end, anchor, view }
  this.loading.set(true);
  this.api.slots(r.start, r.end).subscribe((s) => { this.slots.set(s); this.loading.set(false); });
}
```

### scheduler-extras.lightbox.demo

```html
<tng-lightbox [items]="items" [(open)]="open" />
<!-- items: [{ src: 'https://www.youtube.com/watch?v=ID', type: 'embed', caption: 'Hosted video' }] -->
```

```ts
items: TngLightboxItem[] = [
  { src: 'https://www.youtube.com/watch?v=ID', type: 'embed', caption: 'Hosted video' },
  // embedUrl: 'https://www.youtube.com/embed/ID' when it differs from src
];
// allowedEmbedHosts defaults to YouTube and Vimeo; embedPrivacy is on by default.
```

### scheduler-extras.comments.demo

```html
<tng-comment-thread [(comments)]="comments" [(draftData)]="draft" [flat]="true" [submitHandler]="save" currentUserId="me">
  <ng-template #composerExtras let-data let-set="set">
    <label><input type="checkbox" [checked]="data?.internal === true" (change)="set({ internal: $any($event.target).checked })" /> Internal note</label>
  </ng-template>
  <ng-template #author let-c let-a="author"><strong>{{ a.name }}</strong></ng-template>
</tng-comment-thread>
```

```ts
save = (d: TngCommentDraft) => this.api.post(d.text, d.data);   // resolve a comment, false to cancel, reject to keep the text
// comments carry badge ('Internal') and flagged (tinted) fields
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngScheduler (`tng-scheduler`)

Import: `import { TngScheduler } from 'tesserang/planning';`

A calendar with month, week, day and agenda views. Events are placed from the `events` input and are never changed: edits (drag, resize, Alt+arrow keys) are reported through `eventChange` and the host applies them. All dates are local time of the browser; no time zone conversion is done. Keyboard: arrows move between cells, Home and End jump along the row or day, PageUp and PageDown change the period, Enter selects a cell, Alt+arrows move a focused event and Alt+Shift+Up or Down resize it.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `events` | `TngSchedulerEvent[]` | `[]` | Events to show. The array and its events are never changed by the component. |
| `views` | `TngSchedulerView[]` | `['month', 'week', 'day', 'agenda']` | Views offered in the view switcher, in order. |
| `firstDayOfWeek` | `number` | `0` | First day of the week, 0 for Sunday to 6 for Saturday. |
| `locale` | `string` |  | BCP 47 locale for names and times; defaults to the `lang` of the page. |
| `hourStart` | `number` | `0` | First hour (0 to 23) shown in the week and day views. |
| `hourEnd` | `number` | `24` | Hour (1 to 24) where the week and day views end. |
| `slotMinutes` | `number` | `30` | Length of one time slot in minutes; drags snap to it. |
| `editable` | `boolean` | `false` | Lets users drag events to move them and drag the bottom edge to resize them. |
| `selectable` | `boolean` | `true` | Lets users click or drag over empty cells to pick a range (`slotSelect`). |
| `nowIndicator` | `boolean` | `true` | Shows a line at the current time in the week and day views. |
| `maxEventsPerDay` | `number` | `3` | Most event rows shown in one month cell before "+N more". |
| `agendaDays` | `number` | `30` | Number of days the agenda view lists, starting at the focus date. |
| `resourceColors` | `Record<string, string>` | `{}` | Colours by `resource` key, used when an event has no colour of its own. |
| `ariaLabel` | `string` | `'Calendar'` | Accessible name of the toolbar. |
| `todayLabel` | `string` | `'Today'` | Label of the button that jumps to today. |
| `monthLabel` | `string` | `'Month'` | Label of the month view button. |
| `weekLabel` | `string` | `'Week'` | Label of the week view button. |
| `dayLabel` | `string` | `'Day'` | Label of the day view button. |
| `agendaLabel` | `string` | `'Agenda'` | Label of the agenda view button. |
| `previousLabel` | `string` | `'Previous'` | Accessible name of the previous period button. |
| `nextLabel` | `string` | `'Next'` | Accessible name of the next period button. |
| `allDayLabel` | `string` | `'All day'` | Label of the all-day row and all-day events. |
| `moreLabel` | `string` | `'more'` | Word after the count in the "+N more" button. |
| `emptyLabel` | `string` | `'No events in this period'` | Text of the agenda when no event is in the period. |
| `viewsLabel` | `string` | `'View'` | Accessible name of the view switcher group. |
| `closeLabel` | `string` | `'Close'` | Accessible name of the button that closes the "more" popover. |
| `resources` | `readonly string[]` | `null` | Only events with one of these `resource` keys are shown; null (default) shows all. An event without a resource is hidden when this list is set. |
| `scrollToHour` | `number` | `null` | Hour (0 to 24, fractions allowed) the week and day views scroll to when they open or the view changes, while the rest of the day stays reachable by scrolling. Unset scrolls to 8:00. |
| `dragPointer` | `'mouse' \| 'any'` | `'any'` | Which pointers may drag or resize events: `any` (default; touch needs a long press) or `mouse` (touch and pen never start a drag, so the page can offer its own "Move to..." action). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(date)]` | `Date` | `new Date()` | Focus date; the visible period is the one containing it. |
| `[(view)]` | `TngSchedulerView` | `'month'` | Current view: month, week, day or agenda. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(eventClick)` | `TngSchedulerEvent` | Emits the event the user clicked, pressed Enter on, or picked in the "more" popover. |
| `(eventPick)` | `TngSchedulerEventPick` | Like `eventClick`, with the chip's screen rectangle so you can anchor your own popover to it. |
| `(slotSelect)` | `TngSchedulerSlot` | Emits the range picked by clicking or dragging over empty cells, or by pressing Enter on a cell. |
| `(eventChange)` | `TngSchedulerEventChange` | Emits the new start and end after an event was dragged, resized or moved by keyboard. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#event` | `ng-template` | Template (`#event`) that replaces the content of every event chip. Context: `$implicit` is the event, `view` the current view, `compact` true where space is tight (month bars, short blocks). The chip itself (colour, position, `className`, `muted`, click, drag) stays the scheduler's. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `scrollToHourNow` | `(hour: number): void` | Scrolls the week or day view so `hour` (0 to 24, fractions allowed) is at the top of the time grid. Does nothing in other views or when the grid does not scroll. |
| `goToday` | `(): void` | Moves the focus date to today. |
| `step` | `(dir: number): void` | Moves the visible period one step back (-1) or forward (1). |

### TngSlotPicker (`tng-slot-picker`)

Import: `import { TngSlotPicker } from 'tesserang';`

A booking time picker: choose a day (week strip or month calendar), then a free slot. Slots come from an array or from a generator configuration, are shown in a time zone you choose (Intl only, daylight saving safe) and the choice is an ISO string. Keyboard: arrows move between days or slots (roving tabindex), Enter or Space picks, Page Up and Page Down change week or month.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `naive` | `boolean` | `false` | Works in plain local clock time with no time zone (default `false`): slots, `value` and `slotSelect` use `yyyy-mm-ddTHH:mm` with no offset, a Date counts as its local clock time, and the zone line is hidden. |
| `showDayCount` | `boolean` | `false` | Shows the number of free times on each day button instead of the dot (default `false`). |
| `groupByPeriod` | `boolean` | `false` | Splits the times of a day into a morning and an afternoon group (default `false`). |
| `amLabel` | `string` | `'Morning'` | Heading of the morning group. |
| `pmLabel` | `string` | `'Afternoon'` | Heading of the afternoon group. |
| `slots` | `readonly TngSlot[]` | `[]` | The slots to offer, when you list them yourself (each `start` and `end` as ISO string, Date or milliseconds). |
| `generator` | `TngSlotGenerator` | `null` | Generates the slots from working hours, duration, buffer, step, breaks and exclusions instead of `slots`. |
| `view` | `'week' \| 'month'` | `'week'` | How days are chosen: a seven day strip or a month calendar. |
| `weekStart` | `number` | `1` | First day of the week, 0 = Sunday ... 6 = Saturday. |
| `hourFormat` | `12 \| 24 \| 'auto'` | `'auto'` | Clock style: 12, 24, or `auto` to follow the locale. |
| `timeZoneOptions` | `readonly string[]` | `[]` | Zones offered in a selector under the picker; with fewer than two the zone is only displayed. |
| `showTimeZone` | `boolean` | `true` | Shows the time zone line. |
| `locale` | `string` |  | Locale for dates and times; defaults to the application locale. |
| `disabledDates` | `readonly (string \| Date \| TngSlotDisabledDate)[]` | `[]` | Days that cannot be chosen, as `yyyy-mm-dd`, Dates, or objects with a reason. |
| `disabledSlots` | `readonly TngSlotDisabledSlot[]` | `[]` | Slots that cannot be chosen, by start instant, with an optional reason. |
| `disablePast` | `boolean` | `true` | Hides slots that already started and disables earlier days. |
| `now` | `string \| number \| Date` | `null` | The current moment; set it in tests or to freeze the picker. Defaults to the clock. |
| `minDate` | `string \| Date` | `null` | First selectable day (`yyyy-mm-dd` or Date). |
| `maxDate` | `string \| Date` | `null` | Last selectable day (`yyyy-mm-dd` or Date). |
| `showEnd` | `boolean` | `false` | Shows the end time next to each start. |
| `disabled` | `boolean` | `false` | Disables the whole picker. |
| `ariaLabel` | `string` | `'Choose a day'` | Accessible name of the day chooser. |
| `zoneLabel` | `string` | `'Times shown in'` | Text before the time zone ("Times shown in"). |
| `prevLabel` | `string` | `'Previous'` | Accessible name of the previous week or month button. |
| `nextLabel` | `string` | `'Next'` | Accessible name of the next week or month button. |
| `slotsLabel` | `string` | `'Available times'` | Accessible name of the list of times. |
| `daysLabel` | `string` | `'Days'` | Accessible name of the group of day buttons. |
| `emptyText` | `string` | `'No times available on this day.'` | Shown when the chosen day has no slots. |
| `dayDisabledText` | `string` | `'This day is not available.'` | Shown when the chosen day is disabled and has no reason of its own. |
| `fullText` | `string` | `'Full'` | Label of a slot that has no places left. |
| `spotsText` | `(places: number) => string` | `DEFAULT_SPOTS` | Describes a slot's remaining places, for example "3 left". |
| `unavailableText` | `string` | `'unavailable'` | Words added to a slot's accessible name when it cannot be chosen. |
| `dayAnnounce` | `(date: string, count: number) => string` | `DEFAULT_DAY_ANNOUNCE` | Spoken and used as a day button's name when it has slots; receives the date text and the number of times. |
| `loading` | `boolean` | `false` | Shows a loading message instead of the times of the chosen day and marks the picker busy; set it while you fetch slots. |
| `loadingText` | `string` | `'Loading times...'` | Text shown while `loading` is set. |
| `error` | `string \| boolean` | `false` | A failure to load slots: `true` or a message. Shows the message with a Retry button instead of the times; falsy hides it. |
| `errorText` | `string` | `'Could not load times.'` | Text of the default error message when `error` is `true`. |
| `retryLabel` | `string` | `'Try again'` | Label of the Retry button. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string` | `null` | The chosen slot start as an ISO string (UTC), or `yyyy-mm-ddTHH:mm` with no offset when `naive` is on; null when none. Two-way bindable. |
| `[(timeZone)]` | `string` | `''` | IANA time zone times are shown in; empty uses the browser's. Two-way bindable so a zone selector can change it. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(slotSelect)` | `TngSlotSelection` | Emits the chosen slot (start, end, capacity, time zone) when the user picks one. |
| `(daySelect)` | `string` | Emits the day (`yyyy-mm-dd` in the displayed zone) when the user picks one. |
| `(visibleRangeChange)` | `TngSlotVisibleRange` | Emits the first and last visible day when the picker first renders and whenever the visible week or month changes (arrows, keyboard, a picked day in another month, a time zone change). Load the slots of that range in the handler and set `loading` meanwhile. |
| `(retry)` | `void` | Emits when the Retry button of the default error display is pressed (or `retry()` of the `#error` template is called). |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#error` | `ng-template` | Template (`#error`) that replaces the default error display. Context: `$implicit` is the `error` value, `retry()` emits `retry`. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `shift` | `(dir: number): void` | Moves the visible week or month by `dir` (-1 or 1) without changing the chosen day. |
| `setZone` | `(zone: string): void` | Sets the displayed time zone (ignored when it is not a valid IANA name). |

### TngLightbox (`tng-lightbox`)

Import: `import { TngLightbox } from 'tesserang/media';`

A full-screen viewer for a list of pictures (and optionally videos): open it at any index, step with the buttons, the keys or a swipe, zoom with the wheel (Ctrl), a double tap or a pinch, drag to pan when zoomed, and follow along in the thumbnail strip. It locks page scroll, traps focus, returns focus to the trigger on close and announces "Image 2 of 8" to screen readers.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngLightboxItem[]` | `[]` | The pictures (and videos) to show. |
| `showThumbnails` | `boolean` | `true` | Show the strip of thumbnails under the picture. |
| `loop` | `boolean` | `false` | Wrap round from the last item to the first and back. |
| `zoomable` | `boolean` | `true` | Allow zoom (wheel with Ctrl, double tap, pinch, buttons, keys) and panning. |
| `maxZoom` | `number` | `4` | The largest zoom factor. |
| `preload` | `number` | `1` | How many items on each side of the shown one to load in advance. |
| `closeOnBackdrop` | `boolean` | `true` | Close when the empty area around the picture is clicked or tapped. |
| `showDownload` | `boolean` | `false` | Show a download button for the shown item. |
| `showOpenOriginal` | `boolean` | `false` | Show an "open original in a new tab" button for the shown item. |
| `allowedEmbedHosts` | `readonly string[]` | `tngLightboxDefaultEmbedHosts` | Hosts an `embed` item may be loaded from (an entry also allows its sub-domains). Default: YouTube and Vimeo. Your Content-Security-Policy `frame-src` must allow the host that is loaded. |
| `embedPrivacy` | `boolean` | `true` | Privacy mode for embeds (default on): YouTube loads from `youtube-nocookie.com` and Vimeo gets `dnt=1`, so no tracking cookies are set until the viewer plays the video. |
| `labels` | `Partial<TngLightboxLabels>` | `{}` | Replaces some or all of the English texts, for translation. |
| `tngLightboxTrigger` (required) | `TngLightbox` |  | The lightbox to open (a template reference such as `#lb`). |
| `tngLightboxIndex` | `number` | `0` | The index to open it at. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(open)]` | `boolean` | `false` | Whether the viewer is open; two-way bindable. |
| `[(index)]` | `number` | `0` | Index of the shown item; two-way bindable. An index outside the list is moved to the nearest valid one. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemLoad)` | `{ index: number; item: TngLightboxItem }` | Emits when the picture of an item has loaded. |
| `(itemError)` | `{ index: number; item: TngLightboxItem }` | Emits when the picture of an item could not be loaded. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `show` | `(index = 0): void` | Opens the viewer at an index (the first item by default). |
| `hide` | `(): void` | Closes the viewer. |
| `next` | `(): void` | Shows the next item (the first one after the last when `loop` is set). |
| `previous` | `(): void` | Shows the previous item (the last one before the first when `loop` is set). |
| `goTo` | `(index: number): void` | Shows the item at an index; an index outside the list is moved to the nearest valid one. |
| `zoomBy` | `(factor: number, px = 0, py = 0): void` | Multiplies the zoom by a factor around the middle of the picture; 1 or less goes back toward the fitted size. |
| `resetZoom` | `(): void` | Goes back to the fitted size. |

### TngCommentThread (`tng-comment-thread`)

Import: `import { TngCommentThread } from 'tesserang';`

A nested comment thread with a composer, replies, edit and delete for the current user's own comments, relative times, and collapsing of long lists. The text is rendered as plain text (links are built as DOM nodes, never as HTML). The component never mutates what you pass in: it writes a new array to `comments`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `currentUserId` | `string \| number` | `null` | Id of the signed-in user. Comments whose author id matches can be edited and deleted. |
| `currentUserName` | `string` | `'You'` | Display name used for comments the user posts. |
| `currentUserAvatar` | `string` | `undefined` | Picture URL used for comments the user posts. |
| `maxDepth` | `number` | `4` | How many levels of replies may nest; a comment at the last level has no Reply button. |
| `collapseAfter` | `number` | `5` | Lists longer than this show a "Show more" button for the rest; 0 shows every comment. |
| `linkify` | `boolean` | `true` | Turns http and https URLs in the text into links. |
| `readonly` | `boolean` | `false` | Hides the composer and every action, leaving a read-only thread. |
| `locale` | `string` | `undefined` | Locale for relative times and dates, for example en-GB; defaults to the browser locale. |
| `label` | `string` | `'Comments'` | Accessible name of the thread. |
| `composerLabel` | `string` | `'Add a comment'` | Accessible name of the new comment field. |
| `placeholder` | `string` | `'Write a comment...'` | Placeholder of the new comment field. |
| `replyPlaceholder` | `string` | `'Write a reply...'` | Placeholder of the reply field. |
| `postLabel` | `string` | `'Post'` | Label of the button that sends a comment or reply. |
| `submitHandler` | `((draft: TngCommentDraft) => Promise<unknown> \| unknown)` | `null` | Saves a new comment or reply on your server. The comment is added only after the promise resolves (a `false` result cancels it, a comment object replaces it); a rejection keeps the text and shows `errorLabel`. Without it comments are added at once. |
| `sendingLabel` | `string` | `'Sending...'` | Label of the Post button while `submitHandler` runs. |
| `errorLabel` | `string` | `'Could not send. Your comment was kept.'` | Error shown when `submitHandler` rejects. |
| `flat` | `boolean` | `false` | Flat list: replies stored in the data are shown in one list in order, and no Reply button is offered. |
| `timeFormatter` | `((value: TngTimeValue) => string)` | `null` | Builds the tooltip of a comment's time (for example in the signed-in user's time zone). Default: the locale's full date. |
| `replyLabel` | `string` | `'Reply'` | Label of the Reply button. |
| `editLabel` | `string` | `'Edit'` | Label of the Edit button. |
| `deleteLabel` | `string` | `'Delete'` | Label of the Delete button. |
| `cancelLabel` | `string` | `'Cancel'` | Label of the Cancel button. |
| `saveLabel` | `string` | `'Save'` | Label of the button that saves an edit. |
| `editedLabel` | `string` | `'edited'` | Text marking an edited comment, shown in parentheses. |
| `emptyLabel` | `string` | `'No comments yet. Be the first to write one.'` | Text shown when there are no comments. |
| `confirmDeleteLabel` | `string` | `'Delete this comment?'` | Question shown before a delete is confirmed. |
| `showMoreLabel` | `string` | `'Show {count} more'` | Label of the button that reveals hidden comments; `{count}` is replaced by the number. |
| `showFewerLabel` | `string` | `'Show fewer'` | Label of the button that collapses an expanded list. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(comments)]` | `TngComment[]` | `[]` | Two-way list of top-level comments. The component writes a new array instead of changing the one you pass. |
| `[(draftData)]` | `unknown` | `undefined` | Value that a `#composerExtras` control (a checkbox such as "internal note") collects; sent as `draft.data` and stored on the new comment's `data`, then cleared. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(commentAdded)` | `TngComment` | Emits a new top-level comment after it was added to `comments`. |
| `(commentEdited)` | `TngComment` | Emits the updated comment after an edit was saved. |
| `(commentDeleted)` | `TngComment` | Emits the removed comment (with its replies) after a delete was confirmed. |
| `(replied)` | `TngCommentReply` | Emits the parent id and the new reply after a reply was added. |
| `(submitFailed)` | `unknown` | Emits when `submitHandler` rejected; the text is kept. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#composerExtras` | `ng-template` | Template (`#composerExtras`) for controls in the composer, for example a checkbox. Context: `$implicit` is the current `draftData`, `set(value)` changes it, `parentId` is the id of the comment being answered (null for the top composer). |
| `#author` | `ng-template` | Template (`#author`) that replaces the author name in a comment's header, for example with a hover card. Context: `$implicit` is the comment, `author` its author. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-slot-picker [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-slot-picker formControlName="field" />` or `<tng-slot-picker [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-slot-picker [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).

## Accessibility and keyboard

- TngScheduler: Events are placed from the `events` input and are never changed: edits (drag, resize, Alt+arrow keys) are reported through `eventChange` and the host applies them.
- TngScheduler: Keyboard: arrows move between cells, Home and End jump along the row or day, PageUp and PageDown change the period, Enter selects a cell, Alt+arrows move a focused event and Alt+Shift+Up or Down resize it.
- TngSlotPicker: Keyboard: arrows move between days or slots (roving tabindex), Enter or Space picks, Page Up and Page Down change week or month.
- TngLightbox: It locks page scroll, traps focus, returns focus to the trigger on close and announces "Image 2 of 8" to screen readers.

## Gotchas

- `TngLightbox` has required inputs: `tngLightboxTrigger`.

## Related

- [Scheduler](https://tesserang.dev/components/scheduler.md): Month, week and day calendar views with events.
- [Comment thread](https://tesserang.dev/components/comment-thread.md): Nested comments with replies, edit and delete.
- [Date picker](https://tesserang.dev/components/datepicker.md): Single dates and ranges with limits, locales and inline mode.
- [Email builder](https://tesserang.dev/components/email-builder.md): Drag and drop blocks to design an email and export email safe HTML.

---

Source of truth: https://tesserang.dev/scheduler-extras (this file is generated by `tools/gen-llm.mjs`).
