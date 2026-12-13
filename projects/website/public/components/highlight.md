# Highlight

> Mark the part of a text that matches a search.

- Docs page: https://tesserang.dev/highlight
- Category: Display
- Selectors: `tng-highlight-text`, `{{ value | tngHighlight }}`
- Classes: `TngHighlightText`, `TngHighlight`
- Import from: `tesserang`

## Overview

Mark the part of a text that matches a search. `tngHighlight` is a pipe that splits a string into `{ text, match }` parts, and `tng-highlight-text` renders them with ``. Nothing is built from HTML strings, so text from users or an API needs no sanitising.

## When to use

Use highlight when you need this: mark the part of a text that matches a search.

## When not to use

If this is not quite what you need, look at: [Copy button](https://tesserang.dev/components/copy-button.md) (copy text to the clipboard with feedback); [Diff viewer](https://tesserang.dev/components/diff-viewer.md) (compare two texts side by side or inline); [Empty state and result](https://tesserang.dev/components/empty-state.md) (standard layouts for no data, success, error and not found).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngHighlightText, TngHighlight } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-highlight-text [text]="c.name" [query]="query()" />
```

```ts
import { Component } from '@angular/core';
import { TngHighlightText } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngHighlightText],
  template: `
    <tng-highlight-text [text]="c.name" [query]="query()" />
  `,
})
export class Example {}
```

## More examples

### tng-highlight-text in a filtered list

```html
<input tngInputText placeholder="Search cities" [ngModel]="query()" (ngModelChange)="query.set($event)" />
<ul aria-live="polite">
  @for (c of filtered(); track c.name) {
    <li>
      <tng-highlight-text [text]="c.name" [query]="query()" />
      <small><tng-highlight-text [text]="c.country" [query]="query()" /></small>
    </li>
  } @empty {
    <li>No city matches "{{ query() }}".</li>
  }
</ul>
```

```ts
query = signal('');
filtered = computed(() => {
  const q = this.query();
  if (!q.trim()) return CITIES;
  // the same function the pipe uses
  return CITIES.filter((c) => tngHighlightParts(c.name + ' ' + c.country, q).some((p) => p.match));
});
```

### Pipe with @for, several terms and options

```html
<p>
  @for (p of text | tngHighlight: terms() : { caseSensitive: false, diacriticSensitive: false }; track $index) {
    @if (p.match) {
      <mark>{{ p.text }}</mark>
    } @else {
      <ng-container>{{ p.text }}</ng-container>
    }
  }
</p>
```

```ts
// imports: [TngHighlight]
text = 'Red Hat (2 seats), a réd wine and the .NET SDK.';
terms = signal('red 2 .net');            // or an array: ['red', '2', '.net']
// the parts: [{ text: 'Red', match: true }, { text: ' Hat (', match: false }, ...]
```

### Markup in the text stays text

```html
<tng-highlight-text text="Use <b>bold</b> & <script>alert(1)</script> carefully" query="bold script" />
```

```ts
// The text is rendered as text nodes and <mark> elements only; no innerHTML is used.
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngHighlightText (`tng-highlight-text`)

Import: `import { TngHighlightText } from 'tesserang';`

Shows `text` with the parts that match `query` wrapped in `<mark>`. Built from DOM nodes, never from HTML. Style the marks with `--tng-mark-bg` and `--tng-mark-fg`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | `''` | The text to show. |
| `query` | `string \| readonly string[]` | `''` | What to highlight: one string (split on spaces into terms) or an array of terms. |
| `caseSensitive` | `boolean` | `false` | Match upper and lower case separately. |
| `diacriticSensitive` | `boolean` | `false` | Treat letters with accents as different from the plain letter. |

### TngHighlight (`tngHighlight`)

Import: `import { TngHighlight } from 'tesserang';`

`{{ text | tngHighlight: query }}` returns an array of `{ text, match }` parts; render them with `@for` and a `<mark>` for the matches. No HTML is produced, so nothing needs sanitising. The query may be one string (split on spaces) or an array of terms.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | `''` | The text to show. |
| `query` | `string \| readonly string[]` | `''` | What to highlight: one string (split on spaces into terms) or an array of terms. |
| `caseSensitive` | `boolean` | `false` | Match upper and lower case separately. |
| `diacriticSensitive` | `boolean` | `false` | Treat letters with accents as different from the plain letter. |

## Accessibility and keyboard

- `mark` is the semantic element for highlighted text; screen readers mostly read the text as it is, so the highlight is a visual aid only. Do not rely on it for meaning.
- When the highlight comes from filtering, announce the result count (`aria-live="polite"` on the list or a status line, as above).
- Marks keep the surrounding text colour, so contrast follows your theme; a window of the matching text is never clipped or reordered.

## Related

- [Copy button](https://tesserang.dev/components/copy-button.md): Copy text to the clipboard with feedback.
- [Diff viewer](https://tesserang.dev/components/diff-viewer.md): Compare two texts side by side or inline.
- [Empty state and result](https://tesserang.dev/components/empty-state.md): Standard layouts for no data, success, error and not found.

---

Source of truth: https://tesserang.dev/highlight (this file is generated by `tools/gen-llm.mjs`).
