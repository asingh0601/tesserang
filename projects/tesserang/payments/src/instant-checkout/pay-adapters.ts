import { TngGatewayAdapter, TngGatewayConfig, TngGatewayContext, TngPayError, TngPayOutcome, tngPayMinorToDecimal, tngPayUpiLink } from './pay-core';

/*
 * Built-in adapters. None of them reads card data: each hands the customer to the gateway's own window, button or
 * redirect, and reports back what the gateway's browser code said. That is never proof of payment: verify on your server.
 * Each factory returns a fresh adapter, so apps can register a customised copy.
 */

type Rec = Record<string, any>;

function asRecord(order: unknown): Rec {
  if (order && typeof order === 'object') return order as Rec;
  throw new TngPayError('order-invalid', 'The server did not return an order.');
}

function pick(order: Rec, ...keys: string[]): string {
  for (const k of keys) if (typeof order[k] === 'string' && order[k]) return order[k] as string;
  throw new TngPayError('order-invalid', 'The order from the server is missing its id.');
}

function optionalId(order: Rec, ...keys: string[]): string {
  for (const k of keys) if (typeof order[k] === 'string' && order[k]) return order[k] as string;
  return '';
}

function need(config: TngGatewayConfig, key: string, what: string): string {
  const v = config[key];
  if (typeof v !== 'string' || !v) throw new TngPayError('config-missing', `${what} is not configured.`);
  return v;
}

/**
 * Razorpay Checkout (checkout.js). Config: `key` (public key id), `themeColor`, `merchantName`. The server order must
 * carry `id` (or `order_id`) and may carry `amount`. Needs CSP: script-src and frame-src https://checkout.razorpay.com,
 * connect-src https://api.razorpay.com https://lumberjack.razorpay.com.
 * The handler's `razorpay_payment_id`, `razorpay_order_id` and `razorpay_signature` arrive in `paid.payload`: send them
 * to your server and verify the HMAC signature there before fulfilling.
 *
 * @example
 * ```ts
 * <tng-instant-checkout [gateways]="['razorpay']" [config]="{ razorpay: { key: 'rzp_test_xxx', themeColor: '#0369a1' } }" ... />
 * ```
 */
export function tngPayRazorpayAdapter(): TngGatewayAdapter {
  return {
    id: 'razorpay',
    label: 'Razorpay',
    loadSdk: (c) => (need(c.config, 'key', 'The Razorpay key'), c.loadScript('https://checkout.razorpay.com/v1/checkout.js')),
    isAvailable: (c) => typeof c.window?.['Razorpay'] === 'function',
    open(ctx: TngGatewayContext): Promise<TngPayOutcome> {
      return (async () => {
        const order = asRecord(await ctx.requestOrder());
        const key = need(ctx.config, 'key', 'The Razorpay key');
        // `clientOrder` is for test mode only: Razorpay then opens without a server order, using the amount shown. Never use it with a
        // live key, because nothing then binds the payment to an amount your server decided.
        const clientOrder = ctx.config['clientOrder'] === true;
        if (clientOrder && !key.startsWith('rzp_test_')) throw new TngPayError('config-invalid', 'clientOrder works only with a Razorpay test key (rzp_test_...).');
        const orderId = clientOrder ? optionalId(order, 'id', 'order_id') : pick(order, 'id', 'order_id');
        const Razorpay = ctx.window?.['Razorpay'];
        if (typeof Razorpay !== 'function') throw new TngPayError('sdk-blocked', 'Razorpay is not available.');
        return new Promise<TngPayOutcome>((resolve) => {
          let lastFailure: TngPayOutcome | null = null;
          const options: Rec = {
            key,
            order_id: orderId || undefined,
            name: ctx.config.merchantName,
            description: ctx.request.description || undefined,
            prefill: { name: ctx.request.customer.name, email: ctx.request.customer.email, contact: ctx.request.customer.phone },
            theme: ctx.config.themeColor ? { color: ctx.config.themeColor } : undefined,
            handler: (r: Rec) => {
              ctx.processing();
              resolve({ status: 'paid', reference: String(r['razorpay_payment_id'] ?? orderId ?? ''), payload: r });
            },
            modal: { ondismiss: () => resolve(lastFailure ?? { status: 'cancelled' }) },
          };
          if (typeof order['amount'] === 'number') {
            options['amount'] = order['amount'];
            options['currency'] = order['currency'] ?? ctx.request.currency;
          } else if (clientOrder) {
            options['amount'] = ctx.request.amount;
            options['currency'] = ctx.request.currency;
          }
          const rzp = new Razorpay(options);
          // The customer may retry inside the window, so a failure only counts when the window is closed afterwards.
          rzp.on('payment.failed', (r: Rec) => {
            lastFailure = { status: 'failed', code: String(r['error']?.code ?? 'payment-failed'), message: String(r['error']?.description ?? 'The payment failed.') };
          });
          rzp.open();
        });
      })();
    },
  };
}

