# Regex tester

> Try a regular expression on sample text with highlighted matches and groups.

- Docs page: https://tesserang.dev/regex-tester
- Category: Form
- Selectors: `tng-regex-tester`
- Classes: `TngRegexTester`
- Import from: `tesserang`

## Overview

Type a pattern and some sample text. Matches are highlighted in place, every capture group (numbered and named) is listed with its position, and a replacement preview shows what `$1` or `$` would produce. Matching runs in a Worker with a time limit, so a pattern that backtracks without end is stopped instead of freezing the page.

## When to use

Use regex tester when you need this: try a regular expression on sample text with highlighted matches and groups.

## When not to use

If this is not quite what you need, look at: [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews); [Contrast checker](https://tesserang.dev/components/contrast-checker.md) (check the WCAG contrast of a text and background colour pair and suggest fixes); [Cron builder](https://tesserang.dev/components/cron-builder.md) (build a cron expression with fields and presets, with a plain language description and next run times); [Terminal, editor, helpers](https://tesserang.dev/components/extras.md) (terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngRegexTester } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-regex-tester
  [(pattern)]="pattern"
  [(flags)]="flags"
  [(text)]="text"
  [(replacement)]="replacement"
  (ran)="report.set($event)"
/>
```

```ts
import { Component, signal } from '@angular/core';
import { TngRegexTester } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngRegexTester],
  template: `
    <tng-regex-tester
    [(pattern)]="pattern"
    [(flags)]="flags"
    [(text)]="text"
    [(replacement)]="replacement"
    (ran)="report.set($event)"
    />
  `,
})
export class Example {
  protected readonly pattern = signal<any>(null); // set the initial value
  protected readonly flags = signal<any>(null); // set the initial value
  protected readonly text = signal<any>(null); // set the initial value
  protected readonly replacement = signal<any>(null); // set the initial value
}
```

## More examples

### A catastrophic pattern is stopped

```html
<tng-regex-tester pattern="(a+)+$" flags="" [text]="evilText" [timeoutMs]="700" [showReplace]="false" />
```

### Without the replacement field, fewer listed matches

```html
<tng-regex-tester pattern="\\b\\w{5,}\\b" flags="g" [text]="prose" [showReplace]="false" [maxListed]="4" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngRegexTester (`tng-regex-tester`)

Import: `import { TngRegexTester } from 'tesserang';`

Try a regular expression on sample text with highlighted matches and groups.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `showReplace` | `boolean` | `true` | Shows the replacement field and the replaced text. |
| `timeoutMs` | `number` | `1000` | Time budget in milliseconds for one run; the Worker is terminated when it is spent. |
| `maxMatches` | `number` | `1000` | Most matches collected per run. |
| `maxLength` | `number` | `100000` | Most characters accepted in the sample text. |
| `maxListed` | `number` | `100` | Most matches listed under the sample text. |
| `rows` | `number` | `6` | Visible lines of the sample text box. |
| `debounce` | `number` | `150` | Wait in milliseconds after typing before a run starts. |
| `texts` | `Partial<TngRegexTesterTexts>` | `{}` | Overrides texts of the tester. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(pattern)]` | `string` | `''` | The pattern, without the slashes. Two-way. |
| `[(flags)]` | `string` | `'g'` | The flags, for example `gi`. Two-way. |
| `[(text)]` | `string` | `''` | The sample text the pattern runs on. Two-way. |
| `[(replacement)]` | `string` | `''` | The replacement string (supports `$1`, `$<name>`, `$&`). Two-way. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(ran)` | `TngRegexReport` | Emits after every run with the status and the number of matches. |

## Accessibility and keyboard

- The pattern, sample text and replacement are labelled inputs; an invalid pattern sets `aria-invalid` and its message is a live alert. The match count is announced politely.
- Flags are toggle buttons with `aria-pressed` and a text description. The highlight layer is hidden from assistive technology; the textarea itself is what they read.
- Highlights use two colours and a number badge in the list, so they never rely on colour alone. Dark mode follows the theme.

## Related

- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Contrast checker](https://tesserang.dev/components/contrast-checker.md): Check the WCAG contrast of a text and background colour pair and suggest fixes.
- [Cron builder](https://tesserang.dev/components/cron-builder.md): Build a cron expression with fields and presets, with a plain language description and next run times.
- [Terminal, editor, helpers](https://tesserang.dev/components/extras.md): Terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more.

---

Source of truth: https://tesserang.dev/regex-tester (this file is generated by `tools/gen-llm.mjs`).
