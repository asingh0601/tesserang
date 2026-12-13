/**
 * Types and pure helpers behind `tng-instant-checkout`.
 *
 * SECURITY: the library never sees a card number or a secret key. A "paid" outcome here only means that the gateway's
 * browser code reported success. It is NOT proof of payment: your server must verify the signature, capture or webhook
 * before it fulfils anything, and your server (not the browser) decides the amount.
 */

/** Built-in gateway ids. Any other string is allowed for adapters you register yourself. */
export type TngPayGatewayId = 'razorpay' | 'paypal' | 'stripe' | 'googlepay' | 'applepay' | 'upi' | 'mock' | (string & {});

/** Where a checkout is in its life cycle. */
export type TngPayState = 'idle' | 'creating-order' | 'awaiting-user' | 'processing' | 'paid' | 'failed' | 'cancelled';

/** Events that move the state machine; see {@link tngPayTransition}. */
export type TngPayEvent = 'start' | 'order-ready' | 'submit' | 'succeed' | 'fail' | 'cancel' | 'reset';

const TRANSITIONS: Readonly<Record<TngPayState, Partial<Record<TngPayEvent, TngPayState>>>> = {
  idle: { start: 'creating-order' },
  'creating-order': { 'order-ready': 'awaiting-user', succeed: 'paid', fail: 'failed', cancel: 'cancelled' },
  'awaiting-user': { submit: 'processing', succeed: 'paid', fail: 'failed', cancel: 'cancelled' },
  processing: { succeed: 'paid', fail: 'failed', cancel: 'cancelled' },
  paid: { reset: 'idle' },
  failed: { start: 'creating-order', reset: 'idle' },
  cancelled: { start: 'creating-order', reset: 'idle' },
};

/**
 * The state machine of the checkout as a pure function. An event that is not allowed in the current state returns
 * the current state unchanged, so a late or duplicate callback can never corrupt the flow.
 *
 * @example
 * ```ts
 * tngPayTransition('idle', 'start'); // 'creating-order'
 * tngPayTransition('paid', 'fail'); // 'paid'
 * ```
 */
export function tngPayTransition(state: TngPayState, event: TngPayEvent): TngPayState {
  return TRANSITIONS[state][event] ?? state;
}

/** True while a payment is in flight and a second start must be ignored. */
export function tngPayIsBusy(state: TngPayState): boolean {
  return state === 'creating-order' || state === 'awaiting-user' || state === 'processing';
}

/** Error with a stable machine-readable `code`; the `message` is safe to show to a customer. */
export class TngPayError extends Error {
  /**
   * Creates an error.
   *
   * @param code Stable code such as `sdk-blocked`, `sdk-timeout`, `order-failed`, `order-timeout` or `adapter-missing`.
   * @param message Plain-language text for the customer.
   */
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'TngPayError';
  }
}

/** Converts anything thrown into a {@link TngPayError}, never leaking an arbitrary message to the customer. */
export function tngPayToError(e: unknown, fallbackCode: string, fallbackMessage: string): TngPayError {
  return e instanceof TngPayError ? e : new TngPayError(fallbackCode, fallbackMessage);
}

/** Customer details used to prefill a gateway form. All optional; never logged by the library. */
export interface TngPayCustomer {
  /** Full name. */
  name?: string;
  /** E-mail address. */
  email?: string;
  /** Phone number, ideally with country code. */
  phone?: string;
}

/** What `createOrder` receives. Ask your server to create the order for exactly this gateway. */
export interface TngPayOrderRequest {
  /** Gateway id the customer chose. */
  gateway: string;
  /** Display amount in minor units (cents, paise). Your server must decide the real amount itself. */
  amount: number;
  /** ISO 4217 currency code. */
  currency: string;
  /** Stable per checkout attempt: send it to your server so a repeat never creates a second order. */
  idempotencyKey: string;
}

/** The async handler that asks your server for an order or session and returns its payload as is. */
export type TngPayCreateOrder = (request: TngPayOrderRequest) => Promise<unknown>;

/** The result an adapter reports. `paid` is the gateway's claim only: verify it on your server. */
export type TngPayOutcome =
  | { status: 'paid'; reference: string; payload?: unknown }
  | { status: 'cancelled' }
  | { status: 'failed'; code: string; message: string };

