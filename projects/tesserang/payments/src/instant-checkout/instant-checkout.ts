import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injectable,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
} from '@angular/core';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { TngI18n, TngQrCode, tngText } from 'tesserang';
import {
  TNG_PAY_SCRIPT_ORIGINS,
  TngGatewayAdapter,
  TngGatewayConfig,
  TngGatewayContext,
  TngGatewaySdkContext,
  TngPayCreateOrder,
  TngPayCustomer,
  TngPayError,
  TngPayEvent,
  TngPayOrderRequest,
  TngPayOutcome,
  TngPayPresentation,
  TngPayState,
  tngPayFormat,
  tngPayIdempotencyKey,
  tngPayIsAllowedScriptUrl,
  tngPayIsBusy,
  tngPayMockAdapter,
  tngPayToError,
  tngPayTransition,
} from './pay-core';
import {
  tngPayApplePayAdapter,
  tngPayGooglePayAdapter,
  tngPayPaypalAdapter,
  tngPayRazorpayAdapter,
  tngPayStripeAdapter,
  tngPayUpiAdapter,
} from './pay-adapters';

/** Every text the checkout shows. `{gateway}` and `{message}` are replaced. Override any of them through `labels`. */
export interface TngPayLabels {
  /** Accessible name of the whole group. */
  group: string;
  /** Button text; `{gateway}` is the adapter's label. */
  payWith: string;
  /** Placeholder button while a gateway script loads. */
  loading: string;
  /** Announced while the order is created. */
  creating: string;
  /** Announced while the customer completes the payment in the gateway's window. */
  awaiting: string;
  /** Announced while the gateway or server confirms the payment. */
  processing: string;
  /** Announced when the gateway reports success. */
  paid: string;
  /** Announced on failure; `{message}` is the reason. */
  failed: string;
  /** Announced when the customer cancels. */
  cancelled: string;
  /** Button text to try a failed payment again. */
  retry: string;
  /** Link text to load a blocked gateway script again. */
  retryLoad: string;
  /** Note when a gateway script is blocked or times out; `{gateway}` is the label. */
  blocked: string;
  /** Note when a listed gateway has no registered adapter. */
  missing: string;
  /** Note when no listed gateway works on this device. */
  noMethods: string;
  /** Heading of the UPI panel. */
  upiTitle: string;
  /** Accessible name of the UPI QR code. */
  upiScan: string;
  /** Text of the button that opens the UPI app on a phone. */
  upiOpen: string;
  /** Text of the button the customer presses after paying in the UPI app. */
  upiDone: string;
  /** Text of the button that closes the UPI panel. */
  upiCancel: string;
  /** Note under the UPI code. */
  upiNote: string;
  /** Order creation took longer than `orderTimeout`. */
  orderTimeout: string;
  /** The server could not create the order. */
  orderFailed: string;
  /** The gateway failed without a more specific message. */
  gatewayError: string;
}

/** English defaults of {@link TngPayLabels}. */
export const TNG_PAY_LABELS: Readonly<TngPayLabels> = {
  group: 'Payment',
  payWith: 'Pay with {gateway}',
  loading: 'Loading {gateway}...',
  creating: 'Preparing your order...',
  awaiting: 'Complete the payment with {gateway}.',
  processing: 'Confirming your payment...',
  paid: 'Payment submitted. We are confirming it with the bank.',
  failed: 'Payment failed. {message}',
  cancelled: 'Payment cancelled. You can try again.',
  retry: 'Try again',
  retryLoad: 'Retry loading',
  blocked: '{gateway} could not be loaded. An ad blocker or a content security policy may be blocking it.',
  missing: 'The payment method "{gateway}" is not set up.',
  noMethods: 'No payment method is available on this device.',
  upiTitle: 'Pay with UPI',
  upiScan: 'UPI payment QR code',
  upiOpen: 'Open UPI app',
  upiDone: 'I have paid',
  upiCancel: 'Cancel',
  upiNote: 'Your bank confirms the payment to us; this can take a moment.',
  orderTimeout: 'The server took too long to prepare your order.',
  orderFailed: 'We could not prepare your order.',
  gatewayError: 'The payment could not be completed.',
};

