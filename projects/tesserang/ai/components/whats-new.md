# What's new

> A changelog popup that shows only unseen entries.

- Docs page: https://tesserang.dev/whats-new
- Category: Overlay
- Selectors: `tng-whats-new`
- Classes: `TngWhatsNew`
- Import from: `tesserang`

## Overview

A changelog popup. It lists release notes, remembers which ones the visitor has seen and puts an unseen count on its trigger button. Demos save under their own `docs-demo-*` keys.

## When to use

Use what's new when you need this: a changelog popup that shows only unseen entries.

## When not to use

If this is not quite what you need, look at: [Changelog](https://tesserang.dev/components/changelog.md) (a release notes timeline with versions, change types and filters); [Dialog and drawer](https://tesserang.dev/components/dialog.md) (modal windows, confirmation prompts and side panels); [Product tour](https://tesserang.dev/components/tour.md) (highlight parts of the page step by step to guide new users).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngWhatsNew } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-whats-new [entries]="entries" storageKey="my-app-whats-new" (seen)="onSeen($event)" />
```

```ts
import { Component } from '@angular/core';
import { TngWhatsNew } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngWhatsNew],
  template: `
    <tng-whats-new [entries]="entries" storageKey="my-app-whats-new" (seen)="onSeen($event)" />
  `,
})
export class Example {
  protected readonly entries = []; // your data
  protected onSeen(): void {
    // your code
  }
}
```

## More examples

### onlyUnseen

```html
<tng-whats-new [entries]="entries" [onlyUnseen]="true" triggerLabel="New for you" />
```

### Dialog mode

```html
<button (click)="open.set(true)">Release notes</button>
<tng-whats-new [entries]="entries" [showTrigger]="false" [(open)]="open" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngWhatsNew (`tng-whats-new`)

Import: `import { TngWhatsNew } from 'tesserang';`

A changelog popup. Lists release notes, remembers which ones the visitor has seen (in localStorage) and shows a badge with the unseen count on its trigger button. Newest entries first. With `showTrigger` the list opens in a popover under the button; without it the list opens in a dialog that you open with `[(open)]`. Closing the list marks what was shown as seen unless `markSeenOnClose` is off.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `entries` | `TngWhatsNewEntry[]` | `[]` | The changelog, newest first. |
| `storageKey` | `string` | `'tng-whats-new'` | localStorage key the seen entries are remembered under. |
| `onlyUnseen` | `boolean` | `false` | List only entries the visitor has not seen. |
| `showTrigger` | `boolean` | `true` | Show the button (with the unseen badge) that opens the list in a popover. Without it the list opens in a dialog. |
| `markSeenOnClose` | `boolean` | `true` | Mark the listed entries as seen when the list closes. |
| `autoOpen` | `boolean` | `false` | Open once by itself on load when there is something unseen. |
| `locale` | `string` | `''` | Language for dates, for example `en-GB`. The browser language when empty. |
| `title` | `string` | `"What's new"` | Heading of the list. |
| `triggerLabel` | `string` | `"What's new"` | Visible text of the trigger button. |
| `unseenText` | `string` | `'{count} unread'` | Accessible suffix of the trigger when entries are unseen; `{count}` is replaced. |
| `markAllLabel` | `string` | `'Mark all as read'` | Text of the action that marks everything seen. |
| `emptyLabel` | `string` | `"You're all caught up."` | Text shown when there is nothing to list. |
| `linkLabel` | `string` | `'Learn more'` | Text of each entry's link. |
| `unreadLabel` | `string` | `'Unread'` | Screen reader text beside the dot of an unseen entry. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the dialog close button (dialog mode). |
| `tagLabels` | `Record<TngWhatsNewTag, string>` | `{ new: 'New', improved: 'Improved', fixed: 'Fixed' }` | Names of the tags. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(open)]` | `boolean` | `false` | Whether the list is open. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(seen)` | `string[]` | Emits the ids that were newly marked as seen. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `markAllRead` | `(): void` | Marks every entry as seen and emits `seen` with the newly marked ids. |
| `resetSeen` | `(): void` | Forgets what was seen, so every entry counts as unseen again. |

## Accessibility and keyboard

- The trigger is a button with `aria-haspopup="dialog"` and `aria-expanded`; its name includes the unseen count ("What's new, 2 unread"), the visible badge is hidden from assistive technology.
- The list is a named, focusable scroll region so keyboard users can scroll it with the arrow keys; unseen entries carry a visually hidden "Unread".
- `Escape` closes the popover or dialog and focus returns to the trigger (or whatever opened the dialog). The dialog traps focus.
- On narrow screens the trigger shows only the bell and badge, and the popover fits the viewport width.

## Related

- [Changelog](https://tesserang.dev/components/changelog.md): A release notes timeline with versions, change types and filters.
- [Dialog and drawer](https://tesserang.dev/components/dialog.md): Modal windows, confirmation prompts and side panels.
- [Product tour](https://tesserang.dev/components/tour.md): Highlight parts of the page step by step to guide new users.

---

Source of truth: https://tesserang.dev/whats-new (this file is generated by `tools/gen-llm.mjs`).
