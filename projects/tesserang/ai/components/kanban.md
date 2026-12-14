# Kanban board

> Columns of cards you drag between lists.

- Docs page: https://tesserang.dev/kanban
- Category: Data
- Selectors: `tng-kanban`
- Classes: `TngKanban`
- Import from: `tesserang`

## When to use

Use kanban board when you need this: columns of cards you drag between lists.

## When not to use

If this is not quite what you need, look at: [KPI grid](https://tesserang.dev/components/kpi-grid.md) (a grid of KPI cards you reorder by drag or keyboard); [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md) (reorder lists, move items between two lists, chips, spinners and avatar groups); [Email builder](https://tesserang.dev/components/email-builder.md) (drag and drop blocks to design an email and export email safe HTML); [Resource timeline](https://tesserang.dev/components/resource-timeline.md) (rooms or staff as rows and time across, with bookings you drag and resize).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngKanban } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-kanban [(columns)]="limited" [cardId]="byId" [showAdd]="true"
  emptyText="Drop a card here" addLabel="New task" (cardAdd)="add($event.id)">
  <ng-template #card let-task>{{ task.title }}</ng-template>
</tng-kanban>
```

```ts
import { Component, signal } from '@angular/core';
import { TngKanban } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngKanban],
  template: `
    <tng-kanban [(columns)]="limited" [cardId]="byId" [showAdd]="true"
    emptyText="Drop a card here" addLabel="New task" (cardAdd)="add($event.id)">
    <ng-template #card let-task>{{ task.title }}</ng-template>
    </tng-kanban>
  `,
})
export class Example {
  protected readonly limited = signal<any>(null); // set the initial value
  protected readonly byId = []; // your data
  protected add(): void {
    // your code
  }
}
```

## More examples

### kanban.basic.title

```html
<tng-kanban [(columns)]="board" [cardId]="byId" (cardMoved)="log($event)">
  <ng-template #card let-task>
    <strong>{{ task.title }}</strong>
    <tng-badge>{{ task.tag }}</tng-badge> <small>{{ task.who }}</small>
  </ng-template>
</tng-kanban>
```

```ts
import { Component, signal } from '@angular/core';
import { TngBadge, TngKanban, TngKanbanColumn, TngKanbanMove } from 'tesserang';

interface Task { id: number; title: string; who: string; tag: string; }

@Component({
  imports: [TngKanban, TngBadge],
  template: `<!-- the HTML tab -->`,
})
export class Board {
  byId = (t: Task) => t.id;
  board = signal<TngKanbanColumn<Task>[]>([
    { id: 'todo', title: 'To do', cards: [{ id: 1, title: 'Fix login redirect', who: 'Maya', tag: 'bug' }] },
    { id: 'doing', title: 'In progress', cards: [] },
    { id: 'done', title: 'Done', cards: [] },
  ]);

  log(m: TngKanbanMove<Task>) {
    // { card, from, to, index, fromIndex }; from and to are column ids
    console.log(m.card.title, m.from, '->', m.to, 'at', m.index);
  }
}
```

### kanban.header.title

```html
<tng-kanban [(columns)]="coloured" [cardId]="byId">
  <ng-template #columnHeader let-col let-count="count">
    <span><i class="dot" [style.background]="col.color"></i>{{ col.title }} ({{ count }})</span>
  </ng-template>
  <ng-template #card let-task let-column="column">
    <strong>{{ task.title }}</strong> <small>{{ task.who }} in {{ column.title }}</small>
  </ng-template>
</tng-kanban>
```

```ts
coloured = signal<TngKanbanColumn<Task>[]>([
  { id: 'a', title: 'Ideas', color: '#8b5cf6', cards: [/* ... */] },
  { id: 'b', title: 'Building', color: '#0ea5e9', cards: [/* ... */] },
  { id: 'c', title: 'Shipped', color: '#16a34a', cards: [/* ... */] },
]);
```

### kanban.disabled.title

```html
<tng-kanban [columns]="frozen" [cardId]="byId" [disabled]="true" ariaLabel="Read-only board">
  <ng-template #card let-task>{{ task.title }}</ng-template>
</tng-kanban>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngKanban (`tng-kanban`)

Import: `import { TngKanban } from 'tesserang';`

