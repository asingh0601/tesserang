# Saved views

> Save, name, share and restore grid filters, sorts and columns.

- Docs page: https://tesserang.dev/saved-views
- Category: Data
- Selectors: `tng-saved-views`
- Classes: `TngSavedViews`
- Import from: `tesserang`

## Overview

Let people keep named snapshots of a list or grid: filters, sort, columns, grouping and search. `tng-saved-views` is a menu button that lists the views (with default, personal and shared flags) and can save, update, rename, duplicate, delete, make default and reset them. It knows nothing about your list: you give it the current `state` (any JSON-safe object) and apply a view's state yourself from `(viewApplied)`. A dot shows while the current state differs from the applied view.

## When to use

Use saved views when you need this: save, name, share and restore grid filters, sorts and columns.

## When not to use

If this is not quite what you need, look at: [Data grid](https://tesserang.dev/components/grid.md) (virtual scrolling, sorting, filters, selection, column tools and CSV export); [Filter builder](https://tesserang.dev/components/filter-builder.md) (an and/or rule editor that builds a query for a grid or an API); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Dashboard grid](https://tesserang.dev/components/dashboard-grid.md) (a grid of widgets you drag and resize, with layout save and restore).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSavedViews } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-saved-views [state]="state()" [store]="store" allowShared (viewApplied)="apply($event)" />
```

```ts
import { Component } from '@angular/core';
import { TngSavedViews } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngSavedViews],
  template: `
    <tng-saved-views [state]="state()" [store]="store" allowShared (viewApplied)="apply($event)" />
  `,
})
export class Example {
  protected readonly store = []; // your data
  protected apply(): void {
    // your code
  }
}
```

## More examples

### Views of a product list

```html
<tng-saved-views
  [state]="state()"
  [defaultState]="defaultState"
  storageKey="product-views"
  allowShared
  (viewApplied)="apply($event)"
  (viewReset)="set($event)" />
```

```ts
interface ListState { search: string; category: string; sort: 'name' | 'price' }

state = computed<ListState>(() => ({ search: this.search(), category: this.category(), sort: this.sort() }));
defaultState: ListState = { search: '', category: 'All', sort: 'name' };

apply(view: TngSavedView) {
  const s = view.state as ListState;
  this.search.set(s.search);
  this.category.set(s.category);
  this.sort.set(s.sort);
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSavedViews (`tng-saved-views`)

Import: `import { TngSavedViews } from 'tesserang';`

Manages named views of a list or grid state. A menu button lists the views (default, personal and shared flags) with actions on the applied view: save changes, rename, duplicate, make default, delete and reset. You hand it the current `state` (any JSON-safe object); it applies a view by emitting `viewApplied`, and shows a dot while the current state differs from the applied view. Views persist in localStorage under `storageKey`, or through a `store` object (sync or async) so an app can use a server.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `state` | `unknown` | `null` | The current state of the list or grid (any JSON-safe object); compared with the applied view to show the modified dot. |
| `defaultState` | `unknown` | `undefined` | The state "Reset" applies, and the one compared against while no view is applied. Leave unset to hide the dot then. |
| `storageKey` | `string` |  | localStorage key the views are kept under; ignored when `store` is set. |
| `store` | `TngSavedViewsStore` |  | Keeps the views somewhere else, for example on a server; its methods may return promises. |
| `applyDefaultOnLoad` | `boolean` | `true` | Applies the default view once, after the saved views have loaded. |
| `allowShared` | `boolean` | `false` | Offers a "Share with others" option when saving. |
| `maxNameLength` | `number` | `40` | Longest view name allowed. |
| `disabled` | `boolean` | `false` | Disables the menu button. |
| `ariaLabel` | `string` |  | Accessible name of the menu (defaults to the "Saved views" label). |
| `labels` | `Partial<TngSavedViewsLabels>` | `{}` | Texts of the button, menu, dialogs and announcements; give only the ones you want to change. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(views)]` | `TngSavedView[]` | `[]` | The saved views (two-way). Loaded from `store` or localStorage when one is set. |
| `[(activeId)]` | `string` | `null` | Id of the applied view (two-way); null when none is applied. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(viewApplied)` | `TngSavedView` | Emits the view when the user applies it (or when the default view is applied on load). Set your grid state from `view.state`. |
| `(viewSaved)` | `TngSavedView` | Emits the view after it was created, updated, renamed, duplicated or made default or not default. |
| `(viewDeleted)` | `TngSavedView` | Emits the view after it was deleted. |
| `(viewReset)` | `unknown` | Emits the `defaultState` when the user resets: set your grid back to it. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `openMenu` | `(): void` | Opens the menu. |
| `closeMenu` | `(refocus = true): void` | Closes the menu and returns focus to the button. |
| `apply` | `(view: TngSavedView, announce = true): void` | Applies a view: marks it active and emits `viewApplied`. |
| `reset` | `(): void` | Forgets the applied view and emits `viewReset` with the `defaultState`. |

## Accessibility and keyboard

- The button opens a `menu` (`aria-haspopup`, `aria-expanded`). Views are `menuitemradio` items, the applied one is checked.
- Arrow Up and Down (or Enter on the closed button) open it and move between items, Home and End jump to the ends, Escape closes it and returns focus to the button.
- Naming and deleting use a modal dialog: the name field is focused, Enter saves, Escape cancels, focus returns to the button. Names must be non-empty, unique and at most `maxNameLength` long; the error is announced as an alert.
- A polite live region announces saved, updated, renamed, deleted, applied and reset. The modified dot has a text alternative.
- Every text is part of the `labels` input. The menu and dialog fit a 390px screen.
- With a `storageKey` the views are read from and written to localStorage; a failing or missing storage is ignored. With a `store` object (`get()` and `set(views)`, each returning a value or a promise) an app can keep them on a server. A failed save is announced and the views stay in memory. The two-way `views` and `activeId` models let you drive the component yourself.

## Related

- [Data grid](https://tesserang.dev/components/grid.md): Virtual scrolling, sorting, filters, selection, column tools and CSV export.
- [Filter builder](https://tesserang.dev/components/filter-builder.md): An and/or rule editor that builds a query for a grid or an API.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Dashboard grid](https://tesserang.dev/components/dashboard-grid.md): A grid of widgets you drag and resize, with layout save and restore.

---

Source of truth: https://tesserang.dev/saved-views (this file is generated by `tools/gen-llm.mjs`).
