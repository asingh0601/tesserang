# Instant checkout

> Pay buttons for Razorpay, PayPal, Stripe, Google Pay, Apple Pay and UPI, with your server creating and verifying the order.

- Docs page: https://tesserang.dev/instant-checkout
- Category: Form
- Selectors: `[tngPayMount]`, `inject(TngPaymentGateways)`
- Classes: `TngInstantCheckout`, `TngPaymentGateways`
- Import from: `tesserang/payments`

## When to use

Use instant checkout when you need this: pay buttons for Razorpay, PayPal, Stripe, Google Pay, Apple Pay and UPI, with your server creating and verifying the order.

## When not to use

If this is not quite what you need, look at: [Address autocomplete](https://tesserang.dev/components/address-autocomplete.md) (suggest addresses from any provider you plug in); [Button](https://tesserang.dev/components/button.md) (variants, sizes and a loading state for buttons and links); [Captcha](https://tesserang.dev/components/captcha.md) (cloudflare Turnstile or Google reCAPTCHA v3 through one component); [Select button](https://tesserang.dev/components/select-button.md) (a segmented choice for a few options).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngInstantCheckout, TngPaymentGateways } from 'tesserang/payments';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

Use `[tngPayMount]`.

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngInstantCheckout (`[tngPayMount]`)

Import: `import { TngInstantCheckout } from 'tesserang/payments';`

Calls a function with the host element once and its cleanup on destroy (adapters that draw their own button).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `gateways` | `string[]` | `[]` | Ids of the gateways to offer, in display order, for example `['razorpay', 'paypal', 'googlepay']`. |
| `amount` | `number` | `0` | Amount in integer minor units (cents, paise). Display only: your server decides the real amount. |
| `currency` | `string` | `'USD'` | ISO 4217 currency code, for example `INR` or `USD`. |
| `description` | `string` | `''` | Short description of the purchase, passed to gateways that show one. |
| `customer` | `TngPayCustomer` | `null` | Optional customer details used to prefill gateway forms. |
| `createOrder` (required) | `TngPayCreateOrder` |  | Required async handler: asks your server for an order or session for the chosen gateway and returns its payload. |
| `layout` | `'stacked' \| 'inline'` | `'stacked'` | `stacked` puts one full-width button per row; `inline` lets them sit side by side. |
| `disabled` | `boolean` | `false` | Disables every method. |
| `labels` | `TngPayLabels, Partial<TngPayLabels>` | `TNG_PAY_LABELS` | Overrides any of the texts; see `TngPayLabels`. |
| `config` | `Record<string, TngGatewayConfig>` | `{}` | Public settings per gateway id (keys, client ids, environment, theme colour, locale). Never a secret. |
| `adapters` | `TngGatewayAdapter[]` | `[]` | Extra adapters used only by this checkout; they win over the registry. Handy for demos and tests. |
| `orderTimeout` | `number` | `15_000` | Milliseconds `createOrder` may take before the payment fails with `order-timeout`. |
| `sdkTimeout` | `number` | `DEFAULT_SDK_TIMEOUT` | Milliseconds a gateway script may take to load. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(paid)` | `TngPayPaid` | Emits when the gateway reports success. Not proof of payment: verify on your server first. |
| `(failed)` | `TngPayFailed` | Emits when the order or the payment fails. |
| `(cancelled)` | `TngPayCancelled` | Emits when the customer closes the gateway window or cancels. |
| `(stateChange)` | `TngPayStateChange` | Emits on every state change. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `pay` | `(gatewayId: string): Promise<void>` | Starts a payment with the gateway of that id, as if its button had been clicked. Ignored while busy, disabled or after a payment. Fails with `adapter-missing` when no adapter is registered under the id. |
| `retry` | `(): void` | After a failure, drops the cached order and starts the same gateway again (same idempotency key). |
| `reset` | `(): void` | Returns to the idle state after a finished or failed payment. Does nothing while a payment is running. |
| `cancel` | `(): void` | Closes the UPI panel as a cancel. Does nothing when it is not open. |
| `reload` | `(gatewayId: string): void` | Loads a blocked or failed gateway script again. |

### TngPaymentGateways

Import: `import { TngPaymentGateways } from 'tesserang/payments';`

Registry of payment gateway adapters and the one place that loads their scripts. Root service: register your own adapter (Cashfree, PayU, Adyen...) or replace a built-in one once at start-up. Scripts load only from an allowlist of official https origins, once per URL, with a timeout. There is no way to load a script from a URL a user typed.

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `register` | `(adapter: TngGatewayAdapter): void` | Adds or replaces an adapter by its id. |
| `unregister` | `(id: string): boolean` | Removes an adapter; returns whether it existed. |
| `get` | `(id: string): TngGatewayAdapter \| undefined` | Finds an adapter by id. |
| `list` | `(): TngGatewayAdapter[]` | All registered adapters in registration order. |
| `allowScriptOrigin` | `(origin: string): void` | Allows scripts from one more https origin (for an adapter you wrote). Anything but a plain https origin is refused. |
| `isScriptUrlAllowed` | `(url: string): boolean` | True when the URL is https and its origin is on the allowlist. |
| `loadScript` | `(url: string, timeoutMs = DEFAULT_SDK_TIMEOUT): Promise<void>` | Loads a script once from an allowlisted origin. A repeat call for the same URL shares the first load. Rejects with `sdk-url-rejected` (not allowed), `sdk-blocked` (network, ad blocker or CSP), `sdk-timeout` or `sdk-unsupported` (server). |

## Gotchas

- `TngInstantCheckout` has required inputs: `createOrder`.
- `TngInstantCheckout` is a directive: put `[tngPayMount]` on an element, it is not a tag of its own.
- `TngPaymentGateways` is a service provided in root: use `inject(TngPaymentGateways)`, do not add it to `providers`.

## Related

- [Address autocomplete](https://tesserang.dev/components/address-autocomplete.md): Suggest addresses from any provider you plug in.
- [Button](https://tesserang.dev/components/button.md): Variants, sizes and a loading state for buttons and links.
- [Captcha](https://tesserang.dev/components/captcha.md): Cloudflare Turnstile or Google reCAPTCHA v3 through one component.
- [Select button](https://tesserang.dev/components/select-button.md): A segmented choice for a few options.

---

Source of truth: https://tesserang.dev/instant-checkout (this file is generated by `tools/gen-llm.mjs`).
