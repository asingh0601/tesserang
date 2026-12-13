import { Component, DestroyRef, inject, signal } from '@angular/core';
import { TngApiKey, TngApiKeyCreate, TngApiKeyList, TngLoginCard, TngLoginMode, TngLoginValue, TngNewApiKey, TngOtpVerify, TngProfileMenu, TngProfileMenuEntry, TngSession, TngSessionList, tngPasswordRules } from 'tesserang/blocks';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './auth-blocks-page.en.json';

registerEn('auth-blocks', en);

const DAY = 86400_000;

@Component({
  imports: [TngLoginCard, TngOtpVerify, TngProfileMenu, TngApiKeyList, TngSessionList, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'auth-blocks.title' | t }}</h1>
    <p class="lead" [tHtml]="'auth-blocks.lead'"></p>

    <h2>{{ 'auth-blocks.login.heading' | t }}</h2>
    <p [tHtml]="'auth-blocks.login.intro'"></p>
    <web-demo [title]="'auth-blocks.login.demo' | t" [code]="loginCode" [ts]="loginTs">
      <div class="stage">
        <tng-login-card
          [(mode)]="mode"
          [loading]="loading()"
          [error]="loginError()"
          [info]="loginInfo()"
          (submitted)="onLogin($event)"
        >
          <button tngSocial type="button" class="social">Continue with Example ID</button>
          <a tngTerms href="#terms" (click)="$event.preventDefault()">Read the terms</a>
        </tng-login-card>
        <p class="result">{{ loginLog() }}</p>
      </div>
    </web-demo>

    <h2>{{ 'auth-blocks.rules.heading' | t }}</h2>
    <p [tHtml]="'auth-blocks.rules.intro'"></p>
    <web-demo [title]="'auth-blocks.rules.demo' | t" [code]="rulesCode" [ts]="rulesTs">
      <div class="stage">
        <tng-login-card mode="signup" [passwordRules]="strict" [showName]="false" [showTerms]="false" [showModeLinks]="false" />
      </div>
    </web-demo>

    <h2>{{ 'auth-blocks.otp.heading' | t }}</h2>
    <p [tHtml]="'auth-blocks.otp.intro'"></p>
    <web-demo [title]="'auth-blocks.otp.demo' | t" [code]="otpCode" [ts]="otpTs">
      <div class="stage">
        <tng-otp-verify
          [length]="6"
          [resendSeconds]="15"
          [attemptsLeft]="attempts()"
          [error]="otpError()"
          [loading]="otpLoading()"
          (verify)="onVerify($event)"
          (resend)="onResend()"
        />
        <p class="result">{{ otpLog() }}</p>
      </div>
    </web-demo>

    <h2>{{ 'auth-blocks.profile.heading' | t }}</h2>
    <p>{{ 'auth-blocks.profile.intro' | t }}</p>
    <web-demo [title]="'auth-blocks.profile.demo' | t" [code]="profileCode" [ts]="profileTs">
      <div class="stage stage--row">
        <tng-profile-menu
          [user]="{ name: 'Ana Pérez', email: 'ana.perez@example.com' }"
          [items]="menuItems"
          [notifications]="3"
          (itemSelected)="menuLog.set('Chose: ' + $event.id)"
          (signOut)="menuLog.set('Sign out requested')"
        >
          <label tngThemeSwitch class="slot-row">
            Dark theme
            <input type="checkbox" (change)="menuLog.set('Theme switch toggled')" />
          </label>
          <label tngLanguage class="slot-row">
            Language
            <select (change)="menuLog.set('Language changed')">
              <option>English</option>
              <option>Español</option>
            </select>
          </label>
        </tng-profile-menu>
        <span class="result">{{ menuLog() }}</span>
      </div>
    </web-demo>

    <h2>{{ 'auth-blocks.keys.heading' | t }}</h2>
    <p [tHtml]="'auth-blocks.keys.intro'"></p>
    <web-demo [title]="'auth-blocks.keys.demo' | t" [code]="keysCode" [ts]="keysTs">
      <div class="stage stage--wide">
        <tng-api-key-list
          [keys]="keys()"
          [scopes]="scopes"
          [newKey]="newKey()"
          (create)="onCreateKey($event)"
          (revoke)="onRevokeKey($event)"
          (newKeyDismissed)="newKey.set(null)"
        />
      </div>
    </web-demo>

    <h2>{{ 'auth-blocks.sessions.heading' | t }}</h2>
    <p [tHtml]="'auth-blocks.sessions.intro'"></p>
    <web-demo [title]="'auth-blocks.sessions.demo' | t" [code]="sessionsCode" [ts]="sessionsTs">
      <div class="stage stage--wide">
        <tng-session-list [sessions]="sessions()" (revoke)="onRevokeSession($event)" (revokeOthers)="onRevokeOthers($event)" />
      </div>
    </web-demo>

    <h2>{{ 'auth-blocks.text.heading' | t }}</h2>
    <p [tHtml]="'auth-blocks.text.intro'"></p>

    <h2>{{ 'auth-blocks.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'auth-blocks.a11y.login'"></li>
      <li [tHtml]="'auth-blocks.a11y.otp'"></li>
      <li [tHtml]="'auth-blocks.a11y.profile'"></li>
      <li [tHtml]="'auth-blocks.a11y.keys'"></li>
      <li [tHtml]="'auth-blocks.a11y.sessions'"></li>
    </ul>

    <h2>{{ 'auth-blocks.security.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'auth-blocks.security.server'"></li>
      <li [tHtml]="'auth-blocks.security.passwords'"></li>
      <li [tHtml]="'auth-blocks.security.rate'"></li>
      <li [tHtml]="'auth-blocks.security.codes'"></li>
      <li [tHtml]="'auth-blocks.security.keys'"></li>
      <li [tHtml]="'auth-blocks.security.sessions'"></li>
      <li [tHtml]="'auth-blocks.security.social'"></li>
      <li [tHtml]="'auth-blocks.security.output'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .stage { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; width: 100%; padding: 0.5rem 0; }
    .stage--row { flex-direction: row; justify-content: space-between; align-items: center; }
    .stage--wide { align-items: stretch; }
    .result { margin: 0; color: var(--tng-text-muted); font-size: 0.875rem; min-height: 1.2em; }
    .social { width: 100%; padding: 0.55rem; border: 1px solid var(--tng-border-strong); border-radius: 8px; background: var(--tng-surface); color: var(--tng-text); font: inherit; cursor: pointer; }
    .social:focus-visible { outline: 2px solid var(--tng-focus-ring); outline-offset: 2px; }
    .slot-row { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
    kbd { padding: 0.05rem 0.35rem; border: 1px solid var(--tng-border-strong); border-bottom-width: 2px; border-radius: 5px; background: var(--tng-surface-raised); font: inherit; font-size: 0.8em; }
  `,
})
export class AuthBlocksPage {
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach((t) => clearTimeout(t)));
  }

  private later(fn: () => void, ms: number): void {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, ms);
    this.timers.add(t);
  }

  // ---- login card ----
  protected readonly mode = signal<TngLoginMode>('signin');
  protected readonly loading = signal(false);
  protected readonly loginError = signal<string | null>(null);
  protected readonly loginInfo = signal<string | null>(null);
  protected readonly loginLog = signal('');
  protected readonly strict = tngPasswordRules({ minLength: 12, symbol: true });

  protected onLogin(v: TngLoginValue): void {
    this.loginError.set(null);
    this.loginInfo.set(null);
    this.loading.set(true);
    this.later(() => {
      this.loading.set(false);
      if (v.mode === 'signin' && v.password === 'wrong-password') {
        this.loginError.set('That e-mail and password do not match.');
      } else if (v.mode === 'forgot') {
        this.loginInfo.set('If that address has an account, a reset link is on its way.');
      } else {
        // Demo only: show which fields arrived, never the password itself.
        this.loginLog.set('submitted: ' + v.mode + ' with ' + Object.keys(v).filter((k) => k !== 'mode').join(', '));
      }
    }, 800);
  }

  // ---- otp ----
  protected readonly attempts = signal<number | null>(3);
  protected readonly otpError = signal<string | null>(null);
  protected readonly otpLoading = signal(false);
  protected readonly otpLog = signal('');

  protected onVerify(code: string): void {
    this.otpError.set(null);
    this.otpLoading.set(true);
    this.later(() => {
      this.otpLoading.set(false);
      if (code === '123456') {
        this.otpLog.set('Verified. The app would continue here.');
      } else {
        this.attempts.update((n) => Math.max(0, (n ?? 1) - 1));
        this.otpError.set('That code is not right.');
      }
    }, 600);
  }

  protected onResend(): void {
    this.attempts.set(3);
    this.otpError.set(null);
    this.otpLog.set('A new code was requested (demo: still 123456).');
  }

  // ---- profile menu ----
  protected readonly menuLog = signal('');
  protected readonly menuItems: TngProfileMenuEntry[] = [
    { section: 'Account' },
    { id: 'profile', label: 'Your profile', icon: 'user' },
    { id: 'messages', label: 'Messages', icon: 'bell', badge: 3 },
    { id: 'settings', label: 'Settings', icon: 'sliders' },
    { separator: true },
    { section: 'Help' },
    { id: 'docs', label: 'Documentation', icon: 'file', href: 'https://example.com/docs' },
    { id: 'billing', label: 'Billing (admins only)', icon: 'chart', disabled: true },
  ];

  // ---- api keys ----
  protected readonly scopes = [
    { value: 'invoices:read', label: 'Read invoices', description: 'List and download invoices.' },
    { value: 'invoices:write', label: 'Create invoices' },
    { value: 'customers:read', label: 'Read customers' },
  ];
  protected readonly keys = signal<TngApiKey[]>([
    { id: 'k1', name: 'Billing export', prefix: 'tng_live_4fA9', createdAt: Date.now() - 40 * DAY, lastUsedAt: Date.now() - 2 * 3600_000, scopes: ['invoices:read'], expiresAt: Date.now() + 50 * DAY },
    { id: 'k2', name: 'Old reporting script', prefix: 'tng_live_Q7xz', createdAt: Date.now() - 400 * DAY, lastUsedAt: null, scopes: ['customers:read'], expiresAt: Date.now() - 3 * DAY },
    { id: 'k3', name: 'Retired integration', prefix: 'tng_live_b2K1', createdAt: Date.now() - 120 * DAY, lastUsedAt: Date.now() - 100 * DAY, scopes: ['invoices:read', 'invoices:write'], revoked: true },
  ]);
  protected readonly newKey = signal<TngNewApiKey | null>(null);

  protected onCreateKey(c: TngApiKeyCreate): void {
    // Demo only. A real app creates the key on the server and returns the secret once.
    const bytes = new Uint8Array(18);
    globalThis.crypto?.getRandomValues(bytes);
    const secret = 'tng_demo_' + Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('');
    const id = 'k' + (this.keys().length + 1);
    this.keys.update((l) => [
      {
        id,
        name: c.name,
        prefix: secret.slice(0, 13),
        createdAt: Date.now(),
        lastUsedAt: null,
        scopes: c.scopes,
        expiresAt: c.expiresInDays === null ? null : Date.now() + c.expiresInDays * DAY,
      },
      ...l,
    ]);
    this.newKey.set({ name: c.name, secret });
  }

  protected onRevokeKey(k: TngApiKey): void {
    this.keys.update((l) => l.map((x) => (x.id === k.id ? { ...x, revoked: true } : x)));
  }

  // ---- sessions ----
  protected readonly sessions = signal<TngSession[]>([
    { id: 's1', device: 'laptop', browser: 'Firefox 131', os: 'Windows 11', ip: '203.0.113.42', location: 'Austin, United States', lastActive: Date.now() - 20_000, current: true },
    { id: 's2', device: 'phone', browser: 'Safari 18', os: 'iOS 18', ip: '198.51.100.7', location: 'Dallas, United States', lastActive: Date.now() - 3 * 3600_000 },
    { id: 's3', device: 'tablet', browser: 'Chrome 130', os: 'Android 15', ip: '2001:db8:85a3::1', location: 'Madrid, Spain', lastActive: Date.now() - 5 * DAY },
    { id: 's4', device: 'desktop', browser: 'Edge 130', os: 'Windows 10', ip: '192.0.2.99', lastActive: Date.now() - 21 * DAY },
  ]);

  protected onRevokeSession(s: TngSession): void {
    this.sessions.update((l) => l.filter((x) => x.id !== s.id));
  }

  protected onRevokeOthers(ids: string[]): void {
    this.sessions.update((l) => l.filter((x) => x.current || !ids.includes(x.id)));
  }

  // ---- source listings ----
  protected readonly loginCode = `<tng-login-card
  [(mode)]="mode"
  [loading]="loading()"
  [error]="error()"
  [info]="info()"
  (submitted)="onSubmit($event)"
  (invalidSubmit)="onInvalid($event)">
  <button tngSocial type="button" (click)="signInWithExample()">Continue with Example ID</button>
  <a tngTerms href="/terms">Read the terms</a>
  <a tngLinks href="/help">Need help?</a>
</tng-login-card>`;
  protected readonly loginTs = `mode = signal<TngLoginMode>('signin');
loading = signal(false);
error = signal<string | null>(null);

async onSubmit(v: TngLoginValue) {
  this.loading.set(true);
  try {
    await this.auth.send(v); // your request, over HTTPS
  } catch {
    this.error.set('That e-mail and password do not match.');
  } finally {
    this.loading.set(false);
  }
}`;
  protected readonly rulesCode = `<tng-login-card mode="signup" [passwordRules]="strict"
  [showName]="false" [showTerms]="false" [showModeLinks]="false" />`;
  protected readonly rulesTs = `strict = tngPasswordRules({ minLength: 12, symbol: true });
// or your own rules:
custom: TngPasswordRule[] = [
  { id: 'no-email', label: 'Does not contain your e-mail', test: (p) => !p.includes(this.email) },
];`;
  protected readonly otpCode = `<tng-otp-verify
  [length]="6"
  [resendSeconds]="30"
  [attemptsLeft]="attempts()"
  [error]="error()"
  [loading]="loading()"
  (verify)="check($event)"
  (resend)="sendNewCode()" />`;
  protected readonly otpTs = `async check(code: string) {
  this.loading.set(true);
  const ok = await this.api.verify(code);
  this.loading.set(false);
  if (!ok) { this.attempts.update((n) => n - 1); this.error.set('That code is not right.'); }
}`;
  protected readonly profileCode = `<tng-profile-menu [user]="user" [items]="items" [notifications]="3"
  (itemSelected)="go($event.id)" (signOut)="auth.signOut()">
  <label tngThemeSwitch>Dark theme <input type="checkbox" (change)="toggleTheme()" /></label>
  <label tngLanguage>Language <select (change)="setLang($event)">...</select></label>
</tng-profile-menu>`;
  protected readonly profileTs = `items: TngProfileMenuEntry[] = [
  { section: 'Account' },
  { id: 'profile', label: 'Your profile', icon: 'user' },
  { id: 'messages', label: 'Messages', icon: 'bell', badge: 3 },
  { separator: true },
  { id: 'docs', label: 'Documentation', href: 'https://example.com/docs' },
];`;
  protected readonly keysCode = `<tng-api-key-list
  [keys]="keys()"
  [scopes]="scopes"
  [newKey]="newKey()"
  (create)="create($event)"
  (revoke)="revoke($event)"
  (newKeyDismissed)="newKey.set(null)" />`;
  protected readonly keysTs = `async create(c: TngApiKeyCreate) {
  const res = await this.api.createKey(c); // server returns { key (no secret), secret }
  this.keys.update((l) => [res.key, ...l]);
  this.newKey.set({ name: c.name, secret: res.secret }); // shown once
}`;
  protected readonly sessionsCode = `<tng-session-list
  [sessions]="sessions()"
  (revoke)="revokeOne($event)"
  (revokeOthers)="revokeMany($event)" />`;
  protected readonly sessionsTs = `sessions = signal<TngSession[]>([
  { id: 's1', device: 'laptop', browser: 'Firefox 131', os: 'Windows 11',
    ip: '203.0.113.42', location: 'Austin, United States',
    lastActive: new Date(), current: true },
]);
revokeOne(s: TngSession) { /* call the server, then remove it from the list */ }
revokeMany(ids: string[]) { /* ids never include the current session */ }`;
}