A kanban board: columns of cards you move with the pointer (mouse, touch, pen) or the keyboard. Keyboard: Tab to a card, Space or Enter picks it up, Left and Right change column, Up and Down reorder, Space or Enter drops, Escape cancels. Without a picked-up card the arrow keys move focus between cards. Touch: press and hold a card briefly to pick it up; a quick swipe scrolls the board.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `cardId` | `(card: T) => string \| number` | `(c: any) => c?.id ?? c` | Returns a stable unique id for a card; defaults to its `id` property or the card itself. |
| `cardLabel` | `(card: T) => string` | `defaultCardLabel` | Returns the text used to announce a card; defaults to its `title`, `name` or `label`. |
| `disabled` | `boolean` | `false` | Disables moving cards when true. |
| `showAdd` | `boolean` | `false` | Shows an add-card button at the bottom of every column. |
| `addLabel` | `string` | `'Add card'` | Text of the add-card button. |
| `emptyText` | `string` | `'No cards'` | Text shown in a column without cards. |
| `limitWarning` | `string` | `'Over the work-in-progress limit'` | Text of the warning shown when a column holds more cards than its limit. |
| `ariaLabel` | `string` | `'Kanban board'` | Accessible name of the board. |
| `cardRoleDescription` | `string` | `'draggable card'` | Role description announced for a card by screen readers. |
| `instructions` | `string` | `'Press Space or Enter to pick up this card, then use the arrow keys to move it and Space or Enter to drop it. Escape cancels.'` | Keyboard instructions read for every card. |
| `messages` | `Partial<TngKanbanMessages>` | `{}` | Replaces any of the texts spoken by the live region (for translation). |
| `narrowLayout` | `'stack' \| 'scroll'` | `'stack'` | What the board does when it is narrower than 40rem (a phone): `'stack'` (default) puts the columns one under the other, `'scroll'` keeps them side by side and scrolls the board sideways. Set the width of a column with `--tng-kanban-column-width`. |
| `canDrop` | `((card: T, from: TngKanbanColumn<T>, to: TngKanbanColumn<T>) => boolean)` | `null` | Decides whether a card may go from one column to another (default `null`: any column); a column it refuses cannot be dropped on. |
| `canReorder` | `((card: T, column: TngKanbanColumn<T>) => boolean)` | `null` | Called while a card is dragged inside its own column: return false to keep it in place (the placeholder does not move and a drop there is not a move). `canDrop` is only asked about other columns. Use it for columns whose order is fixed, because `beforeMove` is asked only at the drop. |
| `beforeMove` | `((move: TngKanbanMove<T>) => boolean \| Promise<boolean>)` | `null` | Asks before a move is applied (default `null`); return or resolve `false` to keep the card where it was. `cardMoved` fires only after `true`. |
| `enterAction` | `'pickup' \| 'open'` | `'pickup'` | What Enter does on a card that is not picked up: `pickup` (default) or `open`, which emits `cardOpened` and leaves picking up to Space. |
| `collapseLabel` | `string` | `'Collapse column'` | Text of the button that collapses a column. |
| `expandLabel` | `string` | `'Expand column'` | Text of the button that expands a collapsed column. |
| `longPress` | `number` | `240` | Milliseconds a touch must be held before a card is picked up. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(columns)]` | `TngKanbanColumn<T>[]` | `[]` | The board: columns with their cards. Updated when a card is moved, so it works with two-way binding. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(cardMoved)` | `TngKanbanMove<T>` | Emits after a card was dropped in another column or position. |
| `(cardAdd)` | `TngKanbanColumn<T>` | Emits the column when its add-card button is pressed. |
| `(cardOpened)` | `T` | Emits the card when Enter is pressed on it and `enterAction` is `open`. |
| `(columnToggle)` | `{ column: TngKanbanColumn<T>; collapsed: boolean }` | Emits the column and its new state when the user collapses or expands it. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#card` | `ng-template` | Template of a card; context: `$implicit` (card), `column`, `index`. |
| `#columnHeader` | `ng-template` | Optional template of a column header; context: `$implicit` (column), `count`. |

## Accessibility and keyboard

- TngKanban: A kanban board: columns of cards you move with the pointer (mouse, touch, pen) or the keyboard.
- TngKanban: Keyboard: Tab to a card, Space or Enter picks it up, Left and Right change column, Up and Down reorder, Space or Enter drops, Escape cancels.
- TngKanban: Without a picked-up card the arrow keys move focus between cards.

## Related

- [KPI grid](https://tesserang.dev/components/kpi-grid.md): A grid of KPI cards you reorder by drag or keyboard.
- [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md): Reorder lists, move items between two lists, chips, spinners and avatar groups.
- [Email builder](https://tesserang.dev/components/email-builder.md): Drag and drop blocks to design an email and export email safe HTML.
- [Resource timeline](https://tesserang.dev/components/resource-timeline.md): Rooms or staff as rows and time across, with bookings you drag and resize.

---

Source of truth: https://tesserang.dev/kanban (this file is generated by `tools/gen-llm.mjs`).
