# List row and filter bar

> A record as a row with a status stripe, and filters with chips, collapse and URL sync.

- Docs page: https://tesserang.dev/list-filter
- Category: Data
- Selectors: `tng-list-row`, `tng-filter-bar`, `tng-filter-group`
- Classes: `TngListRow`, `TngFilterBar`, `TngFilterGroup`
- Import from: `tesserang`

## When to use

Use list row and filter bar when you need this: a record as a row with a status stripe, and filters with chips, collapse and URL sync.

## When not to use

If this is not quite what you need, look at: [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md) (reorder lists, move items between two lists, chips, spinners and avatar groups); [Filter builder](https://tesserang.dev/components/filter-builder.md) (an and/or rule editor that builds a query for a grid or an API); [Meters and rank bars](https://tesserang.dev/components/meters.md) (ranked bars, progress bars with colour bands, multi-value meters and dial gauges); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngListRow, TngFilterBar, TngFilterGroup } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-list-row tone="success" interactive (activated)="open(c)">
  <tng-avatar leading label="Ada Lovelace" />
  <div><strong>{{ c.ref }}</strong><br />{{ c.client }}</div>
  <dl meta>...</dl>
  <tng-tag status severity="success" dot>Filed</tng-tag>
  <div actions><button tng-button size="sm" variant="outline">Edit</button></div>
</tng-list-row>
```

```ts
import { Component } from '@angular/core';
import { TngAvatar, TngButton, TngListRow, TngTag } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngAvatar, TngButton, TngListRow, TngTag],
  template: `
    <tng-list-row tone="success" interactive (activated)="open(c)">
    <tng-avatar leading label="Ada Lovelace" />
    <div><strong>{{ c.ref }}</strong><br />{{ c.client }}</div>
    <dl meta>...</dl>
    <tng-tag status severity="success" dot>Filed</tng-tag>
    <div actions><button tng-button size="sm" variant="outline">Edit</button></div>
    </tng-list-row>
  `,
})
export class Example {
  protected open(): void {
    // your code
  }
}
```

## More examples

### list-filter.row.demo

```html
<tng-list-row tone="success" interactive ariaLabel="DV-1042" (activated)="open(c)">
  <div><strong>DV-1042</strong><br />Ada Lovelace</div>
  <span meta>Kings County</span>
  <tng-tag status severity="success" dot>Filed</tng-tag>
  <div actions><button tng-button size="sm" variant="outline">Edit</button></div>
</tng-list-row>
```

### list-filter.bar.demo

```html
<tng-filter-bar [(value)]="filters" showChips [collapseBelow]="640" label="Case filters" (reset)="clear()">
  <tng-filter-group label="Status" name="status">
    <tng-select [options]="statuses" [(ngModel)]="status" showClear (ngModelChange)="set('status', $event)" />
  </tng-filter-group>
  <tng-filter-group label="Search" name="q" grow>
    <input tngInputText [(ngModel)]="search" (ngModelChange)="set('q', $event)" />
  </tng-filter-group>
</tng-filter-bar>
```

### list-filter.url.demo

```html
<!-- ?status=Filed&q=ada ; 'f_' gives ?f_status=Filed -->
<tng-filter-bar [(value)]="filters" queryParams>...</tng-filter-bar>
<tng-filter-bar [(value)]="filters" queryParams="f_">...</tng-filter-bar>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngListRow (`tng-list-row`)

Import: `import { TngListRow } from 'tesserang';`

