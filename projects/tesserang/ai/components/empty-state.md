# Empty state and result

> Standard layouts for no data, success, error and not found.

- Docs page: https://tesserang.dev/empty-state
- Category: Display
- Selectors: `tng-empty-state`, `tng-result`
- Classes: `TngEmptyState`, `TngResult`
- Import from: `tesserang`

## When to use

Use empty state and result when you need this: standard layouts for no data, success, error and not found.

## When not to use

If this is not quite what you need, look at: [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md) (inline notices, anchored confirmations and a blocking cover with a spinner); [Descriptions](https://tesserang.dev/components/descriptions.md) (label and value pairs in columns with copy buttons and three layouts); [Highlight](https://tesserang.dev/components/highlight.md) (mark the part of a text that matches a search).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngEmptyState, TngResult } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-empty-state illustration="error" title="Could not load" />
```

```ts
import { Component } from '@angular/core';
import { TngEmptyState } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngEmptyState],
  template: `
    <tng-empty-state illustration="error" title="Could not load" />
  `,
})
export class Example {}
```

## More examples

### empty-state.empty.basic

```html
<tng-empty-state title="No invoices yet"
  description="Invoices you create will appear here."
  illustration="no-data">
  <button tngActions tng-button>Create invoice</button>
</tng-empty-state>
```

### empty-state.empty.art

```html
<tng-empty-state illustration="no-data" title="No data" />
<tng-empty-state illustration="no-results" title="No results" />
<tng-empty-state illustration="inbox" title="Inbox zero" />
<tng-empty-state illustration="error" title="Could not load" />
<tng-empty-state illustration="offline" title="You are offline" />
```

### empty-state.empty.sizes

```html
<tng-empty-state size="sm" illustration="inbox" title="Small" />
<tng-empty-state illustration="inbox" title="Medium" />
<tng-empty-state title="Your picture">
  <span tngIllustration>&#128225;</span>
</tng-empty-state>
```

### empty-state.result.statuses

```html
<tng-result status="success" title="Payment received" subtitle="A receipt was sent to your email.">
  <button tngActions tng-button>View receipt</button>
</tng-result>
<tng-result status="error" title="Upload failed" subtitle="The file is larger than 10 MB." />
<tng-result status="warning" title="Almost there" subtitle="Two required fields are still empty." />
<tng-result status="info" title="Scheduled" />
```

### empty-state.result.pages

```html
<tng-result status="404">
  <button tngActions tng-button>Back to home</button>
</tng-result>
<tng-result status="403" subtitle="Ask a workspace admin for access." />
<tng-result status="500" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngEmptyState (`tng-empty-state`)

Import: `import { TngEmptyState } from 'tesserang';`

A placeholder for a region with nothing to show. Project your own picture in `<div tngIllustration>` or pick a built-in one with `illustration`; project buttons in `<div tngActions>`; any other content goes below the description. For a title or description with markup (a link, a bold word) project `<span tngTitle>` or `<span tngDescription>` instead of the text inputs. `size="xs"` is a one-line variant for a table cell or a small list.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | `''` | Heading of the empty state. |
| `description` | `string` | `''` | Explanation under the heading. |
| `illustration` | `TngEmptyIllustration` | `null` | One of the built-in illustrations. Leave empty to use only the projected `tngIllustration` content. |
| `size` | `TngEmptySize` | `'md'` | Overall size: `sm` for a card or table cell, `lg` for a whole page. |
| `headingLevel` | `TngHeadingLevel` | `null` | Makes the title a heading of this level (1 to 6). Default `null`: a plain text block, as before. |
| `icon` | `string` | `''` | Icon name (see `tng-icon`) shown instead of the built-in illustration. Default `''`. |

### TngResult (`tng-result`)

Import: `import { TngResult } from 'tesserang';`

The outcome of an operation or a status page: an animated status icon (or the code of an HTTP error), a title and a subtitle. Project buttons in `<div tngActions>`; any other content goes below the subtitle.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `status` | `TngResultStatus` | `'info'` | The outcome shown: an icon for success, error, warning and info; the big code for 404, 403 and 500. |
| `title` | `string` | `''` | Heading. When empty a default English text for the status is shown. |
| `subtitle` | `string` | `''` | Text under the heading. When empty a default English text for the status is shown. |
| `size` | `TngEmptySize` | `'md'` | Overall size: `sm` for a card, `lg` for a whole page. |
| `headingLevel` | `TngHeadingLevel` | `null` | Makes the title a heading of this level (1 to 6). Default `null`: a plain text block, as before. |
| `icon` | `string` | `''` | Icon name (see `tng-icon`) shown instead of the status icon or code; the status still sets the colour. Default `''`. |

## Related

- [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md): Inline notices, anchored confirmations and a blocking cover with a spinner.
- [Descriptions](https://tesserang.dev/components/descriptions.md): Label and value pairs in columns with copy buttons and three layouts.
- [Highlight](https://tesserang.dev/components/highlight.md): Mark the part of a text that matches a search.

---

Source of truth: https://tesserang.dev/empty-state (this file is generated by `tools/gen-llm.mjs`).