/** Emitted by `paid`. `reference` and `payload` are the gateway's claim: verify them on your server. */
export interface TngPayPaid {
  /** Gateway id. */
  gateway: string;
  /** Gateway reference (payment id, order id). */
  reference: string;
  /** Raw gateway data to forward to your server for verification. May hold tokens: never log it. */
  payload: unknown;
}

/** Emitted by `failed`. */
export interface TngPayFailed {
  /** Gateway id. */
  gateway: string;
  /** Stable code such as `card-declined`, `order-failed`, `order-timeout`, `sdk-blocked`, `adapter-missing`. */
  code: string;
  /** Plain-language reason. */
  message: string;
}

/** Emitted by `cancelled`. */
export interface TngPayCancelled {
  /** Gateway id. */
  gateway: string;
}

/** Emitted by `stateChange`. */
export interface TngPayStateChange {
  /** The new state. */
  state: TngPayState;
  /** The state before. */
  previous: TngPayState;
  /** Gateway involved, or null. */
  gateway: string | null;
}

type GwStatus = 'loading' | 'ready' | 'unavailable' | 'blocked' | 'error';
interface GwInfo {
  status: GwStatus;
  message: string;
}
interface Run {
  gateway: string;
}
type Win = (Window & Record<string, any>) | null;

const DEFAULT_SDK_TIMEOUT = 10_000;

/**
 * Registry of payment gateway adapters and the one place that loads their scripts. Root service: register your own
 * adapter (Cashfree, PayU, Adyen...) or replace a built-in one once at start-up. Scripts load only from an allowlist of
 * official https origins, once per URL, with a timeout. There is no way to load a script from a URL a user typed.
 *
 * @example
 * ```ts
 * const gateways = inject(TngPaymentGateways);
 * gateways.allowScriptOrigin('https://sdk.cashfree.com');
 * gateways.register(myCashfreeAdapter);
 * ```
 */
@Injectable({ providedIn: 'root' })
export class TngPaymentGateways {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly map = new Map<string, TngGatewayAdapter>();
  private readonly origins = new Set<string>(TNG_PAY_SCRIPT_ORIGINS);
  private readonly loads = new Map<string, Promise<void>>();
  private readonly _version = signal(0);

  /** Changes whenever an adapter is registered or removed; read it in a computed to react. */
  readonly version = this._version.asReadonly();

  constructor() {
    for (const a of [tngPayRazorpayAdapter(), tngPayPaypalAdapter(), tngPayStripeAdapter(), tngPayGooglePayAdapter(), tngPayApplePayAdapter(), tngPayUpiAdapter(), tngPayMockAdapter()]) {
      this.map.set(a.id, a);
    }
  }

  /** Adds or replaces an adapter by its id. */
  register(adapter: TngGatewayAdapter): void {
    this.map.set(adapter.id, adapter);
    this._version.update((v) => v + 1);
  }

  /** Removes an adapter; returns whether it existed. */
  unregister(id: string): boolean {
    const had = this.map.delete(id);
    if (had) this._version.update((v) => v + 1);
    return had;
  }

  /** Finds an adapter by id. */
  get(id: string): TngGatewayAdapter | undefined {
    return this.map.get(id);
  }

  /** All registered adapters in registration order. */
  list(): TngGatewayAdapter[] {
    return [...this.map.values()];
  }

  /** Allows scripts from one more https origin (for an adapter you wrote). Anything but a plain https origin is refused. */
  allowScriptOrigin(origin: string): void {
    let u: URL;
    try {
      u = new URL(origin);
    } catch {
      throw new TngPayError('sdk-url-rejected', 'The origin is not a valid URL.');
    }
    if (u.protocol !== 'https:') throw new TngPayError('sdk-url-rejected', 'Only https origins can be allowed.');
    this.origins.add(u.origin);
  }

  /** True when the URL is https and its origin is on the allowlist. */
  isScriptUrlAllowed(url: string): boolean {
    return tngPayIsAllowedScriptUrl(url, this.origins);
  }