/**
 * PayPal JS SDK Buttons (PayPal draws the button). Config: `clientId`, `intent` (`capture` default or `authorize`),
 * `locale`, `style` (PayPal button style object), `clientOrder` (sandbox demos only: the browser creates the order). The server order must carry `id`. The adapter does NOT capture in the
 * browser: `paid.payload` holds `orderID`; your server captures or checks the order through the PayPal Orders API.
 * CSP: script-src, frame-src and connect-src https://www.paypal.com plus https://*.paypal.com. Currency and intent are
 * fixed when the SDK loads.
 *
 * @example
 * ```ts
 * <tng-instant-checkout [gateways]="['paypal']" [config]="{ paypal: { clientId: 'AX...', intent: 'capture' } }" ... />
 * ```
 */
export function tngPayPaypalAdapter(): TngGatewayAdapter {
  return {
    id: 'paypal',
    label: 'PayPal',
    loadSdk(c) {
      const params = new URLSearchParams({
        'client-id': need(c.config, 'clientId', 'The PayPal client id'),
        currency: c.currency.toUpperCase(),
        intent: c.config['intent'] === 'authorize' ? 'authorize' : 'capture',
        components: 'buttons',
      });
      if (c.config.locale) params.set('locale', c.config.locale);
      return c.loadScript(`https://www.paypal.com/sdk/js?${params.toString()}`);
    },
    isAvailable: (c) => typeof c.window?.['paypal']?.Buttons === 'function',
    render(host, ctx) {
      const paypal = ctx.window?.['paypal'];
      const buttons = paypal.Buttons({
        style: ctx.config['style'] ?? { layout: 'horizontal', height: 44, tagline: false },
        // `clientOrder` (sandbox only): PayPal creates the order in the browser from the amount shown, so no server is needed. A real shop
        // creates the order on its server, so the amount cannot be changed in the page.
        createOrder: async (_data: Rec, actions: Rec) => {
          const order = asRecord(await ctx.requestOrder());
          if (ctx.config['clientOrder'] === true) {
            const value = (ctx.request.amount / 100).toFixed(2);
            return actions['order'].create({ purchase_units: [{ description: ctx.request.description || undefined, amount: { currency_code: ctx.request.currency.toUpperCase(), value } }] });
          }
          return pick(order, 'id', 'orderID');
        },
        onApprove: (data: Rec) => {
          ctx.processing();
          ctx.finish({ status: 'paid', reference: String(data['orderID']), payload: { orderID: data['orderID'], payerID: data['payerID'] } });
        },
        onCancel: () => ctx.finish({ status: 'cancelled' }),
        onError: () => ctx.finish({ status: 'failed', code: 'paypal-error', message: 'PayPal could not complete the payment.' }),
      });
      if (typeof buttons.isEligible === 'function' && !buttons.isEligible()) return;
      void buttons.render(host);
      return () => {
        void buttons.close?.();
      };
    },
  };
}

/**
 * Stripe through Checkout redirect: the simplest safe option. Your server creates a Checkout Session and returns
 * `{ url }` (or `{ sessionUrl }`); the adapter checks the URL is https on checkout.stripe.com (more origins through
 * config `redirectOrigins`) and sends the customer there. No Stripe script runs on your page and no card field exists on
 * it. Success is known only on your return URL and through the `checkout.session.completed` webhook. Because the page
 * navigates away, no `paid` event is emitted. CSP: form-action and navigation to https://checkout.stripe.com only.
 *
 * @example
 * ```ts
 * <tng-instant-checkout [gateways]="['stripe']" [createOrder]="makeSession" ... />
 * ```
 */
