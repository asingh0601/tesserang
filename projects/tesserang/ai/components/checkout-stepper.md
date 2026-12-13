# Checkout stepper

> A multi step checkout flow with a summary and per step validation.

- Docs page: https://tesserang.dev/checkout-stepper
- Category: Navigation
- Selectors: `tng-checkout-stepper`
- Classes: `TngCheckoutStepper`
- Import from: `tesserang`

## Overview

A multi step checkout (cart, address, shipping, payment, review) with per step validation, back and next buttons, status icons and an order summary that is sticky beside the steps on wide screens and collapses above them on phones. Steps and summary are templates; a step with `[valid]="false"` cannot be passed.

## When to use

Use checkout stepper when you need this: a multi step checkout flow with a summary and per step validation.

## When not to use

If this is not quite what you need, look at: [Stepper](https://tesserang.dev/components/stepper.md) (guide people through a sequence, horizontal or vertical); [Form wizard with autosave](https://tesserang.dev/components/form-wizard.md) (a multi step form with per step validation, draft autosave and a saved status indicator).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCheckoutStepper } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-checkout-stepper [(step)]="step" summaryTotal="$128.00" (complete)="placeOrder()">
  <ng-template tngCheckoutStep="cart" label="Cart">...</ng-template>
  <ng-template tngCheckoutStep="address" label="Address" [valid]="address.valid">...</ng-template>
  <ng-template tngCheckoutSummary>...</ng-template>
</tng-checkout-stepper>
```

```ts
import { Component, signal } from '@angular/core';
import { TngCheckoutStep, TngCheckoutStepper, TngCheckoutSummary } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngCheckoutStep, TngCheckoutStepper, TngCheckoutSummary],
  template: `
    <tng-checkout-stepper [(step)]="step" summaryTotal="$128.00" (complete)="placeOrder()">
    <ng-template tngCheckoutStep="cart" label="Cart">...</ng-template>
    <ng-template tngCheckoutStep="address" label="Address" [valid]="address.valid">...</ng-template>
    <ng-template tngCheckoutSummary>...</ng-template>
    </tng-checkout-stepper>
  `,
})
export class Example {
  protected readonly step = signal<any>(null); // set the initial value
  protected placeOrder(): void {
    // your code
  }
}
```

## More examples

### Five steps with gating and a summary

```html
<tng-checkout-stepper [(step)]="step" [summaryTotal]="total()" (complete)="placeOrder()">
  <ng-template tngCheckoutStep="cart" label="Cart" [valid]="qty > 0">...</ng-template>
  <ng-template tngCheckoutStep="address" label="Address" [valid]="addressForm.valid">...</ng-template>
  <ng-template tngCheckoutStep="shipping" label="Shipping">...</ng-template>
  <ng-template tngCheckoutStep="payment" label="Payment" [valid]="agreed">...</ng-template>
  <ng-template tngCheckoutStep="review" label="Review">...</ng-template>
  <ng-template tngCheckoutSummary>
    <!-- the order summary: sticky beside the steps, collapsible on phones -->
  </ng-template>
</tng-checkout-stepper>
```

```ts
import { Component, signal } from '@angular/core';
import { TngCheckoutStep, TngCheckoutStepper, TngCheckoutSummary } from 'tesserang';

@Component({
  imports: [TngCheckoutStepper, TngCheckoutStep, TngCheckoutSummary],
  template: `<!-- the HTML tab -->`,
})
export class Checkout {
  step = signal<string | undefined>(undefined); // undefined = the first step
  qty = 1;
  agreed = false;

  placeOrder() {
    // emitted from the last step, only when every step is valid
  }
}
```

### Gating, invalid state and step events

```html
<button tng-button (click)="stepper.goTo('confirm')">Jump to Confirm</button>

<tng-checkout-stepper #stepper [step]="step()" (stepChange)="step.set($event)">
  <ng-template tngCheckoutStep="email" label="Email" description="Where we write to" [valid]="emailOk()">
    <input type="email" [(ngModel)]="email" />
    @if (!emailOk()) { <p>Enter a valid email address to continue.</p> }
  </ng-template>
  <ng-template tngCheckoutStep="plan" label="Plan">...</ng-template>
  <ng-template tngCheckoutStep="confirm" label="Confirm">...</ng-template>
</tng-checkout-stepper>
```

```ts
stepper = viewChild.required(TngCheckoutStepper);
step = signal<string | undefined>(undefined);
email = '';