/** Per-gateway settings. All values are PUBLIC (keys, client ids, tokenisation specs). Never put a secret here. */
export interface TngGatewayConfig {
  /** Public key id (Razorpay `key`). */
  key?: string;
  /** Public client id (PayPal). */
  clientId?: string;
  /** `test` or `live`; maps to each gateway's own sandbox switch. */
  environment?: 'test' | 'live';
  /** Accent colour for the gateway's own window (Razorpay theme). */
  themeColor?: string;
  /** Locale such as `en_US` or `en-IN`, where the gateway supports it. */
  locale?: string;
  /** Merchant name shown by the gateway. */
  merchantName?: string;
  /** Any gateway-specific extra value; see the adapter's JSDoc. */
  [extra: string]: unknown;
}

/** Everything an adapter may use while loading its SDK. */
export interface TngGatewaySdkContext {
  /** The gateway's config. */
  readonly config: TngGatewayConfig;
  /** ISO currency code of the checkout (read once, when the SDK loads). */
  readonly currency: string;
  /** The browser window, or null during server rendering. */
  readonly window: (Window & Record<string, any>) | null;
  /** Loads a script once from an allowlisted https origin, with a timeout. Rejects with a {@link TngPayError}. */
  loadScript(url: string): Promise<void>;
}

/** Text a gateway-less panel (UPI) asks the component to show. */
export interface TngPayPresentation {
  /** Kind of panel; only `upi` exists. */
  type: 'upi';
  /** The `upi://pay` link, also encoded as a QR code. */
  link: string;
  /** Formatted amount shown above the code. */
  amountText: string;
}

/** What an adapter receives when it starts or renders. */
export interface TngGatewayContext {
  /** Request details for this gateway (amount, currency, description, customer, idempotency key). */
  readonly request: TngPayOrderRequest & { description: string; customer: TngPayCustomer };
  /** The gateway's config. */
  readonly config: TngGatewayConfig;
  /** The browser window, or null during server rendering. */
  readonly window: (Window & Record<string, any>) | null;
  /** Aborts when the checkout is destroyed; stop timers and listeners then. */
  readonly signal: AbortSignal;
  /**
   * Asks the app's `createOrder` for the order payload, at most once per attempt. Rejects when another payment is
   * running, after a failure (the component then already shows it) or after destroy.
   */
  requestOrder(): Promise<unknown>;
  /** Tells the component the customer submitted the payment and the gateway is now working. */
  processing(): void;
  /** Reports the final outcome from a callback-style adapter (render mode). Ignored when no payment is active. */
  finish(outcome: TngPayOutcome): void;
  /** Shows the UPI panel and resolves when the customer presses "I have paid" or "Cancel". */
  present(info: TngPayPresentation): Promise<'confirm' | 'cancel'>;
}

/**
 * The contract for a payment gateway. Register an object like this with {@link TngPaymentGateways.register} to add
 * Cashfree, PayU, Paytm, Adyen or any other gateway. Implement `open` (the component draws a button and calls `open`
 * on click) or `render` (the gateway draws its own button into a host element and calls back).
 * Never read or log card data; hand the order to the gateway's own hosted window or fields.
 *
 * @example
 * ```ts
 * gateways.register({
 *   id: 'cashfree',
 *   label: 'Cashfree',
 *   loadSdk: (c) => c.loadScript('https://sdk.cashfree.com/js/v3/cashfree.js'),
 *   isAvailable: (c) => typeof c.window?.['Cashfree'] === 'function',
 *   async open(ctx) {
 *     const order = (await ctx.requestOrder()) as { sessionId: string };
 *     // hand order.sessionId to the SDK, then:
 *     return { status: 'paid', reference: order.sessionId };
 *   },
 * });
 * ```
 */
export interface TngGatewayAdapter {
  /** Unique id used in the `gateways` input and in events. */
  id: string;
  /** Name shown on the button ("Pay with {label}"). */
  label: string;
  /** Loads the gateway's SDK through `ctx.loadScript` (allowlisted origins only). Optional. */
  loadSdk?(ctx: TngGatewaySdkContext): Promise<void>;
  /** Resolves false when the gateway cannot be used on this device; the method is then hidden. Default true. */
  isAvailable?(ctx: TngGatewaySdkContext): boolean | Promise<boolean>;
  /** Button mode: called synchronously on click (keeps the user gesture). Resolve with the outcome. */
  open?(ctx: TngGatewayContext): Promise<TngPayOutcome>;
  /** Render mode: draw the gateway's own button into `host`; report with `ctx.finish`. May return a cleanup function. */
  render?(host: HTMLElement, ctx: TngGatewayContext): void | (() => void);
}

