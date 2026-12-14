# Form field

> Label, required mark, hint, errors and valid state around any control.

- Docs page: https://tesserang.dev/form-field
- Category: Form
- Selectors: `tng-form-field`, `[tngFieldPrefix]`, `[tngFieldSuffix]`, `[tngFieldHint]`
- Classes: `TngFormField`, `TngFieldPrefix`, `TngFieldSuffix`, `TngFieldHint`
- Import from: `tesserang`

## When to use

Use form field when you need this: label, required mark, hint, errors and valid state around any control.

## When not to use

If this is not quite what you need, look at: [Form builder](https://tesserang.dev/components/form-builder.md) (render a whole form from a JSON schema, with validation); [Form wizard with autosave](https://tesserang.dev/components/form-wizard.md) (a multi step form with per step validation, draft autosave and a saved status indicator); [Ifta label](https://tesserang.dev/components/ifta-label.md) (a label that sits inside the top of the field); [Input adornments](https://tesserang.dev/components/input-decor.md) (floating labels, icons inside fields and joined input groups).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngFormField, TngFieldPrefix, TngFieldSuffix, TngFieldHint } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-form-field label="Email" hint="We never share it" [control]="form.controls.email">
  <input tngInputText type="email" formControlName="email" autocomplete="email" />
</tng-form-field>
```

```ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngFormField, TngInputText } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngFormField, TngInputText],
  template: `
    <tng-form-field label="Email" hint="We never share it" [control]="form.controls.email">
    <input tngInputText type="email" formControlName="email" autocomplete="email" />
    </tng-form-field>
  `,
})
export class Example {}
```

## More examples

### form-field.labels.demo

```html
<tng-form-field label="Full name" hint="As on your passport">
  <input tngInputText [(ngModel)]="name" autocomplete="name" />
</tng-form-field>
<tng-form-field labelVariant="over" label="Email (over)">
  <input tngInputText [(ngModel)]="mail" type="email" />
</tng-form-field>
<tng-form-field labelVariant="in" label="City (in)">
  <input tngInputText [(ngModel)]="city" />
</tng-form-field>
<tng-form-field labelVariant="on" label="Company (on)">
  <input tngInputText [(ngModel)]="company" />
</tng-form-field>
```

### form-field.basics.demo

```html
<tng-form-field label="Username" [required]="true" hint="Letters and digits, no spaces">
  <input tngInputText [(ngModel)]="user" />
</tng-form-field>

<tng-form-field label="Price">
  <span tngFieldPrefix>$</span>
  <input tngInputText [(ngModel)]="price" inputmode="decimal" />
  <span tngFieldSuffix>per month</span>
</tng-form-field>

<tng-form-field label="Rich hint">
  <input tngInputText [(ngModel)]="rich" />
  <span tngFieldHint>Read the <a href="/privacy">privacy notice</a></span>
</tng-form-field>
```

### form-field.errors.demo

```html
<form [formGroup]="form" novalidate (ngSubmit)="submit()">
  <tng-form-field label="Email" showErrorOn="touched">
    <input tngInputText type="email" formControlName="email" autocomplete="email" />
  </tng-form-field>
  <tng-form-field label="Password">
    <input tngInputText type="password" formControlName="password" autocomplete="new-password" />
  </tng-form-field>
  <tng-form-field label="Age">
    <input tngInputText inputmode="numeric" formControlName="age" />
  </tng-form-field>
  <button tng-button type="submit">Create account</button>
</form>

// form = fb.nonNullable.group({
//   email: ['', [Validators.required, Validators.email]],
//   password: ['', [Validators.required, Validators.minLength(8)]],
//   age: ['', [Validators.required, Validators.min(18)]],
// });
```

### form-field.messages.demo

```html
<tng-form-field label="Username" [control]="userCtl" showErrorOn="always" [messages]="messages">
  <input tngInputText [formControl]="userCtl" />
</tng-form-field>

// messages = {
//   unique: 'That username is taken',
//   minlength: (e) => 'Use at least 4 characters',
// };
```

### form-field.messages.appWide

```html
import { provideTngValidationMessages } from 'tesserang';

