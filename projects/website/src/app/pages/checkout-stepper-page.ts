import { Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngCheckoutStep, TngCheckoutStepper, TngCheckoutSummary, TngQuantityStepper } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngCheckoutStepper, TngCheckoutStep, TngCheckoutSummary, TngQuantityStepper, TngButton, FormsModule, DemoBlock],
  template: `
    <h1>Checkout stepper</h1>
    <p class="lead">
      A multi step checkout (cart, address, shipping, payment, review) with per step validation, back and next buttons, status
      icons and an order summary that is sticky beside the steps on wide screens and collapses above them on phones. Steps and
      summary are templates; a step with <code>[valid]="false"</code> cannot be passed.
    </p>

    <web-demo title="Five steps with gating and a summary" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
      <tng-checkout-stepper [(step)]="step" [summaryTotal]="total()" (complete)="placed.set(true)">
        <ng-template tngCheckoutStep="cart" label="Cart" description="Review items" [valid]="qty > 0">
          <label class="field">Quantity of Trail backpack
            <tng-quantity-stepper [(ngModel)]="qty" [min]="0" [max]="9" ariaLabel="Quantity" />
          </label>
          @if (qty === 0) {
            <p class="err">Add at least one item to continue.</p>
          }
        </ng-template>
        <ng-template tngCheckoutStep="address" label="Address" description="Where to send it" [valid]="street.trim().length > 3 && city.trim().length > 1">
          <label class="field">Street <input class="in" [(ngModel)]="street" name="street" autocomplete="street-address" /></label>
          <label class="field">City <input class="in" [(ngModel)]="city" name="city" autocomplete="address-level2" /></label>
        </ng-template>
        <ng-template tngCheckoutStep="shipping" label="Shipping" description="Pick a speed">
          <fieldset class="field">
            <legend>Delivery</legend>
            <label><input type="radio" name="ship" [checked]="ship() === 5" (change)="ship.set(5)" /> Standard, 3 to 5 days: $5.00</label>
            <label><input type="radio" name="ship" [checked]="ship() === 15" (change)="ship.set(15)" /> Express, next day: $15.00</label>
          </fieldset>
        </ng-template>
        <ng-template tngCheckoutStep="payment" label="Payment" description="Pay securely" [valid]="agreed">
          <p>Card fields would go here (see the card input).</p>
          <label><input type="checkbox" [(ngModel)]="agreed" name="agree" /> I accept the terms of sale</label>
        </ng-template>
        <ng-template tngCheckoutStep="review" label="Review" description="Check and place">
          <p>{{ qty }} x Trail backpack to {{ street }}, {{ city }}. Shipping {{ ship() === 5 ? 'standard' : 'express' }}.</p>
          @if (placed()) {
            <p class="ok" role="status">Order placed. Thank you!</p>
          }
        </ng-template>
        <ng-template tngCheckoutSummary>
          <dl class="sum">
            <div><dt>Trail backpack x {{ qty }}</dt><dd>{{ money(qty * 119) }}</dd></div>
            <div><dt>Shipping</dt><dd>{{ money(ship()) }}</dd></div>
            <div class="tot"><dt>Total</dt><dd>{{ total() }}</dd></div>
          </dl>
        </ng-template>
      </tng-checkout-stepper>
      </div>
    </web-demo>

    <h2>Validation gating and step events</h2>
    <p>
      A step with <code>[valid]="false"</code> blocks Continue and every later header; going back is always allowed. A step the user
      has left that became invalid again is marked <em>needs attention</em>. <code>(stepChange)</code> fires when the user changes
      step, and <code>goTo(id)</code> jumps programmatically but still respects the gating.
    </p>
    <web-demo title="Gating, invalid state and step events" [code]="gateCode" [ts]="gateTs">
      <div class="stack">
        <div class="row">
          <button tng-button variant="outline" size="sm" (click)="gate()?.goTo('confirm')">Jump to Confirm</button>
          <button tng-button variant="outline" size="sm" (click)="gate()?.goTo('email')">Jump to Email</button>
        </div>
        <tng-checkout-stepper #g [step]="gateStep()" (stepChange)="onGateStep($event)">
          <ng-template tngCheckoutStep="email" label="Email" description="Where we write to" [valid]="emailOk()">
            <label class="field">Email address
              <input class="in" type="email" [(ngModel)]="email" name="email" autocomplete="email" placeholder="you@example.com" />
            </label>
            @if (!emailOk()) {
              <p class="err">Enter a valid email address to continue.</p>
            }
          </ng-template>
          <ng-template tngCheckoutStep="plan" label="Plan" description="Pick one">
            <fieldset class="field">
              <legend>Plan</legend>
              <label><input type="radio" name="plan" [checked]="plan() === 'Team'" (change)="plan.set('Team')" /> Team, $29 per month</label>
              <label><input type="radio" name="plan" [checked]="plan() === 'Business'" (change)="plan.set('Business')" /> Business, $79 per month</label>
            </fieldset>
          </ng-template>
          <ng-template tngCheckoutStep="confirm" label="Confirm" description="Last look">
            <p>{{ plan() }} plan for {{ email || 'no email yet' }}.</p>
          </ng-template>
        </tng-checkout-stepper>
        <p class="log" aria-live="polite">stepChange: {{ gateLog() || 'nothing yet' }}</p>
        <p class="note">Clear the email on the first step, continue is disabled; type one, go to Confirm, return and clear it again: Email shows the warning marker.</p>
      </div>
    </web-demo>

    <h2>Busy state and a completed order</h2>
    <p>
      <code>complete</code> only fires from the last step while every step is valid. Set <code>busy</code> while the order is
      sent: the buttons and headers are disabled until you clear it. After that the demo swaps the stepper for a read-only
      confirmation.
    </p>
    <web-demo title="Placing the order (busy) and the completed state" [code]="busyCode" [ts]="busyTs">
      <div class="stack">
        @if (!ordered()) {
          <tng-checkout-stepper [busy]="busy()" summaryTotal="$48.00" (complete)="place()" [labels]="{ complete: 'Pay $48.00' }">
            <ng-template tngCheckoutStep="contact" label="Contact" [valid]="name.trim().length > 1">
              <label class="field">Full name
                <input class="in" [(ngModel)]="name" name="name" autocomplete="name" />
              </label>
            </ng-template>
            <ng-template tngCheckoutStep="pay" label="Payment" [valid]="terms">
              <label><input type="checkbox" [(ngModel)]="terms" name="terms" /> I accept the terms of sale</label>
            </ng-template>
            <ng-template tngCheckoutSummary>
              <dl class="sum">
                <div><dt>Notebook set x 2</dt><dd>$42.00</dd></div>
                <div><dt>Shipping</dt><dd>$6.00</dd></div>
                <div class="tot"><dt>Total</dt><dd>$48.00</dd></div>
              </dl>
            </ng-template>
          </tng-checkout-stepper>
          @if (busy()) {
            <p class="note" role="status">Sending the order, the stepper is locked for a moment...</p>
          }
        } @else {
          <div class="done" role="status">
            <strong>Order #4821 confirmed</strong>
            <p>A receipt was sent to {{ name }}. Every step is complete and locked.</p>
            <button tng-button variant="outline" size="sm" (click)="reset()">Start over</button>
          </div>
        }
      </div>
    </web-demo>

    <h2>Custom labels and an expanded summary</h2>
    <p>
      <code>labels</code> takes a partial object, so every text can be translated. <code>summaryExpanded</code> starts the phone
      summary open; on wide screens the summary is always visible beside the steps. Resize the window below 48rem to see the toggle.
    </p>
    <web-demo title="Spanish labels and summaryExpanded" [code]="labelsCode" [ts]="labelsTs">
      <div class="stack">
        <tng-checkout-stepper [labels]="es" summaryTotal="42,50 EUR" [summaryExpanded]="true">
          <ng-template tngCheckoutStep="envio" label="Envio" description="Direccion">
            <p>Calle Mayor 12, Madrid.</p>
          </ng-template>
          <ng-template tngCheckoutStep="pago" label="Pago" description="Tarjeta">
            <p>Visa terminada en 4242.</p>
          </ng-template>
          <ng-template tngCheckoutStep="revision" label="Revision" description="Confirmar">
            <p>Todo listo para completar el pedido.</p>
          </ng-template>
          <ng-template tngCheckoutSummary>
            <dl class="sum">
              <div><dt>Camiseta x 1</dt><dd>35,00 EUR</dd></div>
              <div><dt>Envio</dt><dd>7,50 EUR</dd></div>
              <div class="tot"><dt>Total</dt><dd>42,50 EUR</dd></div>
            </dl>
          </ng-template>
        </tng-checkout-stepper>
      </div>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The step headers are buttons in an ordered list inside a <code>nav</code>; the current one has <code>aria-current="step"</code>, and a hidden text says <em>completed</em> or <em>needs attention</em>. Left, Right, Up, Down, Home and End move between enabled headers.</li>
      <li>The next button is disabled and explained (<code>aria-describedby</code>) while the step is invalid. Later headers stay disabled until every step before them is valid; going back is always allowed.</li>
      <li>After a step change focus moves to the step's heading and a live region announces <em>Step 2 of 5: Address</em>, so keyboard and screen reader users land in the new content.</li>
      <li>Visited steps stay in the DOM (hidden), so typed values survive going back and forth.</li>
      <li>Below 48rem of width the summary becomes a disclosure button (<code>aria-expanded</code>) with the total on it; below 40rem the header shows the current step name only. All texts come from <code>labels</code>.</li>
    </ul>
  `,
  styles: `
    .stack { min-width: 0; width: 100%; }
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .field { display: grid; gap: 0.35rem; margin: 0 0 1rem; max-width: 24rem; border: 0; padding: 0; font-weight: 600; }
    .field label { font-weight: 400; display: block; margin: 0.25rem 0; }
    .in { height: 2.5rem; padding: 0 0.6rem; background: var(--tng-surface); color: var(--tng-text); border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius); font: inherit; font-weight: 400; }
    .in:focus-visible { outline: 0; border-color: var(--tng-primary); box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .err { color: var(--tng-danger); }
    .row { display: flex; gap: 0.5rem; flex-wrap: wrap; margin: 0 0 0.75rem; }
    .note { color: var(--tng-text-muted); font-size: 0.9rem; margin: 0.75rem 0 0; }
    .log { font-family: var(--tng-font-mono, monospace); font-size: 0.85rem; color: var(--tng-text-muted); margin: 0.75rem 0 0; overflow-wrap: anywhere; }
    .done { border: 1px solid var(--tng-border); border-radius: var(--tng-radius); padding: 1rem 1.25rem; background: color-mix(in srgb, var(--tng-success) 8%, var(--tng-surface)); }
    .done p { margin: 0.25rem 0 0.75rem; }
    .ok { color: var(--tng-success); font-weight: 600; }
    .sum { margin: 0; display: grid; gap: 0.5rem; }
    .sum div { display: flex; justify-content: space-between; gap: 1rem; }
    .sum dt { color: var(--tng-text-muted); }
    .sum dd { margin: 0; font-variant-numeric: tabular-nums; }
    .sum .tot { border-top: 1px solid var(--tng-border); padding-top: 0.5rem; font-weight: 700; }
    .sum .tot dt { color: var(--tng-text); }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class CheckoutStepperPage {
  protected readonly step = signal<string | undefined>(undefined);
  protected readonly placed = signal(false);
  protected qty = 1;
  protected street = '';
  protected city = '';
  protected agreed = false;
  protected readonly ship = signal(5);
  protected readonly total = computed(() => this.money(this.qty * 119 + this.ship()));
  protected readonly gate = viewChild<TngCheckoutStepper>('g');
  protected readonly gateStep = signal<string | undefined>(undefined);
  protected readonly gateLog = signal('');
  protected email = '';
  protected readonly plan = signal<'Team' | 'Business'>('Team');
  protected emailOk(): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(this.email.trim());
  }
  protected onGateStep(id: string | undefined): void {
    this.gateStep.set(id);
    this.gateLog.update((l) => (l ? l + ' > ' : '') + id);
  }

  protected name = '';
  protected terms = false;
  protected readonly busy = signal(false);
  protected readonly ordered = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;
  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }
  protected place(): void {
    this.busy.set(true);
    this.timer = setTimeout(() => {
      this.busy.set(false);
      this.ordered.set(true);
    }, 1800);
  }
  protected reset(): void {
    this.ordered.set(false);
    this.name = '';
    this.terms = false;
  }

  protected readonly es = {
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
  protected money(n: number): string {
    return '$' + n.toFixed(2);
  }

  protected readonly basicCode = `<tng-checkout-stepper [(step)]="step" [summaryTotal]="total()" (complete)="placeOrder()">
  <ng-template tngCheckoutStep="cart" label="Cart" [valid]="qty > 0">...</ng-template>
  <ng-template tngCheckoutStep="address" label="Address" [valid]="addressForm.valid">...</ng-template>
  <ng-template tngCheckoutStep="shipping" label="Shipping">...</ng-template>
  <ng-template tngCheckoutStep="payment" label="Payment" [valid]="agreed">...</ng-template>
  <ng-template tngCheckoutStep="review" label="Review">...</ng-template>
  <ng-template tngCheckoutSummary>
    <!-- the order summary: sticky beside the steps, collapsible on phones -->
  </ng-template>
