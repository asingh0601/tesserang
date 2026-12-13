# Sortable list

> Reorder items by drag and drop or by keyboard.

- Docs page: https://tesserang.dev/sortable-list
- Category: Data
- Selectors: `tng-sortable-list`
- Classes: `TngSortableList`
- Import from: `tesserang`

## Overview

A list you reorder by dragging with a mouse, finger or pen, or with the keyboard alone. Bind `[(items)]`, render each item with an `#item` template and listen to `(reordered)` for the from and to indexes. Every keyboard step is spoken through the live announcer.

## When to use

Use sortable list when you need this: reorder items by drag and drop or by keyboard.

## When not to use

If this is not quite what you need, look at: [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md) (reorder lists, move items between two lists, chips, spinners and avatar groups); [KPI grid](https://tesserang.dev/components/kpi-grid.md) (a grid of KPI cards you reorder by drag or keyboard); [Email builder](https://tesserang.dev/components/email-builder.md) (drag and drop blocks to design an email and export email safe HTML); [Kanban board](https://tesserang.dev/components/kanban.md) (columns of cards you drag between lists).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSortableList } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-sortable-list [(items)]="tasks" [itemKey]="byId" [handle]="true" (reordered)="save($event)">
  <ng-template #item let-task>{{ task.title }}</ng-template>
</tng-sortable-list>
```

```ts
import { Component, signal } from '@angular/core';
import { TngSortableList } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngSortableList],
  template: `
    <tng-sortable-list [(items)]="tasks" [itemKey]="byId" [handle]="true" (reordered)="save($event)">
    <ng-template #item let-task>{{ task.title }}</ng-template>
    </tng-sortable-list>
  `,
})
export class Example {
  protected readonly tasks = signal<any>(null); // set the initial value
  protected readonly byId = []; // your data
  protected save(): void {
    // your code
  }
}
```

## More examples

### With a drag handle and a template

```html
<tng-sortable-list [(items)]="tasks" [handle]="true" [itemKey]="byId" ariaLabel="Release checklist" (reordered)="log($event)">
  <ng-template #item let-task let-i="index">
    <span>{{ i + 1 }}</span> {{ task.title }} <tng-badge>{{ task.owner }}</tng-badge>
  </ng-template>
</tng-sortable-list>
```

```ts
import { TngSortableList, TngSortableReorder } from 'tesserang';

byId = (t: Task) => t.id;
tasks = signal<Task[]>([
  { id: 1, title: 'Freeze the release branch', owner: 'Maya' },
  { id: 2, title: 'Run the end-to-end suite', owner: 'Ravi' },
]);

log(r: TngSortableReorder<Task>) {
  // { item, from, to, items }
  console.log(r.item.title, r.from, '->', r.to);
}
```

### No handle: the whole row drags (long press on touch)

```html
<tng-sortable-list [(items)]="fruit" ariaLabel="Favourite fruit, in order" />
```

```ts
fruit = signal(['Apricot', 'Blueberry', 'Cherry']);
// items without an id are tracked by value; repeated values still work
```

### Horizontal, and a pinned item that cannot be picked up

```html
<tng-sortable-list [(items)]="steps" direction="horizontal" [itemKey]="byId" [itemDisabled]="isPinned" ariaLabel="Checkout steps">
  <ng-template #item let-step>{{ step.title }}</ng-template>
</tng-sortable-list>
```

```ts
isPinned = (s: Step) => !!s.pinned; // cannot be picked up; others can move past it
```

### Move up and down buttons for people who do not drag

```html
<tng-sortable-list #list [(items)]="queue" [itemKey]="byId">
  <ng-template #item let-job let-i="index" let-first="first" let-last="last">
    {{ job.title }}
    <button tng-button size="sm" [disabled]="first" (click)="list.moveItem(i, i - 1)">Up</button>
    <button tng-button size="sm" [disabled]="last" (click)="list.moveItem(i, i + 1)">Down</button>
  </ng-template>
</tng-sortable-list>
```

```ts
// moveItem(from, to) updates [(items)], emits reordered and announces the new position
```

### 5,000 items

```html
<div style="--tng-sortable-max-height: 18rem">
  <tng-sortable-list [(items)]="big" [itemKey]="byId" [handle]="true" />
</div>
```

```ts
big = signal(Array.from({ length: 5000 }, (_, i) => ({ id: i + 1, title: 'Row ' + (i + 1) })));
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSortableList (`tng-sortable-list`)

Import: `import { TngSortableList } from 'tesserang';`

