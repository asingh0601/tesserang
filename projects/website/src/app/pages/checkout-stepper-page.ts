import { Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngCheckoutStep, TngCheckoutStepper, TngCheckoutSummary, TngQuantityStepper } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './checkout-stepper-page.en.json';

registerEn('checkout-stepper', en);

@Component({
  imports: [TngCheckoutStepper, TngCheckoutStep, TngCheckoutSummary, TngQuantityStepper, TngButton, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'checkout-stepper.title' | t }}</h1>
    <p class="lead" [tHtml]="'checkout-stepper.lead'"></p>

    <web-demo [title]="'checkout-stepper.basic.title' | t" [code]="basicCode" [ts]="basicTs">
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

    <h2>{{ 'checkout-stepper.gating.heading' | t }}</h2>
    <p [tHtml]="'checkout-stepper.gating.intro'"></p>
    <web-demo [title]="'checkout-stepper.gating.title' | t" [code]="gateCode" [ts]="gateTs">
      <div class="stack">
        <div class="row">
          <button tng-button variant="outline" size="sm" (click)="gate()?.goTo('confirm')">{{ 'checkout-stepper.gating.jumpConfirm' | t }}</button>
          <button tng-button variant="outline" size="sm" (click)="gate()?.goTo('email')">{{ 'checkout-stepper.gating.jumpEmail' | t }}</button>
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
        <p class="log" aria-live="polite">{{ 'checkout-stepper.gating.stepChange' | t: { log: gateLog() || ('checkout-stepper.gating.nothingYet' | t) } }}</p>
        <p class="note">{{ 'checkout-stepper.gating.note' | t }}</p>
      </div>
    </web-demo>

    <h2>{{ 'checkout-stepper.busy.heading' | t }}</h2>
    <p [tHtml]="'checkout-stepper.busy.intro'"></p>
    <web-demo [title]="'checkout-stepper.busy.title' | t" [code]="busyCode" [ts]="busyTs">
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
            <p class="note" role="status">{{ 'checkout-stepper.busy.sending' | t }}</p>
          }
        } @else {
          <div class="done" role="status">
            <strong>Order #4821 confirmed</strong>
            <p>A receipt was sent to {{ name }}. Every step is complete and locked.</p>
            <button tng-button variant="outline" size="sm" (click)="reset()">{{ 'checkout-stepper.busy.startOver' | t }}</button>
          </div>
        }
      </div>
    </web-demo>

    <h2>{{ 'checkout-stepper.labels.heading' | t }}</h2>
    <p [tHtml]="'checkout-stepper.labels.intro'"></p>
    <web-demo [title]="'checkout-stepper.labels.title' | t" [code]="labelsCode" [ts]="labelsTs">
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

    <h2>{{ 'checkout-stepper.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'checkout-stepper.a11y.headers'"></li>
      <li [tHtml]="'checkout-stepper.a11y.next'"></li>
      <li [tHtml]="'checkout-stepper.a11y.focus'"></li>
      <li [tHtml]="'checkout-stepper.a11y.dom'"></li>
      <li [tHtml]="'checkout-stepper.a11y.responsive'"></li>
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