</tng-checkout-stepper>`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngCheckoutStep, TngCheckoutStepper, TngCheckoutSummary } from 'tesserang';

@Component({
  imports: [TngCheckoutStepper, TngCheckoutStep, TngCheckoutSummary],
  template: \`<!-- the HTML tab -->\`,
})
export class Checkout {
  step = signal<string | undefined>(undefined); // undefined = the first step
  qty = 1;
  agreed = false;

  placeOrder() {
    // emitted from the last step, only when every step is valid
  }
}`;

  protected readonly gateCode = `<button tng-button (click)="stepper.goTo('confirm')">Jump to Confirm</button>

<tng-checkout-stepper #stepper [step]="step()" (stepChange)="step.set($event)">
  <ng-template tngCheckoutStep="email" label="Email" description="Where we write to" [valid]="emailOk()">
    <input type="email" [(ngModel)]="email" />
    @if (!emailOk()) { <p>Enter a valid email address to continue.</p> }
  </ng-template>
  <ng-template tngCheckoutStep="plan" label="Plan">...</ng-template>
  <ng-template tngCheckoutStep="confirm" label="Confirm">...</ng-template>
</tng-checkout-stepper>`;
  protected readonly gateTs = `stepper = viewChild.required(TngCheckoutStepper);
step = signal<string | undefined>(undefined);
email = '';

emailOk() {
  return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(this.email.trim());
}
// goTo(id) does nothing when an earlier step is invalid; back is always allowed`;
  protected readonly busyCode = `@if (!ordered()) {
  <tng-checkout-stepper [busy]="busy()" summaryTotal="$48.00" (complete)="place()"
    [labels]="{ complete: 'Pay $48.00' }">
    <ng-template tngCheckoutStep="contact" label="Contact" [valid]="name.trim().length > 1">...</ng-template>
    <ng-template tngCheckoutStep="pay" label="Payment" [valid]="terms">...</ng-template>
    <ng-template tngCheckoutSummary>...</ng-template>
  </tng-checkout-stepper>
} @else {
  <div role="status">Order confirmed</div>
}`;
  protected readonly busyTs = `busy = signal(false);
ordered = signal(false);

async place() {
  this.busy.set(true);            // disables buttons and step headers
  await this.api.placeOrder();
  this.busy.set(false);
  this.ordered.set(true);         // swap the stepper for a read-only confirmation
}`;
  protected readonly labelsCode = `<tng-checkout-stepper [labels]="es" summaryTotal="42,50 EUR" [summaryExpanded]="true">
  <ng-template tngCheckoutStep="envio" label="Envio" description="Direccion">...</ng-template>
  <ng-template tngCheckoutStep="pago" label="Pago" description="Tarjeta">...</ng-template>
  <ng-template tngCheckoutStep="revision" label="Revision">...</ng-template>
  <ng-template tngCheckoutSummary>...</ng-template>
</tng-checkout-stepper>`;
  protected readonly labelsTs = `es: Partial<TngCheckoutLabels> = {
  back: 'Atras',
  next: 'Continuar',
  complete: 'Realizar pedido',
  summary: 'Resumen del pedido',
  steps: 'Pasos de compra',
  stepOf: 'Paso {n} de {total}',
  done: 'completado',
  invalid: 'requiere atencion',
  fixToContinue: 'Completa este paso para continuar.',
};`;
}
