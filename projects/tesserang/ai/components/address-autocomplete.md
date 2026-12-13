# Address autocomplete

> Suggest addresses from any provider you plug in.

- Docs page: https://tesserang.dev/address-autocomplete
- Category: Form
- Selectors: `tng-address-autocomplete`
- Classes: `TngAddressAutocomplete`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

A text box that suggests addresses from a lookup you provide. The library makes no network call and holds no keys: you pass a `provider` function that receives the text and an `AbortSignal` and returns suggestions. It waits for a pause in typing, cancels superseded requests, ignores answers that arrive late, and hands out the structured address of the suggestion that was picked.

## When to use

Use address autocomplete when you need this: suggest addresses from any provider you plug in.

## When not to use

If this is not quite what you need, look at: [Address book](https://tesserang.dev/components/address-book.md) (pick, add, edit and delete saved addresses, with a default address); [Captcha](https://tesserang.dev/components/captcha.md) (cloudflare Turnstile or Google reCAPTCHA v3 through one component); [Contrast checker](https://tesserang.dev/components/contrast-checker.md) (check the WCAG contrast of a text and background colour pair and suggest fixes); [Instant checkout](https://tesserang.dev/components/instant-checkout.md) (pay buttons for Razorpay, PayPal, Stripe, Google Pay, Apple Pay and UPI, with your server creating and verifying the order).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngAddressAutocomplete } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-address-autocomplete
  [provider]="provider"
  [(ngModel)]="text"
  (addressSelected)="selected.set($event)"
  fluid placeholder="Start typing an address" ariaLabel="Address" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngAddressAutocomplete } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngAddressAutocomplete],
  template: `
    <tng-address-autocomplete
    [provider]="provider"
    [(ngModel)]="text"
    (addressSelected)="selected.set($event)"
    fluid placeholder="Start typing an address" ariaLabel="Address" />
  `,
})
export class Example {
  protected readonly text = signal<any>(null); // set the initial value
  protected readonly provider = []; // your data
}
```

## More examples

### Reactive form, custom row template and validation

```html
<tng-address-autocomplete [provider]="provider" [formControl]="street" [minChars]="2" (addressSelected)="onPick($event)">
  <ng-template #item let-s>
    <strong>{{ s.address.line1 }}</strong>
    <small>{{ s.address.city }}, {{ s.address.country }}</small>
  </ng-template>
</tng-address-autocomplete>
```

### Loading, empty and failing providers

```html
<div class="stack">
  <label class="field">Slow provider (2 s) <tng-address-autocomplete [provider]="slow" [debounce]="100" fluid placeholder="Type three letters" ariaLabel="Slow provider" /></label>
  <label class="field">Always empty <tng-address-autocomplete [provider]="empty" [debounce]="100" fluid placeholder="Type three letters" ariaLabel="Empty provider" /></label>
  <label class="field">Always fails <tng-address-autocomplete [provider]="failing" [debounce]="100" fluid placeholder="Type three letters" ariaLabel="Failing provider" /></label>
  <label class="field">Disabled <tng-address-autocomplete [provider]="demo" disabled fluid ariaLabel="Disabled" /></label>
  <label class="field">Small <tng-address-autocomplete [provider]="demo" tngSize="small" fluid ariaLabel="Small" /></label>
  <label class="field">Large <tng-address-autocomplete [provider]="demo" tngSize="large" fluid ariaLabel="Large" /></label>
</div>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngAddressAutocomplete (`tng-address-autocomplete`)

Import: `import { TngAddressAutocomplete } from 'tesserang';`

A text box that suggests addresses from a lookup you provide (Google Places, Mapbox, Nominatim, your own API). It waits for a pause in typing, asks the `provider` with an AbortSignal, ignores answers that arrived late, and hands out the structured address of the suggestion that was picked. The model is the text in the box. The library never makes a network call itself.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `provider` | `TngAddressProvider` |  | Your lookup: `(query, signal) => Promise<TngAddressSuggestion[]>` or an Observable. |
| `debounce` | `number` | `250` | Milliseconds to wait after the last keystroke before asking the provider. |
| `minChars` | `number` | `3` | Fewest typed characters before the provider is asked. |
| `maxResults` | `number` | `8` | Most suggestions listed. |
| `placeholder` | `string` |  | Hint text shown while the field is empty. |
| `emptyMessage` | `string` | `'No addresses found'` | Text shown when the provider found nothing. |
| `errorMessage` | `string` | `'Could not load suggestions'` | Text shown when the provider failed. |
| `loadingMessage` | `string` | `'Searching addresses'` | Announced to screen readers while the provider is working. |
| `resultsMessage` | `string` | `'{count} suggestions available'` | Announced when suggestions are available; `{count}` is replaced by the number. |
| `scrollHeight` | `string` | `'16rem'` | Maximum height of the suggestion list as a CSS length. |
| `name` | `string` |  | The name attribute of the input. |
| `readonly` | `boolean` | `false` | Shows the text without letting the user change it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |
| `fluid` | `boolean` | `false` | Makes the control fill the width of its container. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string` | `''` | The text in the box (two-way). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(addressSelected)` | `TngAddress` | Emits the structured address of the suggestion the user picked. |
| `(searchError)` | `unknown` | Emits when the provider throws or rejects (an aborted request is not an error). |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template for each suggestion. Context: `$implicit` is the suggestion, `index` its position. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` | Moves focus to the input. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-address-autocomplete [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-address-autocomplete formControlName="field" />` or `<tng-address-autocomplete [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-address-autocomplete [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- The input is a combobox over a listbox (`aria-expanded`, `aria-controls`, `aria-activedescendant`, `aria-busy` while loading). A polite live region announces searching, the number of suggestions, the empty state and failures.
- `↓` `↑` move through the list (wrapping), `Enter` picks the highlighted suggestion, `Esc` closes the list, `Tab` leaves without picking. `↓` reopens the last results.

## Related

- [Address book](https://tesserang.dev/components/address-book.md): Pick, add, edit and delete saved addresses, with a default address.
- [Captcha](https://tesserang.dev/components/captcha.md): Cloudflare Turnstile or Google reCAPTCHA v3 through one component.
- [Contrast checker](https://tesserang.dev/components/contrast-checker.md): Check the WCAG contrast of a text and background colour pair and suggest fixes.
- [Instant checkout](https://tesserang.dev/components/instant-checkout.md): Pay buttons for Razorpay, PayPal, Stripe, Google Pay, Apple Pay and UPI, with your server creating and verifying the order.

---

Source of truth: https://tesserang.dev/address-autocomplete (this file is generated by `tools/gen-llm.mjs`).
