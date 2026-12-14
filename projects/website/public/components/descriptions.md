# Descriptions

> Label and value pairs in columns with copy buttons and three layouts.

- Docs page: https://tesserang.dev/descriptions
- Category: Display
- Selectors: `tng-descriptions`, `tng-description`
- Classes: `TngDescriptions`, `TngDescription`
- Import from: `tesserang`

## When to use

Use descriptions when you need this: label and value pairs in columns with copy buttons and three layouts.

## When not to use

If this is not quite what you need, look at: [Account blocks](https://tesserang.dev/components/auth-blocks.md) (login card, code verification, profile menu, API keys and sessions); [Badge and divider](https://tesserang.dev/components/badge.md) (counts, status dots and section dividers); [Copy button](https://tesserang.dev/components/copy-button.md) (copy text to the clipboard with feedback); [Empty state and result](https://tesserang.dev/components/empty-state.md) (standard layouts for no data, success, error and not found).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngDescriptions, TngDescription } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-descriptions title="Case" [columns]="2" bordered [items]="[{ label: 'Reference', value: 'DV-1042', copyable: true }, { label: 'Court', value: 'Kings County' }]">
  <tng-description label="Status"><tng-tag severity="success">Paid</tng-tag></tng-description>
</tng-descriptions>
```

```ts
import { Component } from '@angular/core';
import { TngDescription, TngDescriptions, TngTag } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngDescription, TngDescriptions, TngTag],
  template: `
    <tng-descriptions title="Case" [columns]="2" bordered [items]="[{ label: 'Reference', value: 'DV-1042', copyable: true }, { label: 'Court', value: 'Kings County' }]">
    <tng-description label="Status"><tng-tag severity="success">Paid</tng-tag></tng-description>
    </tng-descriptions>
  `,
})
export class Example {}
```

## More examples

### descriptions.data.demo

```html
<tng-descriptions title="Case" [columns]="2" bordered [items]="[
  { label: 'Reference', value: 'DV-1042', copyable: true },
  { label: 'Court', value: 'Kings County' },
  { label: 'Judge', value: null },
  { label: 'Notes', value: 'Uncontested.', span: 2 }
]" />
```

### descriptions.markup.demo

```html
<tng-descriptions title="Case" [columns]="2" [items]="items">
  <tng-description label="Status"><tng-tag severity="success" dot>Paid</tng-tag></tng-description>
  <tng-description label="Reference" copyable copy="DV-1042">DV-1042</tng-description>
</tng-descriptions>
```

### descriptions.layouts.vertical

```html
<tng-descriptions ariaLabel="Case" layout="vertical" [columns]="3" size="sm" [items]="items" />
```

### descriptions.layouts.stacked

```html
<tng-descriptions ariaLabel="Case" layout="stacked" [items]="items" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngDescriptions (`tng-descriptions`)

Import: `import { TngDescriptions } from 'tesserang';`

A description list: label and value pairs laid out in columns. Give the pairs as `items` data, as `<tng-description>` children, or both (children come after the items). Three layouts: `horizontal` (label beside the value), `vertical` (label above the value, in columns) and `stacked` (one pair per line with a divider). It collapses to one column on a phone. Markup is a real `<dl>`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly TngDescriptionItem[]` | `[]` | The pairs as data. |
| `title` | `string` | `''` | A heading above the list; without it set `ariaLabel`. |
| `ariaLabel` | `string` | `''` | Accessible name of the list when there is no `title`. |
| `columns` | `number` | `2` | Columns of pairs, 1 to 6 (default 2). Below 560px the list always has one column. |
| `layout` | `'horizontal' \| 'vertical' \| 'stacked'` | `'horizontal'` | `horizontal`: label beside the value. `vertical`: label above the value. `stacked`: one pair per line, label above the value, with dividers. |
| `bordered` | `boolean` | `false` | Draws a border around the list and between pairs. |
| `size` | `'sm' \| 'md'` | `'md'` | Density: `md` (default) or `sm`. |
| `labelWidth` | `string` | `''` | Width of the label column in `horizontal` layout, as a CSS length (default 10rem). |
| `copyable` | `boolean` | `false` | Shows a copy button beside every text value. |
| `emptyValue` | `string` | `'-'` | Shown for a pair without a value. |
| `copyLabel` | `string` | `'Copy'` | Accessible name of the copy buttons (the pair's label is added). |
| `copiedLabel` | `string` | `'Copied'` | Text shown on a copy button after copying. |

### TngDescription (`tng-description`)

Import: `import { TngDescription } from 'tesserang';`

One label and value pair written in the template, for values that need markup (a link, a tag, an avatar). Use it inside `tng-descriptions`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The label (the term). |
| `span` | `number` | `1` | How many columns the pair spans (default 1). |
| `copyable` | `boolean` | `false` | Shows a copy button; give the text to copy in `copy`. |
| `copy` | `string` | `null` | The text the copy button copies. |
| `hidden` | `boolean` | `false` | Leaves the pair out. |

## Gotchas

- `TngDescription` has required inputs: `label`.

## Related

- [Account blocks](https://tesserang.dev/components/auth-blocks.md): Login card, code verification, profile menu, API keys and sessions.
- [Badge and divider](https://tesserang.dev/components/badge.md): Counts, status dots and section dividers.
- [Copy button](https://tesserang.dev/components/copy-button.md): Copy text to the clipboard with feedback.
- [Empty state and result](https://tesserang.dev/components/empty-state.md): Standard layouts for no data, success, error and not found.

---

Source of truth: https://tesserang.dev/descriptions (this file is generated by `tools/gen-llm.mjs`).
