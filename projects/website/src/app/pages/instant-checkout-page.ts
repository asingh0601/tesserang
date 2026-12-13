import { Component, computed, signal } from '@angular/core';
import { TngCodeBlock } from 'tesserang';
import { TngGatewayAdapter, TngGatewayConfig, TngInstantCheckout, TngLineItem, TngLineItems, TngLineTotalsResult, TngPayMockBehavior, TngPayOrderRequest, tngPayMockAdapter } from 'tesserang/payments';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './instant-checkout-page.en.json';

registerEn('instant-checkout', en);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

@Component({
  imports: [TngInstantCheckout, TngLineItems, TngCodeBlock, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'instant-checkout.title' | t }}</h1>
    <p class="lead" [tHtml]="'instant-checkout.lead'"></p>

    <aside class="warn" role="note" [attr.aria-label]="'instant-checkout.security.label' | t">
      <strong>{{ 'instant-checkout.security.heading' | t }}</strong>
      <ul>
        <li [tHtml]="'instant-checkout.security.paidEvent'"></li>
        <li [tHtml]="'instant-checkout.security.amount'"></li>
        <li [tHtml]="'instant-checkout.security.secret'"></li>
        <li>{{ 'instant-checkout.security.scripts' | t }}</li>
        <li>{{ 'instant-checkout.security.logging' | t }}</li>
        <li [tHtml]="'instant-checkout.security.mock'"></li>
      </ul>
    </aside>

    <web-demo [title]="'instant-checkout.flow.title' | t" [code]="flowCode" [ts]="flowTs">
      <div class="col">
      <div class="force" role="group" [attr.aria-label]="'instant-checkout.flow.outcomeGroup' | t">
        <span class="force__label">{{ 'instant-checkout.flow.nextEnds' | t }}</span>
        @for (o of outcomes; track o.id) {
          <label class="force__opt">
            <input type="radio" name="outcome" [value]="o.id" [checked]="behavior() === o.id" (change)="behavior.set(o.id)" />
            <span>{{ o.label | t }}</span>
          </label>
        }
      </div>
      <tng-instant-checkout
        [gateways]="['razorpay', 'paypal', 'googlepay']"
        [amount]="49950"
        currency="INR"
        description="Order 1042"
        [customer]="{ name: 'Asha Rao', email: 'asha@example.com', phone: '+919800000000' }"
        [adapters]="mocks"
        [createOrder]="createOrder"
        (paid)="log('paid', $event.gateway + ' ' + $event.reference)"
        (failed)="log('failed', $event.gateway + ' ' + $event.code)"
        (cancelled)="log('cancelled', $event.gateway)"
        (stateChange)="log('state', $event.previous + ' to ' + $event.state)"
      />
      <ol class="events" [attr.aria-label]="'instant-checkout.flow.eventLog' | t">
        @for (e of events(); track e.n) {
          <li><b>{{ e.kind }}</b> {{ e.text }}</li>
        } @empty {
          <li class="muted">{{ 'instant-checkout.flow.clickHint' | t }}</li>
        }
      </ol>
      <p class="muted">{{ 'instant-checkout.flow.orders' | t: { count: orders() } }}</p>
      </div>
    </web-demo>

    <h2>{{ 'instant-checkout.live.heading' | t }}</h2>
    <p [tHtml]="'instant-checkout.live.intro'"></p>
    <web-demo [title]="'instant-checkout.live.title' | t" [code]="liveCode" [ts]="liveTs">
      <div class="col">
        <div class="live__pick" role="radiogroup" [attr.aria-label]="'instant-checkout.live.gateway' | t">
          @for (g of liveGateways; track g.id) {
            <label class="force__opt">
              <input type="radio" name="livegw" [value]="g.id" [checked]="liveGw() === g.id" (change)="pickLive(g.id)" />
              <span>{{ g.label | t }}</span>
            </label>
          }
        </div>
        <label class="live__field">
          <span>{{ (liveGw() === 'razorpay' ? 'instant-checkout.live.razorpayField' : 'instant-checkout.live.paypalField') | t }}</span>
          <input
            class="live__input"
            type="text"
            autocomplete="off"
            spellcheck="false"
            [placeholder]="liveGw() === 'razorpay' ? 'rzp_test_...' : ('instant-checkout.live.paypalPlaceholder' | t)"
            [value]="liveKey()"
            (input)="liveKey.set($any($event.target).value.trim())"
            [attr.aria-invalid]="liveError() ? 'true' : null"
          />
        </label>
        @if (liveGw() === 'paypal') {
          <label class="live__ok">
            <input type="checkbox" [checked]="sandboxOk()" (change)="sandboxOk.set($any($event.target).checked)" />
            <span [tHtml]="'instant-checkout.live.sandboxOk'"></span>
          </label>
        }
        @if (liveError()) {
          <p class="bad" role="alert">{{ liveError() | t }}</p>
        }
        @if (liveReady()) {
          @for (k of [liveKey() + liveGw()]; track k) {
            <tng-instant-checkout
              [gateways]="[liveGw()]"
              [amount]="liveGw() === 'razorpay' ? 49950 : 1999"
              [currency]="liveGw() === 'razorpay' ? 'INR' : 'USD'"
              description="TesseraNG demo order"
              [config]="liveConfig()"
              [createOrder]="localOrder"
              (paid)="log('paid', $event.gateway + ' ' + $event.reference)"
              (failed)="log('failed', $event.gateway + ' ' + $event.code)"
              (cancelled)="log('cancelled', $event.gateway)"
            />
          }
        } @else if (!liveError()) {
          <p class="muted">{{ 'instant-checkout.live.enter' | t }}</p>
        }
        <p class="muted">{{ 'instant-checkout.live.note' | t }}</p>
        <ol class="events" [attr.aria-label]="'instant-checkout.live.eventLog' | t">
          @for (e of events(); track e.n) {
            <li><b>{{ e.kind }}</b> {{ e.text }}</li>
          } @empty {
            <li class="muted">{{ 'instant-checkout.live.events' | t }}</li>
          }
        </ol>
      </div>
    </web-demo>

    <web-demo [title]="'instant-checkout.invoice.title' | t" [code]="formCode" [ts]="formTs">
      <div class="col">
      <tng-line-items [(items)]="invoice" currency="EUR" locale="en-IE" [taxRates]="[0, 9, 23]" [showShipping]="false" [showOrderDiscount]="false" (totalsChange)="totals.set($event)" />
      <div class="pay">
        <p class="pay__total" [tHtml]="'instant-checkout.invoice.due'" [tHtmlParams]="{ value: dueText() }"></p>
        <tng-instant-checkout
          [gateways]="['razorpay', 'paypal']"
          [amount]="totals()?.total ?? 0"
          currency="EUR"
          description="Invoice 2026-118"
          layout="inline"
          [adapters]="mocks"
          [createOrder]="createOrder"
          (paid)="paidGateway.set($event.gateway)"
        />
        @if (paidGateway()) {
          <p class="muted">{{ 'instant-checkout.invoice.paid' | t: { gateway: paidGateway() } }}</p>
        }
      </div>
      </div>
    </web-demo>

    <web-demo [title]="'instant-checkout.upi.title' | t" [code]="upiCode" [ts]="upiTs">
      <div class="col">
      <p class="muted">{{ 'instant-checkout.upi.note' | t }}</p>
      <tng-instant-checkout
        [gateways]="['upi']"
        [amount]="129900"
        currency="INR"
        description="Order 1043"
        [config]="{ upi: { vpa: 'coffeeco@examplebank', payeeName: 'Coffee and Co', confirm: confirmUpi } }"
        [createOrder]="createOrder"
        (paid)="upiNote.set({ key: 'instant-checkout.upi.confirmed', value: $event.reference })"
        (cancelled)="upiNote.set({ key: 'instant-checkout.upi.cancelled', value: '' })"
        (failed)="upiNote.set({ key: 'instant-checkout.upi.failed', value: $event.code })"
      />
      @if (upiNote(); as note) {
        <p class="muted">{{ note.key | t: { value: note.value } }}</p>
      }
      </div>
    </web-demo>

    <web-demo [title]="'instant-checkout.styles.title' | t" [code]="styleCode">
      <div class="col">
      <h3 class="sub">{{ 'instant-checkout.styles.stacked' | t }}</h3>
      <tng-instant-checkout [gateways]="['razorpay', 'paypal', 'googlepay']" [amount]="1999" currency="USD" [adapters]="mocks" [createOrder]="createOrder" />
      <h3 class="sub">{{ 'instant-checkout.styles.inline' | t }}</h3>
      <tng-instant-checkout layout="inline" [gateways]="['razorpay', 'paypal', 'googlepay']" [amount]="1999" currency="USD" [adapters]="mocks" [createOrder]="createOrder" />
      <h3 class="sub">{{ 'instant-checkout.styles.disabled' | t }}</h3>
      <tng-instant-checkout
        [gateways]="['razorpay']"
        [amount]="1999"
        currency="USD"
        [disabled]="true"
        [adapters]="mocks"
        [labels]="{ payWith: 'Pagar con {gateway}', group: 'Pago' }"
        [createOrder]="createOrder"
      />
      <h3 class="sub">{{ 'instant-checkout.styles.unregistered' | t }}</h3>
      <tng-instant-checkout [gateways]="['razorpay', 'cashfree']" [amount]="1999" currency="USD" [adapters]="mocks" [createOrder]="createOrder" />
      </div>
    </web-demo>
    <p>{{ 'instant-checkout.styles.note' | t }}</p>

    <h2>{{ 'instant-checkout.wiring.heading' | t }}</h2>
    <p>{{ 'instant-checkout.wiring.note' | t }}</p>
    <tng-code-block [code]="wiringCode" language="ts" />

    <h2>{{ 'instant-checkout.server.heading' | t }}</h2>
    <p>{{ 'instant-checkout.server.intro' | t }}</p>
    <h3>{{ 'instant-checkout.server.create' | t }}</h3>
    <tng-code-block [code]="serverOrderCode" language="ts" />
    <h3>{{ 'instant-checkout.server.razorpay' | t }}</h3>
    <tng-code-block [code]="serverRazorpay" language="ts" />
    <h3>{{ 'instant-checkout.server.paypal' | t }}</h3>
    <tng-code-block [code]="serverPaypal" language="ts" />
    <h3>{{ 'instant-checkout.server.stripe' | t }}</h3>
    <tng-code-block [code]="serverStripe" language="ts" />
    <h3>{{ 'instant-checkout.server.wallet' | t }}</h3>
    <tng-code-block [code]="serverWallet" language="ts" />
    <h3>{{ 'instant-checkout.server.upi' | t }}</h3>
    <tng-code-block [code]="serverUpi" language="ts" />

    <h2>{{ 'instant-checkout.csp.heading' | t }}</h2>
    <p>{{ 'instant-checkout.csp.intro' | t }}</p>
    <ul>
      <li [tHtml]="'instant-checkout.csp.razorpay'"></li>
      <li [tHtml]="'instant-checkout.csp.paypal'"></li>
      <li [tHtml]="'instant-checkout.csp.stripe'"></li>
      <li [tHtml]="'instant-checkout.csp.google'"></li>
      <li [tHtml]="'instant-checkout.csp.apple'"></li>
      <li [tHtml]="'instant-checkout.csp.upi'"></li>
    </ul>

    <h2>{{ 'instant-checkout.adapter.heading' | t }}</h2>
    <p [tHtml]="'instant-checkout.adapter.intro'"></p>
    <tng-code-block [code]="adapterCode" language="ts" />

    <h2>{{ 'instant-checkout.states.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'instant-checkout.states.flow'"></li>
      <li [tHtml]="'instant-checkout.states.second'"></li>
      <li [tHtml]="'instant-checkout.states.reject'"></li>
      <li>{{ 'instant-checkout.states.blocked' | t }}</li>
      <li>{{ 'instant-checkout.states.destroyed' | t }}</li>
    </ul>

    <h2>{{ 'instant-checkout.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'instant-checkout.a11y.group'"></li>
      <li [tHtml]="'instant-checkout.a11y.buttons'"></li>
      <li>{{ 'instant-checkout.a11y.upi' | t }}</li>
      <li [tHtml]="'instant-checkout.a11y.targets'"></li>
    </ul>
  `,
  styles: `
    .col { display: flex; flex: 1 1 100%; flex-direction: column; gap: 0.75rem; min-width: 0; width: 100%; }
    .col > * { min-width: 0; }
    .bad { margin: 0; color: var(--tng-danger); font-size: 0.85rem; }
    .live__pick { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; }
    .live__field { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.8125rem; font-weight: 600; color: var(--tng-text-muted); }
    .live__input { box-sizing: border-box; width: 100%; max-width: 32rem; height: 2.25rem; padding: 0 0.7rem; border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius-sm); background: var(--tng-surface); color: var(--tng-text); font: 0.875rem ui-monospace, Consolas, monospace; }
    .live__input[aria-invalid='true'] { border-color: var(--tng-danger); }
    .live__ok { display: flex; align-items: flex-start; gap: 0.5rem; font-size: 0.85rem; }
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.75rem 0 0; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
    .sub { font-size: 0.95rem; margin: 1rem 0 0.5rem; }
    .warn {
      margin: 1rem 0;
      padding: 0.9rem 1.1rem;
      border: 1px solid color-mix(in srgb, var(--tng-warning) 55%, var(--tng-border));
      border-left-width: 5px;
      border-radius: var(--tng-radius);
      background: color-mix(in srgb, var(--tng-warning) 9%, var(--tng-surface));
    }
    .warn ul { margin: 0.5rem 0 0; }
    .force { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; align-items: center; margin-bottom: 1rem; font-size: 0.9rem; }
    .force__label { font-weight: 600; }
    .force__opt { display: inline-flex; align-items: center; gap: 0.35rem; min-height: 2rem; cursor: pointer; }
    .events { margin: 0.8rem 0 0; padding: 0.6rem 0.75rem 0.6rem 1.8rem; max-height: 9rem; overflow: auto; border: 1px dashed var(--tng-border-strong); border-radius: var(--tng-radius); font-size: 0.8rem; font-family: ui-monospace, monospace; overflow-wrap: anywhere; }
    .pay { max-width: 26rem; margin-top: 1rem; margin-left: auto; }
    .pay__total { margin: 0 0 0.6rem; text-align: right; }
    @media (max-width: 40rem) { .pay { max-width: none; } }
  `,
})
export class InstantCheckoutPage {
  protected readonly outcomes: { id: TngPayMockBehavior; label: string }[] = [
    { id: 'success', label: 'instant-checkout.flow.outcomes.success' },
    { id: 'decline', label: 'instant-checkout.flow.outcomes.decline' },
    { id: 'cancel', label: 'instant-checkout.flow.outcomes.cancel' },
    { id: 'error', label: 'instant-checkout.flow.outcomes.error' },
    { id: 'slow', label: 'instant-checkout.flow.outcomes.slow' },
  ];
  protected readonly behavior = signal<TngPayMockBehavior>('success');
  protected readonly events = signal<{ n: number; kind: string; text: string }[]>([]);
  protected readonly orders = signal(0);
  protected readonly upiNote = signal<{ key: string; value: string } | null>(null);
  protected readonly paidGateway = signal('');
  protected readonly totals = signal<TngLineTotalsResult | null>(null);
  protected readonly invoice = signal<TngLineItem[]>([
    { description: 'Design review', quantity: 3, unitPrice: 95, taxRate: 23, discount: null },
    { description: 'Hosting, annual', quantity: 1, unitPrice: 240, taxRate: 23, discount: null },
  ]);
  protected readonly dueText = computed(() => {
    const t = this.totals()?.total ?? 0;
    return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(t / 100);
  });

  private n = 0;
  /** Mock gateways standing in for the real ones. They win over the built-in adapters of the same id. */
  protected readonly mocks: TngGatewayAdapter[] = [
    tngPayMockAdapter({ id: 'razorpay', label: 'Razorpay', behavior: () => this.behavior(), delayMs: 600 }),
    tngPayMockAdapter({ id: 'paypal', label: 'PayPal', behavior: () => this.behavior(), delayMs: 600 }),
    tngPayMockAdapter({ id: 'googlepay', label: 'Google Pay', behavior: () => this.behavior(), delayMs: 600 }),
  ];

  /** Stands in for your server: it would create the order with the gateway and return its payload. */
  protected readonly liveGateways = [
    { id: 'razorpay', label: 'instant-checkout.live.gateways.razorpay' },
    { id: 'paypal', label: 'instant-checkout.live.gateways.paypal' },
  ];
  protected readonly liveGw = signal<'razorpay' | 'paypal'>('razorpay');
  protected readonly liveKey = signal('');
  protected readonly sandboxOk = signal(false);

  protected readonly liveError = computed(() => {
    const k = this.liveKey();
    if (!k) return '';
    if (this.liveGw() === 'razorpay') {
      if (k.startsWith('rzp_live_')) return 'instant-checkout.live.errors.liveKey';
      if (!/^rzp_test_[A-Za-z0-9]{6,}$/.test(k)) return 'instant-checkout.live.errors.razorpayFormat';
      return '';
    }
    return /^[A-Za-z0-9_-]{20,120}$/.test(k) ? '' : 'instant-checkout.live.errors.paypalFormat';
  });

  protected readonly liveReady = computed(() => !!this.liveKey() && !this.liveError() && (this.liveGw() === 'razorpay' || this.sandboxOk()));

  protected readonly liveConfig = computed<Record<string, TngGatewayConfig>>(() => {
    const cfg: Record<string, TngGatewayConfig> = {};
    if (this.liveGw() === 'razorpay') cfg['razorpay'] = { key: this.liveKey(), clientOrder: true } as TngGatewayConfig;
    else cfg['paypal'] = { clientId: this.liveKey(), clientOrder: true } as TngGatewayConfig;
    return cfg;
  });

  protected pickLive(id: string): void {
    this.liveGw.set(id as 'razorpay' | 'paypal');
    this.liveKey.set('');
    this.sandboxOk.set(false);
  }

  /** Demo only: no server, so there is no order to fetch. The adapters create it from the amount shown (see the note above). */
  protected readonly localOrder = async (): Promise<unknown> => ({});

  protected readonly createOrder = async (r: TngPayOrderRequest): Promise<unknown> => {
    await sleep(400);
    this.orders.update((v) => v + 1);
    this.log('order', r.gateway + ' ' + r.amount + ' ' + r.currency + ' key ...' + r.idempotencyKey.slice(-6));
    return { id: 'ord_' + r.idempotencyKey.slice(-6), reference: 'DEMO' + r.idempotencyKey.slice(-6).toUpperCase() };
  };

  /** Stands in for your server polling the bank for a UPI payment. */
  protected readonly confirmUpi = async (order: unknown): Promise<{ reference: string }> => {
    await sleep(800);
    return { reference: String((order as { reference?: string }).reference ?? 'UPI') };
  };

  protected log(kind: string, text: string): void {
    this.events.update((e) => [{ n: ++this.n, kind, text }, ...e].slice(0, 30));
  }

  protected readonly liveCode = `<tng-instant-checkout
  [gateways]="['razorpay']"
  [amount]="49950" currency="INR"
  [config]="{ razorpay: { key: 'rzp_test_xxxxxxxx', clientOrder: true } }"
  [createOrder]="localOrder"
  (paid)="verifyOnServer($event)" />`;
  protected readonly liveTs = `// Demo only. clientOrder works with a Razorpay TEST key (a live key is refused) and, for PayPal, a sandbox client id:
// the browser creates the order from the amount shown. In a shop, drop clientOrder: your server creates the order
// (Razorpay Orders API, PayPal Orders v2), returns { id }, and verifies the signature or captures after (paid).
localOrder = async () => ({});`;
  protected readonly flowCode = `<tng-instant-checkout
  [gateways]="['razorpay', 'paypal', 'googlepay']"
  [amount]="49950" currency="INR" description="Order 1042"
  [customer]="{ name: 'Asha Rao', email: 'asha@example.com', phone: '+919800000000' }"
  [createOrder]="createOrder"
  (paid)="onPaid($event)"
  (failed)="onFailed($event)"
  (cancelled)="onCancelled($event)"
  (stateChange)="state.set($event.state)"
/>`;
  protected readonly flowTs = `import { Component } from '@angular/core';
import { TngInstantCheckout, TngPayOrderRequest, TngPayPaid } from 'tesserang/payments';

@Component({ imports: [TngInstantCheckout], template: \`<!-- the HTML tab -->\` })
export class Pay {
  // Ask YOUR server for an order. It decides the amount and talks to the gateway with the secret key.
  createOrder = (r: TngPayOrderRequest) =>
    fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': r.idempotencyKey },
      body: JSON.stringify({ gateway: r.gateway, cartId: this.cartId }), // send the cart, not the amount
    }).then((res) => (res.ok ? res.json() : Promise.reject(res.status)));

  onPaid(e: TngPayPaid) {
    // NOT proof of payment: send it to the server, which verifies the signature or capture.
    fetch('/api/orders/verify', { method: 'POST', body: JSON.stringify({ gateway: e.gateway, payload: e.payload }) });
  }
}`;

  protected readonly formCode = `<tng-line-items [(items)]="invoice" currency="EUR" (totalsChange)="totals.set($event)" />

<tng-instant-checkout
  [gateways]="['razorpay', 'paypal']"
  [amount]="totals()?.total ?? 0"
  currency="EUR" layout="inline"
  [createOrder]="createOrder"
  (paid)="verify($event)"
/>`;
  protected readonly formTs = `totals = signal<TngLineTotalsResult | null>(null);
// totals().total is in minor units (cents), which is what [amount] wants.
// It is only what the customer sees. The server must recompute it from the invoice lines.`;

  protected readonly upiCode = `<tng-instant-checkout
  [gateways]="['upi']" [amount]="129900" currency="INR"
  [config]="{ upi: { vpa: 'coffeeco@examplebank', payeeName: 'Coffee and Co', confirm: confirmUpi } }"
  [createOrder]="createOrder"
  (paid)="done($event)"
/>`;
  protected readonly upiTs = `// A UPI app returns nothing to the page, so confirmation MUST come from your server.
confirmUpi = (order: unknown) =>
  fetch('/api/upi/wait?ref=' + encodeURIComponent((order as { reference: string }).reference))
    .then((r) => (r.ok ? r.json() : Promise.reject())); // resolve { reference } when the bank confirmed
// Without confirm, paid arrives with payload.confirmed === false: the customer only says they paid.`;

  protected readonly styleCode = `<tng-instant-checkout layout="inline" [gateways]="['razorpay', 'paypal', 'googlepay']" [amount]="1999" currency="USD" [createOrder]="createOrder" />

<tng-instant-checkout
  [gateways]="['razorpay']" [amount]="1999" currency="USD" [disabled]="true"
  [labels]="{ payWith: 'Pagar con {gateway}', group: 'Pago' }"
  [createOrder]="createOrder"
/>`;

  protected readonly wiringCode = `// Public settings only. Secrets live on your server.
import { inject } from '@angular/core';
import { TngPaymentGateways } from 'tesserang/payments';

// 1. Optional: register an adapter of your own (Cashfree, PayU, Adyen...).
inject(TngPaymentGateways).register(myAdapter);

// 2. Use the built-in ones by id, with public keys in config.
const config = {
  razorpay: { key: 'rzp_live_xxxxxxxx', themeColor: '#0369a1', merchantName: 'Coffee and Co' },
  paypal: { clientId: 'AXxxxxxxxx', intent: 'capture', locale: 'en_US' },
  googlepay: {
    environment: 'live', // 'test' while developing
    merchantId: '01234567890123456789',
    merchantName: 'Coffee and Co',
    countryCode: 'IN',
    // exactly what your payment gateway documents for Google Pay:
    tokenizationSpecification: { type: 'PAYMENT_GATEWAY', parameters: { gateway: 'yourgateway', gatewayMerchantId: 'xxxx' } },
    authorize: (paymentData, order) => api.chargeWalletToken(paymentData, order), // true when the server charged it
  },
  applepay: {
    merchantName: 'Coffee and Co',
    countryCode: 'IN',
    validateMerchant: (validationUrl) => api.validateApplePay(validationUrl), // your server talks to Apple
    authorize: (payment, order) => api.chargeWalletToken(payment, order),
  },
  upi: { vpa: 'coffeeco@examplebank', payeeName: 'Coffee and Co', confirm: (order) => api.waitForUpi(order) },
  stripe: {}, // Checkout redirect: your server returns { url } of a Checkout Session
};

// 3. What createOrder must return for each gateway:
//   razorpay  { id: 'order_xxx', amount?: 49950, currency?: 'INR' }
//   paypal    { id: 'ORDER-ID' }                      (created with the Orders API on your server)
//   stripe    { url: 'https://checkout.stripe.com/c/pay/cs_...' }
//   googlepay { id?: 'txn_1', totalPrice?: '499.50' }    applepay { id?: 'txn_1' }
//   upi       { reference: 'ORD1042', amount?: 49950, note?: 'Order 1042' }`;

  protected readonly serverOrderCode = `// EXAMPLE ONLY (Node/Express pseudo-code). No secrets here: keys come from the environment.
app.post('/api/orders', requireLogin, async (req, res) => {
  const cart = await db.carts.find(req.body.cartId, req.user.id);
  const amount = priceCart(cart);                       // the server decides the amount, in minor units
  const key = req.get('Idempotency-Key');
  const existing = await db.orders.findByKey(key);       // same key, same order: never create twice
  if (existing) return res.json(existing.gatewayPayload);

  let payload;
  switch (req.body.gateway) {
    case 'razorpay': payload = await razorpay.orders.create({ amount, currency: cart.currency, receipt: cart.id }); break;
    case 'paypal':   payload = await paypalCreateOrder(amount, cart.currency); break;   // Orders API
    case 'stripe':   payload = { url: (await stripeCheckoutSession(cart, amount)).url }; break;
    default:         return res.status(400).end();
  }
  await db.orders.save({ key, cartId: cart.id, amount, gateway: req.body.gateway, status: 'pending' });
  res.json(payload);
});`;

  protected readonly serverRazorpay = `// EXAMPLE ONLY. The paid payload holds razorpay_order_id, razorpay_payment_id and razorpay_signature.
import crypto from 'node:crypto';

app.post('/api/orders/verify', async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body.payload;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)         // secret stays on the server
    .update(razorpay_order_id + '|' + razorpay_payment_id)
    .digest('hex');
  const ok = expected.length === razorpay_signature.length
    && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature));
  if (!ok) return res.status(400).json({ verified: false });
  await fulfilOrderOnce(razorpay_order_id);                          // idempotent; also confirm with the webhook
  res.json({ verified: true });
});`;

  protected readonly serverPaypal = `// EXAMPLE ONLY. The paid payload holds orderID. The browser never captures.
app.post('/api/orders/verify', async (req, res) => {
  const orderId = req.body.payload.orderID;
  const order = await paypalApi('POST', '/v2/checkout/orders/' + orderId + '/capture'); // intent=capture
  const unit = order.purchase_units[0].payments.captures[0];
  const mine = await db.orders.findByGatewayId(orderId);
  const ok = order.status === 'COMPLETED' && unit.status === 'COMPLETED'
    && unit.amount.value === mine.amountDecimal && unit.amount.currency_code === mine.currency;
  if (!ok) return res.status(400).json({ verified: false });
  await fulfilOrderOnce(mine.id);
  res.json({ verified: true });
});`;

  protected readonly serverStripe = `// EXAMPLE ONLY. The customer returns to your success URL, but only the signed webhook counts.
app.post('/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.get('Stripe-Signature'), process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return res.status(400).end();
  }
  if (event.type === 'checkout.session.completed' && event.data.object.payment_status === 'paid') {
    await fulfilOrderOnce(event.data.object.client_reference_id);
  }
  res.json({ received: true });
});`;

  protected readonly serverWallet = `// EXAMPLE ONLY. authorize(token, order) in the config calls this. The token is sensitive: never log it.
app.post('/api/wallet/charge', async (req, res) => {
  const order = await db.orders.find(req.body.orderId, req.user.id);
  const charge = await gateway.charge({
    token: req.body.token,           // Google Pay paymentData or Apple Pay payment token
    amount: order.amount,            // from the database, not from the request
    currency: order.currency,
    idempotencyKey: order.key,
  });
  if (charge.status !== 'succeeded') return res.status(402).json({ ok: false });
  await fulfilOrderOnce(order.id);
  res.json({ ok: true });
});`;

  protected readonly serverUpi = `// EXAMPLE ONLY. The page can only ask; the bank or your PSP tells the server.
app.post('/webhooks/psp-upi', verifyPspSignature, async (req, res) => {
  const { reference, status, amount } = req.body;
  const order = await db.orders.findByReference(reference);
  if (status === 'SUCCESS' && amount === order.amount) await markPaid(order.id);
  res.end();
});

app.get('/api/upi/wait', requireLogin, async (req, res) => {   // used by confirm(order) in the config
  const order = await waitUntilPaidOrTimeout(req.query.ref, 120_000);
  order ? res.json({ reference: order.reference }) : res.status(408).end();
});`;

  protected readonly adapterCode = `import { TngGatewayAdapter, TngPaymentGateways } from 'tesserang/payments';

const cashfree: TngGatewayAdapter = {
  id: 'cashfree',
  label: 'Cashfree',
  loadSdk: (c) => c.loadScript('https://sdk.cashfree.com/js/v3/cashfree.js'),   // origin must be allowed first
  isAvailable: (c) => typeof c.window?.['Cashfree'] === 'function',
  async open(ctx) {
    const order = (await ctx.requestOrder()) as { sessionId: string };          // once per attempt, guarded
    const cashfree = ctx.window!['Cashfree']({ mode: ctx.config.environment === 'live' ? 'production' : 'sandbox' });
    const result = await cashfree.checkout({ paymentSessionId: order.sessionId, redirectTarget: '_modal' });
    if (result.error) return { status: 'failed', code: 'cashfree', message: 'The payment failed.' };
    ctx.processing();
    return { status: 'paid', reference: order.sessionId, payload: result };
  },
};

const gateways = inject(TngPaymentGateways);
gateways.allowScriptOrigin('https://sdk.cashfree.com'); // https only
gateways.register(cashfree);
// then: <tng-instant-checkout [gateways]="['cashfree']" ... />`;
}
