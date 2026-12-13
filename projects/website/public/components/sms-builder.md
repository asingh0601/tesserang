# SMS composer

> Write a text message with segment counting, encoding warnings and merge fields.

- Docs page: https://tesserang.dev/sms-builder
- Category: Form
- Selectors: `tng-sms-builder`
- Classes: `TngSmsBuilder`
- Import from: `tesserang/messaging`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

Write a text message and see what it will cost in segments before anything is sent. The composer detects GSM-7 and Unicode, counts segments, highlights merge fields, warns about common compliance and spam problems and shows a phone-style preview. It is UI only: it never sends a message and makes no network calls. The form value is the template text.

## When to use

Use sMS composer when you need this: write a text message with segment counting, encoding warnings and merge fields.

## When not to use

If this is not quite what you need, look at: [Cron builder](https://tesserang.dev/components/cron-builder.md) (build a cron expression with fields and presets, with a plain language description and next run times); [Markdown editor](https://tesserang.dev/components/markdown-editor.md) (write markdown with a toolbar and a live safe preview); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews); [Comment editor and reactions](https://tesserang.dev/components/comment-editor.md) (a comment box with mentions, attachments, and emoji reactions for a message).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSmsBuilder } from 'tesserang/messaging';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-sms-builder
  label="Message"
  placeholder="Type your message"
  [(ngModel)]="text"
  (analysisChange)="info.set($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngSmsBuilder } from 'tesserang/messaging';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngSmsBuilder],
  template: `
    <tng-sms-builder
    label="Message"
    placeholder="Type your message"
    [(ngModel)]="text"
    (analysisChange)="info.set($event)" />
  `,
})
export class Example {
  protected readonly text = signal<any>(null); // set the initial value
}
```

## More examples

### Merge fields with minimum and maximum segments

```html
<tng-sms-builder label="Reminder" [mergeFields]="fields" [(ngModel)]="text" />
```

```ts
fields: TngSmsMergeField[] = [
  { label: 'First name', token: '{{first_name}}', sample: 'Priya', maxLength: 24 },
  { label: 'Code', token: '{{code}}', sample: '482913', maxLength: 6 },
];
```

### Opt-out text, sender prefix, links and spam hints

```html
<tng-sms-builder
  label="Promotion"
  optOutText="Reply STOP to opt out"
  senderPrefix="Northwind: "
  [shortLinkLength]="23"
  [capsRatio]="0.6"
  [punctuationRunLimit]="3"
  [spamWords]="spam"
  [(options)]="options"
  [(ngModel)]="text" />
```

```ts
spam = ['free', 'winner', 'urgent'];
options = signal<Partial<TngSmsOptions>>({});
```

### Unicode and the fix-it buttons

```html
<tng-sms-builder label="Message" [(ngModel)]="text" />
```

```ts
text = signal('"See you at 7" - it is going to be great (with curly quotes and an emoji)');
```

### Cost estimate

```html
<tng-sms-builder
  label="Broadcast"
  [mergeFields]="fields"
  [pricePerSegment]="0.0079"
  currency="USD"
  [recipients]="2500"
  [maxSegments]="3"
  [(ngModel)]="text" />
```

```ts
// Estimate = segments x recipients x price, shown as a range when merged values change the segment count.
recipients = 2500;
```

### tngSmsAnalyze

```html
import { tngSmsAnalyze } from 'tesserang/messaging';

tngSmsAnalyze('Hello');
// { encoding: 'GSM-7', units: 5, segments: 1, perSegment: 160, remaining: 155, nonGsmChars: [], length: 5 }

tngSmsAnalyze('Hi (emoji)');
// encoding 'UCS-2': an emoji is 2 units (a surrogate pair) but 1 character

// Count each {{token}} as 12 characters:
tngSmsAnalyze('Hi {{first_name}}', { mergeSampleLength: 12 });
```

```ts
import { tngSmsAnalyze } from 'tesserang/messaging';

tngSmsAnalyze('Hello');
// { encoding: 'GSM-7', units: 5, segments: 1, perSegment: 160, remaining: 155, nonGsmChars: [], length: 5 }

tngSmsAnalyze('Hi (emoji)');
// encoding 'UCS-2': an emoji is 2 units (a surrogate pair) but 1 character

