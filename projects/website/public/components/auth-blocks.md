# Account blocks

> Login card, code verification, profile menu, API keys and sessions.

- Docs page: https://tesserang.dev/auth-blocks
- Category: Display
- Selectors: `tng-login-card`, `tng-otp-verify`, `tng-profile-menu`, `tng-api-key-list`, `tng-session-list`
- Classes: `TngLoginCard`, `TngOtpVerify`, `TngProfileMenu`, `TngApiKeyList`, `TngSessionList`
- Import from: `tesserang/blocks`

## Overview

Five ready-made pieces for the account area of an app: a login card, code verification, a profile menu, an API key list and a session list. They are **UI only**: they never call a server and never store a password or a token. They collect and validate input, then emit an output; your app does the real work and tells the block how it went (loading, error, new data). Every demo below uses fake handlers, so nothing here signs anyone in.

## When to use

Use account blocks when you need this: login card, code verification, profile menu, API keys and sessions.

## When not to use

If this is not quite what you need, look at: [Tag, avatar, card, stat](https://tesserang.dev/components/display.md) (labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks); [Advanced inputs](https://tesserang.dev/components/input-number.md) (formatted number entry, input masks, one time codes and a strength meter); [Copy button](https://tesserang.dev/components/copy-button.md) (copy text to the clipboard with feedback); [Notification list](https://tesserang.dev/components/notification-list.md) (a notification centre list with read, unread and grouping).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngLoginCard, TngOtpVerify, TngProfileMenu, TngApiKeyList, TngSessionList } from 'tesserang/blocks';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-login-card mode="signup" [passwordRules]="strict"
  [showName]="false" [showTerms]="false" [showModeLinks]="false" />
```

```ts
import { Component } from '@angular/core';
import { TngLoginCard } from 'tesserang/blocks';

@Component({
  selector: 'app-example',
  imports: [TngLoginCard],
  template: `
    <tng-login-card mode="signup" [passwordRules]="strict"
    [showName]="false" [showTerms]="false" [showModeLinks]="false" />
  `,
})
export class Example {
  protected readonly strict = []; // your data
}
```

## More examples

### Sign in, sign up and forgot password

```html
<tng-login-card
  [(mode)]="mode"
  [loading]="loading()"
  [error]="error()"
  [info]="info()"
  (submitted)="onSubmit($event)"
  (invalidSubmit)="onInvalid($event)">
  <button tngSocial type="button" (click)="signInWithExample()">Continue with Example ID</button>
  <a tngTerms href="/terms">Read the terms</a>
  <a tngLinks href="/help">Need help?</a>
</tng-login-card>
```

```ts
mode = signal<TngLoginMode>('signin');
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
}
```

### Verify with attempts and resend

```html
<tng-otp-verify
  [length]="6"
  [resendSeconds]="30"
  [attemptsLeft]="attempts()"
  [error]="error()"
  [loading]="loading()"
  (verify)="check($event)"
  (resend)="sendNewCode()" />
```

```ts
async check(code: string) {
  this.loading.set(true);
  const ok = await this.api.verify(code);
  this.loading.set(false);
  if (!ok) { this.attempts.update((n) => n - 1); this.error.set('That code is not right.'); }
}
```

### Menu with sections and slots

```html
<tng-profile-menu [user]="user" [items]="items" [notifications]="3"
  (itemSelected)="go($event.id)" (signOut)="auth.signOut()">
  <label tngThemeSwitch>Dark theme <input type="checkbox" (change)="toggleTheme()" /></label>
  <label tngLanguage>Language <select (change)="setLang($event)">...</select></label>
</tng-profile-menu>
```

```ts
items: TngProfileMenuEntry[] = [
  { section: 'Account' },
  { id: 'profile', label: 'Your profile', icon: 'user' },
  { id: 'messages', label: 'Messages', icon: 'bell', badge: 3 },
  { separator: true },
  { id: 'docs', label: 'Documentation', href: 'https://example.com/docs' },
];
```

### Create, copy once and revoke

```html
<tng-api-key-list
  [keys]="keys()"
  [scopes]="scopes"
  [newKey]="newKey()"
  (create)="create($event)"
  (revoke)="revoke($event)"
  (newKeyDismissed)="newKey.set(null)" />