A list you reorder by dragging with a mouse, finger or pen, or with the keyboard. Bind `[(items)]`; the list updates your array on drop and emits `reordered` with the from and to indexes. Keyboard: focus an item, Space or Enter picks it up, the arrow keys move it, Space or Enter drops it, Escape cancels; every step is spoken through `TngLiveAnnouncer`. Touch: with a drag handle the handle drags at once, without one press and hold an item so a quick swipe still scrolls. The list scrolls by itself when you hold an item near an edge.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `itemKey` | `(item: T, index: number) => string \| number` | `(item: any) => item?.id ?? item` | Returns a stable unique key for an item; defaults to its `id` property or the item itself. Repeated keys are made unique automatically. |
| `itemLabel` | `(item: T) => string` | `tngSortableLabel` | Returns the text spoken for an item; defaults to its `title`, `name` or `label`, or the item as text. |
| `direction` | `'vertical' \| 'horizontal'` | `'vertical'` | `vertical` (default) or `horizontal`. A horizontal list is one scrolling row. |
| `handle` | `boolean` | `false` | Shows a drag handle on every item and starts a drag only from it; without it the whole item drags. |
| `disabled` | `boolean` | `false` | Turns reordering off. |
| `itemDisabled` | `(item: T) => boolean` | `() => false` | Returns true for an item that cannot be picked up. Other items can still move past it. |
| `announce` | `boolean` | `true` | Announces moves through the live announcer. |
| `longPress` | `number` | `240` | Milliseconds a touch must be held on an item (without a handle) before it is picked up. |
| `ariaLabel` | `string` | `'Sortable list'` | Accessible name of the list. |
| `roleDescription` | `string` | `'sortable item'` | Role description read for an item or handle. |
| `handleLabel` | `string` | `'Drag to reorder'` | Accessible name of the drag handle, followed by the item label. |
| `instructions` | `string` | `'Press Space or Enter to pick up this item, then use the arrow keys to move it and Space or Enter to drop it. Escape cancels.'` | Keyboard instructions read for every item. |
| `messages` | `Partial<TngSortableMessages>` | `{}` | Replaces any of the spoken texts (for translation). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(items)]` | `T[]` | `[]` | The items in order. Updated when one is dropped at a new position, so it works with two-way binding. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(reordered)` | `TngSortableReorder<T>` | Emits after an item was dropped at a new position, with the item and its from and to indexes. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template of an item; context: `$implicit` (item), `index`, `count`, `dragging`, `first`, `last`. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `moveItem` | `(from: number, to: number): boolean` | Moves the item at `from` to `to` without dragging (for "move up" buttons). Updates `items`, emits `reordered` and announces it. Returns false when nothing changed. |

## Accessibility and keyboard

- One item (or one handle) is a tab stop; `Up` and `Down` (`Left` and `Right` in a horizontal list), `Home` and `End` move focus between items.
- `Space` or `Enter` picks the focused item up. Then the arrow keys move it one place, `Home` and `End` jump to the ends, `Space` or `Enter` drops it, `Escape` or `Tab` puts it back. Your array changes only on drop.
- Each step is announced through `TngLiveAnnouncer`, for example Dropped Write release notes, position 3 of 5. Every sentence can be replaced with `messages`, and `[announce]="false"` turns it off.
- Mouse and pen start a drag after 4 px of movement. With a handle, touch drags from the handle at once; without one, press and hold for 240 ms so a swipe still scrolls the page.
- Buttons, links and fields inside an item keep working. Mark anything else with `data-tng-no-drag`. A placeholder shows where the item will land.
- Pointer drags are not the only way: provide buttons that call `moveItem` (third demo) when users cannot drag at all.
- All colours are `--tng-*` tokens, so dark mode follows the theme. Set `--tng-sortable-max-height` to give the list its own scroll area.
- TngSortableList: A list you reorder by dragging with a mouse, finger or pen, or with the keyboard.
- TngSortableList: Keyboard: focus an item, Space or Enter picks it up, the arrow keys move it, Space or Enter drops it, Escape cancels; every step is spoken through `TngLiveAnnouncer`.

## Related

- [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md): Reorder lists, move items between two lists, chips, spinners and avatar groups.
- [KPI grid](https://tesserang.dev/components/kpi-grid.md): A grid of KPI cards you reorder by drag or keyboard.
- [Email builder](https://tesserang.dev/components/email-builder.md): Drag and drop blocks to design an email and export email safe HTML.
- [Kanban board](https://tesserang.dev/components/kanban.md): Columns of cards you drag between lists.

---

Source of truth: https://tesserang.dev/sortable-list (this file is generated by `tools/gen-llm.mjs`).