export function tngPayStripeAdapter(): TngGatewayAdapter {
  return {
    id: 'stripe',
    label: 'Stripe',
    open(ctx) {
      return (async () => {
        const order = asRecord(await ctx.requestOrder());
        const url = pick(order, 'url', 'sessionUrl');
        let target: URL;
        try {
          target = new URL(url);
        } catch {
          throw new TngPayError('order-invalid', 'The checkout address from the server is not valid.');
        }
        const extra = Array.isArray(ctx.config['redirectOrigins']) ? (ctx.config['redirectOrigins'] as string[]) : [];
        const allowed = ['https://checkout.stripe.com', ...extra];
        if (target.protocol !== 'https:' || !allowed.includes(target.origin)) {
          throw new TngPayError('redirect-rejected', 'The checkout address is not on an allowed host.');
        }
        ctx.processing();
        const navigate = ctx.config['navigate'];
        const win = ctx.window;
        return new Promise<TngPayOutcome>((resolve) => {
          // Coming back through the back button restores the page from cache: treat that as a cancel.
          win?.addEventListener('pageshow', (e: Event) => (e as PageTransitionEvent).persisted && resolve({ status: 'cancelled' }), { once: true });
          if (typeof navigate === 'function') (navigate as (u: string) => void)(target.href);
          else win?.location.assign(target.href);
        });
      })();
    },
  };
}

function googleBase(config: TngGatewayConfig): Rec {
  const spec = config['tokenizationSpecification'];
  if (!spec || typeof spec !== 'object') throw new TngPayError('config-missing', 'The Google Pay tokenisation specification is not configured.');
  return {
    type: 'CARD',
    parameters: {
      allowedAuthMethods: config['allowedAuthMethods'] ?? ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
      allowedCardNetworks: config['allowedCardNetworks'] ?? ['MASTERCARD', 'VISA'],
    },
    tokenizationSpecification: spec,
  };
}

function googleClient(win: Rec | null, config: TngGatewayConfig): Rec {
  const g = win?.['google']?.payments?.api;
  if (!g) throw new TngPayError('sdk-blocked', 'Google Pay is not available.');
  return new g.PaymentsClient({ environment: config.environment === 'live' ? 'PRODUCTION' : 'TEST' });
}

/**
 * Google Pay (pay.google.com script, Google draws the button). Shown only where `isReadyToPay` says yes. Config:
 * `environment`, `merchantId`, `merchantName`, `countryCode`, `tokenizationSpecification` (the object your payment
 * gateway documents; passed through as is), optional `allowedCardNetworks`, `allowedAuthMethods`, `buttonType`, and
 * `authorize(token, order)` (async; your call that sends the token to your server to charge; return true on success).
 * The order from the server may carry `totalPrice` (a string): your server decides the amount. Without `authorize`, the
 * token comes back in `paid.payload.paymentData` and you must send it to your server yourself; "paid" then only means the
 * wallet approved it. CSP: script-src and frame-src https://pay.google.com, connect-src https://google.com/pay.
 *
 * @example
 * ```ts
 * config = { googlepay: { environment: 'test', merchantId: '0123', tokenizationSpecification: { type: 'PAYMENT_GATEWAY', parameters: { gateway: 'example', gatewayMerchantId: 'x' } } } };
 * ```
 */
