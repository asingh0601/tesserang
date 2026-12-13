# Form wizard with autosave

> A multi step form with per step validation, draft autosave and a saved status indicator.

- Docs page: https://tesserang.dev/form-wizard
- Category: Form
- Selectors: `tng-form-wizard`, `tng-autosave-indicator`
- Classes: `TngFormWizard`, `TngAutosaveIndicator`
- Import from: `tesserang/forms`

## Overview

A multi step form that checks each step before it lets the user go on, shows progress, ends with a review and can keep a draft so nobody loses their answers. Steps are `` children (or data with a template); a step is valid when its `valid` is true, a function that returns true, or a valid Angular `FormGroup`.

## When to use

Use form wizard with autosave when you need this: a multi step form with per step validation, draft autosave and a saved status indicator.

## When not to use

If this is not quite what you need, look at: [Checkout stepper](https://tesserang.dev/components/checkout-stepper.md) (a multi step checkout flow with a summary and per step validation); [Stepper](https://tesserang.dev/components/stepper.md) (guide people through a sequence, horizontal or vertical); [Form builder](https://tesserang.dev/components/form-builder.md) (render a whole form from a JSON schema, with validation); [Address book](https://tesserang.dev/components/address-book.md) (pick, add, edit and delete saved addresses, with a default address).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngFormWizard, TngAutosaveIndicator } from 'tesserang/forms';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-form-wizard [(value)]="form" [review]="true" [freeNavigation]="true" autosave storageKey="signup" (finished)="submit($event)">
  <tng-wizard-step key="account" label="Account" [valid]="accountGroup">...</tng-wizard-step>
  <tng-wizard-step key="plan" label="Plan" [valid]="!!form.plan">...</tng-wizard-step>
</tng-form-wizard>
```

```ts
import { Component, signal } from '@angular/core';
import { TngFormWizard, TngWizardStep } from 'tesserang/forms';

@Component({
  selector: 'app-example',
  imports: [TngFormWizard, TngWizardStep],
  template: `
    <tng-form-wizard [(value)]="form" [review]="true" [freeNavigation]="true" autosave storageKey="signup" (finished)="submit($event)">
    <tng-wizard-step key="account" label="Account" [valid]="accountGroup">...</tng-wizard-step>
    <tng-wizard-step key="plan" label="Plan" [valid]="!!form.plan">...</tng-wizard-step>
    </tng-form-wizard>
  `,
})
export class Example {
  protected readonly form = signal<any>(null); // set the initial value
  protected readonly accountGroup = []; // your data
  protected submit(): void {
    // your code
  }
}
```

## More examples

### Per step validation with form groups, free navigation and a review

```html
<tng-form-wizard [(value)]="signup" [review]="true" [freeNavigation]="true" (finished)="submit($event)">
  <tng-wizard-step key="account" label="Account" description="Who you are" [valid]="account">
    <form [formGroup]="account">...</form>
  </tng-wizard-step>
  <tng-wizard-step key="plan" label="Plan" [valid]="plan">...</tng-wizard-step>
  <tng-wizard-step key="extras" label="Extras" [optional]="true" [valid]="false">...</tng-wizard-step>
  <ng-template #review let-value let-goTo="goTo">
    <p>{{ account.value.name }}</p>
    <button tng-button (click)="goTo(0)">Edit account</button>
  </ng-template>
</tng-form-wizard>
```

```ts
import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngButton } from 'tesserang';
import { TngFormWizard, TngWizardStep } from 'tesserang/forms';

@Component({
  imports: [TngFormWizard, TngWizardStep, TngButton, ReactiveFormsModule],
  template: `<!-- the HTML tab -->`,
})
export class Signup {
  signup = signal<any>({});
  account = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
  });
  plan = new FormGroup({ tier: new FormControl('', { nonNullable: true, validators: [Validators.required] }) });
  submit(value: unknown) { /* send it */ }
}
```

### Draft autosave to localStorage, with a restore prompt

```html
<tng-form-wizard
  #wizard
  [(value)]="profile"
  autosave
  storageKey="profile-draft"
  [excludeKeys]="['note']"
  [draftVersion]="2"
  [migrate]="migrate"
  (draftRestored)="toast('Draft restored')"
  (finished)="send($event)"
>
  <tng-wizard-step key="who" label="About you" [valid]="!!profile().name">...</tng-wizard-step>
  <tng-wizard-step key="secure" label="Security" [valid]="profile().password.length >= 8">...</tng-wizard-step>
</tng-form-wizard>
```

```ts
profile = signal<any>({ name: '', email: '', password: '', note: '' });

// Upgrade a draft written by an older version of the form (return undefined to drop it):
migrate = (data: any, from: number) => (from === 1 ? { ...data, plan: 'free' } : undefined);

