import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngI18n, tngText } from 'tesserang';
import { TngCheckbox } from 'tesserang';
import { TngInputText } from 'tesserang';
import { tngUid } from 'tesserang';
import { TngPassword } from 'tesserang';
import { tngCheckPasswordRules, tngIsValidAuthEmail, TngPasswordRule, tngPasswordRules } from './auth-utils';

/** What the login card is doing: sign in, sign up, ask for a reset link, or choose a new password. */
export type TngLoginMode = 'signin' | 'signup' | 'forgot' | 'reset';

/** A field the login card can show. */
export type TngLoginField = 'name' | 'email' | 'code' | 'password' | 'confirmPassword' | 'remember' | 'terms';

/** What `submitted` emits. Only fields shown in the current mode are present. */
export interface TngLoginValue {
  mode: TngLoginMode;
  name?: string;
  email?: string;
  code?: string;
  password?: string;
  remember?: boolean;
  terms?: boolean;
}

/** Every text of the login card. Pass only the ones you want to change (for example Spanish). */
export interface TngLoginLabels {
  signinTitle: string;
  signupTitle: string;
  forgotTitle: string;
  resetTitle: string;
  signinText: string;
  signupText: string;
  forgotText: string;
  resetText: string;
  name: string;
  email: string;
  code: string;
  password: string;
  confirmPassword: string;
  remember: string;
  terms: string;
  signinSubmit: string;
  signupSubmit: string;
  forgotSubmit: string;
  resetSubmit: string;
  forgotLink: string;
  signupLink: string;
  signinLink: string;
  backLink: string;
  or: string;
  rulesTitle: string;
  ruleMet: string;
  ruleNotMet: string;
  requiredName: string;
  requiredEmail: string;
  invalidEmail: string;
  requiredCode: string;
  requiredPassword: string;
  weakPassword: string;
  requiredConfirm: string;
  mismatch: string;
  requiredTerms: string;
}

const DEFAULT_LABELS: TngLoginLabels = {
  signinTitle: 'Sign in',
  signupTitle: 'Create your account',
  forgotTitle: 'Forgot your password?',
  resetTitle: 'Choose a new password',
  signinText: 'Welcome back. Enter your details to continue.',
  signupText: 'It takes less than a minute.',
  forgotText: 'Enter your e-mail address and we will send you a link to reset it.',
  resetText: 'Pick a password you have not used before.',
  name: 'Full name',
  email: 'E-mail address',
  code: 'Code from the e-mail',
  password: 'Password',
  confirmPassword: 'Confirm password',
  remember: 'Keep me signed in',
  terms: 'I agree to the terms',
  signinSubmit: 'Sign in',
  signupSubmit: 'Create account',
  forgotSubmit: 'Send reset link',
  resetSubmit: 'Save new password',
  forgotLink: 'Forgot password?',
  signupLink: 'Create an account',
  signinLink: 'Already have an account? Sign in',
  backLink: 'Back to sign in',
  or: 'or',
  rulesTitle: 'Your password needs',
  ruleMet: 'done',
  ruleNotMet: 'missing',
  requiredName: 'Enter your name.',
  requiredEmail: 'Enter your e-mail address.',
  invalidEmail: 'Enter a valid e-mail address, like name@example.com.',
  requiredCode: 'Enter the code.',
  requiredPassword: 'Enter your password.',
  weakPassword: 'The password does not meet all the requirements.',
  requiredConfirm: 'Repeat the password.',
  mismatch: 'The passwords do not match.',
  requiredTerms: 'You need to accept the terms to continue.',
};

const DEFAULT_FIELDS: Record<TngLoginMode, TngLoginField[]> = {
  signin: ['email', 'password', 'remember'],
  signup: ['name', 'email', 'password', 'confirmPassword', 'terms'],
  forgot: ['email'],
  reset: ['password', 'confirmPassword'],
};