export function tngPayGooglePayAdapter(): TngGatewayAdapter {
  return {
    id: 'googlepay',
    label: 'Google Pay',
    loadSdk: (c) => c.loadScript('https://pay.google.com/gp/p/js/pay.js'),
    async isAvailable(c) {
      const client = googleClient(c.window, c.config);
      const res = await client['isReadyToPay']({ apiVersion: 2, apiVersionMinor: 0, allowedPaymentMethods: [googleBase(c.config)] });
      return !!res?.result;
    },
    render(host, ctx) {
      const method = googleBase(ctx.config);
      const client = googleClient(ctx.window, ctx.config);
      const button = client['createButton']({
        buttonType: ctx.config['buttonType'] ?? 'pay',
        allowedPaymentMethods: [method],
        onClick: async () => {
          try {
            const order = (await ctx.requestOrder()) as Rec | null;
            const data = await client['loadPaymentData']({
              apiVersion: 2,
              apiVersionMinor: 0,
              allowedPaymentMethods: [method],
              merchantInfo: { merchantId: ctx.config['merchantId'], merchantName: ctx.config.merchantName },
              transactionInfo: {
                totalPriceStatus: 'FINAL',
                totalPrice: typeof order?.['totalPrice'] === 'string' ? order['totalPrice'] : tngPayMinorToDecimal(ctx.request.amount, ctx.request.currency),
                currencyCode: ctx.request.currency.toUpperCase(),
                countryCode: ctx.config['countryCode'] ?? 'US',
                transactionId: typeof order?.['id'] === 'string' ? order['id'] : undefined,
              },
            });
            ctx.processing();
            const authorize = ctx.config['authorize'];
            if (typeof authorize === 'function' && !(await (authorize as (t: unknown, o: unknown) => Promise<boolean>)(data, order))) {
              ctx.finish({ status: 'failed', code: 'wallet-declined', message: 'The payment was declined.' });
              return;
            }
            ctx.finish({ status: 'paid', reference: String(order?.['id'] ?? 'googlepay'), payload: { paymentData: data } });
          } catch (e) {
            const err = e as Rec;
            if (err?.['statusCode'] === 'CANCELED') ctx.finish({ status: 'cancelled' });
            else if (e instanceof TngPayError) {
              if (e.code !== 'busy' && e.code !== 'stale') ctx.finish({ status: 'failed', code: e.code, message: e.message });
            } else ctx.finish({ status: 'failed', code: 'googlepay-error', message: 'Google Pay could not complete the payment.' });
          }
        },
      }) as HTMLElement;
      host.appendChild(button);
      return () => button.remove();
    },
  };
}

/**
 * Apple Pay on the web (ApplePaySession, Safari and supported browsers only; hidden elsewhere). Config:
 * `merchantName`, `countryCode`, `supportedNetworks`, `validateMerchant(validationURL)` (REQUIRED, async: your server
 * validates with Apple and returns the merchant session; this never runs in the browser), optional `authorize(token,
 * order)` as for Google Pay. The session starts synchronously in the click, as Apple requires. Your server decides the
 * amount; the sheet shows the display amount. Without `authorize`, the token is in `paid.payload.payment`.
 *
 * @example
 * ```ts
 * config = { applepay: { merchantName: 'Coffee & Co', countryCode: 'IN', validateMerchant: (url) => api.validateApplePay(url) } };
 * ```
 */
