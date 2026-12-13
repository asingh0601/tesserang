import { Component, computed, signal } from '@angular/core';
import { TngCodeBlock } from 'tesserang';
import { TngGatewayAdapter, TngGatewayConfig, TngInstantCheckout, TngLineItem, TngLineItems, TngLineTotalsResult, TngPayMockBehavior, TngPayOrderRequest, tngPayMockAdapter } from 'tesserang/payments';
import { DemoBlock } from '../shared/demo-block';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

@Component({
  imports: [TngInstantCheckout, TngLineItems, TngCodeBlock, DemoBlock],
  template: `
    <h1>Instant checkout</h1>
    <p class="lead">
      Pay buttons for Razorpay, PayPal, Stripe, Google Pay, Apple Pay and UPI behind one component. Your server creates the order,
      the gateway's own window or button takes the payment, and the component reports <code>paid</code>, <code>failed</code> or
      <code>cancelled</code>. The library never sees a card number or a secret and has no dependencies. Other gateways plug in as
      adapters.
    </p>

    <aside class="warn" role="note" aria-label="Security">
      <strong>Read this before you ship</strong>
      <ul>
        <li><strong>The <code>paid</code> event is NOT proof of payment.</strong> It only says the gateway's browser code reported success, and anyone can fake that in the console. Verify the signature, the capture or the webhook on your server before you fulfil the order.</li>
        <li><strong>The amount you show is display only.</strong> Your server decides the amount when it creates the order; never trust the amount the browser sends.</li>
        <li><strong>Never put a secret key in the browser</strong> (not in <code>config</code>, not in the bundle). Only public keys and client ids belong there.</li>
        <li>Scripts load only from an allowlist of official https origins, once, with a timeout. There is no way to load a script from a URL a user supplied.</li>
        <li>The library does not log payloads, because they can hold personal data or wallet tokens. Please do not either.</li>
        <li>These demos run against a <strong>mock gateway</strong>. Real gateways need your own keys and a Content Security Policy that allows them (see below), so the real flows were not exercised on this page.</li>
      </ul>
    </aside>

    <web-demo title="The full flow against a mock gateway" [code]="flowCode" [ts]="flowTs">
      <div class="col">
      <div class="force" role="group" aria-label="Outcome the mock gateway will produce">
        <span class="force__label">Next payment ends in:</span>
        @for (o of outcomes; track o.id) {
          <label class="force__opt">
            <input type="radio" name="outcome" [value]="o.id" [checked]="behavior() === o.id" (change)="behavior.set(o.id)" />
            <span>{{ o.label }}</span>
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
      <ol class="events" aria-label="Event log">
        @for (e of events(); track e.n) {
          <li><b>{{ e.kind }}</b> {{ e.text }}</li>
        } @empty {
          <li class="muted">Click a button. Try a second click while it works: nothing happens and the order is created once.</li>
        }
      </ol>
      <p class="muted">Orders created by the fake server: {{ orders() }}. Press a button twice quickly and this still goes up by one.</p>
      </div>
    </web-demo>

    <h2>Try the real gateway with your own test keys</h2>
    <p>
      This demo opens the actual Razorpay or PayPal checkout page, in test mode only. Nothing is stored or sent anywhere except to the
      gateway's own script. You need your own <b>Razorpay test key id</b> (starts with <code>rzp_test_</code>) or your own
      <b>PayPal sandbox client id</b>. Live keys are refused. Use the gateway's test cards or the sandbox buyer account; never a real card.
    </p>
    <web-demo title="Real Razorpay test or PayPal sandbox checkout" [code]="liveCode" [ts]="liveTs">
      <div class="col">
        <div class="live__pick" role="radiogroup" aria-label="Gateway">
          @for (g of liveGateways; track g.id) {
            <label class="force__opt">
              <input type="radio" name="livegw" [value]="g.id" [checked]="liveGw() === g.id" (change)="pickLive(g.id)" />
              <span>{{ g.label }}</span>
            </label>
          }
        </div>
        <label class="live__field">
          <span>{{ liveGw() === 'razorpay' ? 'Razorpay test key id' : 'PayPal sandbox client id' }}</span>
          <input
            class="live__input"
            type="text"
            autocomplete="off"
            spellcheck="false"
            [placeholder]="liveGw() === 'razorpay' ? 'rzp_test_...' : 'Client id of a sandbox app'"
            [value]="liveKey()"
            (input)="liveKey.set($any($event.target).value.trim())"
            [attr.aria-invalid]="liveError() ? 'true' : null"
          />
        </label>
        @if (liveGw() === 'paypal') {
          <label class="live__ok">
            <input type="checkbox" [checked]="sandboxOk()" (change)="sandboxOk.set($any($event.target).checked)" />
            <span>This is a <b>sandbox</b> client id (from developer.paypal.com, Sandbox tab), not a live one.</span>
          </label>
        }
        @if (liveError()) {
          <p class="bad" role="alert">{{ liveError() }}</p>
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
          <p class="muted">Enter a key above to load the gateway.</p>
        }
        <p class="muted">
          Razorpay opens in test mode without a server order, using the amount shown. PayPal creates the sandbox order in the page. Both
          shortcuts exist only for demos: in a shop your server creates the order and verifies the payment, and the page never decides
          the amount.
        </p>
        <ol class="events" aria-label="Live event log">
          @for (e of events(); track e.n) {
            <li><b>{{ e.kind }}</b> {{ e.text }}</li>
          } @empty {
            <li class="muted">Events from the checkout appear here.</li>
          }
        </ol>
      </div>
    </web-demo>

    <web-demo title="A line-item summary feeding the checkout" [code]="formCode" [ts]="formTs">
      <div class="col">
      <tng-line-items [(items)]="invoice" currency="EUR" locale="en-IE" [taxRates]="[0, 9, 23]" [showShipping]="false" [showOrderDiscount]="false" (totalsChange)="totals.set($event)" />
      <div class="pay">
        <p class="pay__total">Amount due (display only): <strong>{{ dueText() }}</strong></p>
        <tng-instant-checkout
          [gateways]="['razorpay', 'paypal']"
          [amount]="totals()?.total ?? 0"
          currency="EUR"
          description="Invoice 2026-118"
          layout="inline"
          [adapters]="mocks"
          [createOrder]="createOrder"
          (paid)="paidNote.set('Reported paid through ' + $event.gateway + '. Waiting for the server to verify it.')"
        />
        @if (paidNote()) {
          <p class="muted">{{ paidNote() }}</p>
        }
      </div>
      </div>
    </web-demo>

    <web-demo title="UPI for India: link, QR code and phone button" [code]="upiCode" [ts]="upiTs">
      <div class="col">
      <p class="muted">This one is the real UPI adapter (it only builds a link and a QR code, it contacts nobody). The "I have paid" button asks a fake server to confirm.</p>
      <tng-instant-checkout
        [gateways]="['upi']"
        [amount]="129900"
        currency="INR"
        description="Order 1043"
        [config]="{ upi: { vpa: 'coffeeco@examplebank', payeeName: 'Coffee and Co', confirm: confirmUpi } }"
        [createOrder]="createOrder"
        (paid)="upiNote.set('Server confirmed: ' + $event.reference)"
        (cancelled)="upiNote.set('Cancelled')"
        (failed)="upiNote.set('Failed: ' + $event.code)"
      />
      @if (upiNote()) {
        <p class="muted">{{ upiNote() }}</p>
      }
      </div>
    </web-demo>

    <web-demo title="Layouts, button style and states" [code]="styleCode">
      <div class="col">
      <h3 class="sub">Stacked (default)</h3>
      <tng-instant-checkout [gateways]="['razorpay', 'paypal', 'googlepay']" [amount]="1999" currency="USD" [adapters]="mocks" [createOrder]="createOrder" />
      <h3 class="sub">Inline</h3>
      <tng-instant-checkout layout="inline" [gateways]="['razorpay', 'paypal', 'googlepay']" [amount]="1999" currency="USD" [adapters]="mocks" [createOrder]="createOrder" />
      <h3 class="sub">Disabled and translated texts</h3>
      <tng-instant-checkout
        [gateways]="['razorpay']"
        [amount]="1999"
        currency="USD"
        [disabled]="true"
        [adapters]="mocks"
        [labels]="{ payWith: 'Pagar con {gateway}', group: 'Pago' }"
        [createOrder]="createOrder"
      />
      <h3 class="sub">A listed gateway nobody registered</h3>
      <tng-instant-checkout [gateways]="['razorpay', 'cashfree']" [amount]="1999" currency="USD" [adapters]="mocks" [createOrder]="createOrder" />
      </div>
    </web-demo>
    <p>
      The buttons are neutral and labelled with text on purpose. They do not use any gateway's artwork. In production follow each
      gateway's branding guidelines or use the gateway's own rendered button: the PayPal and Google Pay adapters already do that, they
      draw the official button into the page for you.
    </p>

    <h2>Real gateway wiring</h2>
    <p>Code only: this site's security headers do not allow third-party gateway scripts, and a real flow needs your keys.</p>
    <tng-code-block [code]="wiringCode" language="ts" />

    <h2>Server-side verification (examples)</h2>
    <p>Pseudo-code for Node and Express, to show what must happen on your server. Replace the helper calls with your own, keep keys in environment variables, and treat every browser value as untrusted.</p>
    <h3>Create the order (all gateways): decide the amount here</h3>
    <tng-code-block [code]="serverOrderCode" language="ts" />
    <h3>Razorpay: verify the signature</h3>
    <tng-code-block [code]="serverRazorpay" language="ts" />
    <h3>PayPal: capture or check the order on the server</h3>
    <tng-code-block [code]="serverPaypal" language="ts" />
    <h3>Stripe: trust the webhook, not the redirect</h3>
    <tng-code-block [code]="serverStripe" language="ts" />
    <h3>Google Pay and Apple Pay: charge the token on the server</h3>
    <tng-code-block [code]="serverWallet" language="ts" />
    <h3>UPI: confirm from the bank callback or status API</h3>
    <tng-code-block [code]="serverUpi" language="ts" />

    <h2>Content Security Policy entries</h2>
    <p>Add only the gateways you use. A strict policy blocks their scripts, frames and connections otherwise, and the component then shows a "could not be loaded" note with a retry link.</p>
    <ul>
      <li><strong>Razorpay:</strong> <code>script-src https://checkout.razorpay.com</code>, <code>frame-src https://api.razorpay.com https://checkout.razorpay.com</code>, <code>connect-src https://api.razorpay.com https://lumberjack.razorpay.com</code>.</li>
      <li><strong>PayPal:</strong> <code>script-src https://www.paypal.com https://*.paypalobjects.com</code>, <code>frame-src https://www.paypal.com</code>, <code>connect-src https://www.paypal.com https://*.paypal.com</code>, <code>img-src https://*.paypalobjects.com</code>.</li>
      <li><strong>Stripe (Checkout redirect):</strong> no script runs on your page, so no <code>script-src</code> entry. It is a full-page redirect to <code>https://checkout.stripe.com</code>; if you set <code>navigate-to</code>, allow that host, and keep the success and cancel URLs on your own origin.</li>
      <li><strong>Google Pay:</strong> <code>script-src https://pay.google.com</code>, <code>frame-src https://pay.google.com</code>, <code>connect-src https://pay.google.com https://google.com/pay</code>, <code>img-src https://www.gstatic.com</code>.</li>
      <li><strong>Apple Pay:</strong> no script is loaded by the adapter; merchant validation happens on your server. Serve the domain verification file Apple asks for under <code>/.well-known/</code>.</li>
      <li><strong>UPI:</strong> nothing external. The QR code is drawn locally and the intent link opens the customer's UPI app.</li>
    </ul>

    <h2>Write your own adapter</h2>
    <p>An adapter is an object with an id, a label and either <code>open</code> (the component draws the button) or <code>render</code> (the gateway draws its own). Register it once at start-up, and allow the gateway's script origin if it needs a script.</p>
    <tng-code-block [code]="adapterCode" language="ts" />

    <h2>States, errors and timeouts</h2>
    <ul>
      <li><code>idle</code>, then <code>creating-order</code> (your <code>createOrder</code> runs), <code>awaiting-user</code> (the gateway window is open), <code>processing</code>, then <code>paid</code>, <code>failed</code> or <code>cancelled</code>. <code>stateChange</code> reports each step.</li>
      <li>A second click while busy does nothing and the same order is never created twice. <code>createOrder</code> receives an <code>idempotencyKey</code> that stays the same for one amount, currency and gateway until the payment is reported paid; pass it on to your gateway or save it with the order so a repeat cannot create a second one.</li>
      <li>If <code>createOrder</code> rejects, the payment fails with <code>order-failed</code>; if it takes longer than <code>orderTimeout</code> it fails with <code>order-timeout</code>. The server's own error text is never shown to the customer.</li>
      <li>Blocked, timed-out or missing scripts show a plain note with a "Retry loading" link, and a method the device cannot use (Apple Pay on Chrome, say) is hidden.</li>
      <li>Callbacks that arrive after the component is destroyed are ignored.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The group has an accessible name and <code>aria-busy</code> while a payment runs. A polite live region announces every step and the failure reason.</li>
      <li>Buttons are real buttons: Tab to reach them, Enter or Space to press. While busy they stay focusable and say <code>aria-disabled</code> instead of vanishing. Focus returns to the pressed button when the flow ends.</li>
      <li>The UPI panel moves focus to "I have paid", and its QR code has a text name. Gateway-drawn buttons (PayPal, Google Pay) follow those gateways' own accessibility.</li>
      <li>Targets are at least 44 px high, and the layout works at 390 px width. Colours come from the <code>--tng-*</code> tokens, so dark mode follows the theme.</li>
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
    { id: 'success', label: 'Success' },
    { id: 'decline', label: 'Decline' },
    { id: 'cancel', label: 'Cancel' },
    { id: 'error', label: 'Network error' },
    { id: 'slow', label: 'Slow (6 s)' },
  ];
  protected readonly behavior = signal<TngPayMockBehavior>('success');
  protected readonly events = signal<{ n: number; kind: string; text: string }[]>([]);
  protected readonly orders = signal(0);
  protected readonly upiNote = signal('');
  protected readonly paidNote = signal('');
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
    { id: 'razorpay', label: 'Razorpay (test)' },
    { id: 'paypal', label: 'PayPal (sandbox)' },
  ];
  protected readonly liveGw = signal<'razorpay' | 'paypal'>('razorpay');
  protected readonly liveKey = signal('');
  protected readonly sandboxOk = signal(false);

  protected readonly liveError = computed(() => {
    const k = this.liveKey();
    if (!k) return '';
    if (this.liveGw() === 'razorpay') {
      if (k.startsWith('rzp_live_')) return 'That is a live key. This demo accepts test keys only (rzp_test_...).';
      if (!/^rzp_test_[A-Za-z0-9]{6,}$/.test(k)) return 'A Razorpay test key id looks like rzp_test_ followed by letters and digits.';
      return '';
    }
    return /^[A-Za-z0-9_-]{20,120}$/.test(k) ? '' : 'A PayPal client id is a long string of letters, digits, dashes and underscores.';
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