/**
 * Sign in, sign up, forgot password and reset password in one card, switched by `mode`.
 * It only collects and validates: `submitted` carries the values (when they are valid) and the app does the request.
 * It makes no network calls and keeps no password anywhere but in memory while the card is open.
 *
 * @example
 * ```html
 * <tng-login-card mode="signup" [passwordRules]="strict"
 *   [showName]="false" [showTerms]="false" [showModeLinks]="false" />
 * ```
 */
@Component({
  selector: 'tng-login-card',
  imports: [FormsModule, TngButton, TngCheckbox, TngInputText, TngPassword],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './login-card.scss',
  host: { class: 'tng-login' },
  template: `
    <form class="tng-login__form" ngNoForm novalidate [attr.aria-labelledby]="uid + '-title'" [attr.aria-busy]="loading() || null" (submit)="onSubmit($event)">
      <header class="tng-login__head">
        <h2 class="tng-login__title" [id]="uid + '-title'">{{ title() }}</h2>
        <p class="tng-login__text">{{ text() }}</p>
      </header>

      @if (error()) {
        <div class="tng-login__banner tng-login__banner--error" role="alert">{{ error() }}</div>
      }
      @if (info()) {
        <div class="tng-login__banner tng-login__banner--info" role="status">{{ info() }}</div>
      }

      @if (has('name')) {
        <div class="tng-login__field">
          <label class="tng-login__label" [for]="id('name')">{{ t().name }}</label>
          <input
            tngInputText
            fluid
            type="text"
            [id]="id('name')"
            name="name"
            autocomplete="name"
            [value]="name()"
            [invalid]="showError('name')"
            (input)="name.set($any($event.target).value)"
            (blur)="touch('name')"
          />
          @if (showError('name')) {
            <p class="tng-login__error" [id]="id('name') + '-err'">{{ errors()['name'] }}</p>
          }
        </div>
      }

      @if (has('email')) {
        <div class="tng-login__field">
          <label class="tng-login__label" [for]="id('email')">{{ t().email }}</label>
          <input
            tngInputText
            fluid
            type="email"
            [id]="id('email')"
            name="email"
            [attr.autocomplete]="mode() === 'signin' ? 'username' : 'email'"
            inputmode="email"
            autocapitalize="none"
            spellcheck="false"
            [value]="email()"
            [invalid]="showError('email')"
            (input)="email.set($any($event.target).value)"
            (blur)="touch('email')"
          />
          @if (showError('email')) {
            <p class="tng-login__error" [id]="id('email') + '-err'">{{ errors()['email'] }}</p>
          }
        </div>
      }

      @if (has('code')) {
        <div class="tng-login__field">
          <label class="tng-login__label" [for]="id('code')">{{ t().code }}</label>
          <input
            tngInputText
            fluid
            type="text"
            [id]="id('code')"
            name="code"
            autocomplete="one-time-code"
            inputmode="numeric"
            spellcheck="false"
            [value]="code()"
            [invalid]="showError('code')"
            (input)="code.set($any($event.target).value)"
            (blur)="touch('code')"
          />
          @if (showError('code')) {
            <p class="tng-login__error" [id]="id('code') + '-err'">{{ errors()['code'] }}</p>
          }
        </div>
      }

      @if (has('password')) {
        <div class="tng-login__field">
          <label class="tng-login__label" [for]="id('password')">{{ t().password }}</label>
          <tng-password
            fluid
            toggleMask
            [inputId]="id('password')"
            name="password"
            [autocomplete]="newPassword() ? 'new-password' : 'current-password'"
            [feedback]="newPassword()"
            [invalid]="showError('password')"
            [ngModel]="password()"
            (ngModelChange)="password.set($event)"
            (blurred)="touch('password')"
          />
          @if (showError('password')) {
            <p class="tng-login__error" [id]="id('password') + '-err'">{{ errors()['password'] }}</p>
          }
          @if (newPassword() && ruleResults().length) {
            <ul class="tng-login__rules" [id]="id('password') + '-rules'" [attr.aria-label]="t().rulesTitle">
              @for (r of ruleResults(); track r.rule.id) {
                <li class="tng-login__rule" [class.tng-login__rule--met]="r.met">
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    @if (r.met) {
                      <path d="M3.5 8.5l3 3 6-7" />
                    } @else {
                      <circle cx="8" cy="8" r="2.2" />
                    }
                  </svg>
                  <span>{{ ruleLabel(r.rule) }}</span>
                  <span class="tng-login__sr">({{ r.met ? t().ruleMet : t().ruleNotMet }})</span>
                </li>
              }
            </ul>
          }
        </div>
      }

      @if (has('confirmPassword')) {
        <div class="tng-login__field">
          <label class="tng-login__label" [for]="id('confirmPassword')">{{ t().confirmPassword }}</label>
          <tng-password
            fluid
            toggleMask
            [inputId]="id('confirmPassword')"
            name="confirmPassword"
            autocomplete="new-password"
            [feedback]="false"
            [invalid]="showError('confirmPassword')"
            [ngModel]="confirm()"
            (ngModelChange)="confirm.set($event)"
            (blurred)="touch('confirmPassword')"
          />
          @if (showError('confirmPassword')) {
            <p class="tng-login__error" [id]="id('confirmPassword') + '-err'">{{ errors()['confirmPassword'] }}</p>
          }
        </div>
      }

      @if (has('remember')) {
        <div class="tng-login__check">
          <tng-checkbox binary [inputId]="id('remember')" name="remember" [ngModel]="remember()" (ngModelChange)="remember.set($event)" />
          <label [for]="id('remember')">{{ t().remember }}</label>
        </div>
      }

      @if (has('terms')) {
        <div class="tng-login__field">
          <div class="tng-login__check">
            <tng-checkbox
              binary
              [inputId]="id('terms')"
              name="terms"
              [invalid]="showError('terms')"
              [ngModel]="terms()"
              (ngModelChange)="terms.set($event)"
              (blurred)="touch('terms')"
            />
            <span><label [for]="id('terms')">{{ t().terms }}</label> <ng-content select="[tngTerms]" /></span>
          </div>
          @if (showError('terms')) {
            <p class="tng-login__error" [id]="id('terms') + '-err'">{{ errors()['terms'] }}</p>
          }
        </div>
      }

      <button tng-button type="submit" class="tng-login__submit" [loading]="loading()">{{ submitLabel() }}</button>

      @if (mode() === 'signin' || mode() === 'signup') {
        <div class="tng-login__alt">
          <div class="tng-login__or" role="separator"><span>{{ t().or }}</span></div>
          <div class="tng-login__social"><ng-content select="[tngSocial]" /></div>
        </div>
      }

      <nav class="tng-login__links" [attr.aria-label]="t().backLink">
        @if (showModeLinks()) {
          @switch (mode()) {
            @case ('signin') {
              <button type="button" class="tng-login__link" (click)="setMode('forgot')">{{ t().forgotLink }}</button>
              <button type="button" class="tng-login__link" (click)="setMode('signup')">{{ t().signupLink }}</button>
            }
            @case ('signup') {
              <button type="button" class="tng-login__link" (click)="setMode('signin')">{{ t().signinLink }}</button>
            }
            @default {
              <button type="button" class="tng-login__link" (click)="setMode('signin')">{{ t().backLink }}</button>
            }
          }
        }
        <ng-content select="[tngLinks]" />
      </nav>
    </form>
  `,
})
export class TngLoginCard {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly uid = tngUid('tng-login');

