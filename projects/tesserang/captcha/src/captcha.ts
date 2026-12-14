import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  createEnvironmentInjector,
  DestroyRef,
  effect,
  EnvironmentInjector,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  ViewEncapsulation,
  type Provider,
} from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { CaptchaProvider, NgxEasyCaptchaService, provideNgxEasyCaptcha, type ICaptchaError } from '@angx/ngx-easy-captcha';

/** Which service issues the token. */
export type TngCaptchaProvider = 'turnstile' | 'recaptcha';

export type { ICaptchaError as TngCaptchaError } from '@angx/ngx-easy-captcha';

let nextId = 0;

/**
 * A captcha. Wraps `@angx/ngx-easy-captcha`: Cloudflare Turnstile (an interactive widget rendered in place) or
 * Google reCAPTCHA v3 (invisible, scored by action). The issued token is a two-way `[(token)]`; send it to your
 * server and verify it there with your secret key. A token proves nothing on its own.
 *
 * Needs the optional peer `@angx/ngx-easy-captcha` (Angular 21 or newer). Import it from `tesserang/captcha`.
 *
 * ```html
 * <tng-captcha provider="turnstile" siteKey="0x4AAA..." [(token)]="token" (failed)="onError($event)" />
 * ```
 */
@Component({
  selector: 'tng-captcha',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-captcha',
    '[class.tng-captcha--ok]': 'token()',
    '[class.tng-captcha--invisible]': 'provider() === "recaptcha"',
    '[attr.data-provider]': 'provider()',
  },
  template: `
    @if (provider() === 'turnstile') {
      <div class="tng-captcha__target" [id]="targetId"></div>
    } @else {
      <p class="tng-captcha__note">
        <span class="tng-captcha__dot" aria-hidden="true"></span>
        {{ token() ? tx().verified : tx().protected }}
      </p>
    }
    <span class="tng-captcha__status" role="status" aria-live="polite">{{ token() ? tx().verified : '' }}</span>
  `,
  styles: `
    .tng-captcha { display: block; min-height: 1.5rem; font-family: var(--tng-font); }
    .tng-captcha__target { min-height: 65px; }
    .tng-captcha__note { display: inline-flex; align-items: center; gap: 0.5rem; margin: 0; color: var(--tng-text-muted); font-size: 0.8125rem; }
    .tng-captcha__dot { width: 0.5rem; height: 0.5rem; border-radius: 50%; background: var(--tng-border-strong, #94a3b8); }
    .tng-captcha--ok .tng-captcha__dot { background: #16a34a; }
    .tng-captcha__status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  `,
})
export class TngCaptcha {
  private readonly parent = inject(EnvironmentInjector);
  private session?: EnvironmentInjector;

  /** Turnstile renders a widget; reCAPTCHA v3 is invisible. */
  readonly provider = input<TngCaptchaProvider>('turnstile');
  /** The public site key from your Cloudflare or Google console. */
  readonly siteKey = input.required<string>();
  /** reCAPTCHA only: the action name the token is issued for, for example `login`. */
  readonly action = input('submit');
  /** The latest token, or an empty string. Two way bindable; it is cleared when the provider or key changes. */
  readonly token = model('');
  /** Emits a non-fatal problem from the provider (script blocked, challenge failed, token expired). */
  readonly failed = output<ICaptchaError>();
  /** Text read out when a token is issued. */
  readonly verifiedLabel = input('Verified');
  /** reCAPTCHA only: the notice shown in place of a widget. */
  readonly protectedLabel = input('Protected by reCAPTCHA');

  private readonly i18n = inject(TngI18n);
  protected readonly tx = computed(() => ({
    verified: tngText(this.i18n, 'tng.captcha.verifiedLabel', this.verifiedLabel(), 'Verified'),
    protected: tngText(this.i18n, 'tng.captcha.protectedLabel', this.protectedLabel(), 'Protected by reCAPTCHA'),
  }));

  protected readonly targetId = `tng-captcha-${++nextId}`;
  private readonly browser = signal(false);
  private service?: NgxEasyCaptchaService;
  private subs: { unsubscribe(): void }[] = [];

  constructor() {
    afterNextRender(() => this.browser.set(true));

    // (re)start whenever the provider, key or action changes, once the view exists
    effect(() => {
      if (!this.browser()) return;
      const provider = this.provider();
      const siteKey = this.siteKey();
      const action = this.action();
      untracked(() => this.start(provider, siteKey, action));
    });

    inject(DestroyRef).onDestroy(() => this.stop(false));
  }

  /** Requests a new token (reCAPTCHA) or resets the widget (Turnstile). Call it after a failed submit. */
  refresh(): void {
    this.token.set('');
    this.service?.refresh();
  }

  private start(provider: TngCaptchaProvider, siteKey: string, action: string): void {
    this.stop();
    if (!siteKey) return;
    const providers = provideNgxEasyCaptcha({
      provider: provider === 'turnstile' ? CaptchaProvider.CloudFlare : CaptchaProvider.Google,
      siteKey,
      initializer: provider === 'turnstile' ? this.targetId : action,
    }) as Provider[];
    try {
      // Its own injector so the service, its script tag and the widget are torn down with it.
      this.session = createEnvironmentInjector(providers, this.parent);
      this.service = this.session.get(NgxEasyCaptchaService);
    } catch (e) {
      this.failed.emit({ code: 'misconfigured', message: e instanceof Error ? e.message : String(e) });
      return;
    }
    this.subs.push(
      this.service.$.subscribe((t) => this.token.set(t)),
      this.service.errors$.subscribe((e) => {
        this.token.set('');
        this.failed.emit(e);
      }),
    );
  }

  private stop(clearToken = true): void {
    // On destroy the token is left alone so a two-way binding is not overwritten with ''.
    if (clearToken) this.token.set('');
    this.subs.forEach((s) => s.unsubscribe());
    this.subs = [];
    this.service = undefined;
    this.session?.destroy();
    this.session = undefined;
  }
}