```

```ts
async create(c: TngApiKeyCreate) {
  const res = await this.api.createKey(c); // server returns { key (no secret), secret }
  this.keys.update((l) => [res.key, ...l]);
  this.newKey.set({ name: c.name, secret: res.secret }); // shown once
}
```

### Revoke one or all others

```html
<tng-session-list
  [sessions]="sessions()"
  (revoke)="revokeOne($event)"
  (revokeOthers)="revokeMany($event)" />
```

```ts
sessions = signal<TngSession[]>([
  { id: 's1', device: 'laptop', browser: 'Firefox 131', os: 'Windows 11',
    ip: '203.0.113.42', location: 'Austin, United States',
    lastActive: new Date(), current: true },
]);
revokeOne(s: TngSession) { /* call the server, then remove it from the list */ }
revokeMany(ids: string[]) { /* ids never include the current session */ }
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngLoginCard (`tng-login-card`)

Import: `import { TngLoginCard } from 'tesserang/blocks';`

Sign in, sign up, forgot password and reset password in one card, switched by `mode`. It only collects and validates: `submitted` carries the values (when they are valid) and the app does the request. It makes no network calls and keeps no password anywhere but in memory while the card is open.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `fields` | `TngLoginField[]` | `null` | Shows exactly these fields instead of the default set of the mode. |
| `showRemember` | `boolean` | `true` | Shows the "keep me signed in" box in sign in mode. |
| `showName` | `boolean` | `true` | Shows the name field in sign up mode. |
| `showConfirm` | `boolean` | `true` | Shows the confirm password field in sign up and reset modes. |
| `showTerms` | `boolean` | `true` | Shows the terms checkbox in sign up mode; it must be ticked to submit. |
| `showModeLinks` | `boolean` | `true` | Shows the built-in links (forgot password, create account, back to sign in). |
| `passwordRules` | `TngPasswordRule[]` | `tngPasswordRules()` | Rules a new password must meet, shown as a live checklist. An empty list turns the checks off. |
| `loading` | `boolean` | `false` | Disables submitting and shows a spinner on the button while the app does the request. |
| `error` | `string` | `null` | An error from the app (wrong password, expired link). Shown in a banner announced to screen readers. |
| `info` | `string` | `null` | A success note from the app (for example "Reset link sent"). Shown in a status banner. |
| `labels` | `Partial<TngLoginLabels>` | `{}` | Texts of the card; pass only those you want to change. |
| `initialEmail` | `string` | `''` | Value to start the e-mail field with. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(mode)]` | `TngLoginMode` | `'signin'` | What the card does: signin, signup, forgot or reset. Two-way bindable; the built-in links change it. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(submitted)` | `TngLoginValue` | Emits the values when the form is valid and the user submits it (button or Enter). |
| `(invalidSubmit)` | `TngLoginField[]` | Emits the ids of the invalid fields when the user submits an invalid form. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `reset` | `(): void` | Clears the typed secrets and the shown validation messages, for example after the app handled a submit. |
| `focusField` | `(field: TngLoginField): void` | Moves focus to a field of the form. |

### TngOtpVerify (`tng-otp-verify`)

Import: `import { TngOtpVerify } from 'tesserang/blocks';`

