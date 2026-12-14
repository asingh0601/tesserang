# Ifta label

> A label that sits inside the top of the field.

- Docs page: https://tesserang.dev/ifta-label
- Category: Form
- Selectors: `tng-ifta-label`
- Classes: `TngIftaLabel`
- Import from: `tesserang`

## When to use

Use ifta label when you need this: a label that sits inside the top of the field.

## When not to use

If this is not quite what you need, look at: [Input adornments](https://tesserang.dev/components/input-decor.md) (floating labels, icons inside fields and joined input groups); [Form field](https://tesserang.dev/components/form-field.md) (label, required mark, hint, errors and valid state around any control); [Input helpers](https://tesserang.dev/components/input-helpers.md) (key filter, text case, secret mask, number range, time, select labels and strict phone); [Tag and email input](https://tesserang.dev/components/tag-input.md) (type values that turn into removable, validated chips).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngIftaLabel } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-ifta-label label="Email address">
  <input tngInputText type="email" fluid [(ngModel)]="email" placeholder="name@example.com" />
</tng-ifta-label>
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngIftaLabel, TngInputText } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngIftaLabel, TngInputText],
  template: `
    <tng-ifta-label label="Email address">
    <input tngInputText type="email" fluid [(ngModel)]="email" placeholder="name@example.com" />
    </tng-ifta-label>
  `,
})
export class Example {
  protected readonly email = signal<any>(null); // set the initial value
}
```

## More examples

### ifta-label.text

```html
<tng-ifta-label label="Email address">
  <input tngInputText type="email" fluid [(ngModel)]="email" placeholder="name@example.com" />
</tng-ifta-label>
<tng-ifta-label label="Full name">
  <input tngInputText fluid [(ngModel)]="name" />
</tng-ifta-label>
```

```ts
import { signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngIftaLabel, TngInputText } from 'tesserang';

@Component({ imports: [TngIftaLabel, TngInputText, FormsModule], templateUrl: './page.html' })
export class Page {
  readonly email = signal('');
  readonly name = signal('Priya Raman');
}
```

### ifta-label.other

```html
<tng-ifta-label label="Country">
  <tng-select [options]="countries" [(ngModel)]="country" placeholder="Choose a country" fluid />
</tng-ifta-label>
<tng-ifta-label label="Seats">
  <tng-input-number [(ngModel)]="seats" fluid />
</tng-ifta-label>
<tng-ifta-label label="Start date">
  <tng-datepicker [(ngModel)]="start" placeholder="mm/dd/yyyy" fluid />
</tng-ifta-label>
<tng-ifta-label label="Password">
  <tng-password [(ngModel)]="pass" [toggleMask]="true" fluid />
</tng-ifta-label>
<tng-ifta-label label="Notes">
  <textarea tngTextarea fluid rows="3" [(ngModel)]="notes"></textarea>
</tng-ifta-label>
```

```ts
import { signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngDatepicker, TngIftaLabel, TngInputNumber, TngPassword, TngSelect, TngTextarea } from 'tesserang';

@Component({
  imports: [TngIftaLabel, TngSelect, TngInputNumber, TngDatepicker, TngPassword, TngTextarea, FormsModule],
  templateUrl: './page.html',
})
export class Page {
  readonly countries = ['India', 'Spain', 'Canada', 'Austria'];
  readonly country = signal<string | null>(null);
  readonly seats = signal<number | null>(5);
  readonly start = signal<Date | null>(null);
  readonly pass = signal('');
  readonly notes = signal('');
}
```

### ifta-label.projected

```html
<tng-ifta-label>
  <input tngInputText id="company" fluid placeholder="Acme Ltd" />
  <label for="company">Company</label>
</tng-ifta-label>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngIftaLabel (`tng-ifta-label`)

Import: `import { TngIftaLabel } from 'tesserang';`

A label that always sits small inside the top of the field box, with the control text below it ("in field top alignment"). Wrap one control; the label is wired to it with `for`/`id`, or with `aria-labelledby` when the control is a custom element such as `tng-select`. The label comes from the `label` input or from a projected `<label>`. <tng-ifta-label label="Email"><input tngInputText fluid /></tng-ifta-label>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | Text of the label (or project your own `<label>` element instead). |
| `for` | `string` |  | Id of the control to label, when it is not the first control inside. |

## Accessibility and keyboard

- TngIftaLabel: Wrap one control; the label is wired to it with `for`/`id`, or with `aria-labelledby` when the control is a custom element such as `tng-select`.

## Related

- [Input adornments](https://tesserang.dev/components/input-decor.md): Floating labels, icons inside fields and joined input groups.
- [Form field](https://tesserang.dev/components/form-field.md): Label, required mark, hint, errors and valid state around any control.
- [Input helpers](https://tesserang.dev/components/input-helpers.md): Key filter, text case, secret mask, number range, time, select labels and strict phone.
- [Tag and email input](https://tesserang.dev/components/tag-input.md): Type values that turn into removable, validated chips.

---

Source of truth: https://tesserang.dev/ifta-label (this file is generated by `tools/gen-llm.mjs`).