  /**
   * Loads a script once from an allowlisted origin. A repeat call for the same URL shares the first load. Rejects with
   * `sdk-url-rejected` (not allowed), `sdk-blocked` (network, ad blocker or CSP), `sdk-timeout` or `sdk-unsupported` (server).
   */
  loadScript(url: string, timeoutMs = DEFAULT_SDK_TIMEOUT): Promise<void> {
    if (!this.isScriptUrlAllowed(url)) return Promise.reject(new TngPayError('sdk-url-rejected', 'That script address is not allowed.'));
    if (!this.browser) return Promise.reject(new TngPayError('sdk-unsupported', 'Payment scripts only load in the browser.'));
    const known = this.loads.get(url);
    if (known) return known;
    const p = new Promise<void>((resolve, reject) => {
      const s = this.doc.createElement('script');
      s.async = true;
      s.src = url;
      s.setAttribute('data-tng-pay', '');
      const done = (err?: TngPayError) => {
        clearTimeout(timer);
        s.onload = s.onerror = null;
        if (err) {
          s.remove();
          reject(err);
        } else resolve();
      };
      const timer = setTimeout(() => done(new TngPayError('sdk-timeout', 'The payment script took too long to load.')), timeoutMs);
      s.onload = () => done();
      s.onerror = () => done(new TngPayError('sdk-blocked', 'The payment script could not be loaded.'));
      this.doc.head.appendChild(s);
    });
    this.loads.set(url, p);
    p.catch(() => this.loads.delete(url));
    return p;
  }
}

/** Calls a function with the host element once and its cleanup on destroy (adapters that draw their own button). */
@Directive({ selector: '[tngPayMount]' })
class TngPayMount implements OnInit, OnDestroy {
  readonly tngPayMount = input.required<(host: HTMLElement) => void | (() => void)>();
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private cleanup: void | (() => void) = undefined;

  ngOnInit(): void {
    this.cleanup = this.tngPayMount()(this.el.nativeElement);
  }

  ngOnDestroy(): void {
    try {
      this.cleanup?.();
    } catch {
      /* the gateway already removed its button */
    }
  }
}

/**
 * Pay buttons for several gateways with one flow: your server creates the order, the gateway's own window or button
 * takes the payment, and the component reports `paid`, `failed` or `cancelled`. The library never sees card data or
 * secrets and has no dependencies; gateways plug in as adapters (see {@link TngPaymentGateways}).
 *
 * SECURITY: `paid` is NOT proof of payment. Your server must verify the signature, capture or webhook before it
 * fulfils the order. The `amount` shown is display only; your server decides the real amount. Never put a secret key
 * in `config`. A second click while busy does nothing, and the same order is never created twice: `createOrder`
 * receives an idempotency key that stays the same for one attempt.
 *
 * @example
 * ```html
 * <tng-instant-checkout
 *   [gateways]="['razorpay', 'paypal', 'googlepay']"
 *   [amount]="49950" currency="INR" description="Order 1042"
 *   [config]="{ razorpay: { key: 'rzp_test_xxx' }, paypal: { clientId: 'AX...' } }"
 *   [createOrder]="createOrder"
 *   (paid)="verifyOnServer($event)" (failed)="show($event)" />
 * ```
 */
