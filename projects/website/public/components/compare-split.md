# Compare split

> Show two pieces of content side by side with a draggable divider.

- Docs page: https://tesserang.dev/compare-split
- Category: Layout
- Selectors: `tng-compare-split`
- Classes: `TngCompareSplit`
- Import from: `tesserang`

## Overview

Two panes of any content with a draggable divider, built for comparing: before and after text, two tables, two images, two code listings. Project the panes with `tngCompareStart` and `tngCompareEnd` and bind `[(position)]`.

## When to use

Use compare split when you need this: show two pieces of content side by side with a draggable divider.

## When not to use

If this is not quite what you need, look at: [Panel, splitter, toolbar](https://tesserang.dev/components/panel.md) (titled collapsible panels, resizable panes, styled scrolling and toolbars).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCompareSplit } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-compare-split [(position)]="pos" startLabel="Original" endLabel="Edited" [stackBelow]="520" style="height: 320px">
  <pre tngCompareStart>old text</pre>
  <pre tngCompareEnd>new text</pre>
</tng-compare-split>
```

```ts
import { Component, signal } from '@angular/core';
import { TngCompareSplit } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngCompareSplit],
  template: `
    <tng-compare-split [(position)]="pos" startLabel="Original" endLabel="Edited" [stackBelow]="520" style="height: 320px">
    <pre tngCompareStart>old text</pre>
    <pre tngCompareEnd>new text</pre>
    </tng-compare-split>
  `,
})
export class Example {
  protected readonly pos = signal<any>(null); // set the initial value
}
```

## More examples

### Before and after text

```html
<tng-compare-split [(position)]="pos" startLabel="Original" endLabel="Edited" style="height: 15rem">
  <pre tngCompareStart>{{ before }}</pre>
  <pre tngCompareEnd>{{ after }}</pre>
</tng-compare-split>
```

```ts
import { Component, signal } from '@angular/core';
import { TngCompareSplit } from 'tesserang';

@Component({ imports: [TngCompareSplit], template: `<!-- the HTML tab -->` })
export class Diff {
  pos = signal(50); // percent of the first pane
  before = 'function total(items) { ... }';
  after = 'function total(items, taxRate = 0) { ... }';
}
```

### Top and bottom, with the collapsed side bound

```html
<tng-compare-split orientation="vertical" [(collapsed)]="collapsed" [position]="35" style="height: 16rem">
  <div tngCompareStart>SELECT name, total FROM orders ...</div>
  <table tngCompareEnd>...</table>
</tng-compare-split>
```

```ts
collapsed = signal<TngCompareCollapsed>(null); // 'start' | 'end' | null
```

### Two panels with a minimum size and a remembered position

```html
<tng-compare-split [minSize]="25" storageKey="my-compare" startLabel="Revision 1" endLabel="Revision 2" style="height: 11rem">
  <div tngCompareStart>Revision 1</div>
  <div tngCompareEnd>Revision 2</div>
</tng-compare-split>
```

### Stacks on narrow containers

```html
<tng-compare-split [stackBelow]="520" style="height: 14rem">
  <div tngCompareStart>Plan A</div>
  <div tngCompareEnd>Plan B</div>
</tng-compare-split>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCompareSplit (`tng-compare-split`)

Import: `import { TngCompareSplit } from 'tesserang';`

Two panes of arbitrary content (text diffs, tables, images, code) with a draggable divider between them, made for comparing things. Project the panes with the attributes `tngCompareStart` and `tngCompareEnd`. Bind `[(position)]` (percent of the first pane), drag the divider, or focus it and use the arrow keys, Home and End. Double click (or Enter) collapses the smaller side and restores it. Choose `orientation`, keep the position with `storageKey`, and let the panes stack on narrow containers with `stackBelow`. <tng-compare-split style="height: 240px"><div tngCompareStart>Before</div><div tngCompareEnd>After</div></tng-compare-split>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Horizontal puts the panes side by side (left and right); vertical puts them on top of each other. |
| `minSize` | `number` | `10` | Smallest size of either pane in percent while dragging (0 to 49). |
| `keyStep` | `number` | `2` | Percent moved per arrow key press. |
| `collapsible` | `boolean` | `true` | Allow collapsing a side with a double click or Enter on the divider. |
| `stackBelow` | `number` | `0` | Container width in px below which a horizontal split stacks vertically. 0 means never. |
| `storageKey` | `string` | `''` | localStorage key to remember the position and collapsed side. Leave empty to not persist. |
| `startLabel` | `string` | `'First pane'` | Accessible name of the first pane. |
| `endLabel` | `string` | `'Second pane'` | Accessible name of the second pane. |
| `separatorLabel` | `string` | `'Resize panes'` | Accessible name of the divider. |
| `valueTextTemplate` | `string` | `'{start}% and {end}%'` | Spoken value of the divider; `{start}` and `{end}` are the two sizes in percent. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(position)]` | `number` | `50` | Size of the first pane in percent of the container. |
| `[(collapsed)]` | `TngCompareCollapsed` | `null` | Which side is collapsed: `'start'`, `'end'` or `null`. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(positionCommitted)` | `number` | Emits the position in percent after a drag or key press has finished. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `collapse` | `(side: TngCompareCollapsed): void` | Collapses the first or second pane, or restores both with `null`. |
| `setPosition` | `(percent: number): void` | Sets the divider to a position in percent (kept within the minimum sizes) and restores a collapsed side. |

## Accessibility and keyboard

- The divider is a focusable `separator` with `aria-valuenow`, a minimum, a maximum and a spoken value (`valueTextTemplate`). The two panes are labelled regions.
- Arrow keys move it by `keyStep` percent (Left and Right side by side, Up and Down when stacked vertically, mirrored in right-to-left pages), Home and End go to the limits, Enter collapses the smaller side or restores it.
- A collapsed pane is inert and hidden from assistive technology; the divider stays so it can be dragged back out.
- The divider uses `touch-action: none`, so a finger drag moves it without scrolling the page, and it grows on coarse pointers.
- Every label is an input. Colours come from the theme tokens, so dark mode follows.
- TngCompareSplit: Bind `[(position)]` (percent of the first pane), drag the divider, or focus it and use the arrow keys, Home and End.

## Related

- [Panel, splitter, toolbar](https://tesserang.dev/components/panel.md): Titled collapsible panels, resizable panes, styled scrolling and toolbars.

---

Source of truth: https://tesserang.dev/compare-split (this file is generated by `tools/gen-llm.mjs`).
