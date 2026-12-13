import { Component, DestroyRef, inject, signal } from '@angular/core';
import { TngApiKey, TngApiKeyCreate, TngApiKeyList, TngLoginCard, TngLoginMode, TngLoginValue, TngNewApiKey, TngOtpVerify, TngProfileMenu, TngProfileMenuEntry, TngSession, TngSessionList, tngPasswordRules } from 'tesserang/blocks';
import { DemoBlock } from '../shared/demo-block';

const DAY = 86400_000;

@Component({
  imports: [TngLoginCard, TngOtpVerify, TngProfileMenu, TngApiKeyList, TngSessionList, DemoBlock],
  template: `
    <h1>Account blocks</h1>
    <p class="lead">
      Five ready-made pieces for the account area of an app: a login card, code verification, a profile menu, an API key list
      and a session list. They are <strong>UI only</strong>: they never call a server and never store a password or a token. They
      collect and validate input, then emit an output; your app does the real work and tells the block how it went (loading, error,
      new data). Every demo below uses fake handlers, so nothing here signs anyone in.
    </p>

    <h2>Login card</h2>
    <p>
      One card with four modes (<code>signin</code>, <code>signup</code>, <code>forgot</code>, <code>reset</code>) switched by the
      two-way <code>mode</code> model. <code>submitted</code> fires only when every shown field is valid. Try an empty submit (the
      first invalid field gets focus and the messages are announced), then sign in with the password <code>wrong-password</code> to
      see the error banner.
    </p>
    <web-demo title="Sign in, sign up and forgot password" [code]="loginCode" [ts]="loginTs">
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

    <h2>Password rules</h2>
    <p>
      <code>passwordRules</code> takes a list of <code>{{ '{' }} id, label, test {{ '}' }}</code>; the card shows them as a live
      checklist and blocks sign up and reset until all are met. <code>tngPasswordRules()</code> builds the usual ones. The password
      field also shows the strength meter of <code>tng-password</code>. Rules are a convenience for the user, not security: check them
      again on the server.
    </p>
    <web-demo title="A stricter policy, fields chosen by flags" [code]="rulesCode" [ts]="rulesTs">
      <div class="stage">
        <tng-login-card mode="signup" [passwordRules]="strict" [showName]="false" [showTerms]="false" [showModeLinks]="false" />
      </div>
    </web-demo>

    <h2>Code verification</h2>
    <p>
      Uses <code>tng-input-otp</code>, so paste of a whole code works, and submits by itself at full length. The resend button counts
      down <code>resendSeconds</code> and comes back when it reaches zero. In this demo the right code is <code>123456</code>;
      three wrong tries lock the boxes until you resend.
    </p>
    <web-demo title="Verify with attempts and resend" [code]="otpCode" [ts]="otpTs">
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

    <h2>Profile menu</h2>
    <p>
      An avatar button that opens an account menu with the person's name and e-mail, your items (sections and dividers), slots for a
      theme switch and a language picker, and sign out. A badge on the avatar shows unread notifications.
    </p>
    <web-demo title="Menu with sections and slots" [code]="profileCode" [ts]="profileTs">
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

    <h2>API keys</h2>
    <p>
      The list only ever receives a <code>prefix</code>, never a whole key, and cuts it to <code>prefixLength</code> characters even
      if you pass more. When a key is created, pass it once through <code>newKey</code>: it shows masked, with a reveal toggle, a
      copy button and a warning that it will not be shown again. Revoking asks for confirmation first.
    </p>
    <web-demo title="Create, copy once and revoke" [code]="keysCode" [ts]="keysTs">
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

    <h2>Session list</h2>
    <p>
      The current session is marked and has no sign out button. Other sessions can be signed out one by one, or all at once; both ask
      for confirmation. IP addresses are masked unless <code>maskIp</code> is turned off.
    </p>
    <web-demo title="Revoke one or all others" [code]="sessionsCode" [ts]="sessionsTs">
      <div class="stage stage--wide">
        <tng-session-list [sessions]="sessions()" (revoke)="onRevokeSession($event)" (revokeOthers)="onRevokeOthers($event)" />
      </div>
    </web-demo>

    <h2>Text and translation</h2>
    <p>
      Every visible text is an input with an English default. The blocks take a partial <code>labels</code> object (for example
      <code>{{ '{' }} signinTitle: 'Iniciar sesión' {{ '}' }}</code>); the relative times follow <code>locale</code>. Password rule
      texts come from <code>tngPasswordRules</code> with its <code>labels</code> option.
    </p>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li><strong>Login card:</strong> a real <code>form</code> named by its heading. <kbd>Enter</kbd> submits. On an invalid submit focus moves to the first invalid field; invalid fields get <code>aria-invalid</code> and <code>aria-describedby</code> pointing at their message and the rules checklist. The error banner is <code>role="alert"</code>, the info banner <code>role="status"</code>. Rules are listed with "done" or "missing" text, so colour is never the only signal. The reveal button of <code>tng-password</code> is a mouse and touch helper (it is not in the tab order); keyboard users can still type and check the password.</li>
      <li><strong>Code verification:</strong> boxes move with <kbd>←</kbd> <kbd>→</kbd> <kbd>Home</kbd> <kbd>End</kbd>, <kbd>Backspace</kbd> steps back, paste fills all. The error is an alert and the shake stops under <code>prefers-reduced-motion</code>. The countdown text changes every second but is not announced each time; a polite status says "A new code was sent" and "You can request a new code now".</li>
      <li><strong>Profile menu:</strong> the button announces the name, the menu and the notification count. <kbd>Enter</kbd>, <kbd>Space</kbd> or <kbd>↓</kbd> open it and focus the first item; <kbd>↑</kbd> <kbd>↓</kbd> <kbd>Home</kbd> <kbd>End</kbd> and typing a letter move; <kbd>Esc</kbd> closes and returns focus to the button; <kbd>Tab</kbd> past either end closes it.</li>
      <li><strong>API keys:</strong> status is text as well as colour. The new key panel takes focus when it appears and gives it back to the create button when dismissed. Dialogs trap focus, close on <kbd>Esc</kbd> and start on the safe button.</li>
      <li><strong>Sessions:</strong> the list is a real list; each sign out button names its session. Relative times carry the exact date as a tooltip and in <code>datetime</code>.</li>
    </ul>

    <h2>Security notes: what your app must still do</h2>
    <ul>
      <li><strong>Validate on the server.</strong> E-mail format, password rules, the terms checkbox and the code are conveniences here. Enforce them again, and never trust the <code>submitted</code> value.</li>
      <li><strong>Passwords and tokens.</strong> The blocks keep the typed password only in memory while the card is open and clear it when the mode changes, on <code>reset()</code> and on destroy. They never write to storage or cookies. Send credentials over HTTPS, in a request body, never in a URL. Clear your own copy after use.</li>
      <li><strong>Rate limit and lock out</strong> sign in, code checks and resend on the server (per account and per IP). <code>attemptsLeft</code> and the resend cooldown are only a display; a script ignores them. Give the same message for "unknown e-mail" and "wrong password", and for forgot password always say a link was sent.</li>
      <li><strong>Codes:</strong> make them short lived and single use, compare in constant time, and do not log them. The WebOTP hint is optional; the SMS text needs the <code>&#64;host #code</code> last line format.</li>
      <li><strong>API keys:</strong> generate the key on the server, store only a hash and the prefix, and return the secret exactly once in the create response. Do not keep it in app state after the user dismisses the panel, and never put it in <code>keys</code>. Check scopes and expiry on every request; the "expired" and "revoked" chips are display only. Revoke must really invalidate the key at once.</li>
      <li><strong>Sessions:</strong> the current flag, the revoke buttons and the masked IP are display. Make the server refuse to revoke the caller's own session through this path, check that the session belongs to the user, and require a recent sign in for "sign out all others".</li>
      <li><strong>Social buttons</strong> and OAuth redirects belong to your app. Validate <code>state</code>, use PKCE, and only redirect to known URLs.</li>
      <li><strong>Output safety.</strong> All text is rendered as text, never as HTML. The profile menu only follows <code>http</code>, <code>https</code>, <code>mailto</code>, <code>tel</code> and relative links.</li>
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