// Delete it yourself, for example on sign out (wizard is the #wizard reference):
signOut() { this.wizard().clearDraft(); }
```

### Your own store, async, with a failing save and Retry

```html
<tng-form-wizard [(value)]="remote" autosave storageKey="remote" [store]="store" [restorePrompt]="false">
  ...
</tng-form-wizard>
```

```ts
import { TngWizardStore } from 'tesserang/forms';

// get and set may be sync or async; throw or reject to report a failure (the wizard shows Retry).
store: TngWizardStore = {
  get: (key) => firstValueFrom(this.http.get<TngWizardDraft | null>('/api/drafts/' + key)),
  set: (key, draft) => firstValueFrom(this.http.put<void>('/api/drafts/' + key, draft)),
  remove: (key) => firstValueFrom(this.http.delete<void>('/api/drafts/' + key)),
};
```

### Steps as data

```html
<tng-form-wizard [steps]="defs" [(step)]="current">
  <ng-template #step let-def let-i="index">
    <p>Panel for {{ def.label }} (step {{ i + 1 }})</p>
  </ng-template>
</tng-form-wizard>
```

```ts
defs: TngWizardStepDef[] = [
  { key: 'one', label: 'Basics', description: 'Name it' },
  { key: 'two', label: 'Details', valid: () => this.detailsOk() },
  { key: 'three', label: 'Publish', optional: true },
];
current = signal(0);
```

### The saved indicator on its own

```html
<tng-autosave-indicator [status]="status()" [savedAt]="at" (retry)="save()" />
```

```ts
status = signal<'idle' | 'saving' | 'saved' | 'error'>('saved');
at = new Date();
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngFormWizard (`tng-form-wizard`)

Import: `import { TngFormWizard } from 'tesserang/forms';`

A multi step form. Steps are `<tng-wizard-step>` children or the `steps` input with a `#step` template. A step is valid when its `valid` is true, returns true or is a valid FormGroup; Next stays on the step otherwise and marks the form touched. Optionally users may jump back to any step and forward to steps they already visited, a final review step summarises the answers, and the value can be saved as a draft (debounced, to localStorage or your own store) and restored on the next visit. Never put passwords or other secrets in a draft: keys that look sensitive (password, token, cvv, ssn...) and every key in `excludeKeys` are stripped before saving.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` | `readonly TngWizardStepDef[]` | `[]` | Steps as data; use it with a `#step` template. Ignored when `<tng-wizard-step>` children are present. |
| `review` | `boolean` | `false` | Adds a final Review step that lists the steps with their state; project your own summary with a `#review` template. |
| `freeNavigation` | `boolean` | `false` | Lets users jump forward to steps they already visited (going back is always possible). |
| `disableNextWhenInvalid` | `boolean` | `false` | Disables the Next button while the current step is invalid, instead of explaining why when it is pressed. |
| `hideActions` | `boolean` | `false` | Hides the Back, Next and Finish buttons so your own controls can call `next()`, `back()` and `finish()`. |
| `autosave` | `boolean` | `false` | Saves the value as a draft while the user works. Needs `storageKey` or `store`. |
| `storageKey` | `string` |  | localStorage key of the draft (also the key passed to `store`). |
| `store` | `TngWizardStore` |  | Your own store for drafts, sync or async (a server, IndexedDB). Replaces localStorage. |
| `autosaveDelay` | `number` | `800` | Milliseconds to wait after the last change before the draft is saved. |
| `draftVersion` | `number` | `1` | Schema version of the draft; bump it when the shape of `value` changes. |
| `migrate` | `((data: unknown, fromVersion: number) => unknown)` |  | Upgrades a draft of another version: `(data, fromVersion) => newData`. Without it such drafts are dropped. |
| `excludeKeys` | `readonly string[]` | `[]` | Key names (any depth, case-insensitive) that are never written to a draft; keys that look like passwords or tokens are always excluded. |
| `maxDraftSize` | `number` | `500_000` | Largest draft, in characters of JSON, that is saved; a bigger one is reported as an error and not stored. |
| `restorePrompt` | `boolean` | `true` | Asks before restoring a draft that was found; when false it is restored without asking. |
| `clearDraftOnFinish` | `boolean` | `true` | Deletes the draft when the wizard finishes. |
| `showSaveStatus` | `boolean` | `true` | Shows the built-in saved indicator while autosave is on. |
| `locale` | `string` |  | Locale used for the saved time, for example `en-GB`. |
| `messages` | `Partial<TngWizardMessages>` | `{}` | Texts of the wizard; set only the ones you want to translate. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `unknown` | `undefined` | The form value (two-way). It is what the draft autosave stores; your forms may keep it in sync. |
| `[(step)]` | `number` | `0` | Index of the current step (two-way, starting at 0). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(finished)` | `unknown` | Emits the value when the user finishes and every required step is valid. |
| `(stepBlocked)` | `{ index: number; key: string }` | Emits the step (index and key) the user tried to leave while it was invalid. |
| `(draftRestored)` | `TngWizardDraft` | Emits the draft when it was restored. |
| `(draftDiscarded)` | `void` | Emits when the user chose to start over instead of restoring the draft. |
| `(draftError)` | `unknown` | Emits the error when saving or reading a draft failed. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#review` | `ng-template` | Template of the review step. Context: `$implicit` is the value, `goTo` jumps to a step by index. |
| `#step` | `ng-template` | Template of each step when steps come from the `steps` input. Context: `$implicit` is the step, `index`, `valid`. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `next` | `(): boolean` | Moves to the next step when the current one is valid (otherwise marks it, announces it and stays). Returns whether it moved. |
| `back` | `(): boolean` | Moves to the previous step. Returns whether it moved. |
| `goTo` | `(i: number, focus = false): boolean` | Moves to step `i` when navigation rules allow it (always back; forward only with freeNavigation to visited steps). Returns whether it moved. |
| `finish` | `(): boolean` | Finishes: when every required step is valid it emits `finished` and clears the draft; otherwise it jumps to the first invalid step and says so. Returns whether it finished. |
| `restoreDraft` | `(): void` | Restores the draft that is waiting in the prompt. |
| `discardDraft` | `(): void` | Throws away the draft that is waiting in the prompt and starts with the current value. |
| `saveNow` | `(): Promise<boolean>` | Saves the draft right now (also what Retry does). Returns whether it was stored. |
| `clearDraft` | `(): Promise<void>` | Deletes the stored draft and resets the saved indicator. |

