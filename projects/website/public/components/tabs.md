# Tabs and accordion

> Switch between panels or fold content away.

- Docs page: https://tesserang.dev/tabs
- Category: Navigation
- Selectors: `tng-tabs`, `tng-accordion`
- Classes: `TngTabs`, `TngAccordion`
- Import from: `tesserang`

## When to use

Use tabs and accordion when you need this: switch between panels or fold content away.

## When not to use

If this is not quite what you need, look at: [Panel, splitter, toolbar](https://tesserang.dev/components/panel.md) (titled collapsible panels, resizable panes, styled scrolling and toolbars); [Menubar and mega menu](https://tesserang.dev/components/menus.md) (menu bars, tiered and context menus, mega menus and stacked panel menus); [Scroll top](https://tesserang.dev/components/scroll-top.md) (a button that appears after scrolling and takes you back up); [Skip links](https://tesserang.dev/components/skip-links.md) (links that appear on focus and jump past repeated page content).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngTabs, TngAccordion } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-tabs [(value)]="tab">
  <tng-tab value="a" label="Overview"><p>Overview content.</p></tng-tab>
  <tng-tab value="b" label="Activity"><p>Activity content.</p></tng-tab>
  <tng-tab value="c" label="Disabled" [disabled]="true">...</tng-tab>
</tng-tabs>
```

```ts
import { Component, signal } from '@angular/core';
import { TngTab, TngTabs } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngTab, TngTabs],
  template: `
    <tng-tabs [(value)]="tab">
    <tng-tab value="a" label="Overview"><p>Overview content.</p></tng-tab>
    <tng-tab value="b" label="Activity"><p>Activity content.</p></tng-tab>
    <tng-tab value="c" label="Disabled" [disabled]="true">...</tng-tab>
    </tng-tabs>
  `,
})
export class Example {
  protected readonly tab = signal<any>(null); // set the initial value
}
```

## More examples

### tabs.accordion.single

```html
<tng-accordion [(value)]="open">
  <tng-accordion-panel value="1" header="What is TesseraNG?">
    <p>An Angular component library.</p>
  </tng-accordion-panel>
  <tng-accordion-panel value="2" header="Is it themeable?">...</tng-accordion-panel>
</tng-accordion>
```

### tabs.accordion.multiple

```html
<tng-accordion [multiple]="true" [value]="['x']">
  <tng-accordion-panel value="x" header="First">...</tng-accordion-panel>
  <tng-accordion-panel value="y" header="Second">...</tng-accordion-panel>
</tng-accordion>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngTabs (`tng-tabs`)

Import: `import { TngTabs } from 'tesserang';`

Tabs with a header strip and one visible panel. A tab's label can be markup (an icon, a count badge): put an `<ng-template tngTabLabel>` inside the `tng-tab`; its context has `$implicit` (the tab value) and `active`. <tng-tabs [(value)]="tab"><tng-tab value="a" label="First">...</tng-tab></tng-tabs>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `hideHeader` | `boolean` | `false` | Hides the tab strip, for when something else sets `value`. Defaults to `false`. |
| `hidePanels` | `boolean` | `false` | Draws only the strip and no panels, for tabs that filter one list that sits elsewhere; read `value` or `(changed)`. Defaults to `false`. |
| `keepAlive` | `boolean` | `false` | Keeps a panel alive after its tab was opened (it is hidden, not destroyed), so half-typed input and scroll positions survive a tab switch. Defaults to `false`. |
| `variant` | `'underline' \| 'pill'` | `'underline'` | Look of the strip: `underline` (default) or `pill` (a filled rounded tab for the active one). |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | `horizontal` (default) puts the strip above the panel; `vertical` puts it at the start, beside the panel, and moves between tabs with Up and Down. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `T` |  | The selected tab's `value`. Defaults to the first tab. The type follows what you bind, for example a union of strings. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `T` | Emits the new active tab value when the user selects a tab. |

### TngAccordion (`tng-accordion`)

Import: `import { TngAccordion } from 'tesserang';`

Stacked panels that expand and collapse. `value` holds the open panel keys (an array, also in single mode). <tng-accordion [(value)]="open"><tng-accordion-panel value="a" header="First">...</tng-accordion-panel></tng-accordion>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `multiple` | `boolean` | `false` | Allow several panels open at once. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `TngAccordionKey[]` | `[]` | Keys of the open panels. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(toggled)` | `{ value: TngAccordionKey; open: boolean }` | Emits the panel key and its new open state when a panel is toggled. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `isOpen` | `(key: TngAccordionKey): boolean` |  |
| `toggle` | `(key: TngAccordionKey): void` |  |

## Related

- [Panel, splitter, toolbar](https://tesserang.dev/components/panel.md): Titled collapsible panels, resizable panes, styled scrolling and toolbars.
- [Menubar and mega menu](https://tesserang.dev/components/menus.md): Menu bars, tiered and context menus, mega menus and stacked panel menus.
- [Scroll top](https://tesserang.dev/components/scroll-top.md): A button that appears after scrolling and takes you back up.
- [Skip links](https://tesserang.dev/components/skip-links.md): Links that appear on focus and jump past repeated page content.

---

Source of truth: https://tesserang.dev/tabs (this file is generated by `tools/gen-llm.mjs`).