@Component({
  selector: 'tng-instant-checkout',
  imports: [TngPayMount, TngQrCode],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './instant-checkout.scss',
  host: {
    class: 'tng-instant-checkout',
    role: 'group',
    '[attr.aria-label]': 'text().group',
    '[attr.aria-busy]': 'busy()',
    '[class.tng-instant-checkout--inline]': 'layout() === "inline"',
    '[class.tng-instant-checkout--busy]': 'busy()',
    '[class.tng-instant-checkout--disabled]': 'disabled()',
  },
  template: `
    <div class="tng-instant-checkout__methods">
      @for (g of items(); track g.id) {
        @switch (g.status) {
          @case ('ready') {
            @if (g.adapter?.render) {
              <div class="tng-instant-checkout__slot" [attr.data-gateway]="g.id" [tngPayMount]="mountFor(g.adapter!)"></div>
            } @else {
              <button
                type="button"
                class="tng-instant-checkout__btn"
                [attr.data-gateway]="g.id"
                [attr.aria-disabled]="blocked() ? 'true' : null"
                (click)="pay(g.id)"
              >
                <span class="tng-instant-checkout__mono" aria-hidden="true">{{ g.label.charAt(0) }}</span>
                <span class="tng-instant-checkout__text">{{ fmt(text().payWith, g.label) }}</span>
              </button>
            }
          }
          @case ('loading') {
            <button type="button" class="tng-instant-checkout__btn" [attr.data-gateway]="g.id" aria-disabled="true" aria-busy="true">
              <span class="tng-instant-checkout__spinner" aria-hidden="true"></span>
              <span class="tng-instant-checkout__text">{{ fmt(text().loading, g.label) }}</span>
            </button>
          }
          @case ('missing') {
            <p class="tng-instant-checkout__note" [attr.data-gateway]="g.id">{{ fmt(text().missing, g.label) }}</p>
          }
          @default {
            <div class="tng-instant-checkout__note" [attr.data-gateway]="g.id">
              <span>{{ g.message }}</span>
              <button type="button" class="tng-instant-checkout__link" (click)="reload(g.id)">{{ text().retryLoad }}</button>
            </div>
          }
        }
      }
      @if (empty()) {
        <p class="tng-instant-checkout__note">{{ text().noMethods }}</p>
      }
    </div>

    @if (panel(); as p) {
      <section class="tng-instant-checkout__panel" [attr.aria-label]="text().upiTitle">
        <h3 class="tng-instant-checkout__panel-title">{{ text().upiTitle }}</h3>
        <div class="tng-instant-checkout__qr">
          <tng-qr-code [value]="p.link" [size]="176" [ariaLabel]="text().upiScan" />
        </div>
        <p class="tng-instant-checkout__amount">{{ money(p.amountText) }}</p>
        @if (touch) {
          <a class="tng-instant-checkout__btn tng-instant-checkout__btn--primary" [href]="upiHref(p.link)">{{ text().upiOpen }}</a>
        }
        <div class="tng-instant-checkout__actions">
          <button type="button" class="tng-instant-checkout__btn tng-instant-checkout__btn--primary" data-pay-focus (click)="answer('confirm')">{{ text().upiDone }}</button>
          <button type="button" class="tng-instant-checkout__btn" (click)="answer('cancel')">{{ text().upiCancel }}</button>
        </div>
        <p class="tng-instant-checkout__hint">{{ text().upiNote }}</p>
      </section>
    }

    <p class="tng-instant-checkout__status" [class.tng-instant-checkout__status--error]="state() === 'failed'" role="status" aria-live="polite">{{ statusText() }}</p>
    @if (state() === 'failed' && canRetry()) {
      <button type="button" class="tng-instant-checkout__btn tng-instant-checkout__btn--retry" (click)="retry()">{{ text().retry }}</button>
    }
  `,
})
export class TngInstantCheckout {
  private readonly registry = inject(TngPaymentGateways);
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly sanitizer = inject(DomSanitizer);
  private readonly abort = new AbortController();
  private destroyed = false;

