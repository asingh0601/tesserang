# Panel, splitter, toolbar

> Titled collapsible panels, resizable panes, styled scrolling and toolbars.

- Docs page: https://tesserang.dev/panel
- Category: Layout
- Selectors: `tng-panel`, `tng-splitter`, `tng-scroll-panel`, `tng-toolbar`
- Classes: `TngPanel`, `TngSplitter`, `TngScrollPanel`, `TngToolbar`
- Import from: `tesserang`

## Overview

Containers for laying out a screen: a titled section, resizable panes, styled scrollbars and an action bar.

## When to use

Use panel, splitter, toolbar when you need this: titled collapsible panels, resizable panes, styled scrolling and toolbars.

## When not to use

If this is not quite what you need, look at: [Scroll top](https://tesserang.dev/components/scroll-top.md) (a button that appears after scrolling and takes you back up); [Tabs and accordion](https://tesserang.dev/components/tabs.md) (switch between panels or fold content away); [Compare split](https://tesserang.dev/components/compare-split.md) (show two pieces of content side by side with a draggable divider).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngPanel, TngSplitter, TngScrollPanel, TngToolbar } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-panel header="Account" [toggleable]="true" [(collapsed)]="collapsed">
  <button tng-button size="sm" tngPanelActions>Edit</button>
  Body content
  <div tngPanelFooter>Updated today</div>
</tng-panel>
```

```ts
import { Component, signal } from '@angular/core';
import { TngButton, TngPanel } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngButton, TngPanel],
  template: `
    <tng-panel header="Account" [toggleable]="true" [(collapsed)]="collapsed">
    <button tng-button size="sm" tngPanelActions>Edit</button>
    Body content
    <div tngPanelFooter>Updated today</div>
    </tng-panel>
  `,
})
export class Example {
  protected readonly collapsed = signal<any>(null); // set the initial value
}
```

## More examples

### Horizontal and nested vertical

```html
<tng-splitter style="height: 14rem" (resized)="save($event)">
  <tng-splitter-panel [size]="30" [minSize]="15">Navigation</tng-splitter-panel>
  <tng-splitter-panel>
    <tng-splitter layout="vertical" style="height: 100%">
      <tng-splitter-panel [size]="60">Editor</tng-splitter-panel>
      <tng-splitter-panel [minSize]="10">Terminal</tng-splitter-panel>
    </tng-splitter>
  </tng-splitter-panel>
</tng-splitter>
```

### Scroll panel

```html
<tng-scroll-panel style="height: 11rem" ariaLabel="Long text">
  @for (line of lines; track line) { <p>{{ line }}</p> }
</tng-scroll-panel>
```

### Toolbar

```html
<tng-toolbar ariaLabel="Document actions">
  <button tng-button size="sm" tngToolbarStart>New</button>
  <strong tngToolbarCenter>Quarterly report</strong>
  <button tng-button size="sm" tngToolbarEnd>Save</button>
</tng-toolbar>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngPanel (`tng-panel`)

Import: `import { TngPanel } from 'tesserang';`

A titled section with an optional collapse toggle and room for header actions and a footer. <tng-panel header="Details" [toggleable]="true" [(collapsed)]="c"> <button tngPanelActions>...</button> body <div tngPanelFooter>...</div> </tng-panel>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `header` | `string` | `''` | Header text of the panel. |
| `toggleable` | `boolean` | `false` | Show the collapse button. |
| `toggleOnTitleClick` | `boolean` | `false` | Clicking the title also toggles (needs `toggleable`). |
| `expandLabel` | `string` | `'Expand'` | Accessible label of the toggle button while the panel is collapsed. |
| `collapseLabel` | `string` | `'Collapse'` | Accessible label of the toggle button while the panel is expanded. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(collapsed)]` | `boolean` | `false` | Two-way collapsed state of the panel; the toggle button is shown when it is bound. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(toggled)` | `boolean` | Emits the new collapsed state when the user toggles the panel. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `toggle` | `(): void` |  |

### TngSplitter (`tng-splitter`)

Import: `import { TngSplitter } from 'tesserang';`

Resizable panes separated by draggable gutters. Each `tng-splitter-panel` takes a `size` in percent (those without share what is left) and an optional `minSize`. Gutters are focusable separators: arrow keys resize by `keyStep` percent, Home and End push to the limits. Give the splitter a height. <tng-splitter style="height: 240px"><tng-splitter-panel [size]="30">A</tng-splitter-panel><tng-splitter-panel>B</tng-splitter-panel></tng-splitter>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `layout` | `'horizontal' \| 'vertical'` | `'horizontal'` | Direction the panels are split in: horizontal (default) or vertical. |
| `keyStep` | `number` | `2` | Percent moved per arrow key press. |
| `gutterLabel` | `string` | `'Resize'` | Label of the gutters, for screen readers. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(resized)` | `number[]` | Sizes in percent after a drag or key resize has finished. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `moveBy` | `(i: number, deltaPercent: number, start: number[]): void` | @internal |
| `pxToPercent` | `(px: number): number` | @internal |
| `finish` | `(): void` | @internal |
| `setSizes` | `(sizes: number[]): void` | Sets the sizes in percent directly. |
| `keyResize` | `(i: number, key: string): boolean` | @internal |
| `min` | `(i: number): number` | @internal |
| `max` | `(i: number): number` | @internal |

### TngScrollPanel (`tng-scroll-panel`)

Import: `import { TngScrollPanel } from 'tesserang';`

A scrollable region with a styled scrollbar drawn from the tokens, in both directions. Scrolling itself stays native (wheel, touch, keyboard, find in page); only the bars are custom. Give the panel a height (and a width if it should scroll sideways). <tng-scroll-panel style="height: 200px">long content</tng-scroll-panel>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `autoHide` | `boolean` | `false` | Fade the bars out until the pointer or focus is inside. |
| `ariaLabel` | `string` |  | Names the scrollable region for screen readers. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `scrollTo` | `(opts: ScrollToOptions): void` | Scrolls to a position in px. |
| `update` | `(): void` | Re-measures; called automatically on scroll and size changes. |

### TngToolbar (`tng-toolbar`)

Import: `import { TngToolbar } from 'tesserang';`

A row of controls in three slots. Left and Right move focus between the buttons and links inside, Home and End jump to the first and last; Tab still reaches everything. <tng-toolbar><button tngToolbarStart>New</button><span tngToolbarCenter>Title</span><button tngToolbarEnd>Save</button></tng-toolbar>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `ariaLabel` | `string` |  | Accessible name of the toolbar. |

## Accessibility and keyboard

- TngSplitter: Gutters are focusable separators: arrow keys resize by `keyStep` percent, Home and End push to the limits.
- TngScrollPanel: Scrolling itself stays native (wheel, touch, keyboard, find in page); only the bars are custom.

## Related

- [Scroll top](https://tesserang.dev/components/scroll-top.md): A button that appears after scrolling and takes you back up.
- [Tabs and accordion](https://tesserang.dev/components/tabs.md): Switch between panels or fold content away.
- [Compare split](https://tesserang.dev/components/compare-split.md): Show two pieces of content side by side with a draggable divider.

---

Source of truth: https://tesserang.dev/panel (this file is generated by `tools/gen-llm.mjs`).