### TngAutosaveIndicator (`tng-autosave-indicator`)

Import: `import { TngAutosaveIndicator } from 'tesserang/forms';`

Shows whether a draft is saved: nothing while idle, "Saving..." while a save runs, "Saved at 14:05" afterwards and "Could not save" with a Retry button on failure. The text is a polite live region. A save that finishes quickly never shows "Saving..." at all, and once shown it stays for a minimum time, so the text does not flicker.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `status` | `TngSaveStatus` | `'idle'` | The save state to show: idle, saving, saved or error. |
| `savedAt` | `Date \| number` |  | When the last save finished (a Date or milliseconds); shown as HH:MM after "Saved at". |
| `detail` | `string` |  | A short reason shown after the error text, for example the message of the exception. |
| `locale` | `string` |  | Locale used to format the time, for example `en-GB`. Defaults to the browser's. |
| `idleText` | `string` | `''` | Text shown while idle (empty by default). |
| `savingText` | `string` | `'Saving…'` | Text shown while saving. |
| `savedText` | `string` | `'Saved at'` | Text shown before the time once saved. |
| `errorText` | `string` | `'Could not save'` | Text shown when saving failed. |
| `retryText` | `string` | `'Retry'` | Label of the retry button. |
| `showAfter` | `number` | `300` | Milliseconds a save must last before "Saving..." appears; faster saves skip it. |
| `minVisible` | `number` | `600` | Milliseconds "Saving..." stays visible once it has appeared. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(retry)` | `void` | Emits when the user presses Retry after a failed save. |

## Accessibility and keyboard

- The header is a list of buttons inside a navigation landmark; the current one has `aria-current="step"`, and completed and invalid steps carry a spoken status. Steps the user may not open yet are disabled.
- Left, Right, Up, Down, Home and End move focus between the step buttons; Enter or Space opens one. After a step change focus lands on the step title so a screen reader starts reading the new panel.
- A polite live region announces each step ("Step 2 of 3: Plan"), a blocked Next ("Step 1 needs attention before you can continue") and a restored draft. Next stays enabled and explains itself, unless you set `disableNextWhenInvalid`.
- The progress bar is a `progressbar` with text such as "Step 2 of 3". In a narrow container the header shrinks to numbered markers and the step name moves under it; dark mode follows the theme tokens.
- Every text (Back, Next, Finish, the prompts and announcements) can be replaced through `messages`.

## Related

- [Checkout stepper](https://tesserang.dev/components/checkout-stepper.md): A multi step checkout flow with a summary and per step validation.
- [Stepper](https://tesserang.dev/components/stepper.md): Guide people through a sequence, horizontal or vertical.
- [Form builder](https://tesserang.dev/components/form-builder.md): Render a whole form from a JSON schema, with validation.
- [Address book](https://tesserang.dev/components/address-book.md): Pick, add, edit and delete saved addresses, with a default address.

---

Source of truth: https://tesserang.dev/form-wizard (this file is generated by `tools/gen-llm.mjs`).