  /** What the card does: signin, signup, forgot or reset. Two-way bindable; the built-in links change it. */
  readonly mode = model<TngLoginMode>('signin');
  /** Shows exactly these fields instead of the default set of the mode. */
  readonly fields = input<TngLoginField[] | null>(null);
  /** Shows the "keep me signed in" box in sign in mode. */
  readonly showRemember = input(true, { transform: booleanAttribute });
  /** Shows the name field in sign up mode. */
  readonly showName = input(true, { transform: booleanAttribute });
  /** Shows the confirm password field in sign up and reset modes. */
  readonly showConfirm = input(true, { transform: booleanAttribute });
  /** Shows the terms checkbox in sign up mode; it must be ticked to submit. */
  readonly showTerms = input(true, { transform: booleanAttribute });
  /** Shows the built-in links (forgot password, create account, back to sign in). */
  readonly showModeLinks = input(true, { transform: booleanAttribute });
  /** Rules a new password must meet, shown as a live checklist. An empty list turns the checks off. */
  readonly passwordRules = input<TngPasswordRule[]>(tngPasswordRules());
  /** Disables submitting and shows a spinner on the button while the app does the request. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** An error from the app (wrong password, expired link). Shown in a banner announced to screen readers. */
  readonly error = input<string | null | undefined>(null);
  /** A success note from the app (for example "Reset link sent"). Shown in a status banner. */
  readonly info = input<string | null | undefined>(null);
  /** Texts of the card; pass only those you want to change. */
  readonly labels = input<Partial<TngLoginLabels>>({});
  /** Value to start the e-mail field with. */
  readonly initialEmail = input('');