export const appConfig: ApplicationConfig = {
  providers: [
    provideTngValidationMessages({
      required: 'forms.required', // a TngI18n key, falls back to the text itself
      minlength: 'Use at least {requiredLength} characters',
      unique: (error) => 'Already taken',
    }),
  ],
};
```

### form-field.valid.demo

```html
<tng-form-field label="Promo code" [showValid]="true" validMessage="Code accepted" hint="Try SAVE10" [control]="promo">
  <input tngInputText [formControl]="promo" autocomplete="off" />
</tng-form-field>

// promo = new FormControl('', [Validators.required, Validators.pattern(/^SAVE10$/i)]);
```

### form-field.server.demo

```html
<tng-form-field label="Email" [error]="serverFailed() ? ('form-field.server.message' | t) : ''">
  <input tngInputText type="email" [(ngModel)]="email" (ngModelChange)="serverFailed.set(false)" />
</tng-form-field>

// serverError.set('This email is already registered') after a 409 response
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngFormField (`tng-form-field`)

Import: `import { TngFormField } from 'tesserang';`

Lays out one form control with its label, a required mark, a hint, the error text and the valid / invalid state. Put the control inside (`tngInputText`, `tng-select`, `tng-input-number`, `tng-phone-input` ...). The wrapper gives the control an id and points the label at it, sets `aria-describedby` (hint and error), `aria-invalid` and `aria-required` on it, and shows the first error after the control was touched. The state comes from the control inside (`ngModel`, `formControlName`, `[formControl]`), from `[control]`, or for Signal Forms from `[fieldState]="form.email()"`. Error texts: `[error]` (a server message, shown at once), `[messages]` (per field), `provideTngValidationMessages` (app wide), then English defaults; all go through `TngI18n`. Several fields in one `<form novalidate>` reveal their errors together on submit (the wrapper listens to the surrounding form, or use `[submitted]`).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | The label text. Leave empty for a field whose control has its own accessible name. |
| `hint` | `string` | `''` | Help text under the control. Replaced by the error text while there is one. |
| `required` | `boolean` | `false` | Marks the field as required: shows the star and sets `aria-required`. Detected by itself for `Validators.required` and for a Signal Forms `required` rule. |
| `labelVariant` | `TngFormFieldLabelVariant` | `'top'` | Where the label sits: `top` (default), or a floating look: `over`, `in`, `on` (see `tng-float-label`). Prefix and suffix addons need `top`. |
| `control` | `AbstractControl` |  | The form control to read state and errors from, when it can not be found inside (a `tngInputText` with `ngModel` or `formControlName` is found by itself). |
| `fieldState` | `TngFieldState` |  | Signal Forms state of the field (`form.email()`): `invalid`, `touched`, `errors` and so on. |
| `error` | `string` | `''` | An error text that comes from outside the form (a server response). Shown at once, whatever the control state; empty hides it. |
| `messages` | `TngValidationMessages` | `{}` | Texts for this field only, by error code; they win over the app wide ones. See `TngValidationMessage`. |
| `showErrorOn` | `TngShowErrorOn` | `'touched'` | When the error text appears; see `TngShowErrorOn`. Default `touched`. |
| `submitted` | `boolean` | `false` | Tells the field its form was submitted, so errors show even on untouched controls. Not needed inside a `<form>` with `ngForm` or `[formGroup]`, which is followed by itself. |
| `showValid` | `boolean` | `false` | Shows the success look when the control is valid, touched or changed, and not empty. |
| `valid` | `boolean` |  | Forces the success look on (true) or off (false) whatever the control says; leave unset to follow `showValid`. |
| `validMessage` | `string` | `''` | Text shown in the success colour while the field is valid, in place of the hint (for example "Looks good"). |
| `controlId` | `string` |  | Id of the control inside, when it is not found automatically (a custom control) or when the page must be rendered on the server with the label already linked. |
| `requiredLabel` | `string` | `'required'` | Accessible text of the required star, read by screen readers. |

### TngFieldPrefix (`[tngFieldPrefix]`)

