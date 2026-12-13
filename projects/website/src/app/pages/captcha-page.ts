import { Component, signal, viewChild } from '@angular/core';
import { TngButton, TngInputText } from 'tesserang';
import { TngCaptcha, TngCaptchaError } from 'tesserang/captcha';
import { DemoBlock } from '../shared/demo-block';
import { RequiresNote } from '../shared/requires-note';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './captcha-page.en.json';

registerEn('captcha', en);

/** Cloudflare's published test key: it always passes and works on any domain, including localhost. */
const TURNSTILE_TEST_KEY = '1x00000000000000000000AA';

@Component({
  imports: [RequiresNote, TngCaptcha, TngButton, TngInputText, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'captcha.title' | t }}</h1>
    <p class="lead" [tHtml]="'captcha.lead'"></p>

    <web-requires
      component="tng-captcha"
      entry="tesserang/captcha"
      command="npm install @angx/ngx-easy-captcha"
      [packages]="'captcha.requires.packages' | t"
    />

    <h2>{{ 'captcha.turnstile.heading' | t }}</h2>
    <p>{{ 'captcha.turnstile.intro' | t }}</p>
    <web-demo [title]="'captcha.turnstile.demo' | t" [code]="turnstileCode" [ts]="turnstileTs">
      <form class="form" (submit)="submit($event)">
        <input tngInputText fluid placeholder="Email address" aria-label="Email address" />
        <tng-captcha #cap provider="turnstile" [siteKey]="testKey" [(token)]="token" (failed)="onFail($event)" />
        <div class="row">
          <button tng-button type="submit" [disabled]="!token()">Sign in</button>
          <button tng-button type="button" variant="outline" (click)="cap.refresh()">Reset</button>
        </div>
        <p class="muted">
          @if (token()) {
            {{ 'captcha.turnstile.token' | t: { count: token().length } }}
          } @else {
            {{ 'captcha.turnstile.waiting' | t }}
          }
        </p>
        @if (error(); as e) {
          <p class="err">{{ e }}</p>
        }
        @if (sent()) {
          <p class="muted">{{ 'captcha.turnstile.sent' | t }}</p>
        }
      </form>
    </web-demo>

    <h2>{{ 'captcha.recaptcha.heading' | t }}</h2>
    <p [tHtml]="'captcha.recaptcha.intro'"></p>
    <web-demo [title]="'captcha.recaptcha.demo' | t" [code]="recaptchaCode">
      <p class="muted" [tHtml]="'captcha.recaptcha.note'"></p>
    </web-demo>

    <h2>{{ 'captcha.verify.heading' | t }}</h2>
    <p [tHtml]="'captcha.verify.intro'"></p>

    <h2>{{ 'captcha.good.heading' | t }}</h2>
    <ul>
      <li>{{ 'captcha.good.cleared' | t }}</li>
      <li>{{ 'captcha.good.shared' | t }}</li>
      <li>{{ 'captcha.good.ssr' | t }}</li>
      <li [tHtml]="'captcha.good.csp'"></li>
      <li [tHtml]="'captcha.good.keys'"></li>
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
