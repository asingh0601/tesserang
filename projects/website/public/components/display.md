# Tag, avatar, card, stat

> Labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks.

- Docs page: https://tesserang.dev/display
- Category: Display
- Selectors: `tng-tag`, `tng-avatar`, `tng-card`, `tng-stat`, `tng-segmented`, `tng-breadcrumb`, `tng-code-block`
- Classes: `TngTag`, `TngAvatar`, `TngCard`, `TngStat`, `TngSegmented`, `TngBreadcrumb`, `TngCodeBlock`
- Import from: `tesserang`

## Overview

Small display pieces for labels, people, summaries, choices, location and code.

## When to use

Use tag, avatar, card, stat when you need this: labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks.

## When not to use

If this is not quite what you need, look at: [Account blocks](https://tesserang.dev/components/auth-blocks.md) (login card, code verification, profile menu, API keys and sessions); [Badge and divider](https://tesserang.dev/components/badge.md) (counts, status dots and section dividers); [Copy button](https://tesserang.dev/components/copy-button.md) (copy text to the clipboard with feedback); [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md) (inline notices, anchored confirmations and a blocking cover with a spinner).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngTag, TngAvatar, TngCard, TngStat, TngSegmented, TngBreadcrumb, TngCodeBlock } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-tag [rounded]="false" severity="primary">v1.4</tng-tag>
```

```ts
import { Component } from '@angular/core';
import { TngTag } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngTag],
  template: `
    <tng-tag [rounded]="false" severity="primary">v1.4</tng-tag>
  `,
})
export class Example {}
```

## More examples

### Severities

```html
<tng-tag>Neutral</tng-tag>
<tng-tag severity="primary">Primary</tng-tag>
<tng-tag severity="success">Paid</tng-tag>
<tng-tag severity="warn">Pending</tng-tag>
<tng-tag severity="danger">Overdue</tng-tag>
```

### Initials and sizes

```html
<tng-avatar label="Asha Rao" size="sm" />
<tng-avatar label="Asha Rao" />
<tng-avatar label="Asha Rao" size="lg" />
```

### Picture with fallback

```html
<tng-avatar label="Asha Rao" image="/assets/asha.jpg" size="lg" />
```

### Title, actions and footer

```html
<tng-card title="Invoice 1042" subtitle="Due 30 June">
  <button actions tng-button variant="outline" size="sm">Edit</button>
  <p>Design retainer for June.</p>
  <div footer><tng-tag severity="warn">Pending</tng-tag></div>
</tng-card>
```

### Trends

```html
<tng-stat label="Revenue" value="$48,200" change="+12.4% vs last month" trend="up" />
<tng-stat label="Refunds" value="23" change="-3.1%" trend="down" />
<tng-stat label="Active users" value="1,284" change="No change" trend="flat" />
```

### Stat with a sparkline and a trend chip

```html
<tng-stat label="Revenue" value="$48,200" [delta]="12.4" [sparkline]="revenue" />
<tng-stat label="Refunds" value="23" [delta]="-3.1" [sparkline]="refunds" sparklineType="bar" />
<tng-stat label="Active users" value="1,284" [delta]="0" [sparkline]="users" sparklineType="line" />
```

```ts
import { TngStat } from 'tesserang';

revenue = [31, 34, 33, 38, 36, 41, 45, 44, 48];   // oldest first
refunds = [4, 3, 5, 2, 3, 4, 2, 3];
users = [12, 12, 13, 12, 12, 13, 12];
```

### Two way value

```html
<tng-segmented [options]="views" [(value)]="view" label="View" />

views: TngSegmentOption[] = [
  { label: 'List', value: 'list' },
  { label: 'Board', value: 'board' },
  { label: 'Calendar', value: 'calendar' },
];
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngTag (`tng-tag`)

Import: `import { TngTag } from 'tesserang';`

A small status label, e.g. "Paid" or "Draft".

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `severity` | `TngSeverity` | `'neutral'` | Colour meaning of the tag, for example neutral (default), primary, success, warn or danger. |
| `rounded` | `boolean` | `true` | Whether the tag has fully rounded (pill) corners; true by default. |

### TngAvatar (`tng-avatar`)

Import: `import { TngAvatar } from 'tesserang';`

A round avatar: an image, or the initials of `label`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | Text shown in the avatar, usually initials. |
| `image` | `string` | `null` | URL of the picture to show instead of the label. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size of the avatar: sm, md (default) or lg. |

### TngCard (`tng-card`)

Import: `import { TngCard } from 'tesserang';`

A bordered surface with an optional title bar and footer.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | `''` | Title shown in the card header. |
| `subtitle` | `string` | `''` | Secondary line shown under the title. |

### TngStat (`tng-stat`)