// ---------------------------------------------------------------- amounts, keys, text

const ZERO_DECIMAL = new Set(['BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'UGX', 'UYI', 'VND', 'VUV', 'XAF', 'XOF', 'XPF']);
const THREE_DECIMAL = new Set(['BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND']);

/** Number of minor-unit digits for a currency (0, 2 or 3). */
export function tngPayMinorDigits(currency: string): number {
  const c = currency.toUpperCase();
  return ZERO_DECIMAL.has(c) ? 0 : THREE_DECIMAL.has(c) ? 3 : 2;
}

/**
 * Turns an integer amount in minor units into a decimal string without floating point maths.
 *
 * @example
 * ```ts
 * tngPayMinorToDecimal(49950, 'INR'); // '499.50'
 * tngPayMinorToDecimal(500, 'JPY'); // '500'
 * ```
 */
export function tngPayMinorToDecimal(amount: number, currency: string): string {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new TngPayError('invalid-amount', 'The amount must be a whole number of minor units.');
  }
  const digits = tngPayMinorDigits(currency);
  const s = String(amount).padStart(digits + 1, '0');
  return digits === 0 ? s : `${s.slice(0, -digits)}.${s.slice(-digits)}`;
}

/** A fresh idempotency key (UUID based, uses `crypto.randomUUID` when present). */
export function tngPayIdempotencyKey(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return `tng_${c.randomUUID()}`;
  let s = '';
  for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
  return `tng_${s}`;
}

/** Replaces `{name}` placeholders in a text template. */
export function tngPayFormat(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? values[k] : m));
}

// ---------------------------------------------------------------- script allowlist

/** Official https origins from which gateway scripts may load. */
export const TNG_PAY_SCRIPT_ORIGINS: readonly string[] = [
  'https://checkout.razorpay.com',
  'https://www.paypal.com',
  'https://js.stripe.com',
  'https://pay.google.com',
  'https://applepay.cdn-apple.com',
];

/**
 * True when `url` is a plain https URL without credentials whose origin is in the allowlist.
 *
 * @example
 * ```ts
 * tngPayIsAllowedScriptUrl('https://checkout.razorpay.com/v1/checkout.js'); // true
 * tngPayIsAllowedScriptUrl('http://checkout.razorpay.com/v1/checkout.js'); // false
 * tngPayIsAllowedScriptUrl('https://evil.example/x.js'); // false
 * ```
 */
export function tngPayIsAllowedScriptUrl(url: string, allowed: Iterable<string> = TNG_PAY_SCRIPT_ORIGINS): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== 'https:' || u.username || u.password) return false;
  for (const o of allowed) if (o === u.origin) return true;
  return false;
}

// ---------------------------------------------------------------- UPI

/** Fields of a UPI payment link; amounts are in paise. */
export interface TngPayUpiParams {
  /** Payee virtual payment address such as `shop@bank`. Required. */
  payeeAddress: string;
  /** Payee name. */
  payeeName?: string;
  /** Amount in paise (minor units). */
  amount?: number;
  /** Currency; UPI only supports INR (the default). */
  currency?: string;
  /** Transaction note, trimmed to 80 characters. */
  note?: string;
  /** Your transaction reference, trimmed to 35 characters. */
  reference?: string;
  /** Merchant category code (4 digits), optional. */
  merchantCode?: string;
}

const VPA = /^[A-Za-z0-9._-]{2,256}@[A-Za-z][A-Za-z0-9.-]{1,63}$/;

function clean(text: string, max: number): string {
  const bad = new RegExp(`[${String.fromCharCode(0)}-${String.fromCharCode(31)}${String.fromCharCode(127)}${String.fromCharCode(0x2028)}${String.fromCharCode(0x2029)}]`, 'g');
  return Array.from(text.replace(bad, ' ').trim()).slice(0, max).join('');
}

