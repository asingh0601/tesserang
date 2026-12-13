# Form builder

> Render a whole form from a JSON schema, with validation.

- Docs page: https://tesserang.dev/form-builder
- Category: Form
- Selectors: `tng-form-builder`
- Classes: `TngFormBuilder`
- Import from: `tesserang/forms`

## Overview

Render a whole form from a JSON schema. The component builds a real Angular reactive `FormGroup` from it (read it as `form()`), shows validation messages after a field is touched or the form is submitted, and hides fields whose `showIf` condition fails.

## When to use

Use form builder when you need this: render a whole form from a JSON schema, with validation.

## When not to use

If this is not quite what you need, look at: [Form wizard with autosave](https://tesserang.dev/components/form-wizard.md) (a multi step form with per step validation, draft autosave and a saved status indicator); [Choice controls](https://tesserang.dev/components/choice.md) (binary and grouped choices that work with forms); [Cron builder](https://tesserang.dev/components/cron-builder.md) (build a cron expression with fields and presets, with a plain language description and next run times); [Forms integration](https://tesserang.dev/components/forms.md) (ngModel, reactive forms and Signal Forms with the same controls).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngFormBuilder } from 'tesserang/forms';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-form-builder #signup [schema]="schema" [(value)]="value" (submitted)="save($event)" submitLabel="Create account" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngFormBuilder } from 'tesserang/forms';

@Component({
  selector: 'app-example',
  imports: [TngFormBuilder],
  template: `
    <tng-form-builder #signup [schema]="schema" [(value)]="value" (submitted)="save($event)" submitLabel="Create account" />
  `,
})
export class Example {
  protected readonly value = signal<any>(null); // set the initial value
  protected readonly schema = []; // your data
  protected save(): void {
    // your code
  }
}
```

## More examples

### A form from JSON, with sections and a live value

```html
<tng-form-builder #signup [schema]="schema" [(value)]="value" (submitted)="save($event)" submitLabel="Create account" />
<p>Valid: {{ signup.valid() }}</p>
<pre>{{ value() | json }}</pre>
```

```ts
schema: TngFormSchema = {
  fields: [
    {
      title: 'Account',
      fields: [
        { name: 'username', type: 'text', label: 'Username', required: true, minLength: 3, pattern: '[a-z0-9_]+', columns: 2 },
        { name: 'email', type: 'email', label: 'E-mail', required: true, columns: 2 },
        { name: 'password', type: 'password', label: 'Password', required: true, minLength: 8 },
      ],
    },
    { name: 'terms', type: 'checkbox', label: 'I accept the terms of use', required: true },
  ],
};
value = signal<Record<string, unknown>>({});
save(v: Record<string, unknown>) { /* only called for a valid form */ }
```

### Conditional fields with showIf

```html
<tng-form-builder [schema]="schema" [(value)]="value" [showReset]="false" submitLabel="Send" />
```

```ts
schema: TngFormSchema = {
  fields: [
    { name: 'type', type: 'radio', label: 'Who is ordering?', options: [{ label: 'A person', value: 'person' }, { label: 'A company', value: 'company' }], default: 'person' },
    // a rule on another field's value
    { name: 'company', type: 'text', label: 'Company name', required: true, showIf: { field: 'type', operator: 'equals', value: 'company' } },
    // an array of rules: all must hold
    { name: 'vat', type: 'text', label: 'VAT number', showIf: [{ field: 'type', operator: 'equals', value: 'company' }, { field: 'seats', operator: 'gte', value: 10 }] },
    { name: 'seats', type: 'slider', label: 'Seats', min: 1, max: 50, default: 5, showIf: { field: 'type', operator: 'equals', value: 'company' } },
    { name: 'gift', type: 'switch', label: 'This is a gift' },
    { name: 'giftNote', type: 'textarea', label: 'Gift note', showIf: { field: 'gift', operator: 'equals', value: true } },
  ],
};
```

### Validation messages you can translate

```html
<tng-form-builder [schema]="schema" [messages]="spanish" submitLabel="Enviar" resetLabel="Borrar"
  invalidMessage="Corrige los campos marcados." requiredLabel="obligatorio" />
```

```ts
spanish = {
  required: '{label} es obligatorio',
  minlength: 'Escribe al menos {requiredLength} caracteres',
  min: 'El valor minimo es {min}',
  max: 'El valor maximo es {max}',
};
// a field can override one message: { name: 'codigo', pattern: '[A-Z]{3}-[0-9]{3}', messages: { pattern: 'Usa el formato ABC-123' } }
```

### Every field type

```html
<tng-form-builder [schema]="schema" [(value)]="value" [showActions]="false" />
```

```ts
// type: text | textarea | number | email | password | tel | url | select | multiselect | radio
//       | checkbox | switch | date | time | slider | rating | tags | file
schema: TngFormSchema = { fields: [{ name: 'rating', type: 'rating', label: 'Rating', default: 3 } /* ... */] };
```

### Read-only and disabled

```html
<tng-form-builder [schema]="schema" [readonly]="readonly()" [disabled]="off()" />
```

```ts
readonly = signal(true);
off = signal(false);
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngFormBuilder (`tng-form-builder`)

Import: `import { TngFormBuilder } from 'tesserang/forms';`

Renders a whole form from a JSON schema: `<tng-form-builder [schema]="schema" (submitted)="save($event)" />`. It builds a real reactive `FormGroup` (read it as `form()`), keeps the visible fields' values in `[(value)]`, hides fields whose `showIf` condition fails, and shows validation messages after a field is touched or the form is submitted.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `schema` | `TngFormSchema` | `{ fields: [] }` | The form description: `{ fields: [...] }`, where an entry is a field or a titled section of fields. |
| `messages` | `Partial<TngFormMessages>` |  | Texts for validation errors; keys not given use the English defaults. |
| `disabled` | `boolean` | `false` | Disables every field and the buttons. |
| `readonly` | `boolean` | `false` | Shows the values without letting the user change them. |
| `submitLabel` | `string` | `'Submit'` | Text of the submit button. |
| `resetLabel` | `string` | `'Reset'` | Text of the reset button. |
| `showSubmit` | `boolean` | `true` | Shows the submit button. |
| `showReset` | `boolean` | `true` | Shows the reset button. |
| `showActions` | `boolean` | `true` | Shows the row of buttons at all; turn it off to drive the form with `submit()` and `reset()`. |
| `invalidMessage` | `string` | `'Please correct the highlighted fields.'` | Text announced when a submit is refused because fields are invalid. |
| `requiredLabel` | `string` | `'required'` | Hidden text read after the label of a required field. |
| `ariaLabel` | `string` |  | Accessible name of the form. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `Record<string, unknown>` | `{}` | The values of the visible fields, keyed by field name; bind with `[(value)]` to read or set them. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(submitted)` | `Record<string, unknown>` | Emits the values of the visible fields when the form is submitted and valid. |
| `(resetted)` | `void` | Emits after the form is reset to its default values. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `submit` | `(): void` | Submits the form: invalid fields show their messages and take focus, a valid form emits `submitted`. |
| `reset` | `(): void` | Puts every field back to its default value and clears the validation messages. |

## Accessibility and keyboard

- Every control has a label (a real `label` or a group with a legend-style heading), required fields say so to screen readers, and help text and error text are linked with `aria-describedby`.
- A refused submit shows an alert, marks the controls invalid and moves focus to the first invalid one.
- In read-only mode text, number and rating controls stay readable and focusable; the other controls are disabled.

## Related

- [Form wizard with autosave](https://tesserang.dev/components/form-wizard.md): A multi step form with per step validation, draft autosave and a saved status indicator.
- [Choice controls](https://tesserang.dev/components/choice.md): Binary and grouped choices that work with forms.
- [Cron builder](https://tesserang.dev/components/cron-builder.md): Build a cron expression with fields and presets, with a plain language description and next run times.
- [Forms integration](https://tesserang.dev/components/forms.md): ngModel, reactive forms and Signal Forms with the same controls.

---

Source of truth: https://tesserang.dev/form-builder (this file is generated by `tools/gen-llm.mjs`).