  /** Ids of the gateways to offer, in display order, for example `['razorpay', 'paypal', 'googlepay']`. */
  readonly gateways = input<string[]>([]);
  /** Amount in integer minor units (cents, paise). Display only: your server decides the real amount. */
  readonly amount = input(0, { transform: numberAttribute });
  /** ISO 4217 currency code, for example `INR` or `USD`. */
  readonly currency = input('USD');
  /** Short description of the purchase, passed to gateways that show one. */
  readonly description = input('');
  /** Optional customer details used to prefill gateway forms. */
  readonly customer = input<TngPayCustomer | null>(null);
  /** Required async handler: asks your server for an order or session for the chosen gateway and returns its payload. */
  readonly createOrder = input.required<TngPayCreateOrder>();
  /** `stacked` puts one full-width button per row; `inline` lets them sit side by side. */
  readonly layout = input<'stacked' | 'inline'>('stacked');
  /** Disables every method. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Overrides any of the texts; see `TngPayLabels`. */
  readonly labels = input<TngPayLabels, Partial<TngPayLabels> | null | undefined>(TNG_PAY_LABELS, {
    transform: (v) => ({ ...TNG_PAY_LABELS, ...(v ?? {}) }),
  });
  private readonly i18n = inject(TngI18n);
  /** The texts in use: your `labels`, else the translation of each, else the English default. */
  protected readonly text = computed<TngPayLabels>(() => {
    const mine = this.labels();
    const out = { ...TNG_PAY_LABELS };
    for (const k of Object.keys(TNG_PAY_LABELS) as (keyof TngPayLabels)[]) {
      out[k] = tngText(this.i18n, `tng.instantCheckout.labels.${k}`, mine[k], TNG_PAY_LABELS[k]);
    }
    return out;
  });
  /** Public settings per gateway id (keys, client ids, environment, theme colour, locale). Never a secret. */
  readonly config = input<Record<string, TngGatewayConfig>>({});
  /** Extra adapters used only by this checkout; they win over the registry. Handy for demos and tests. */
  readonly adapters = input<TngGatewayAdapter[]>([]);
  /** Milliseconds `createOrder` may take before the payment fails with `order-timeout`. */
  readonly orderTimeout = input(15_000, { transform: numberAttribute });
  /** Milliseconds a gateway script may take to load. */
  readonly sdkTimeout = input(DEFAULT_SDK_TIMEOUT, { transform: numberAttribute });

  /** Emits when the gateway reports success. Not proof of payment: verify on your server first. */
  readonly paid = output<TngPayPaid>();
  /** Emits when the order or the payment fails. */
  readonly failed = output<TngPayFailed>();
  /** Emits when the customer closes the gateway window or cancels. */
  readonly cancelled = output<TngPayCancelled>();
  /** Emits on every state change. */
  readonly stateChange = output<TngPayStateChange>();

  private readonly _state = signal<TngPayState>('idle');
  /** The current state of the flow. */
  readonly state = this._state.asReadonly();
  /** True while an order is created or a payment is in progress. */
  readonly busy = computed(() => tngPayIsBusy(this._state()));

  private readonly gateway = signal<string | null>(null);
  private readonly lastError = signal<{ gateway: string; code: string; message: string } | null>(null);
  private readonly infos = signal<ReadonlyMap<TngGatewayAdapter, GwInfo>>(new Map());
  private readonly panelState = signal<(TngPayPresentation & { resolve: (a: 'confirm' | 'cancel') => void }) | null>(null);
  private readonly loading = new Set<TngGatewayAdapter>();
  private readonly mounts = new WeakMap<TngGatewayAdapter, (host: HTMLElement) => void | (() => void)>();
  private readonly orders = new Map<string, Promise<unknown>>();
  private readonly keys = new Map<string, string>();
  private active: Run | null = null;
  private trigger: HTMLElement | null = null;

  /** True on a phone-like device, where the UPI "open app" button is useful. */
  protected readonly touch = this.browser && !!this.doc.defaultView?.matchMedia?.('(pointer: coarse)').matches;
  /** The UPI panel currently shown, or null. */
  protected readonly panel = this.panelState.asReadonly();

  private adapterFor(id: string): TngGatewayAdapter | null {
    return this.adapters().find((a) => a.id === id) ?? this.registry.get(id) ?? null;
  }

  private readonly resolved = computed(() => {
    this.registry.version();
    return this.gateways().map((id) => ({ id, adapter: this.adapterFor(id) }));
  });

  /** The methods to show: loading, ready, blocked or missing ones. Methods the device cannot use are left out. */
  protected readonly items = computed(() => {
    const infos = this.infos();
    const out: { id: string; adapter: TngGatewayAdapter | null; label: string; status: GwStatus | 'missing'; message: string }[] = [];
    for (const r of this.resolved()) {
      if (!r.adapter) {
        out.push({ id: r.id, adapter: null, label: r.id, status: 'missing', message: '' });
        continue;
      }
      const info = infos.get(r.adapter) ?? { status: 'loading' as const, message: '' };
      if (info.status !== 'unavailable') out.push({ id: r.id, adapter: r.adapter, label: r.adapter.label, status: info.status, message: info.message });
    }
    return out;
  });