  /** Emits the values when the form is valid and the user submits it (button or Enter). */
  readonly submitted = output<TngLoginValue>();
  /** Emits the ids of the invalid fields when the user submits an invalid form. */
  readonly invalidSubmit = output<TngLoginField[]>();

  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly code = signal('');
  protected readonly password = signal('');
  protected readonly confirm = signal('');
  protected readonly remember = signal(false);
  protected readonly terms = signal(false);
  private readonly touched = signal<ReadonlySet<string>>(new Set());
  private readonly attempted = signal(false);

  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngLoginLabels>(() => {
    const user = this.labels();
    const out = { ...DEFAULT_LABELS } as Record<string, string>;
    for (const k of Object.keys(DEFAULT_LABELS) as (keyof TngLoginLabels)[]) {
      out[k] = tngText(this.i18n, `tng.loginCard.labels.${k}`, user[k], DEFAULT_LABELS[k]);
    }
    return out as unknown as TngLoginLabels;
  });
  protected readonly newPassword = computed(() => this.mode() === 'signup' || this.mode() === 'reset');
  protected readonly activeFields = computed<TngLoginField[]>(() => {
    const explicit = this.fields();
    if (Array.isArray(explicit)) return explicit;
    return (DEFAULT_FIELDS[this.mode()] ?? DEFAULT_FIELDS.signin).filter(
      (f) =>
        (f !== 'remember' || this.showRemember()) &&
        (f !== 'name' || this.showName()) &&
        (f !== 'confirmPassword' || this.showConfirm()) &&
        (f !== 'terms' || this.showTerms()),
    );
  });
  protected readonly ruleResults = computed(() => tngCheckPasswordRules(this.password(), this.passwordRules() ?? []));
  protected readonly title = computed(() => this.t()[`${this.mode()}Title` as const]);
  protected readonly text = computed(() => this.t()[`${this.mode()}Text` as const]);
  protected readonly submitLabel = computed(() => this.t()[`${this.mode()}Submit` as const]);

  /** Current validation message of each shown field (a field without a problem has no entry). */
  protected readonly errors = computed<Record<string, string>>(() => {
    const t = this.t();
    const out: Record<string, string> = {};
    for (const f of this.activeFields()) {
      switch (f) {
        case 'name':
          if (!this.name().trim()) out[f] = t.requiredName;
          break;
        case 'email':
          if (!this.email().trim()) out[f] = t.requiredEmail;
          else if (!tngIsValidAuthEmail(this.email())) out[f] = t.invalidEmail;
          break;
        case 'code':
          if (!this.code().trim()) out[f] = t.requiredCode;
          break;
        case 'password':
          if (!this.password()) out[f] = t.requiredPassword;
          else if (this.newPassword() && this.ruleResults().some((r) => !r.met)) out[f] = t.weakPassword;
          break;
        case 'confirmPassword':
          if (!this.confirm()) out[f] = t.requiredConfirm;
          else if (this.confirm() !== this.password()) out[f] = t.mismatch;
          break;
        case 'terms':
          if (!this.terms()) out[f] = t.requiredTerms;
          break;
      }
    }
    return out;
  });