One record of a list, drawn as a row: a coloured status stripe, then up to five regions that you fill by projection: `[leading]` (an avatar or icon), the default content (the identity: a reference, a name, a date), `[meta]` (a grid of facts), `[status]` (a tag or pill) and `[actions]` (buttons or a menu). Below `stackBelow` pixels the row stacks: the identity and the status share the first line, then the facts, then the actions. Put it inside a `tng-data-view` item template, a plain `@for`, or a list of your own. `interactive` adds a hover, a focus ring and Enter/Space on the row itself (clicks on buttons and links inside the row never count).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `TngListRowTone` | `'none'` | Colour of the stripe at the start of the row: `none` (default, no stripe), `neutral`, `primary`, `success`, `warn`, `danger` or `info`. |
| `color` | `string` |  | Any CSS colour for the stripe; it wins over `tone`. |
| `interactive` | `boolean` | `false` | Makes the row respond to hover and focus and emit `activated` on a click, Enter or Space on the row itself. Defaults to `false`. |
| `muted` | `boolean` | `false` | Dims the row, for a closed or archived record. Defaults to `false`. |
| `ariaLabel` | `string` | `''` | Accessible name of an interactive row (it is announced as a group). |
| `stackBelow` | `number` | `760` | Viewport width in pixels below which the row stacks. The default 760 uses a plain media query; any other value (0 never stacks) follows a media query of its own. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(activated)` | `void` | Emits when an interactive row is clicked or activated with Enter or Space. |

### TngFilterBar (`tng-filter-bar`)

Import: `import { TngFilterBar } from 'tesserang';`

The strip of filters above a list: `tng-filter-group` children (label over control) wrap onto lines with equal height, a Reset button knows how many filters are active, optional removable chips list the active values, and below `collapseBelow` pixels the groups fold into one "Filters (n)" button. Keep your own models on the controls; mirror them in the bar's `[(value)]` record (key = the group's `name`) so it can count and draw the chips. Set `queryParams` to keep the active filters in the page address (`?status=open&agency=7`): they are read once when the bar starts and written back (history entry replaced) whenever `value` changes. It needs the Angular router and does nothing without it or on the server. Project a `[end]` element (a search box, a view toggle) to put it at the end of the bar.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `activeCount` | `number` | `null` | The number of active filters when you do not mirror them in `value`; `null` (default) counts the non-empty entries of `value`. |
| `showChips` | `boolean` | `false` | Lists the active values as removable chips under the bar. Defaults to `false`. |
| `collapseBelow` | `number` | `0` | Viewport width in pixels below which the filters fold into one "Filters (n)" button; 0 (default) never folds. |
| `compact` | `boolean` | `false` | Tighter spacing and a smaller label. Defaults to `false`. |
| `label` | `string` | `''` | Accessible name of the bar (it is a search landmark); empty (default) leaves it unnamed. |
| `resetLabel` | `string` | `'Reset'` | Text of the reset button. |
| `filtersLabel` | `string` | `'Filters'` | Text of the button that opens the folded filters. |
| `chipsLabel` | `string` | `'Active filters'` | Accessible name of the list of chips. |
| `queryParams` | `boolean \| string` | `false` | Keeps `value` in the page's query string (default off). `true` uses each group's `name` as the parameter name; a string is a prefix put before it (`'f_'` gives `?f_status=open`). On start the parameters found are put into `value` as strings (repeated parameters as an array), so convert numbers, booleans and dates when you read them; later changes of `value` replace the parameters with `replaceUrl`, other parameters are kept. Needs the router; without it nothing happens. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `Record<string, unknown>` | `{}` | The active filters as a record keyed by each group's `name` (two-way). Empty values (`''`, `null`, `false`, an empty array) do not count. Reset and the chips' remove buttons change it. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(reset)` | `void` | Emits when the user presses Reset (the bar has already emptied `value`); clear your own models here. |
| `(removed)` | `string` | Emits the `name` of a filter whose chip was removed (the bar has already removed it from `value`). |

### TngFilterGroup (`tng-filter-group`)

Import: `import { TngFilterGroup } from 'tesserang';`

One labelled control of a {@link TngFilterBar}: the label sits above the control (a `tng-select`, a `tng-datepicker`, a `tng-select-button`, a search box...) and the groups of a bar share one height and wrap onto new lines. Give it `name`, the key of the bar's `value`, so the bar can show a chip for it.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | The text above the control. |
| `name` | `string` | `''` | The key of this filter in the bar's `value`; the bar uses it to draw and remove the chip of an active filter. |
| `valueText` | `string` | `''` | The text the chip shows for the current value (for example the option's label), when the raw value is not readable; empty (default) formats the value itself. |
| `grow` | `boolean` | `false` | Lets the group take the free space of its line (a search box). Defaults to `false`. |
| `minWidth` | `string` |  | A minimum width (a CSS length) for the group. |
| `activeCount` | `number` | `null` | The number of active filters when you do not mirror them in `value`; `null` (default) counts the non-empty entries of `value`. |
| `showChips` | `boolean` | `false` | Lists the active values as removable chips under the bar. Defaults to `false`. |
| `collapseBelow` | `number` | `0` | Viewport width in pixels below which the filters fold into one "Filters (n)" button; 0 (default) never folds. |
| `compact` | `boolean` | `false` | Tighter spacing and a smaller label. Defaults to `false`. |
| `label` | `string` | `''` | Accessible name of the bar (it is a search landmark); empty (default) leaves it unnamed. |
| `resetLabel` | `string` | `'Reset'` | Text of the reset button. |
| `filtersLabel` | `string` | `'Filters'` | Text of the button that opens the folded filters. |
| `chipsLabel` | `string` | `'Active filters'` | Accessible name of the list of chips. |
| `queryParams` | `boolean \| string` | `false` | Keeps `value` in the page's query string (default off). `true` uses each group's `name` as the parameter name; a string is a prefix put before it (`'f_'` gives `?f_status=open`). On start the parameters found are put into `value` as strings (repeated parameters as an array), so convert numbers, booleans and dates when you read them; later changes of `value` replace the parameters with `replaceUrl`, other parameters are kept. Needs the router; without it nothing happens. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `Record<string, unknown>` | `{}` | The active filters as a record keyed by each group's `name` (two-way). Empty values (`''`, `null`, `false`, an empty array) do not count. Reset and the chips' remove buttons change it. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(reset)` | `void` | Emits when the user presses Reset (the bar has already emptied `value`); clear your own models here. |
| `(removed)` | `string` | Emits the `name` of a filter whose chip was removed (the bar has already removed it from `value`). |

## Accessibility and keyboard

- TngListRow: `interactive` adds a hover, a focus ring and Enter/Space on the row itself (clicks on buttons and links inside the row never count).

## Related

- [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md): Reorder lists, move items between two lists, chips, spinners and avatar groups.
- [Filter builder](https://tesserang.dev/components/filter-builder.md): An and/or rule editor that builds a query for a grid or an API.
- [Meters and rank bars](https://tesserang.dev/components/meters.md): Ranked bars, progress bars with colour bands, multi-value meters and dial gauges.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.

---

Source of truth: https://tesserang.dev/list-filter (this file is generated by `tools/gen-llm.mjs`).