  /** True when gateways are listed but none can be used on this device. */
  protected readonly empty = computed(() => this.gateways().length > 0 && this.items().length === 0);
  private readonly validAmount = computed(() => Number.isSafeInteger(this.amount()) && this.amount() > 0);
  /** True when a click must be ignored. */
  protected readonly blocked = computed(() => this.disabled() || this.busy() || this._state() === 'paid' || !this.validAmount());

  /** Whether the "Try again" button applies to the last failure. */
  protected readonly canRetry = computed(() => {
    const g = this.lastError()?.gateway;
    return !!g && !!this.adapterFor(g)?.open;
  });

  /** The text of the polite live region. */
  protected readonly statusText = computed(() => {
    const l = this.text();
    const g = this.gateway();
    const label = (g && this.adapterFor(g)?.label) || g || '';
    switch (this._state()) {
      case 'creating-order':
        return l.creating;
      case 'awaiting-user':
        return tngPayFormat(l.awaiting, { gateway: label });
      case 'processing':
        return l.processing;
      case 'paid':
        return l.paid;
      case 'failed':
        return tngPayFormat(l.failed, { message: this.lastError()?.message ?? '' }).trim();
      case 'cancelled':
        return l.cancelled;
      default:
        return '';
    }
  });

  constructor() {
    effect(() => {
      const list = this.resolved();
      untracked(() => {
        if (!this.browser) return;
        for (const r of list) if (r.adapter) this.ensureLoaded(r.adapter);
      });
    });
    // Ignore every late callback after destroy, stop timers and close the UPI panel.
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.active = null;
      this.abort.abort();
      this.panelState()?.resolve('cancel');
    });
  }

  /** Replaces `{gateway}` in a text with the gateway label. */
  protected fmt(template: string, gateway: string): string {
    return tngPayFormat(template, { gateway });
  }

  /** Formats a decimal amount string with the checkout currency. */
  protected money(decimal: string): string {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: this.currency().toUpperCase() }).format(Number(decimal));
    } catch {
      return `${this.currency().toUpperCase()} ${decimal}`;
    }
  }

  /** Marks a `upi://pay` link as safe for an anchor; only links this library built are accepted. */
  protected upiHref(link: string): SafeUrl | string {
    return link.startsWith('upi://pay?') ? this.sanitizer.bypassSecurityTrustUrl(link) : '#';
  }

  /** Mount function for a render-mode adapter, stable per adapter so the gateway button is drawn once. */
  protected mountFor(adapter: TngGatewayAdapter): (host: HTMLElement) => void | (() => void) {
    let fn = this.mounts.get(adapter);
    if (!fn) {
      fn = (host) => {
        try {
          return adapter.render!(host, this.makeContext(adapter, null));
        } catch (e) {
          const err = tngPayToError(e, 'gateway-error', this.text().gatewayError);
          queueMicrotask(() => this.setInfo(adapter, { status: 'error', message: err.message }));
          return undefined;
        }
      };
      this.mounts.set(adapter, fn);
    }
    return fn;
  }

  /**
   * Starts a payment with the gateway of that id, as if its button had been clicked. Ignored while busy, disabled or
   * after a payment. Fails with `adapter-missing` when no adapter is registered under the id.
   */
  async pay(gatewayId: string): Promise<void> {
    if (this.destroyed || this.blocked()) return;
    const adapter = this.adapterFor(gatewayId);
    if (!adapter || !adapter.open) {
      this.gateway.set(gatewayId);
      this.apply('start');
      this.fail({ gateway: gatewayId }, adapter ? 'adapter-invalid' : 'adapter-missing', tngPayFormat(this.text().missing, { gateway: gatewayId }));
      return;
    }
    const run = this.startRun(gatewayId);
    if (!run) return;
    const el = this.doc.activeElement;
    this.trigger = el instanceof HTMLElement ? el : null;
    try {
      this.settle(run, await adapter.open(this.makeContext(adapter, run)));
    } catch (e) {
      const err = tngPayToError(e, 'gateway-error', this.text().gatewayError);
      this.settle(run, { status: 'failed', code: err.code, message: err.message });
    }
  }

  /** After a failure, drops the cached order and starts the same gateway again (same idempotency key). */
  retry(): void {
    const g = this.lastError()?.gateway;
    if (!g || this._state() !== 'failed') return;
    this.dropOrders(g);
    void this.pay(g);
  }

  /** Returns to the idle state after a finished or failed payment. Does nothing while a payment is running. */
  reset(): void {
    if (this.busy()) return;
    if (this._state() === 'paid') {
      this.keys.clear();
      this.orders.clear();
    }
    this.lastError.set(null);
    this.apply('reset');
  }

  /** Closes the UPI panel as a cancel. Does nothing when it is not open. */
  cancel(): void {
    this.answer('cancel');
  }

  /** Loads a blocked or failed gateway script again. */
  reload(gatewayId: string): void {
    const adapter = this.adapterFor(gatewayId);
    if (!adapter) return;
    this.loading.delete(adapter);
    this.ensureLoaded(adapter);
  }

  /** Resolves the UPI panel. */
  protected answer(a: 'confirm' | 'cancel'): void {
    this.panelState()?.resolve(a);
  }

  // ------------------------------------------------------------------ loading

  private setInfo(adapter: TngGatewayAdapter, info: GwInfo): void {
    if (this.destroyed) return;
    this.infos.update((m) => new Map(m).set(adapter, info));
  }

  private win(): Win {
    return this.browser ? ((this.doc.defaultView as Win) ?? null) : null;
  }

  private sdkContext(adapter: TngGatewayAdapter): TngGatewaySdkContext {
    const self = this;
    return {
      get config() {
        return self.config()[adapter.id] ?? {};
      },
      get currency() {
        return self.currency();
      },
      window: this.win(),
      loadScript: (url) => this.registry.loadScript(url, this.sdkTimeout()),
    };
  }

  private ensureLoaded(adapter: TngGatewayAdapter): void {
    if (this.loading.has(adapter)) return;
    this.loading.add(adapter);
    this.setInfo(adapter, { status: 'loading', message: '' });
    void (async () => {
      try {
        const ctx = this.sdkContext(adapter);
        await adapter.loadSdk?.(ctx);
        const ok = (await adapter.isAvailable?.(ctx)) ?? true;
        this.setInfo(adapter, { status: ok ? 'ready' : 'unavailable', message: '' });
      } catch (e) {
        const err = tngPayToError(e, 'gateway-error', this.text().gatewayError);
        const blocked = err.code === 'sdk-blocked' || err.code === 'sdk-timeout';
        this.setInfo(adapter, { status: blocked ? 'blocked' : 'error', message: blocked ? tngPayFormat(this.text().blocked, { gateway: adapter.label }) : err.message });
      }
    })();
  }

  // ------------------------------------------------------------------ flow

  private apply(event: TngPayEvent): void {
    const previous = this._state();
    const next = tngPayTransition(previous, event);
    if (next === previous) return;
    this._state.set(next);
    this.stateChange.emit({ state: next, previous, gateway: this.gateway() });
  }

  /** Begins a run synchronously, so a second click in the same tick sees it. Returns null when one is active. */
  private startRun(gateway: string): Run | null {
    if (this.active || this.destroyed) return null;
    const run: Run = { gateway };
    this.active = run;
    this.gateway.set(gateway);
    this.lastError.set(null);
    this.apply('start');
    return run;
  }

  private keyFor(gateway: string, amount: number, currency: string): string {
    const sig = `${gateway}|${amount}|${currency}`;
    let k = this.keys.get(sig);
    if (!k) this.keys.set(sig, (k = tngPayIdempotencyKey()));
    return k;
  }

  private dropOrders(gateway: string): void {
    for (const k of [...this.orders.keys()]) if (k.startsWith(`${gateway}|`)) this.orders.delete(k);
  }

  private orderFor(gateway: string): Promise<unknown> {
    const amount = this.amount();
    const currency = this.currency();
    if (!this.validAmount()) return Promise.reject(new TngPayError('invalid-amount', this.text().orderFailed));
    const sig = `${gateway}|${amount}|${currency}`;
    let p = this.orders.get(sig);
    if (!p) {
      const request: TngPayOrderRequest = { gateway, amount, currency, idempotencyKey: this.keyFor(gateway, amount, currency) };
      const handler = this.createOrder();
      p = new Promise<unknown>((resolve, reject) => {
        const timer = setTimeout(() => reject(new TngPayError('order-timeout', this.text().orderTimeout)), this.orderTimeout());
        Promise.resolve()
          .then(() => handler(request))
          .then(resolve, () => reject(new TngPayError('order-failed', this.text().orderFailed)))
          .finally(() => clearTimeout(timer));
      });
      this.orders.set(sig, p);
      p.catch(() => this.orders.delete(sig));
    }
    return p;
  }

  private makeContext(adapter: TngGatewayAdapter, eager: Run | null): TngGatewayContext {
    const self = this;
    const id = adapter.id;
    let run: Run | null = eager;
    return {
      get request() {
        const amount = self.amount();
        const currency = self.currency();
        return { gateway: id, amount, currency, idempotencyKey: self.keyFor(id, amount, currency), description: self.description(), customer: self.customer() ?? {} };
      },
      get config() {
        return self.config()[id] ?? {};
      },
      window: this.win(),
      signal: this.abort.signal,
      requestOrder: async () => {
        if (this.destroyed) throw new TngPayError('stale', 'The checkout was closed.');
        if (!run) {
          run = this.startRun(id);
          if (!run) throw new TngPayError('busy', 'A payment is already in progress.');
        }
        const mine = run;
        let order: unknown;
        try {
          order = await this.orderFor(id);
        } catch (e) {
          const err = tngPayToError(e, 'order-failed', this.text().orderFailed);
          this.settle(mine, { status: 'failed', code: err.code, message: err.message });
          throw err;
        }
        if (this.destroyed || this.active !== mine) throw new TngPayError('stale', 'This payment is no longer active.');
        this.apply('order-ready');
        return order;
      },
      processing: () => {
        if (!this.destroyed && run && this.active === run) this.apply('submit');
      },
      finish: (outcome) => {
        if (run && this.active === run) {
          const r = run;
          run = null;
          this.settle(r, outcome);
        }
      },
      present: (info) =>
        new Promise((resolve) => {
          if (this.destroyed || !run || this.active !== run) return resolve('cancel');
          this.panelState.set({
            ...info,
            resolve: (a) => {
              this.panelState.set(null);
              resolve(a);
            },
          });
          setTimeout(() => (this.doc.querySelector('[data-pay-focus]') as HTMLElement | null)?.focus(), 0);
        }),
    };
  }

  private fail(run: Run, code: string, message: string): void {
    this.lastError.set({ gateway: run.gateway, code, message });
    this.apply('fail');
    this.failed.emit({ gateway: run.gateway, code, message });
  }

  private settle(run: Run, outcome: TngPayOutcome): void {
    if (this.destroyed || this.active !== run) return;
    this.active = null;
    this.panelState()?.resolve('cancel');
    switch (outcome.status) {
      case 'paid':
        this.keys.clear();
        this.orders.clear();
        this.apply('succeed');
        this.paid.emit({ gateway: run.gateway, reference: outcome.reference, payload: outcome.payload ?? null });
        break;
      case 'cancelled':
        this.apply('cancel');
        this.cancelled.emit({ gateway: run.gateway });
        break;
      default:
        if (outcome.code === 'order-failed' || outcome.code === 'order-timeout') this.dropOrders(run.gateway);
        this.fail(run, outcome.code, outcome.message);
    }
    const t = this.trigger;
    this.trigger = null;
    if (t) setTimeout(() => !this.destroyed && this.doc.contains(t) && t.focus(), 0);
  }
}