  constructor() {
    effect(() => {
      const e = this.initialEmail();
      untracked(() => {
        if (e && !this.email()) this.email.set(e);
      });
    });
    effect(() => {
      this.mode();
      untracked(() => this.resetState());
    });
    // Point each control at its error and checklist and flag it for assistive technology.
    afterRenderEffect(() => {
      const errs = this.errors();
      const shown = this.activeFields().filter((f) => this.showError(f));
      const root = this.host.nativeElement;
      for (const f of this.activeFields()) {
        const el = root.querySelector<HTMLElement>('#' + this.id(f));
        if (!el) continue;
        const bad = shown.includes(f) && !!errs[f];
        const ids: string[] = [];
        if (bad) ids.push(this.id(f) + '-err');
        if (f === 'password' && this.newPassword() && this.ruleResults().length) ids.push(this.id(f) + '-rules');
        if (bad) el.setAttribute('aria-invalid', 'true');
        else el.removeAttribute('aria-invalid');
        if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
        else el.removeAttribute('aria-describedby');
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.password.set('');
      this.confirm.set('');
      this.code.set('');
    });
  }

  /** Clears the typed secrets and the shown validation messages, for example after the app handled a submit. */
  reset(): void {
    this.resetState();
  }

  /** Moves focus to a field of the form. */
  focusField(field: TngLoginField): void {
    this.host.nativeElement.querySelector<HTMLElement>('#' + this.id(field))?.focus();
  }

  protected id(f: string): string {
    return `${this.uid}-${f}`;
  }

  /** The built-in rules of `tngPasswordRules()` are translated; a rule with its own text is shown as it is. */
  protected ruleLabel(rule: TngPasswordRule): string {
    const english: Record<string, string> = { lower: 'A lower case letter', upper: 'An upper case letter', digit: 'A number', symbol: 'A symbol' };
    if (rule.id === 'minLength') {
      const m = /^At least (\d+) characters$/.exec(rule.label);
      return m ? tngText(this.i18n, 'tng.loginCard.rules.minLength', undefined, 'At least {n} characters', { n: m[1] }) : rule.label;
    }
    const fallback = english[rule.id];
    return fallback && rule.label === fallback ? tngText(this.i18n, `tng.loginCard.rules.${rule.id}`, undefined, fallback) : rule.label;
  }

  protected has(f: TngLoginField): boolean {
    return this.activeFields().includes(f);
  }

  protected touch(f: string): void {
    this.touched.update((s) => new Set(s).add(f));
  }

  protected showError(f: string): boolean {
    return (this.attempted() || this.touched().has(f)) && !!this.errors()[f];
  }

  protected setMode(m: TngLoginMode): void {
    this.mode.set(m);
  }

  private resetState(): void {
    this.password.set('');
    this.confirm.set('');
    this.code.set('');
    this.terms.set(false);
    this.touched.set(new Set());
    this.attempted.set(false);
  }

  private value(): TngLoginValue {
    const v: TngLoginValue = { mode: this.mode() };
    for (const f of this.activeFields()) {
      switch (f) {
        case 'name':
          v.name = this.name().trim();
          break;
        case 'email':
          v.email = this.email().trim();
          break;
        case 'code':
          v.code = this.code().trim();
          break;
        case 'password':
          v.password = this.password();
          break;
        case 'remember':
          v.remember = this.remember();
          break;
        case 'terms':
          v.terms = this.terms();
          break;
      }
    }
    return v;
  }

  protected onSubmit(e: Event): void {
    e.preventDefault();
    if (this.loading()) return;
    this.attempted.set(true);
    const errs = this.errors();
    const bad = this.activeFields().filter((f) => errs[f]);
    if (bad.length) {
      this.invalidSubmit.emit(bad);
      this.focusField(bad[0]);
      return;
    }
    this.submitted.emit(this.value());
  }
}
