# Line items

> An invoice style table of items with quantity, price, tax, discount and totals.

- Docs page: https://tesserang.dev/line-items
- Category: Form
- Selectors: `tng-line-items`
- Classes: `TngLineItems`
- Import from: `tesserang/payments`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

An invoice style editable table: description, quantity, unit price, tax rate, discount and line total, with add, remove, duplicate and reorder, and a summary of subtotal, discount, tax by rate, shipping and total. All money is computed in integer minor units, so `0.1 + 0.2` is exactly `0.30`. Below 40rem of width each row becomes a card.

## When to use

Use line items when you need this: an invoice style table of items with quantity, price, tax, discount and totals.

## When not to use

If this is not quite what you need, look at: [Code editor](https://tesserang.dev/components/code-editor.md) (a light code editor with line numbers and syntax highlighting, no external dependency); [Currency input](https://tesserang.dev/components/currency-input.md) (an amount with a currency symbol, grouping and locale rules); [Range slider](https://tesserang.dev/components/date-range-slider.md) (pick a number or date range by dragging two handles); [Quantity stepper](https://tesserang.dev/components/quantity-stepper.md) (a compact minus, number, plus control with limits and long press repeat).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngLineItems } from 'tesserang/payments';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-line-items [(items)]="rows" currency="EUR" locale="de-DE" [taxRates]="[0, 7, 19]" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngLineItems } from 'tesserang/payments';

@Component({
  selector: 'app-example',
  imports: [TngLineItems],
  template: `
    <tng-line-items [(items)]="rows" currency="EUR" locale="de-DE" [taxRates]="[0, 7, 19]" />
  `,
})
export class Example {
  protected readonly rows = signal<any>(null); // set the initial value
}
```

## More examples

### Invoice with tax by rate

```html
<tng-line-items [(items)]="invoice" currency="EUR" locale="en-IE" [taxRates]="[0, 9, 23]"
  (totalsChange)="totals.set($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngLineItem, TngLineItems, TngLineTotalsResult, tngLineTotals } from 'tesserang/payments';

@Component({
  imports: [TngLineItems],
  template: `<tng-line-items [(items)]="invoice" currency="EUR" [taxRates]="[0, 9, 23]" (totalsChange)="totals.set($event)" />`,
})
export class Invoice {
  invoice = signal<TngLineItem[]>([
    { id: 1, description: 'Website redesign (hours)', quantity: 24.5, unitPrice: 85, taxRate: 23, discount: 10 },
    { id: 2, description: 'Printed handbook', quantity: 3, unitPrice: 14.95, taxRate: 9, discount: null },
  ]);
  totals = signal<TngLineTotalsResult | null>(null);
}

// The calculator is a pure function. Amounts are integers in minor units (cents).
const t = tngLineTotals(
  [{ description: 'Pen', quantity: 3, unitPrice: 0.1, taxRate: 20, discount: null }],
  { currency: 'EUR', orderDiscount: { type: 'percent', value: 5 }, shipping: 4.9, shippingTaxRate: 20 },
);
// t.total, t.tax, t.taxLines [{ rate, base, tax }], t.lines [{ gross, discount, total }]
```

### Prices that include tax, in US dollars

```html
<tng-line-items [(items)]="shop" currency="USD" locale="en-US" taxMode="inclusive"
  [taxRates]="[0, 8.875]" [showDiscount]="false" />
```

### Read-only

```html
<tng-line-items [items]="invoice()" currency="EUR" locale="de-DE" [readonly]="true"
  [showShipping]="false" [showOrderDiscount]="false" />
```

### Limits, validation and credit lines

```html
<tng-line-items [(items)]="credit" currency="GBP" locale="en-GB" [maxItems]="4" [minItems]="1"
  [allowNegative]="true" showErrors="always" [taxRates]="[0, 20]" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngLineItems (`tng-line-items`)

Import: `import { TngLineItems } from 'tesserang/payments';`

An invoice style editable table of line items: description, quantity, unit price, tax rate, discount and line total, with add, remove, duplicate and reorder, and a summary of subtotal, order discount, tax by rate, shipping and total. All money is computed in integer minor units (see `tngLineTotals` for the rounding rules). Below 40rem of width each row is shown as a card. Bind `[(items)]`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `currency` | `string` | `'USD'` | ISO 4217 currency code of every amount. |
| `locale` | `string` |  | Locale tag for number and money formats. Defaults to the `lang` of the page, then `en-US`. |
| `taxMode` | `TngTaxMode` | `'exclusive'` | Whether prices include tax (`inclusive`) or tax is added on top (`exclusive`). |
| `taxRates` | `readonly number[]` | `[0, 5, 10, 20]` | Tax rates offered in each row's tax list. Leave empty to type the rate. A rate not in the list is kept and shown. |
| `defaultTaxRate` | `number` | `0` | Tax rate given to a new row. |
| `showTax` | `boolean` | `true` | Shows the tax column and the tax breakdown. |
| `showDiscount` | `boolean` | `true` | Shows the discount column. |
| `showOrderDiscount` | `boolean` | `true` | Shows the order discount line of the summary. |
| `showShipping` | `boolean` | `true` | Shows the shipping line of the summary. |
| `shippingTaxRate` | `number` | `0` | Tax rate in percent applied to shipping. |
| `readonly` | `boolean` | `false` | Shows the table without editing controls. |
| `disabled` | `boolean` | `false` | Disables all controls. |
| `reorderable` | `boolean` | `true` | Shows the buttons that move a row up or down. |
| `allowDuplicate` | `boolean` | `true` | Shows the duplicate button. |
| `allowNegative` | `boolean` | `false` | Allows negative quantities and prices (credit lines). |
| `maxItems` | `number` | `0` | Largest number of rows; the add and duplicate buttons stop there. 0 means no limit. |
| `minItems` | `number` | `0` | Fewest rows; the remove buttons stop there. |
| `showErrors` | `'touched' \| 'always'` | `'touched'` | When to show validation messages: after a row was left (`touched`) or at once (`always`). |
| `ariaLabel` | `string` | `'Line items'` | Accessible name of the table. |
| `labels` | `Partial<TngLineItemsLabels>` | `{}` | Replaces some of the texts (partial object). |
| `messages` | `Partial<TngLineItemsMessages>` | `{}` | Replaces some of the validation messages (partial object). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(items)]` | `TngLineItem[]` | `[]` | The rows (two-way). Every change replaces the array, so signals and `OnPush` parents see it. |
| `[(orderDiscount)]` | `TngOrderDiscount` | `{ type: 'percent', value: null }` | The order level discount (two-way). |
| `[(shipping)]` | `number` | `null` | Shipping in major units (two-way). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(totalsChange)` | `TngLineTotalsResult` | Emits the totals (minor units) whenever an item, the discount or the shipping changes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `registerOnValidatorChange` | `(fn: () => void): void` |  |
| `validate` | `(control: AbstractControl): ValidationErrors \| null` | Reports `lineItems` with the rows that have problems: `{ rows: [{ index, fields }] }`. |
| `addRow` | `(): void` | Adds an empty row at the end and moves focus to its description. |
| `duplicate` | `(it: TngLineItem): void` | Inserts a copy of the row below it. |
| `remove` | `(it: TngLineItem): void` | Removes the row and moves focus to the row that took its place. |
| `move` | `(it: TngLineItem, dir: -1 \| 1): void` | Moves the row one place up (-1) or down (1). |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-line-items [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-line-items formControlName="field" />` or `<tng-line-items [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-line-items [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).

## Accessibility and keyboard

- It is a real table with column headers; every control is named with its column and row (for example Qty, item 2). On phones the headers become labels inside each card.
- Tab goes through the fields and the row buttons. `Alt` + `Up` or `Down` in a description moves the row; the move, add and remove buttons do the same and keep focus on the moved row.
- Adding a row focuses its description; removing one focuses its neighbour. A live region announces added, removed and moved rows.
- Errors are text under the field, linked with `aria-describedby`, and shown once a row was left (or at once with `showErrors="always"`). Every text is replaceable through `labels` and `messages`.
- Numbers accept a comma or a point as the decimal mark. The component also works as a form control, with a `lineItems` validation error listing the rows that have problems.

## Related

- [Code editor](https://tesserang.dev/components/code-editor.md): A light code editor with line numbers and syntax highlighting, no external dependency.
- [Currency input](https://tesserang.dev/components/currency-input.md): An amount with a currency symbol, grouping and locale rules.
- [Range slider](https://tesserang.dev/components/date-range-slider.md): Pick a number or date range by dragging two handles.
- [Quantity stepper](https://tesserang.dev/components/quantity-stepper.md): A compact minus, number, plus control with limits and long press repeat.

---

Source of truth: https://tesserang.dev/line-items (this file is generated by `tools/gen-llm.mjs`).