Import: `import { TngFieldPrefix } from 'tesserang';`

Marks an element as the leading addon of a `tng-form-field` (an icon or a short text), drawn joined to the control. Top label variant only.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | The label text. Leave empty for a field whose control has its own accessible name. |
| `hint` | `string` | `''` | Help text under the control. Replaced by the error text while there is one. |
| `required` | `boolean` | `false` | Marks the field as required: shows the star and sets `aria-required`. Detected by itself for `Validators.required` and for a Signal Forms `required` rule. |
| `labelVariant` | `TngFormFieldLabelVariant` | `'top'` | Where the label sits: `top` (default), or a floating look: `over`, `in`, `on` (see `tng-float-label`). Prefix and suffix addons need `top`. |
| `control` | `AbstractControl` |  | The form control to read state and errors from, when it can not be found inside (a `tngInputText` with `ngModel` or `formControlName` is found by itself). |
| `fieldState` | `TngFieldState` |  | Signal Forms state of the field (`form.email()`): `invalid`, `touched`, `errors` and so on. |
| `error` | `string` | `''` | An error text that comes from outside the form (a server response). Shown at once, whatever the control state; empty hides it. |
| `messages` | `TngValidationMessages` | `{}` | Texts for this field only, by error code; they win over the app wide ones. See `TngValidationMessage`. |
| `showErrorOn` | `TngShowErrorOn` | `'touched'` | When the error text appears; see `TngShowErrorOn`. Default `touched`. |
| `submitted` | `boolean` | `false` | Tells the field its form was submitted, so errors show even on untouched controls. Not needed inside a `<form>` with `ngForm` or `[formGroup]`, which is followed by itself. |
| `showValid` | `boolean` | `false` | Shows the success look when the control is valid, touched or changed, and not empty. |
| `valid` | `boolean` |  | Forces the success look on (true) or off (false) whatever the control says; leave unset to follow `showValid`. |
| `validMessage` | `string` | `''` | Text shown in the success colour while the field is valid, in place of the hint (for example "Looks good"). |
| `controlId` | `string` |  | Id of the control inside, when it is not found automatically (a custom control) or when the page must be rendered on the server with the label already linked. |
| `requiredLabel` | `string` | `'required'` | Accessible text of the required star, read by screen readers. |

### TngFieldSuffix (`[tngFieldSuffix]`)

Import: `import { TngFieldSuffix } from 'tesserang';`

Marks an element as the trailing addon of a `tng-form-field` (an icon, a unit), drawn joined to the control. Top label variant only.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | The label text. Leave empty for a field whose control has its own accessible name. |
| `hint` | `string` | `''` | Help text under the control. Replaced by the error text while there is one. |
| `required` | `boolean` | `false` | Marks the field as required: shows the star and sets `aria-required`. Detected by itself for `Validators.required` and for a Signal Forms `required` rule. |
| `labelVariant` | `TngFormFieldLabelVariant` | `'top'` | Where the label sits: `top` (default), or a floating look: `over`, `in`, `on` (see `tng-float-label`). Prefix and suffix addons need `top`. |
| `control` | `AbstractControl` |  | The form control to read state and errors from, when it can not be found inside (a `tngInputText` with `ngModel` or `formControlName` is found by itself). |
| `fieldState` | `TngFieldState` |  | Signal Forms state of the field (`form.email()`): `invalid`, `touched`, `errors` and so on. |
| `error` | `string` | `''` | An error text that comes from outside the form (a server response). Shown at once, whatever the control state; empty hides it. |
| `messages` | `TngValidationMessages` | `{}` | Texts for this field only, by error code; they win over the app wide ones. See `TngValidationMessage`. |
| `showErrorOn` | `TngShowErrorOn` | `'touched'` | When the error text appears; see `TngShowErrorOn`. Default `touched`. |
| `submitted` | `boolean` | `false` | Tells the field its form was submitted, so errors show even on untouched controls. Not needed inside a `<form>` with `ngForm` or `[formGroup]`, which is followed by itself. |
| `showValid` | `boolean` | `false` | Shows the success look when the control is valid, touched or changed, and not empty. |
| `valid` | `boolean` |  | Forces the success look on (true) or off (false) whatever the control says; leave unset to follow `showValid`. |
| `validMessage` | `string` | `''` | Text shown in the success colour while the field is valid, in place of the hint (for example "Looks good"). |
| `controlId` | `string` |  | Id of the control inside, when it is not found automatically (a custom control) or when the page must be rendered on the server with the label already linked. |
| `requiredLabel` | `string` | `'required'` | Accessible text of the required star, read by screen readers. |