emailOk() {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(this.email.trim());
}
// goTo(id) does nothing when an earlier step is invalid; back is always allowed
```

### Placing the order (busy) and the completed state

```html
@if (!ordered()) {
  <tng-checkout-stepper [busy]="busy()" summaryTotal="$48.00" (complete)="place()"
    [labels]="{ complete: 'Pay $48.00' }">
    <ng-template tngCheckoutStep="contact" label="Contact" [valid]="name.trim().length > 1">...</ng-template>
    <ng-template tngCheckoutStep="pay" label="Payment" [valid]="terms">...</ng-template>
    <ng-template tngCheckoutSummary>...</ng-template>
  </tng-checkout-stepper>
} @else {
  <div role="status">Order confirmed</div>
}
```

```ts
busy = signal(false);
ordered = signal(false);

async place() {
  this.busy.set(true);            // disables buttons and step headers
  await this.api.placeOrder();
  this.busy.set(false);
  this.ordered.set(true);         // swap the stepper for a read-only confirmation
}
```

### Spanish labels and summaryExpanded

```html
<tng-checkout-stepper [labels]="es" summaryTotal="42,50 EUR" [summaryExpanded]="true">
  <ng-template tngCheckoutStep="envio" label="Envio" description="Direccion">...</ng-template>
  <ng-template tngCheckoutStep="pago" label="Pago" description="Tarjeta">...</ng-template>
  <ng-template tngCheckoutStep="revision" label="Revision">...</ng-template>
  <ng-template tngCheckoutSummary>...</ng-template>
</tng-checkout-stepper>
```

```ts
es: Partial<TngCheckoutLabels> = {
  back: 'Atras',
  next: 'Continuar',
  complete: 'Realizar pedido',
  summary: 'Resumen del pedido',
  steps: 'Pasos de compra',
  stepOf: 'Paso {n} de {total}',
  done: 'completado',
  invalid: 'requiere atencion',
  fixToContinue: 'Completa este paso para continuar.',
};
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCheckoutStepper (`tng-checkout-stepper`)

Import: `import { TngCheckoutStepper } from 'tesserang';`

A multi step checkout flow (cart, address, shipping, payment, review or your own steps) with per step validation gating, back and next buttons, status icons and an order summary that is sticky beside the steps and collapses on phones. Steps and summary are `ng-template`s. The user cannot move past a step whose `valid` is false.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `busy` | `boolean` | `false` | Shows the buttons as busy and blocks navigation, for example while an order is being placed. |
| `summaryTotal` | `string` |  | The order total shown in the collapsed summary toggle on phones. |
| `summaryExpanded` | `boolean` | `false` | Starts the phone summary expanded. |
| `labels` | `Partial<TngCheckoutLabels>` | `{}` | Replaces some of the texts (partial object). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(step)]` | `string` |  | The id of the current step (two-way; `(stepChange)` fires when the user changes step). Defaults to the first step. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(complete)` | `void` | Emits when the user presses the button of the last step while every step is valid. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `goTo` | `(id: string): void` | Goes to the step with this id when the steps before it are valid. |
| `next` | `(): void` | Goes to the next step, or completes the checkout from the last step. Does nothing while the current step is invalid. |
| `back` | `(): void` | Goes to the previous step. |

## Accessibility and keyboard

- The step headers are buttons in an ordered list inside a `nav`; the current one has `aria-current="step"`, and a hidden text says completed or needs attention. Left, Right, Up, Down, Home and End move between enabled headers.
- The next button is disabled and explained (`aria-describedby`) while the step is invalid. Later headers stay disabled until every step before them is valid; going back is always allowed.
- After a step change focus moves to the step's heading and a live region announces Step 2 of 5: Address, so keyboard and screen reader users land in the new content.
- Visited steps stay in the DOM (hidden), so typed values survive going back and forth.
- Below 48rem of width the summary becomes a disclosure button (`aria-expanded`) with the total on it; below 40rem the header shows the current step name only. All texts come from `labels`.

## Related

- [Stepper](https://tesserang.dev/components/stepper.md): Guide people through a sequence, horizontal or vertical.
- [Form wizard with autosave](https://tesserang.dev/components/form-wizard.md): A multi step form with per step validation, draft autosave and a saved status indicator.

---

Source of truth: https://tesserang.dev/checkout-stepper (this file is generated by `tools/gen-llm.mjs`).
