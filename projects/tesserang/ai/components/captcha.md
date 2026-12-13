# Captcha

> Cloudflare Turnstile or Google reCAPTCHA v3 through one component.

- Docs page: https://tesserang.dev/captcha
- Category: Form
- Selectors: `tng-captcha`
- Classes: `TngCaptcha`
- Import from: `tesserang/captcha`
- Requires: `npm install @angx/ngx-easy-captcha`

## Overview

Protect a form with Cloudflare Turnstile or Google reCAPTCHA v3 through one component. It is built on [`@angx/ngx-easy-captcha`](https://www.npmjs.com/package/@angx/ngx-easy-captcha), which loads the provider script only when needed and removes the widget and script when the component is destroyed.

## When to use

Use `tng-captcha` to get a Cloudflare Turnstile or Google reCAPTCHA v3 token for a form.

## When not to use

If this is not quite what you need, look at: [Address autocomplete](https://tesserang.dev/components/address-autocomplete.md) (suggest addresses from any provider you plug in); [Instant checkout](https://tesserang.dev/components/instant-checkout.md) (pay buttons for Razorpay, PayPal, Stripe, Google Pay, Apple Pay and UPI, with your server creating and verifying the order).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCaptcha } from 'tesserang/captcha';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-captcha provider="turnstile" siteKey="0x4AAA..." [(token)]="token" (failed)="onError($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngCaptcha } from 'tesserang/captcha';

@Component({
  selector: 'app-example',
  imports: [TngCaptcha],
  template: `
    <tng-captcha provider="turnstile" siteKey="0x4AAA..." [(token)]="token" (failed)="onError($event)" />
  `,
})
export class Example {
  protected readonly token = signal<any>(null); // set the initial value
  protected onError(): void {
    // your code
  }
}
```

## More examples

### Turnstile in a form

```html
<tng-captcha
  provider="turnstile"
  siteKey="0x4AAAAAAA..."
  [(token)]="token"
  (failed)="onError($event)" />

<button [disabled]="!token()">Sign in</button>
```

```ts
import { Component, signal } from '@angular/core';
import { TngCaptcha, TngCaptchaError } from 'tesserang/captcha';

@Component({
  selector: 'app-signin',
  imports: [TngCaptcha],
  template: `
    <tng-captcha provider="turnstile" siteKey="0x4AAAAAAA..." [(token)]="token" (failed)="onError($event)" />
    <button [disabled]="!token()" (click)="submit()">Sign in</button>
  `,
})
export class SignIn {
  protected readonly token = signal('');

  protected onError(e: TngCaptchaError): void {
    console.warn(e.code, e.message);
  }

  protected submit(): void {
    // POST this.token() to your server and verify it there with your secret key.
  }
}
```

### reCAPTCHA v3

```html
<tng-captcha
  provider="recaptcha"
  siteKey="6Lc..."
  action="login"
  [(token)]="token" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCaptcha (`tng-captcha`)

Import: `import { TngCaptcha } from 'tesserang/captcha';` (also needs: `@angx/ngx-easy-captcha`)

A captcha. Wraps `@angx/ngx-easy-captcha`: Cloudflare Turnstile (an interactive widget rendered in place) or Google reCAPTCHA v3 (invisible, scored by action). The issued token is a two-way `[(token)]`; send it to your server and verify it there with your secret key. A token proves nothing on its own. Needs the optional peer `@angx/ngx-easy-captcha` (Angular 21 or newer). Import it from `tesserang/captcha`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `provider` | `TngCaptchaProvider` | `'turnstile'` | Turnstile renders a widget; reCAPTCHA v3 is invisible. |
| `siteKey` (required) | `string` |  | The public site key from your Cloudflare or Google console. |
| `action` | `string` | `'submit'` | reCAPTCHA only: the action name the token is issued for, for example `login`. |
| `verifiedLabel` | `string` | `'Verified'` | Text read out when a token is issued. |
| `protectedLabel` | `string` | `'Protected by reCAPTCHA'` | reCAPTCHA only: the notice shown in place of a widget. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(token)]` | `string` | `''` | The latest token, or an empty string. Two way bindable; it is cleared when the provider or key changes. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(failed)` | `ICaptchaError` | Emits a non-fatal problem from the provider (script blocked, challenge failed, token expired). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `refresh` | `(): void` | Requests a new token (reCAPTCHA) or resets the widget (Turnstile). Call it after a failed submit. |

## Gotchas

- Import from `tesserang/captcha` and install `@angx/ngx-easy-captcha`.
- The token proves nothing by itself: verify it on your server with your secret key.
- `TngCaptcha` has required inputs: `siteKey`.
- `TngCaptcha` needs `@angx/ngx-easy-captcha` installed in the app; it is imported from `tesserang/captcha`, not from `tesserang`.

## Related

- [Address autocomplete](https://tesserang.dev/components/address-autocomplete.md): Suggest addresses from any provider you plug in.
- [Instant checkout](https://tesserang.dev/components/instant-checkout.md): Pay buttons for Razorpay, PayPal, Stripe, Google Pay, Apple Pay and UPI, with your server creating and verifying the order.

---

Source of truth: https://tesserang.dev/captcha (this file is generated by `tools/gen-llm.mjs`).