Code verification: one box per character, paste, automatic submit at full length, a resend button with a cooldown, an attempts counter and an error state. It never checks the code; the app does and sets `error`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `length` | `number` | `6` | Number of characters in the code, 4 to 8. |
| `integerOnly` | `boolean` | `true` | Accepts digits only. Turn off for letter codes. |
| `autoSubmit` | `boolean` | `true` | Submits as soon as the last box is filled (typing or paste). |
| `showButton` | `boolean` | `true` | Shows the verify button. Needed when autoSubmit is off. |
| `resendSeconds` | `number` | `30` | Seconds before the code can be requested again. |
| `startCooldownOnInit` | `boolean` | `true` | Starts the cooldown when the block appears, because a code was just sent. |
| `attemptsLeft` | `number` | `null` | Attempts the user has left; null hides the line. At 0 the boxes lock until a new code is requested. |
| `error` | `string` | `null` | Error text from the app (wrong or expired code). Announced to screen readers; the boxes shake and clear. |
| `clearOnError` | `boolean` | `true` | Clears the code and refocuses the first box when an error arrives. |
| `loading` | `boolean` | `false` | Shows a spinner on the verify button and blocks submitting while the app checks the code. |
| `webOtp` | `boolean` | `true` | Asks the browser for the SMS code through the WebOTP API where it exists (secure pages, supported browsers). |
| `labels` | `Partial<TngOtpLabels>` | `{}` | Texts of the block; pass only those you want to change. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(code)]` | `string` | `''` | The code typed so far. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(verify)` | `string` | Emits the code when it is complete and the user (or auto submit) asks to verify it. |
| `(resend)` | `void` | Emits when the user asks for a new code. The cooldown restarts by itself. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `startCooldown` | `(seconds = this.resendSeconds()): void` | Starts (or restarts) the resend cooldown. Without an argument it uses `resendSeconds`. |
| `clear` | `(): void` | Empties the boxes and focuses the first one. |
| `focus` | `(): void` | Focuses the first empty box. |
| `submit` | `(): void` | Emits `verify` when the code is complete. Does nothing while loading, locked, or when the same code was already sent. |

### TngProfileMenu (`tng-profile-menu`)

Import: `import { TngProfileMenu } from 'tesserang/blocks';`

An avatar button that opens an account menu: the person's name and e-mail, your items, slots for a theme switch and a language picker, and sign out. Arrow keys move between items, Escape closes and gives focus back to the button.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `user` | `TngProfileUser` | `{ name: '' }` | The signed in person. |
| `items` | `TngProfileMenuEntry[]` | `[ { id: 'profile', label: 'Profile', icon: 'user' }, { id: 'settings', label: 'Settings', icon: 'sliders' }, ]` | Menu entries: items, `{ separator: true }` lines and `{ section: 'Title' }` group headings. Sign out is separate. |
| `notifications` | `number` | `0` | Unread notifications; a badge shows on the avatar when above zero. |
| `showSignOut` | `boolean` | `true` | Shows the sign out item at the end of the menu. |
| `placement` | `TngPopoverPlacement` | `'bottom-end'` | Where the menu opens relative to the avatar. |
| `signOutLabel` | `string` | `'Sign out'` | Text of the sign out item. |
| `menuLabel` | `string` | `'Account menu'` | Accessible name of the menu and, with the user name, of the avatar button. |
| `notificationsLabel` | `string` | `'{n} unread notifications'` | Text added to the button name when there are notifications; `{n}` is the count. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemSelected)` | `TngProfileMenuItem` | Emits the chosen item. The menu closes and focus returns to the avatar button. |
| `(signOut)` | `void` | Emits when the user chooses sign out. The app ends the session. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `open` | `(): void` | Opens the menu and moves focus to its first item. |
| `close` | `(): void` | Closes the menu and returns focus to the avatar button. |

### TngApiKeyList (`tng-api-key-list`)

Import: `import { TngApiKeyList } from 'tesserang/blocks';`

A list of API keys with create and revoke. A key is shown by name, prefix, scopes, dates and status; the secret of an existing key is never shown. A key just created is passed in `newKey` and shown once, masked, with copy and reveal. The component makes no requests: it emits `create` and `revoke` and the app does the work.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `keys` | `TngApiKey[]` | `[]` | The keys to list. Never put a full secret in here; only the prefix is displayed. |
| `scopes` | `(string \| TngApiKeyScope)[]` | `[]` | Permissions offered in the create dialog: plain values or `{ value, label, description }`. Empty hides the section. |
| `newKey` | `TngNewApiKey` | `null` | A key that was just created. Shown once in a dismissible panel; set it back to null (or on `newKeyDismissed`) afterwards. |
| `expiryOptions` | `TngApiKeyExpiry[]` | `DEFAULT_EXPIRY` | Expiry choices of the create dialog. |
| `defaultExpiryDays` | `number` | `90` | Days of the expiry choice selected at first. |
| `canCreate` | `boolean` | `true` | Shows the create button. |
| `creating` | `boolean` | `false` | Shows a spinner on the create button while the app creates the key. |
| `now` | `TngDateInput` | `null` | Moment used for relative times and expiry; defaults to the current time (refreshed every minute). |
| `locale` | `string` | `'en'` | Locale of relative times and dates, such as `en` or `es`. |
| `prefixLength` | `number` | `8` | How many characters of a prefix are shown. A longer value (a whole key passed by mistake) is cut. |
| `labels` | `Partial<TngApiKeyLabels>` | `{}` | Texts of the list; pass only those you want to change. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(create)` | `TngApiKeyCreate` | Emits the name, permissions and expiry when the user submits the create dialog. |
| `(revoke)` | `TngApiKey` | Emits the key when the user confirms revoking it. |
| `(newKeyDismissed)` | `void` | Emits when the user dismisses the new key panel; the app should clear `newKey`. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `openCreate` | `(): void` | Opens the create dialog with an empty form. |