### TngFieldHint (`[tngFieldHint]`)

Import: `import { TngFieldHint } from 'tesserang';`

Marks rich content (a link, an icon with text) as the hint of a `tng-form-field`, shown where the `hint` text goes.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | The label text. Leave empty for a field whose control has its own accessible name. |
| `hint` | `string` | `''` | Help text under the control. Replaced by the error text while there is one. |
| `required` | `boolean` | `false` | Marks the field as required: shows the star and sets `aria-required`. Detected by itself for `Validators.required` and for a Signal Forms `required` rule. |
| `labelVariant` | `TngFormFieldLabelVariant` | `'top'` | Where the label sits: `top` (default), or a floating look: `over`, `in`, `on` (see `tng-float-label`). Prefix and suffix addons need `top`. |
| `control` | `AbstractControl` |  | The form control to read state and errors from, when it can not be found inside (a `tngInputText` with `ngModel` or `formControlName` is found by itself). |
| `fieldState` | `TngFieldState` |  | Signal Forms state of the field (`form.email()`): `invalid`, `touched`, `errors` and so on. |
| `error` | `string` | `''` | An error text that comes from outside the form (a server response). Shown at once, whatever the control state; empty hides it. |
| `messages` | `TngValidationMessages` | `{}` | Texts for this field only, by error code; they win over the app wide ones. See `TngValidationMessage`. |
| `showErrorOn` | `TngShowErrorOn` | `'touched'` | When the error text appears; see `TngShowErrorOn`. Default `touched`. |
| `submitted` | `boolean` | `false` | Tells the field its form was submitted, so errors show even on untouched controls. Not needed inside a `<form>` with `ngForm` or `[formGroup]`, which is followed by itself. |
| `showValid` | `boolean` | `false` | Shows the success look when the control is valid, touched or changed, and not empty. |
| `valid` | `boolean` |  | Forces the success look on (true) or off (false) whatever the control says; leave unset to follow `showValid`. |
| `validMessage` | `string` | `''` | Text shown in the success colour while the field is valid, in place of the hint (for example "Looks good"). |
| `controlId` | `string` |  | Id of the control inside, when it is not found automatically (a custom control) or when the page must be rendered on the server with the label already linked. |
| `requiredLabel` | `string` | `'required'` | Accessible text of the required star, read by screen readers. |

## Accessibility and keyboard

- TngFormField: The wrapper gives the control an id and points the label at it, sets `aria-describedby` (hint and error), `aria-invalid` and `aria-required` on it, and shows the first error after the control was touched.

## Gotchas

- `TngFieldPrefix` is a directive: put `[tngFieldPrefix]` on an element, it is not a tag of its own.
- `TngFieldSuffix` is a directive: put `[tngFieldSuffix]` on an element, it is not a tag of its own.
- `TngFieldHint` is a directive: put `[tngFieldHint]` on an element, it is not a tag of its own.

## Related

- [Form builder](https://tesserang.dev/components/form-builder.md): Render a whole form from a JSON schema, with validation.
- [Form wizard with autosave](https://tesserang.dev/components/form-wizard.md): A multi step form with per step validation, draft autosave and a saved status indicator.
- [Ifta label](https://tesserang.dev/components/ifta-label.md): A label that sits inside the top of the field.
- [Input adornments](https://tesserang.dev/components/input-decor.md): Floating labels, icons inside fields and joined input groups.

---

Source of truth: https://tesserang.dev/form-field (this file is generated by `tools/gen-llm.mjs`).
