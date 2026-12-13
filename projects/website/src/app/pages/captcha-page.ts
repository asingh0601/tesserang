import { Component, signal, viewChild } from '@angular/core';
import { TngButton, TngInputText } from 'tesserang';
import { TngCaptcha, TngCaptchaError } from 'tesserang/captcha';
import { DemoBlock } from '../shared/demo-block';
import { RequiresNote } from '../shared/requires-note';

/** Cloudflare's published test key: it always passes and works on any domain, including localhost. */
const TURNSTILE_TEST_KEY = '1x00000000000000000000AA';

@Component({
  imports: [RequiresNote, TngCaptcha, TngButton, TngInputText, DemoBlock],
  template: `
    <h1>Captcha</h1>
    <p class="lead">
      Protect a form with Cloudflare Turnstile or Google reCAPTCHA v3 through one component. It is built on
      <a href="https://www.npmjs.com/package/&#64;angx/ngx-easy-captcha" target="_blank" rel="noopener noreferrer"><code>&#64;angx/ngx-easy-captcha</code></a>,
      which loads the provider script only when needed and removes the widget and script when the component is destroyed.
    </p>

    <web-requires
      component="tng-captcha"
      entry="tesserang/captcha"
      command="npm install @angx/ngx-easy-captcha"
      packages="@angx/ngx-easy-captcha 3.1 or newer"
    />

    <h2>Cloudflare Turnstile</h2>
    <p>An interactive widget rendered in place. This demo uses Cloudflare's test site key, which always passes.</p>
    <web-demo title="Turnstile in a form" [code]="turnstileCode" [ts]="turnstileTs">
      <form class="form" (submit)="submit($event)">
        <input tngInputText fluid placeholder="Email address" aria-label="Email address" />
        <tng-captcha #cap provider="turnstile" [siteKey]="testKey" [(token)]="token" (failed)="onFail($event)" />
        <div class="row">
          <button tng-button type="submit" [disabled]="!token()">Sign in</button>
          <button tng-button type="button" variant="outline" (click)="cap.refresh()">Reset</button>
        </div>
        <p class="muted">
          @if (token()) {
            Token received ({{ token().length }} characters). Send it to your server and verify it there.
          } @else {
            Waiting for the challenge.
          }
        </p>
        @if (error(); as e) {
          <p class="err">{{ e }}</p>
        }
        @if (sent()) {
          <p class="muted">Submitted with a token. In a real app the server verifies it.</p>
        }
      </form>
    </web-demo>

    <h2>Google reCAPTCHA v3</h2>
    <p>
      Invisible: there is no challenge, only a score. The component shows a small notice and Google's own badge appears at the bottom
      right of the page. <code>action</code> names what the token is for.
    </p>
    <web-demo title="reCAPTCHA v3" [code]="recaptchaCode">
      <p class="muted">
        There is no universal test key for reCAPTCHA v3, so this one is shown as code. Register your domain, including
        <code>localhost</code>, for a site key.
      </p>
    </web-demo>

    <h2>Verify on your server</h2>
    <p>
      A token proves nothing until your back end posts it, with your <strong>secret</strong> key, to the provider's verification
      endpoint. Never put the secret key in the browser.
    </p>

    <h2>Good to know</h2>
    <ul>
      <li>The token is cleared whenever the provider, key or action changes, and after a provider error.</li>
      <li>Several captchas on one page share one script tag safely.</li>
      <li>Safe with server-side rendering: nothing runs until the page is in the browser.</li>
      <li>
        If you set a Content-Security-Policy, allow the provider: <code>https://challenges.cloudflare.com</code> for Turnstile, and
        <code>https://www.google.com</code> and <code>https://www.gstatic.com</code> for reCAPTCHA.
      </li>
      <li>Cloudflare test keys: <code>1x00000000000000000000AA</code> always passes, <code>2x00000000000000000000AB</code> always blocks, <code>3x00000000000000000000FF</code> forces an interactive challenge.</li>
    </ul>
  `,
  styles: `
    .form { display: flex; flex-direction: column; gap: 0.9rem; width: 100%; max-width: 22rem; }
    .row { display: flex; gap: 0.6rem; }
    .muted, .err { margin: 0; font-size: 0.85rem; }
    .err { color: var(--tng-danger, #dc2626); }
    .note-box { margin: 1rem 0; padding: 0.9rem 1.1rem; border: 1px solid var(--tng-border); border-radius: 14px; background: color-mix(in srgb, var(--tng-primary) 5%, var(--tng-surface)); }
    .note-box p { margin: 0 0 0.5rem; }
    .note-box pre { margin: 0; padding: 0.5rem 0.75rem; border-radius: 8px; background: var(--tng-surface-raised); font-size: 0.85rem; overflow-x: auto; }
  `,
})
export class CaptchaPage {
  protected readonly testKey = TURNSTILE_TEST_KEY;
  protected readonly token = signal('');
  protected readonly error = signal('');
  protected readonly sent = signal(false);
  protected readonly captcha = viewChild(TngCaptcha);

  protected onFail(e: TngCaptchaError): void {
    this.error.set(e.message);
  }

  protected submit(e: Event): void {
    e.preventDefault();
    this.sent.set(!!this.token());
  }

  protected readonly turnstileCode = `<tng-captcha
  provider="turnstile"
  siteKey="0x4AAAAAAA..."
  [(token)]="token"
  (failed)="onError($event)" />

<button [disabled]="!token()">Sign in</button>`;

  protected readonly turnstileTs = `import { Component, signal } from '@angular/core';
import { TngCaptcha, TngCaptchaError } from 'tesserang/captcha';

@Component({
  selector: 'app-signin',
  imports: [TngCaptcha],
  template: \`
    <tng-captcha provider="turnstile" siteKey="0x4AAAAAAA..." [(token)]="token" (failed)="onError($event)" />
    <button [disabled]="!token()" (click)="submit()">Sign in</button>
  \`,
})
export class SignIn {
  protected readonly token = signal('');

  protected onError(e: TngCaptchaError): void {
    console.warn(e.code, e.message);
  }

  protected submit(): void {
    // POST this.token() to your server and verify it there with your secret key.
  }
}`;

  protected readonly recaptchaCode = `<tng-captcha
  provider="recaptcha"
  siteKey="6Lc..."
  action="login"
  [(token)]="token" />`;
}
