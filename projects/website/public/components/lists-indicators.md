# Order and pick lists, chips

> Reorder lists, move items between two lists, chips, spinners and avatar groups.

- Docs page: https://tesserang.dev/lists-indicators
- Category: Data
- Selectors: `tng-order-list`, `tng-pick-list`, `tng-chip`, `tng-progress-spinner`, `tng-avatar-group`
- Classes: `TngOrderList`, `TngPickList`, `TngChip`, `TngProgressSpinner`, `TngAvatarGroup`
- Import from: `tesserang`

## When to use

Use order and pick lists, chips when you need this: reorder lists, move items between two lists, chips, spinners and avatar groups.

## When not to use

If this is not quite what you need, look at: [Meters and rank bars](https://tesserang.dev/components/meters.md) (ranked bars, progress bars with colour bands, multi-value meters and dial gauges); [List row and filter bar](https://tesserang.dev/components/list-filter.md) (a record as a row with a status stripe, and filters with chips, collapse and URL sync); [Sortable list](https://tesserang.dev/components/sortable-list.md) (reorder items by drag and drop or by keyboard); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngOrderList, TngPickList, TngChip, TngProgressSpinner, TngAvatarGroup } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-order-list [(value)]="queue" [(selection)]="selected" field="title" header="Priorities" height="15rem" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngOrderList } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngOrderList],
  template: `
    <tng-order-list [(value)]="queue" [(selection)]="selected" field="title" header="Priorities" height="15rem" />
  `,
})
export class Example {
  protected readonly queue = signal<any>(null); // set the initial value
  protected readonly selected = signal<any>(null); // set the initial value
}
```

## More examples

### lists-indicators.order.reorder

```html
<tng-order-list [(value)]="queue" [(selection)]="selected" field="title" header="Priorities" height="15rem" />

queue = signal<Task[]>([{ id: 1, title: 'Write the release notes' }, ...]);
```

### lists-indicators.order.template

```html
<tng-order-list [(value)]="queue" header="With owners">
  <ng-template #item let-t><strong>{{ t.title }}</strong> · {{ t.owner }}</ng-template>
</tng-order-list>
```

### lists-indicators.pick.move

```html
<tng-pick-list [(source)]="available" [(target)]="chosen" field="title" sourceHeader="Available" targetHeader="Selected" />
```

### lists-indicators.chip.demo

```html
<tng-chip label="With icon" icon="user" />
<tng-chip label="With image" [image]="url" />
<tng-chip [label]="tag" [removable]="true" (removed)="remove(tag)" />
```

### lists-indicators.spinner.demo

```html
<tng-progress-spinner />
<tng-progress-spinner [value]="68" size="4rem" />
```

### lists-indicators.spinner.custom

```html
<tng-progress-spinner [svg]="logoSvg" animation="pulse" size="3rem" />
<tng-progress-spinner [svg]="gearSvg" animation="spin" size="3rem" />
<tng-progress-spinner icon="tng-plus:gavel" animation="pulse" size="3rem" />
```

### lists-indicators.spinner.all

```html
<tng-progress-spinner [svg]="logo" animation="beat" />
<!-- spin, spin-reverse, spin-slow, spin-steps, flip, swing, wobble, shake, pulse, beat, zoom, fade, blink, bounce, float, ping, draw, none -->
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngOrderList (`tng-order-list`)

Import: `import { TngOrderList } from 'tesserang';`

