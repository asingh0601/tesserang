# Tag, avatar, card, stat

> Labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks.

- Docs page: https://tesserang.dev/display
- Category: Display
- Selectors: `tng-tag`, `tng-avatar`, `tng-card`, `tng-stat`, `tng-segmented`, `tng-breadcrumb`, `tng-code-block`
- Classes: `TngTag`, `TngAvatar`, `TngCard`, `TngStat`, `TngSegmented`, `TngBreadcrumb`, `TngCodeBlock`
- Import from: `tesserang`

## When to use

Use tag, avatar, card, stat when you need this: labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks.

## When not to use

If this is not quite what you need, look at: [Account blocks](https://tesserang.dev/components/auth-blocks.md) (login card, code verification, profile menu, API keys and sessions); [Table and display options](https://tesserang.dev/components/table-options.md) (sortable and expandable plain tables, card mode, grid options, tags, stat tiles, tabs, stepper and timeline state); [Badge and divider](https://tesserang.dev/components/badge.md) (counts, status dots and section dividers); [Copy button](https://tesserang.dev/components/copy-button.md) (copy text to the clipboard with feedback).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngTag, TngAvatar, TngCard, TngStat, TngSegmented, TngBreadcrumb, TngCodeBlock } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-tag [rounded]="false" severity="primary">v1.4</tng-tag>
<tng-tag severity="success" dot>Paid</tng-tag>
<tng-tag icon="clock" size="sm" color="#7c3aed">Review</tng-tag>
<tng-tag severity="danger" variant="outlined">Locked</tng-tag>
<tng-tag severity="dark" variant="solid" uppercase interactive [pressed]="on()" (activated)="toggle()">Open</tng-tag>
```

```ts
import { Component } from '@angular/core';
import { TngTag } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngTag],
  template: `
    <tng-tag [rounded]="false" severity="primary">v1.4</tng-tag>
    <tng-tag severity="success" dot>Paid</tng-tag>
    <tng-tag icon="clock" size="sm" color="#7c3aed">Review</tng-tag>
    <tng-tag severity="danger" variant="outlined">Locked</tng-tag>
    <tng-tag severity="dark" variant="solid" uppercase interactive [pressed]="on()" (activated)="toggle()">Open</tng-tag>
  `,
})
export class Example {
  protected toggle(): void {
    // your code
  }
}
```

## More examples

### display.tag.severities

```html
<tng-tag>Neutral</tng-tag>
<tng-tag severity="primary">Primary</tng-tag>
<tng-tag severity="success">Paid</tng-tag>
<tng-tag severity="warn">Pending</tng-tag>
<tng-tag severity="danger">Overdue</tng-tag>
```

### display.tag.square

```html
<tng-tag [rounded]="false" severity="primary">v1.4</tng-tag>
```

### display.avatar.initials

```html
<tng-avatar label="Asha Rao" size="sm" />
<tng-avatar label="Asha Rao" />
<tng-avatar label="Asha Rao" size="lg" />
```

### display.avatar.picture

```html
<tng-avatar label="Asha Rao" image="/assets/asha.jpg" size="lg" />
```

### display.card.demo

```html
<tng-card title="Invoice 1042" subtitle="Due 30 June">
  <button actions tng-button variant="outline" size="sm">Edit</button>
  <p>Design retainer for June.</p>
  <div footer><tng-tag severity="warn">Pending</tng-tag></div>
</tng-card>
```

### display.stat.trends

```html
<tng-stat label="Revenue" value="$48,200" change="+12.4% vs last month" trend="up" />
<tng-stat label="Refunds" value="23" change="-3.1%" trend="down" />
<tng-stat label="Active users" value="1,284" change="No change" trend="flat" />
```

### display.stat.sparkTitle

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
| `size` | `TngTagSize` | `'md'` | Size: sm, md (default) or lg. |
| `icon` | `string` |  | A `tng-icon` name drawn before the text. |
| `iconSpin` | `boolean` | `false` | Spins the icon, for an in-progress state such as "Syncing". |
| `minWidth` | `string` |  | A minimum width (CSS length) that keeps the label on one line and centred, so tags of one column line up. |
| `dot` | `boolean` | `false` | Draws a small coloured dot before the text (a status dot). |
| `color` | `string` |  | Any CSS colour: replaces the severity colour (text, tint and dot). Dark mode lightens it like the others. |
| `variant` | `TngTagVariant` | `'soft'` | Look of the tag: `soft` (tinted, default), `outlined` (border, no fill) or `solid` (filled, white text). |
| `interactive` | `boolean` | `false` | Makes the tag a button (focusable, Enter and Space) that emits `activated`, for a tag that filters a list. Defaults to `false`. |
| `pressed` | `boolean` | `null` | The on/off state of an interactive tag, exposed as `aria-pressed`; `null` (default) means it is not a toggle. |
| `uppercase` | `boolean` | `false` | Small upper-case micro text with a little letter spacing. Defaults to `false`. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(activated)` | `void` | Emits when an interactive tag is clicked or activated with Enter or Space. |

