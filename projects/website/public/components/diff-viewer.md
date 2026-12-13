# Diff viewer

> Compare two texts side by side or inline.

- Docs page: https://tesserang.dev/diff-viewer
- Category: Display
- Selectors: `tng-diff-viewer`
- Classes: `TngDiffViewer`
- Import from: `tesserang`

## Overview

Compare two texts side by side or inline, with line numbers, word level highlights inside changed lines and long unchanged regions folded away. The diff engine is exported too, so you can compute a diff without drawing it.

## When to use

Use diff viewer when you need this: compare two texts side by side or inline.

## When not to use

If this is not quite what you need, look at: [Copy button](https://tesserang.dev/components/copy-button.md) (copy text to the clipboard with feedback); [Fieldset and inplace](https://tesserang.dev/components/fieldset-inplace.md) (collapsible grouped sections and click-to-edit content); [Highlight](https://tesserang.dev/components/highlight.md) (mark the part of a text that matches a search); [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md) (inline notices, anchored confirmations and a blocking cover with a spinner).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngDiffViewer } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-diff-viewer [original]="before" [modified]="after" mode="inline" [contextLines]="1" />
```

```ts
import { Component } from '@angular/core';
import { TngDiffViewer } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngDiffViewer],
  template: `
    <tng-diff-viewer [original]="before" [modified]="after" mode="inline" [contextLines]="1" />
  `,
})
export class Example {
  protected readonly before = []; // your data
  protected readonly after = []; // your data
}
```

## More examples

### Side by side

```html
<tng-diff-viewer
  [original]="before"
  [modified]="after"
  originalLabel="greeting.ts (before)"
  modifiedLabel="greeting.ts (after)" />
```

```ts
import { Component } from '@angular/core';
import { TngDiffViewer } from 'tesserang';

@Component({
  imports: [TngDiffViewer],
  template: '<tng-diff-viewer [original]="before" [modified]="after" />',
})
export class Review {
  before = 'line one\nline two';
  after = 'line one\nline 2';
}
```

### Compare what you type

```html
<textarea [ngModel]="a()" (ngModelChange)="a.set($event)"></textarea>
<textarea [ngModel]="b()" (ngModelChange)="b.set($event)"></textarea>

<tng-diff-viewer [original]="a()" [modified]="b()" [mode]="mode()" [collapseUnchanged]="false" />
```

```ts
a = signal('Delivery in 3 to 5 days.');
b = signal('Delivery in 2 to 4 days.');
mode = signal<'side-by-side' | 'inline'>('side-by-side');
```

### The engine on its own

```html
import { tngDiffLines, tngDiffWords, tngDiffStats } from 'tesserang';

const ops = tngDiffLines(oldText, newText);
// [{ type: 'equal' | 'add' | 'remove', text, aIndex, bIndex }, ...]
const { added, removed, unchanged } = tngDiffStats(ops);

const parts = tngDiffWords('the quick brown fox', 'the quick red fox');
// [{ type: 'equal', text: 'the quick ' }, { type: 'remove', text: 'brown' },
//  { type: 'add', text: 'red' }, { type: 'equal', text: ' fox' }]
```

```ts
import { tngDiffLines, tngDiffWords, tngDiffStats } from 'tesserang';

const ops = tngDiffLines(oldText, newText);
// [{ type: 'equal' | 'add' | 'remove', text, aIndex, bIndex }, ...]
const { added, removed, unchanged } = tngDiffStats(ops);

const parts = tngDiffWords('the quick brown fox', 'the quick red fox');
// [{ type: 'equal', text: 'the quick ' }, { type: 'remove', text: 'brown' },
//  { type: 'add', text: 'red' }, { type: 'equal', text: ' fox' }]
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngDiffViewer (`tng-diff-viewer`)

Import: `import { TngDiffViewer } from 'tesserang';`

Compares two texts and shows the result side by side or inline, with line numbers, word level highlights inside changed lines, collapsed unchanged regions and a summary. Added and removed lines carry a + or - marker, so the meaning never depends on colour alone. The diff engine is exported as `tngDiffLines` and `tngDiffWords`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `original` | `string \| readonly string[]` | `''` | The original text, as a string or an array of lines. |
| `modified` | `string \| readonly string[]` | `''` | The modified text, as a string or an array of lines. |
| `mode` | `TngDiffMode` | `'side-by-side'` | Layout: `side-by-side` (two columns) or `inline` (one column). |
| `responsive` | `boolean` | `true` | Switches a side-by-side viewer to inline when the screen is narrow (600px or less). |
| `wordDiff` | `boolean` | `true` | Highlights the changed words inside changed lines. |
| `lineNumbers` | `boolean` | `true` | Shows the line numbers. |
| `collapseUnchanged` | `boolean` | `true` | Collapses long unchanged regions behind a "Show N lines" button. |
| `contextLines` | `number` | `3` | Unchanged lines kept visible around each change when collapsing. |
| `maxLines` | `number` | `20000` | Most lines per side that are compared; longer inputs show a message instead. |
| `pageSize` | `number` | `1500` | Most rows drawn at once; a button reveals the rest in steps of this size. |
| `ariaLabel` | `string` | `'Differences'` | Accessible name of the diff region. |
| `originalLabel` | `string` | `'Original'` | Heading of the original column. |
| `modifiedLabel` | `string` | `'Modified'` | Heading of the modified column. |
| `addedLabel` | `string` | `'added'` | Spoken name of the marker on an added line. |
| `removedLabel` | `string` | `'removed'` | Spoken name of the marker on a removed line. |
| `addedText` | `string` | `'added'` | Word in the summary after the number of added lines. |
| `removedText` | `string` | `'removed'` | Word in the summary after the number of removed lines. |
| `unchangedText` | `string` | `'unchanged'` | Word in the summary after the number of unchanged lines. |
| `identicalText` | `string` | `'No differences.'` | Message shown when the two texts are identical. |
| `showLinesText` | `string` | `'Show {n} lines'` | Label of the collapse button; `{n}` is replaced by the number of hidden lines. |
| `showMoreText` | `string` | `'Show {n} more rows'` | Label of the button that draws more rows; `{n}` is replaced by the number of rows left. |
| `tooLargeText` | `string` | `'The texts are longer than {max} lines, so they are not compared.'` | Message when a side has more than `maxLines` lines; `{max}` is replaced by the limit. |
| `approximateText` | `string` | `'The texts differ a lot, so the changed region is shown as a whole replacement.'` | Message when the texts differ so much that the line matching is approximate. |

## Accessibility and keyboard

- Changes never rely on colour: added lines carry a `+` marker and removed lines a `-`; changed words are also underlined (added) or struck through (removed).
- Each marker has an accessible name (`added` / `removed`, both inputs) and the summary is a live `status` region.
- The scrollable area is focusable, so a keyboard user can scroll long lines with the arrow keys; the collapse buttons are ordinary buttons.

## Related

- [Copy button](https://tesserang.dev/components/copy-button.md): Copy text to the clipboard with feedback.
- [Fieldset and inplace](https://tesserang.dev/components/fieldset-inplace.md): Collapsible grouped sections and click-to-edit content.
- [Highlight](https://tesserang.dev/components/highlight.md): Mark the part of a text that matches a search.
- [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md): Inline notices, anchored confirmations and a blocking cover with a spinner.

---

Source of truth: https://tesserang.dev/diff-viewer (this file is generated by `tools/gen-llm.mjs`).