Import: `import { TngStat } from 'tesserang';`

A key figure with a label and an optional change, e.g. "+12%". It can also show a trend chip and a sparkline.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | Caption describing the metric. |
| `value` (required) | `string \| number` |  | The metric value to display. |
| `change` | `string` | `''` | Text showing the change since the last period, for example a percentage. |
| `trend` | `'up' \| 'down' \| 'flat'` | `'flat'` | Direction of the change: up, down or flat (default). |
| `sparkline` | `readonly (number)[]` | `[]` | Data of an optional sparkline under the value; empty (default) shows none. |
| `sparklineType` | `TngSparklineType` | `'area'` | Chart style of the sparkline. |
| `sparklineHeight` | `number` | `36` | Height of the sparkline in pixels. |
| `sparklineLabel` | `string` | `''` | Accessible name of the sparkline; empty (default) lets it describe its own data, for example "Trend of 5 values, from 3 to 9, up 200%". |
| `delta` | `number` | `null` | Change in percent shown as a trend chip with an arrow, for example 12.4 or -3.1; null (default) shows no chip. |
| `locale` | `string` | `undefined` | Locale for the delta number, for example en-GB; defaults to the browser locale. |
| `upLabel` | `string` | `'Up'` | Screen reader word before an upward delta. |
| `downLabel` | `string` | `'Down'` | Screen reader word before a downward delta. |
| `unchangedLabel` | `string` | `'Unchanged'` | Screen reader word before a delta of zero. |

### TngSegmented (`tng-segmented`)

Import: `import { TngSegmented } from 'tesserang';`

A segmented control: pick one of a few options (also known as a select button).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `options` (required) | `TngSegmentOption<T>[]` |  | Segments to show, each with a value, label and optional icon. |
| `label` | `string` | `''` | Accessible name of the segmented control. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `T` | `undefined` | Two-way value of the selected segment. |

### TngBreadcrumb (`tng-breadcrumb`)

Import: `import { TngBreadcrumb } from 'tesserang';`

The path to the current page, e.g. Data / Data grid. With `maxItems`, the middle items collapse into an ellipsis button that opens a menu of the hidden items.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `TngBreadcrumbItem[]` |  | The trail of breadcrumb items, from root to current page. |
| `maxItems` | `number, unknown` | `Number.POSITIVE_INFINITY` | Most items shown at once (at least 2); the first and the last stay, the middle ones collapse into an ellipsis menu. Unlimited by default. |
| `moreLabel` | `string` | `'Show hidden items'` | Accessible name of the ellipsis button and of the menu of hidden items. |

### TngCodeBlock (`tng-code-block`)

Import: `import { TngCodeBlock } from 'tesserang';`

A syntax highlighted code listing with a language label and a copy button.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `code` (required) | `string` |  | The source code to display. |
| `language` | `string` | `''` | Label shown in the header; guessed from the code when empty. |

## Accessibility and keyboard

- **Sparkline and chip.** `sparkline` takes a number array and draws a `tng-sparkline` under the value (its own text summary is the accessible name unless you set `sparklineLabel`); `delta` is a percentage that shows a chip with an arrow. The chip is announced as "Up 12.4%", so it does not rely on colour. Without these inputs the stat looks exactly as before; you can also project your own chart with the `tngStatSparkline` attribute.
- Pick one of a few options. It behaves like a radio group: one tab stop, arrow keys, Home and End move and select.
- **Accessibility.** `role="radiogroup"` with `role="radio"` buttons; set `label` to name the group. Disabled options are skipped by the arrow keys.
- **Accessibility.** A `nav` landmark named Breadcrumb; the last item has `aria-current="page"`. The ellipsis is a button named by `moreLabel` with `aria-haspopup="menu"` and `aria-expanded`; `Enter` or `Space` opens the menu, `Arrow` keys move, `Escape` closes it and focus returns to the button.
- **Accessibility.** The copy button is a real button whose name switches to "Copied"; the listing scrolls sideways and can be reached by keyboard in browsers that make scrollers focusable.

## Gotchas

- `TngStat` has required inputs: `label`, `value`.
- `TngSegmented` has required inputs: `options`.
- `TngBreadcrumb` has required inputs: `items`.
- `TngCodeBlock` has required inputs: `code`.

## Related

- [Account blocks](https://tesserang.dev/components/auth-blocks.md): Login card, code verification, profile menu, API keys and sessions.
- [Badge and divider](https://tesserang.dev/components/badge.md): Counts, status dots and section dividers.
- [Copy button](https://tesserang.dev/components/copy-button.md): Copy text to the clipboard with feedback.
- [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md): Inline notices, anchored confirmations and a blocking cover with a spinner.

---

Source of truth: https://tesserang.dev/display (this file is generated by `tools/gen-llm.mjs`).