function enc(text: string): string {
  try {
    return encodeURIComponent(text);
  } catch {
    throw new TngPayError('upi-invalid-text', 'A UPI field contains characters that cannot be encoded.');
  }
}

/**
 * Builds a `upi://pay?...` deep link. Every value is percent-encoded (spaces as %20, never +), the amount is written
 * with two decimals, and missing optional fields are left out. Throws a {@link TngPayError} for an invalid address,
 * a non-INR currency or an invalid amount.
 *
 * @example
 * ```ts
 * tngPayUpiLink({ payeeAddress: 'shop@bank', payeeName: 'Coffee & Co', amount: 49950, note: 'Order 17' });
 * // 'upi://pay?pa=shop@bank&pn=Coffee%20%26%20Co&am=499.50&cu=INR&tn=Order%2017'
 * ```
 */
export function tngPayUpiLink(p: TngPayUpiParams): string {
  const pa = (p.payeeAddress ?? '').trim();
  if (!VPA.test(pa)) throw new TngPayError('upi-invalid-vpa', 'The UPI address is missing or not valid.');
  const cu = (p.currency ?? 'INR').toUpperCase();
  if (cu !== 'INR') throw new TngPayError('upi-currency', 'UPI only supports INR.');
  const parts: string[] = [`pa=${enc(pa).replace('%40', '@')}`];
  const pn = p.payeeName ? clean(p.payeeName, 99) : '';
  if (pn) parts.push(`pn=${enc(pn)}`);
  if (p.amount !== undefined && p.amount !== null) {
    if (!Number.isSafeInteger(p.amount) || p.amount <= 0) throw new TngPayError('invalid-amount', 'The UPI amount must be a positive whole number of paise.');
    parts.push(`am=${tngPayMinorToDecimal(p.amount, 'INR')}`);
  }
  parts.push(`cu=${cu}`);
  const tn = p.note ? clean(p.note, 80) : '';
  if (tn) parts.push(`tn=${enc(tn)}`);
  const tr = p.reference ? clean(p.reference, 35) : '';
  if (tr) parts.push(`tr=${enc(tr)}`);
  if (p.merchantCode && /^\d{4}$/.test(p.merchantCode)) parts.push(`mc=${p.merchantCode}`);
  return `upi://pay?${parts.join('&')}`;
}

// ---------------------------------------------------------------- mock adapter

/** How the mock adapter ends a payment. */
export type TngPayMockBehavior = 'success' | 'decline' | 'cancel' | 'error' | 'slow';

/** Options of {@link tngPayMockAdapter}. */
export interface TngPayMockOptions {
  /** Adapter id; default `mock`. */
  id?: string;
  /** Button label; default `Mock`. */
  label?: string;
  /** Read at click time, so a demo can change the outcome between clicks. Default `success`. */
  behavior?: () => TngPayMockBehavior;
  /** Pause between steps in ms. Default 600; `slow` waits ten times as long. */
  delayMs?: number;
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const t = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => (clearTimeout(t), resolve()), { once: true });
  });
}

/**
 * A fake gateway for demos and tests. It asks for the order like a real one, then simulates success, decline, cancel,
 * a thrown network error or a slow response. It never touches the network.
 *
 * @example
 * ```ts
 * const mock = tngPayMockAdapter({ id: 'razorpay', label: 'Razorpay', behavior: () => outcome() });
 * ```
 */
export function tngPayMockAdapter(options: TngPayMockOptions = {}): TngGatewayAdapter {
  const delay = options.delayMs ?? 600;
  return {
    id: options.id ?? 'mock',
    label: options.label ?? 'Mock',
    async open(ctx) {
      const behavior = options.behavior?.() ?? 'success';
      const order = (await ctx.requestOrder()) as { id?: string } | null;
      await wait(delay, ctx.signal);
      ctx.processing();
      await wait(behavior === 'slow' ? delay * 10 : delay, ctx.signal);
      switch (behavior) {
        case 'cancel':
          return { status: 'cancelled' };
        case 'decline':
          return { status: 'failed', code: 'card-declined', message: 'The card was declined.' };
        case 'error':
          throw new Error('Network down');
        default:
          return { status: 'paid', reference: `mock_${order?.id ?? 'payment'}`, payload: { simulated: true } };
      }
    },
  };
}