// Count each {{token}} as 12 characters:
tngSmsAnalyze('Hi {{first_name}}', { mergeSampleLength: 12 });
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSmsBuilder (`tng-sms-builder`)

Import: `import { TngSmsBuilder } from 'tesserang/messaging';`

A text message composer with GSM-7 / UCS-2 detection, segment counting, merge fields, compliance hints and a bubble preview. It never sends anything and makes no network calls. The form value is the template text.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | Label shown above the text area. |
| `placeholder` | `string` | `''` | Placeholder text of the empty text area. |
| `ariaLabel` | `string` | `''` | Accessible name used when there is no visible label. |
| `inputId` | `string` | `''` | The id set on the text area, so an external label can point at it. |
| `rows` | `number` | `3` | Visible rows of the text area before it grows. |
| `maxRows` | `number` | `12` | Most rows the text area grows to before it scrolls. |
| `disabled` | `boolean` | `false` | Disables the control. |
| `readonly` | `boolean` | `false` | Makes the text readable and selectable but not editable. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `maxSegments` | `number` | `10` | Most segments the message may use; more shows an error. |
| `maxLength` | `number` | `0` | Hard limit on the number of characters of the template text (0 for none); longer text is cut. |
| `mergeFields` | `TngSmsMergeField[]` | `[]` | Merge fields offered in the insert menu and highlighted in the text. |
| `optOutText` | `string` | `''` | Text appended to the message when the opt-out toggle is on, for example "Reply STOP to opt out". |
| `senderPrefix` | `string` | `''` | Text put in front of the message and counted with it, for example "Acme: ". |
| `shortLinkLength` | `number` | `0` | Counts every URL as this many characters, modelling a link shortener (0 counts the full URL). |
| `capsRatio` | `number` | `0` | Warns when more than this share (0 to 1) of the letters is upper case; 0 turns the check off. |
| `punctuationRunLimit` | `number` | `0` | Warns when ! or ? repeats this many times in a row; 0 turns the check off. |
| `spamWords` | `string[]` | `[]` | Words to warn about (matched whole, ignoring case). |
| `pricePerSegment` | `number` | `null` | Price of one segment; with it set the composer shows an estimated total. |
| `currency` | `string` | `'USD'` | ISO 4217 currency code used for the estimate. |
| `recipients` | `number` | `1` | Number of recipients the estimate is multiplied by. |
| `locale` | `string` | `undefined` | Locale of the estimate, defaulting to the browser's. |
| `showPreview` | `boolean` | `true` | Shows the phone-style preview. |
| `texts` | `Partial<TngSmsTexts>` | `{}` | Overrides any of the visible texts; keys are in `TngSmsTexts`. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(options)]` | `Partial<TngSmsOptions>` | `{}` | The switches the user can flip (opt-out, link shortening, segment bubbles, raw preview); supports two-way binding. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(analysisChange)` | `TngSmsAnalysis` | Emits the analysis of the final message (prefix, sample merge values and opt-out text) whenever it changes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` | Moves focus to the text area. |
| `insertText` | `(text: string): void` | Inserts text at the cursor (or replaces the selection) as if the user had typed it. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-sms-builder [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-sms-builder formControlName="field" />` or `<tng-sms-builder [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-sms-builder [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- The text area is a real `textarea` with a visible label; the highlight is a hidden mirror behind it.
- The insert menu is a button with `aria-haspopup="menu"`: Enter, Space or the Down arrow opens it, the arrows, Home and End move, Enter inserts at the caret, Escape closes and returns focus to the button.
- A polite live region announces changes of segment count and encoding, throttled so typing is not read out letter by letter.
- Over-limit and warning messages are tied to the text area with `aria-describedby`; the invalid state sets `aria-invalid`.
- Pasted text is normalised (line endings, control and zero-width characters) and the control says how many characters it removed.

## Related

- [Cron builder](https://tesserang.dev/components/cron-builder.md): Build a cron expression with fields and presets, with a plain language description and next run times.
- [Markdown editor](https://tesserang.dev/components/markdown-editor.md): Write markdown with a toolbar and a live safe preview.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Comment editor and reactions](https://tesserang.dev/components/comment-editor.md): A comment box with mentions, attachments, and emoji reactions for a message.

---

Source of truth: https://tesserang.dev/sms-builder (this file is generated by `tools/gen-llm.mjs`).
