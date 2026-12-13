# Recurrence editor

> Edit a repeating event rule (RRULE) with a readable summary and upcoming dates.

- Docs page: https://tesserang.dev/recurrence-editor
- Category: Form
- Selectors: `tng-recurrence-editor`
- Classes: `TngRecurrenceEditor`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

Edit a repeating rule the way calendar apps do: every N days, weeks, months or years, on chosen weekdays, a day of the month or "the second Monday", ending never, after N times or on a date. The value is a standard RFC 5545 `RRULE` string, so it works with iCalendar files and most calendar APIs.

## When to use

Use recurrence editor when you need this: edit a repeating event rule (RRULE) with a readable summary and upcoming dates.

## When not to use

If this is not quite what you need, look at: [Address book](https://tesserang.dev/components/address-book.md) (pick, add, edit and delete saved addresses, with a default address); [Code editor](https://tesserang.dev/components/code-editor.md) (a light code editor with line numbers and syntax highlighting, no external dependency); [Comment editor and reactions](https://tesserang.dev/components/comment-editor.md) (a comment box with mentions, attachments, and emoji reactions for a message); [Date picker](https://tesserang.dev/components/datepicker.md) (single dates and ranges with limits, locales and inline mode).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngRecurrenceEditor } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-recurrence-editor [(value)]="rule" start="2026-03-02" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngRecurrenceEditor } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngRecurrenceEditor],
  template: `
    <tng-recurrence-editor [(value)]="rule" start="2026-03-02" />
  `,
})
export class Example {
  protected readonly rule = signal<any>(null); // set the initial value
}
```

## More examples

### Weekly meeting

```html
<tng-recurrence-editor [(value)]="rule" start="2026-03-02" [count]="6" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngRecurrenceEditor } from 'tesserang';

@Component({
  imports: [TngRecurrenceEditor],
  template: `<!-- the HTML tab -->`,
})
export class Meeting {
  rule = signal('FREQ=WEEKLY;BYDAY=MO,WE'); // an RFC 5545 RRULE, without the RRULE: prefix
}
```

### Monthly on the last Friday, ending on a date, with ngModel

```html
<tng-recurrence-editor [(ngModel)]="monthly" start="2026-03-27" locale="en-GB" />
```

### A rule the editor cannot represent

```html
<tng-recurrence-editor [(value)]="unsupported" start="2026-03-02" [showPreview]="false" />
```

### Translated texts

```html
<tng-recurrence-editor
  [(value)]="spanish"
  locale="es"
  [texts]="{ repeatEvery: 'Repetir cada', weekly: 'semana(s)', ends: 'Termina', never: 'Nunca' }"
  [summaryTexts]="{ everyWeek: 'Cada semana', onDays: 'los {list}', and: 'y' }"
/>
```

### The pure helpers

```html
<input [value]="probe()" (input)="probe.set($any($event.target).value)" />
<p>{{ text }}</p>
```

```ts
import { tngRruleDescribe, tngRruleNext, tngRruleParse, tngRruleWrite } from 'tesserang';

const parsed = tngRruleParse('FREQ=MONTHLY;BYDAY=2TU;COUNT=4'); // { ok: true, rule } or { ok: false, error }
if (parsed.ok) {
  tngRruleDescribe(parsed.rule);               // "Every month, on the second Tuesday, 4 times"
  tngRruleWrite(parsed.rule);                  // "FREQ=MONTHLY;BYDAY=2TU;COUNT=4"
  tngRruleNext(parsed.rule, '2026-03-01', 4);  // ['2026-03-10', '2026-04-14', ...]
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngRecurrenceEditor (`tng-recurrence-editor`)

Import: `import { TngRecurrenceEditor } from 'tesserang';`

Edits a repeating rule (daily, weekly, monthly, yearly with interval, weekdays, day of month or n-th weekday and an end) and keeps it as an RFC 5545 RRULE string. It shows a readable summary and the next dates from a start date. A rule it cannot represent is reported, not guessed.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `start` | `string` |  | First date the rule applies from, as `YYYY-MM-DD`. Defaults to today. |
| `count` | `number` | `5` | How many upcoming dates to preview. |
| `showPreview` | `boolean` | `true` | Shows the list of upcoming dates. |
| `locale` | `string` |  | Locale used to format dates and month names. |
| `disabled` | `boolean` | `false` | Disables the control. |
| `texts` | `Partial<TngRecurrenceEditorTexts>` | `{}` | Overrides texts of the editor (labels and messages). |
| `summaryTexts` | `Partial<TngRruleTexts>` | `{}` | Overrides the wording of the summary sentence (for translation). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string` | `'FREQ=WEEKLY'` | The rule as an RRULE string, for example `FREQ=WEEKLY;BYDAY=MO,WE`. Two-way. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-recurrence-editor [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-recurrence-editor formControlName="field" />` or `<tng-recurrence-editor [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-recurrence-editor [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).

## Accessibility and keyboard

- Every control is a native input, select, radio or button with a label. The weekday buttons are a group of toggle buttons with `aria-pressed` and full day names as their accessible names.
- The month day or n-th weekday choice and the end choice are native radio groups: arrow keys move inside a group, Tab leaves it.
- The summary sentence is a polite live region, and the preview list uses `time` elements. At phone width the controls wrap and nothing overflows.

## Related

- [Address book](https://tesserang.dev/components/address-book.md): Pick, add, edit and delete saved addresses, with a default address.
- [Code editor](https://tesserang.dev/components/code-editor.md): A light code editor with line numbers and syntax highlighting, no external dependency.
- [Comment editor and reactions](https://tesserang.dev/components/comment-editor.md): A comment box with mentions, attachments, and emoji reactions for a message.
- [Date picker](https://tesserang.dev/components/datepicker.md): Single dates and ranges with limits, locales and inline mode.

---

Source of truth: https://tesserang.dev/recurrence-editor (this file is generated by `tools/gen-llm.mjs`).