### TngAvatar (`tng-avatar`)

Import: `import { TngAvatar } from 'tesserang';`

A round avatar: an image, or the initials of `label`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | Text shown in the avatar, usually initials. |
| `image` | `string` | `null` | URL of the picture to show instead of the label. |
| `size` | `TngAvatarSize` | `'md'` | Size of the avatar: sm, md (default) or lg. |
| `tone` | `TngAvatarTone` | `'primary'` | Colour of the tint and the initials: primary (default), success, warning, danger, info or neutral. Give each person their own. |
| `status` | `TngAvatarStatus` |  | A small presence dot at the corner: online, away, busy or offline. It is added to the accessible name. |
| `icon` | `string` |  | A `tng-icon` name shown when there is no picture, for organisations and groups. |
| `shape` | `'circle' \| 'square'` | `'circle'` | `circle` (default) or `square` with softly rounded corners. |
| `initialsMode` | `'first-two' \| 'first-last'` | `'first-two'` | How initials are made: `first-two` (default) takes the first letter of the first two words, a single word gives one letter; `first-last` takes the first and last word and gives two letters from a single word. |

### TngCard (`tng-card`)

Import: `import { TngCard } from 'tesserang';`

A bordered surface with an optional title bar and footer.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | `''` | Title shown in the card header. |
| `subtitle` | `string` | `''` | Secondary line shown under the title. |
| `icon` | `string` |  | A `tng-icon` name shown in a tinted square before the title. |
| `tone` | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` |  | Accent colour: a stripe on the left edge and the icon tint. `primary`, `success`, `warning`, `danger` or `info`; none by default. |
| `interactive` | `boolean` | `false` | Makes the whole card clickable: it gets the button role, a hover and focus style, and Enter or Space activates it. Listen to `(activated)`. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(activated)` | `Event` | Emits when an interactive card is clicked or activated with the keyboard. |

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
| `tone` | `TngStatTone` | `'default'` | Colour meaning of the card: default, success, warning, danger or info; it tints the left edge and the value. |
| `note` | `string` | `''` | A small line of text under the figures, for example "Updated 5 minutes ago"; empty (default) shows none. |
| `accent` | `string` | `''` | Any CSS colour (for example #0d9488 or var(--brand)) for the left edge and the value; it wins over `tone`; empty (default) uses the tone. |
| `goodWhen` | `'up' \| 'down' \| 'neutral'` | `'up'` | Which direction of `delta` is good news: `'up'` (default, a rise is green and a fall amber), `'down'` (for example churn or cost) or `'neutral'` (no colour). |
| `deltaLabel` | `string` | `''` | Text after the change chip, for example `vs last month`. |
| `icon` | `string` | `''` | A `tng-icon` name drawn before the label; empty (default) shows none. |
| `size` | `'sm' \| 'md'` | `'md'` | Size of the tile: `md` (default) or `sm` (tighter, smaller figure). |
| `interactive` | `boolean` | `false` | Makes the tile a button (focusable, Enter and Space) that emits `activated`, for a tile that filters a list. Ignored when `href` or `routerLink` is set. Defaults to `false`. |
| `pressed` | `boolean` | `null` | The on/off state of an interactive tile, exposed as `aria-pressed` and drawn with a primary border; `null` (default) means it is not a toggle. |
| `href` | `string` |  | Makes the whole tile a link to this URL (relative, http, https, mailto or tel; anything else is ignored). |
| `routerLink` | `string \| readonly unknown[]` |  | Makes the whole tile a router link: the same value as `routerLink` (a string or a commands array). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(activated)` | `void` | Emits when an interactive tile is clicked or activated with Enter or Space. |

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

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template `#item` draws each crumb yourself: context `$implicit`/`item` (the item) and `last`. The separators stay. |

### TngCodeBlock (`tng-code-block`)

Import: `import { TngCodeBlock } from 'tesserang';`

A syntax highlighted code listing with a language label and a copy button.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `code` (required) | `string` |  | The source code to display. |
| `language` | `string` | `''` | Label shown in the header; guessed from the code when empty. |

## Gotchas

- `TngStat` has required inputs: `label`, `value`.
- `TngSegmented` has required inputs: `options`.
- `TngBreadcrumb` has required inputs: `items`.
- `TngCodeBlock` has required inputs: `code`.

## Related

- [Account blocks](https://tesserang.dev/components/auth-blocks.md): Login card, code verification, profile menu, API keys and sessions.
- [Table and display options](https://tesserang.dev/components/table-options.md): Sortable and expandable plain tables, card mode, grid options, tags, stat tiles, tabs, stepper and timeline state.
- [Badge and divider](https://tesserang.dev/components/badge.md): Counts, status dots and section dividers.
- [Copy button](https://tesserang.dev/components/copy-button.md): Copy text to the clipboard with feedback.

---

Source of truth: https://tesserang.dev/display (this file is generated by `tools/gen-llm.mjs`).