A list whose order you edit: select one or more items, then move them up, down, to the top or the bottom with the buttons, drag them with the mouse, or press Alt + Up / Alt + Down. Two way binding on `value` keeps your array in the new order. Supply `<ng-template #item let-item>` to draw an item.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `field` | `string` | `''` | Dotted path of the text to show for each item (default: the item itself). |
| `header` | `string` | `''` | Header text above the list. |
| `ariaLabel` | `string` | `''` | Accessible name of the list. |
| `emptyMessage` | `string` | `'No items'` | Text shown when the list is empty. |
| `height` | `string` | `'18rem'` | Height of the list as a CSS length, or null for automatic height (default 18rem). |
| `controlsPosition` | `'start' \| 'end'` | `'start'` | Side of the list where the reorder buttons sit: start (default) or end. |
| `dragdrop` | `boolean` | `true` | Allows items to be reordered by dragging when true (default). |
| `controlsLabel` | `string` | `'Reorder'` | Accessible name of the group of reorder buttons. |
| `labels` | `Record<'top' \| 'up' \| 'down' \| 'bottom', string>` | `{ top: 'Move to top', up: 'Move up', down: 'Move down', bottom: 'Move to bottom' }` | Labels of the move to top, up, down and bottom buttons. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `unknown[]` | `[]` | The items, in order. Two way bindable. |
| `[(selection)]` | `unknown[]` | `[]` | Two-way list of the selected items. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(reordered)` | `unknown[]` | Emits the new item order after the user moves items. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template for each item. Context: `$implicit` is the item, `index` its position. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `move` | `(dir: 'top' \| 'up' \| 'down' \| 'bottom'): void` |  |

### TngPickList (`tng-pick-list`)

Import: `import { TngPickList } from 'tesserang';`

Two lists with items moved between them: select items and use the buttons (move selected, move all), double-click or press Enter on an item, or drag it across. Two way bind `source` and `target`. Supply `<ng-template #item let-item>` to draw an item.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `field` | `string` | `''` | Property of an item object shown as its label; plain values are shown as they are. |
| `sourceHeader` | `string` | `''` | Header text above the source list. |
| `targetHeader` | `string` | `''` | Header text above the target list. |
| `emptyMessage` | `string` | `'No items'` | Text shown when a list is empty. |
| `height` | `string` | `'16rem'` | Height of each list as a CSS length (default 16rem). |
| `dragdrop` | `boolean` | `true` | Allows items to be moved by dragging between the lists when true (default). |
| `controlsLabel` | `string` | `'Move items'` | Accessible name of the group of move buttons. |
| `labels` | `unknown` | `{ toTarget: 'Move selected to target', allToTarget: 'Move all to target', toSource: 'Move selected to source', allToSource: 'Move all to source' }` | Accessible labels of the four move buttons. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(source)]` | `unknown[]` | `[]` | Two-way list of items in the source list. |
| `[(target)]` | `unknown[]` | `[]` | Two-way list of items in the target list. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(moved)` | `{ items: unknown[]; to: 'source' \| 'target' }` | Items that were moved, and where to. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template for each item in both lists. Context: `$implicit` is the item, `index` its position. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `moveSelected` | `(to: 'source' \| 'target'): void` |  |
| `moveAll` | `(to: 'source' \| 'target'): void` |  |

### TngChip (`tng-chip`)

Import: `import { TngChip } from 'tesserang';`

A compact pill for a value, filter or tag. Can show an icon or a small image, and can be removable (a close button, or Delete / Backspace while it has focus). Project content to replace the label.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | Text shown in the chip. |
| `icon` | `string` | `''` | A `tng-icon` name. |
| `image` | `string` | `null` | URL of a picture shown at the start of the chip. |
| `imageAlt` | `string` | `''` | Alternative text of the chip picture. |
| `removable` | `boolean` | `false` | Shows a button that removes the chip. |
| `disabled` | `boolean` | `false` | Disables the chip and its remove button. |
| `removeLabel` | `string` | `'Remove'` | Accessible text of the remove button. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(removed)` | `void` | Emits when the user clicks the remove button. |

### TngProgressSpinner (`tng-progress-spinner`)

Import: `import { TngProgressSpinner } from 'tesserang';`

A circular progress indicator: indeterminate (spinning) or determinate (`value` 0 to 100).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number, unknown` | `null` | Determinate value 0 to 100. Leave `null` for an indeterminate spinner. |
| `strokeWidth` | `number` | `8` | Stroke width in a 100 unit box. |
| `size` | `string` | `'2.5rem'` | Any CSS length. |
| `svg` | `string, string` |  | Your own picture instead of the ring: SVG markup (`<svg viewBox="0 0 24 24">…</svg>`). Scripts, event handlers and external links are removed. |
| `icon` | `string` |  | Your own picture instead of the ring: the name of any icon (`tng-plus:gavel`, `lucide:loader`). `svg` wins when both are set. |
| `animation` | `TngSpinnerAnimation` | `'spin'` | How a custom picture (`svg` or `icon`) moves. Default `spin`. The ring keeps its own motion. Turning: `spin`, `spin-reverse`, `spin-slow`, `spin-steps` (ticks in eight steps), `flip`. Swaying: `swing`, `wobble`, `shake`. Scaling and fading: `pulse`, `beat` (heartbeat), `zoom`, `fade`, `blink`. Moving: `bounce`, `float`. Drawing: `ping` (a ring that spreads from the picture) and `draw` (outlines draw themselves; best for line pictures). `none` keeps it still. |
| `label` | `string` | `'Loading'` | Accessible label announced to screen readers (default Loading). |

### TngAvatarGroup (`tng-avatar-group`)

Import: `import { TngAvatarGroup } from 'tesserang';`

Overlapping avatars with a "+n" counter for the ones that do not fit.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngAvatarGroupItem[]` | `[]` | The avatars to show in the group. |
| `max` | `number` | `4` | How many avatars to show before collapsing the rest into "+n". 0 shows all. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size of the avatars: sm, md (default) or lg. |
| `ariaLabel` | `string` | `''` | Accessible name of the group. |

## Related

- [Meters and rank bars](https://tesserang.dev/components/meters.md): Ranked bars, progress bars with colour bands, multi-value meters and dial gauges.
- [List row and filter bar](https://tesserang.dev/components/list-filter.md): A record as a row with a status stripe, and filters with chips, collapse and URL sync.
- [Sortable list](https://tesserang.dev/components/sortable-list.md): Reorder items by drag and drop or by keyboard.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.

---

Source of truth: https://tesserang.dev/lists-indicators (this file is generated by `tools/gen-llm.mjs`).