export function tngPayApplePayAdapter(): TngGatewayAdapter {
  return {
    id: 'applepay',
    label: 'Apple Pay',
    isAvailable: (c) => {
      const S = c.window?.['ApplePaySession'];
      try {
        return !!S && typeof S.canMakePayments === 'function' && !!S.canMakePayments();
      } catch {
        return false;
      }
    },
    open(ctx) {
      // Everything up to session.begin() must stay synchronous so the click still counts as a user gesture.
      const S = ctx.window?.['ApplePaySession'];
      const validate = ctx.config['validateMerchant'];
      if (!S) return Promise.reject(new TngPayError('sdk-blocked', 'Apple Pay is not available.'));
      if (typeof validate !== 'function') return Promise.reject(new TngPayError('config-missing', 'Apple Pay needs a merchant validation function.'));
      const { currency, amount } = ctx.request;
      const session = new S(3, {
        countryCode: ctx.config['countryCode'] ?? 'US',
        currencyCode: currency.toUpperCase(),
        supportedNetworks: ctx.config['supportedNetworks'] ?? ['visa', 'masterCard', 'amex'],
        merchantCapabilities: ['supports3DS'],
        total: { label: ctx.config.merchantName ?? (ctx.request.description || 'Total'), amount: tngPayMinorToDecimal(amount, currency) },
      });
      return new Promise<TngPayOutcome>((resolve) => {
        let order: unknown = null;
        const fail = (code: string, message: string) => {
          try {
            session.abort();
          } catch {
            /* already closed */
          }
          resolve({ status: 'failed', code, message });
        };
        session.onvalidatemerchant = async (e: Rec) => {
          try {
            const [o, merchantSession] = await Promise.all([ctx.requestOrder(), (validate as (u: string) => Promise<unknown>)(String(e['validationURL']))]);
            order = o;
            session.completeMerchantValidation(merchantSession);
          } catch (err) {
            if (err instanceof TngPayError) fail(err.code, err.message);
            else fail('applepay-validation', 'Apple Pay could not be set up.');
          }
        };
        session.onpaymentauthorized = async (e: Rec) => {
          ctx.processing();
          try {
            const authorize = ctx.config['authorize'];
            const ok = typeof authorize === 'function' ? await (authorize as (t: unknown, o: unknown) => Promise<boolean>)(e['payment'], order) : true;
            session.completePayment(ok ? S.STATUS_SUCCESS : S.STATUS_FAILURE);
            resolve(ok ? { status: 'paid', reference: String((order as Rec | null)?.['id'] ?? 'applepay'), payload: { payment: e['payment'] } } : { status: 'failed', code: 'wallet-declined', message: 'The payment was declined.' });
          } catch {
            session.completePayment(S.STATUS_FAILURE);
            resolve({ status: 'failed', code: 'applepay-error', message: 'Apple Pay could not complete the payment.' });
          }
        };
        session.oncancel = () => resolve({ status: 'cancelled' });
        session.begin();
      });
    },
  };
}

/**
 * UPI for India: a `upi://pay` link shown as a QR code (scan with any UPI app) plus an "Open UPI app" button on touch
 * devices. Config: `vpa` (payee address, public), `payeeName`, `merchantCode`, and `confirm(order)` (async; your
 * call that asks your server whether the payment arrived, or polls, and returns `{ reference }` or throws). The order
 * from the server may carry `reference`, `note` and `amount` (paise). A UPI app returns nothing to the page, so
 * confirmation MUST come from your server (bank callback or status API): without `confirm` the adapter reports `paid`
 * with `payload.confirmed === false`, which only means the customer says they paid.
 *
 * @example
 * ```ts
 * config = { upi: { vpa: 'coffeeco@examplebank', payeeName: 'Coffee & Co', confirm: (order) => api.waitForUpi(order.reference) } };
 * ```
 */
export function tngPayUpiAdapter(): TngGatewayAdapter {
  return {
    id: 'upi',
    label: 'UPI',
    isAvailable: (c) => (c.currency.toUpperCase() === 'INR' ? true : false),
    open(ctx) {
      return (async () => {
        const order = (await ctx.requestOrder()) as Rec | null;
        const amount = typeof order?.['amount'] === 'number' ? (order['amount'] as number) : ctx.request.amount;
        const link = tngPayUpiLink({
          payeeAddress: need(ctx.config, 'vpa', 'The UPI address'),
          payeeName: (ctx.config['payeeName'] as string | undefined) ?? ctx.config.merchantName,
          amount,
          note: (order?.['note'] as string | undefined) ?? ctx.request.description,
          reference: order?.['reference'] as string | undefined,
          merchantCode: ctx.config['merchantCode'] as string | undefined,
        });
        const answer = await ctx.present({ type: 'upi', link, amountText: tngPayMinorToDecimal(amount, 'INR') });
        if (answer === 'cancel') return { status: 'cancelled' } as TngPayOutcome;
        ctx.processing();
        const confirm = ctx.config['confirm'];
        if (typeof confirm !== 'function') return { status: 'paid', reference: String(order?.['reference'] ?? 'upi'), payload: { confirmed: false } } as TngPayOutcome;
        try {
          const r = (await (confirm as (o: unknown) => Promise<Rec | void>)(order)) as Rec | undefined;
          return { status: 'paid', reference: String(r?.['reference'] ?? order?.['reference'] ?? 'upi'), payload: { confirmed: true, ...(r ?? {}) } } as TngPayOutcome;
        } catch {
          return { status: 'failed', code: 'upi-unconfirmed', message: 'The payment could not be confirmed.' } as TngPayOutcome;
        }
      })();
    },
  };
}
