# Cron builder

> Build a cron expression with fields and presets, with a plain language description and next run times.

- Docs page: https://tesserang.dev/cron-builder
- Category: Form
- Selectors: `tng-cron-builder`
- Classes: `TngCronBuilder`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

Edit a cron expression field by field or pick a preset. The builder explains it in plain English, flags mistakes without throwing, and lists the next run times in the time zone you choose. Bind the expression with `[(value)]`, `ngModel` or a form control.

## When to use

Use cron builder when you need this: build a cron expression with fields and presets, with a plain language description and next run times.

## When not to use

If this is not quite what you need, look at: [SMS composer](https://tesserang.dev/components/sms-builder.md) (write a text message with segment counting, encoding warnings and merge fields); [Form builder](https://tesserang.dev/components/form-builder.md) (render a whole form from a JSON schema, with validation); [Input adornments](https://tesserang.dev/components/input-decor.md) (floating labels, icons inside fields and joined input groups); [Regex tester](https://tesserang.dev/components/regex-tester.md) (try a regular expression on sample text with highlighted matches and groups).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCronBuilder } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-cron-builder [(value)]="schedule" timeZone="Europe/Berlin" [count]="5" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngCronBuilder } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngCronBuilder],
  template: `
    <tng-cron-builder [(value)]="schedule" timeZone="Europe/Berlin" [count]="5" />
  `,
})
export class Example {
  protected readonly schedule = signal<any>(null); // set the initial value
}
```

## More examples

### Five fields with presets and next runs

```html
<tng-cron-builder [(value)]="expr" [(timeZone)]="zone" [count]="5" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngCronBuilder } from 'tesserang';

@Component({
  imports: [TngCronBuilder],
  template: `<!-- the HTML tab -->`,
})
export class Schedule {
  expr = signal('*/15 9-17 * * MON-FRI');
  zone = signal('Europe/Berlin');
}
```

### Six fields with seconds, bound with ngModel

```html
<tng-cron-builder [(ngModel)]="withSeconds" [seconds]="true" timeZone="UTC" [count]="4" />
```

### Translated texts, no time zone list, no run list

```html
<tng-cron-builder
  [(value)]="spanish"
  [showTimeZone]="false"
  [showRuns]="false"
  [texts]="{ preset: 'Plantilla', summary: 'En palabras', minute: 'Minuto', hour: 'Hora' }"
  [descriptionTexts]="es"
/>
```

### The helpers on their own

```html
<input [value]="probe()" (input)="probe.set($any($event.target).value)" />
<p>{{ text }}</p>
```

```ts
import { tngCronDescribe, tngCronNext, tngCronParse } from 'tesserang';

const parsed = tngCronParse('0 0 1 */3 *');          // { ok: true, cron } or { ok: false, error, field }
tngCronDescribe('0 0 1 */3 *');                       // "At 00:00, on day 1 of the month, every 3 months"
tngCronNext('0 9 * * 1-5', 3, { timeZone: 'Asia/Tokyo' }); // Date[]
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCronBuilder (`tng-cron-builder`)

Import: `import { TngCronBuilder } from 'tesserang';`

Builds a cron expression by field or from a preset, explains it in words and lists the next run times in a time zone. The value is the expression string (5 fields, or 6 with `seconds`).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `seconds` | `boolean` | `false` | Uses 6 fields with a leading seconds field. |
| `timeZones` | `string[]` | `DEFAULT_ZONES` | Zone names offered in the time zone list. |
| `showTimeZone` | `boolean` | `true` | Shows the time zone list. |
| `count` | `number` | `5` | How many upcoming run times to list. |
| `showRuns` | `boolean` | `true` | Shows the list of upcoming run times. |
| `presets` | `{ label: string; value: string }[]` | `TNG_CRON_PRESETS` | Presets offered in the preset list (5-field expressions; a seconds field of 0 is added in 6-field mode). |
| `from` | `Date` |  | Moment the next runs are counted from; defaults to the current time. |
| `locale` | `string` |  | Locale used to format the run times. |
| `disabled` | `boolean` | `false` | Disables the control. |
| `texts` | `Partial<TngCronBuilderTexts>` | `{}` | Overrides texts of the builder (labels, hints, messages). |
| `descriptionTexts` | `Partial<TngCronTexts>` | `{}` | Overrides the wording of the plain-language description (for translation). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string` | `'0 9 * * 1-5'` | The cron expression. Two-way. |
| `[(timeZone)]` | `string` | `'UTC'` | IANA time zone the next run times are computed in. Two-way. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-cron-builder [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-cron-builder formControlName="field" />` or `<tng-cron-builder [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-cron-builder [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).

## Accessibility and keyboard

- Every field is a labelled text input with its range as a described-by hint; an invalid field gets `aria-invalid` and the message appears in a live region with `role="alert"`.
- The description updates in a polite live region. All inputs are reachable by Tab and the layout folds to two columns at phone width.

## Related

- [SMS composer](https://tesserang.dev/components/sms-builder.md): Write a text message with segment counting, encoding warnings and merge fields.
- [Form builder](https://tesserang.dev/components/form-builder.md): Render a whole form from a JSON schema, with validation.
- [Input adornments](https://tesserang.dev/components/input-decor.md): Floating labels, icons inside fields and joined input groups.
- [Regex tester](https://tesserang.dev/components/regex-tester.md): Try a regular expression on sample text with highlighted matches and groups.

---

Source of truth: https://tesserang.dev/cron-builder (this file is generated by `tools/gen-llm.mjs`).