### TngSessionList (`tng-session-list`)

Import: `import { TngSessionList } from 'tesserang/blocks';`

The active sessions of an account, the current one marked, each other one with a sign out button and a button to sign out all the others, both behind a confirmation. The component only emits; the app revokes the sessions.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `sessions` | `TngSession[]` | `[]` | The sessions of the account. Mark the current one with `current: true`. |
| `maskIp` | `boolean` | `true` | Hides most of each IP address (`203.0.•.•`). Turn off to show them whole. |
| `now` | `TngDateInput` | `null` | Moment used for relative times; defaults to the current time (refreshed every minute). |
| `locale` | `string` | `'en'` | Locale of relative times and dates, such as `en` or `es`. |
| `loading` | `boolean` | `false` | Shows a spinner on the sign out all others button while the app works. |
| `labels` | `Partial<TngSessionLabels>` | `{}` | Texts of the list; pass only those you want to change. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(revoke)` | `TngSession` | Emits the session when the user confirms signing it out. Never emitted for the current session. |
| `(revokeOthers)` | `string[]` | Emits the ids of all non-current sessions when the user confirms signing out the others. |

## Accessibility and keyboard

- **Login card:** a real `form` named by its heading. `Enter` submits. On an invalid submit focus moves to the first invalid field; invalid fields get `aria-invalid` and `aria-describedby` pointing at their message and the rules checklist. The error banner is `role="alert"`, the info banner `role="status"`. Rules are listed with "done" or "missing" text, so colour is never the only signal. The reveal button of `tng-password` is a mouse and touch helper (it is not in the tab order); keyboard users can still type and check the password.
- **Code verification:** boxes move with `←` `→` `Home` `End`, `Backspace` steps back, paste fills all. The error is an alert and the shake stops under `prefers-reduced-motion`. The countdown text changes every second but is not announced each time; a polite status says "A new code was sent" and "You can request a new code now".
- **Profile menu:** the button announces the name, the menu and the notification count. `Enter`, `Space` or `↓` open it and focus the first item; `↑` `↓` `Home` `End` and typing a letter move; `Esc` closes and returns focus to the button; `Tab` past either end closes it.
- **API keys:** status is text as well as colour. The new key panel takes focus when it appears and gives it back to the create button when dismissed. Dialogs trap focus, close on `Esc` and start on the safe button.
- **Sessions:** the list is a real list; each sign out button names its session. Relative times carry the exact date as a tooltip and in `datetime`.
- One card with four modes (`signin`, `signup`, `forgot`, `reset`) switched by the two-way `mode` model. `submitted` fires only when every shown field is valid. Try an empty submit (the first invalid field gets focus and the messages are announced), then sign in with the password `wrong-password` to see the error banner.
- TngProfileMenu: Arrow keys move between items, Escape closes and gives focus back to the button.

## Related

- [Tag, avatar, card, stat](https://tesserang.dev/components/display.md): Labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks.
- [Advanced inputs](https://tesserang.dev/components/input-number.md): Formatted number entry, input masks, one time codes and a strength meter.
- [Copy button](https://tesserang.dev/components/copy-button.md): Copy text to the clipboard with feedback.
- [Notification list](https://tesserang.dev/components/notification-list.md): A notification centre list with read, unread and grouping.

---

Source of truth: https://tesserang.dev/auth-blocks (this file is generated by `tools/gen-llm.mjs`).
