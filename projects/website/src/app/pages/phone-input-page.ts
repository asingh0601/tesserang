import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngPhoneInput, TngPhoneValue, tngParsePhone } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngPhoneInput, FormsModule, ReactiveFormsModule, JsonPipe, DemoBlock],
  template: `
    <h1>Phone input</h1>
    <p class="lead">
      A country picker with flag and calling code, a searchable list of about 240 countries, and a national number box that groups digits as you type. The value is the number in E.164 form
      (<code>+14155552671</code>) or an object. It works with <code>ngModel</code>, reactive forms and Signal Forms.
    </p>
    <p class="note">
      <strong>Validation is a plausibility check, not verification.</strong> It compares the number of digits with the usual range for the country. It does not know which numbers are assigned,
      whether a line is active, or whether it is mobile or fixed, and the length table is rounded. To confirm ownership, send a code by SMS or a call. The library does not include or import
      libphonenumber; use that (or a lookup service) on your server if you need carrier-grade checks.
    </p>

    <web-demo title="ngModel, E.164 value, preferred countries" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
        <tng-phone-input [(ngModel)]="phone" [(country)]="country" [preferredCountries]="['US', 'GB', 'IN']" autoDetect ariaLabel="Mobile number" />
        <p class="muted">Value: <code>{{ phone | json }}</code> · country: <code>{{ country() }}</code></p>
        <p class="muted">Paste <code>+44 7911 123456</code> or type a leading <code>+</code> or <code>00</code> to switch the country. A leading trunk zero is dropped (<code>07911 123456</code> in the UK).</p>
      </div>
    </web-demo>

    <web-demo title="Reactive form with object value and validation" [code]="reactiveCode" [ts]="reactiveTs">
      <form class="stack" [formGroup]="profile" (ngSubmit)="submitted.set(true)">
        <tng-phone-input formControlName="mobile" valueType="object" country="GB" ariaLabel="Mobile number" [invalid]="submitted() && profile.controls.mobile.invalid" />
        @if (profile.controls.mobile.errors; as e) {
          <p class="err">
            @if (e['required']) { A number is required. }
            @if (e['tngPhone']) { That number does not look complete for its country ({{ e['tngPhone'].reason }}). }
          </p>
        }
        <p class="muted">Value: <code>{{ profile.controls.mobile.value | json }}</code></p>
        <button type="submit" class="mini">Submit</button>
        @if (submitted() && profile.valid) {
          <p class="muted">Looks plausible. Verify it with an SMS code before you trust it.</p>
        }
      </form>
    </web-demo>

    <web-demo title="tngParsePhone playground" [code]="parseCode">
      <div class="stack">
        <label class="field">Text <input class="plain" [ngModel]="raw()" (ngModelChange)="raw.set($event)" /></label>
        <label class="field">Default country <input class="plain short" [ngModel]="def()" (ngModelChange)="def.set($event)" maxlength="2" /></label>
        <pre class="out">{{ parsed() | json }}</pre>
      </div>
    </web-demo>

    <web-demo title="States, sizes and text codes" [code]="stateCode">
      <div class="stack">
        <tng-phone-input tngSize="small" country="IN" ariaLabel="Small" />
        <tng-phone-input country="DE" ariaLabel="Default" />
        <tng-phone-input tngSize="large" country="JP" ariaLabel="Large" />
        <tng-phone-input [showFlags]="false" country="BR" ariaLabel="Text code" />
        <tng-phone-input [ngModel]="'+14155552671'" invalid ariaLabel="Invalid" />
        <tng-phone-input [ngModel]="'+14155552671'" disabled ariaLabel="Disabled" />
        <tng-phone-input [ngModel]="'+14155552671'" readonly ariaLabel="Read only" />
        <tng-phone-input country="US" fluid placeholder="Phone" ariaLabel="Fluid" />
      </div>
    </web-demo>

    <h2>Notes</h2>
    <ul>
      <li><code>countries</code> replaces the built-in list (a <code>TngCountry[]</code> with name, ISO2, calling code, pattern and the minimum and maximum national digits); <code>preferredCountries</code> lists ISO2 codes shown first.</li>
      <li>Countries that share a calling code (US and Canada, UK and Jersey) are told apart by the selected country; a pasted <code>+1</code> number keeps the country already chosen when it shares the code, otherwise it picks the main one (US).</li>
      <li><code>autoDetect</code> reads <code>navigator.language</code> after the first render, so it never runs during server rendering and never overrides a country you set.</li>
      <li>The model is <code>null</code> while the box is empty. With <code>valueType="object"</code> it is <code>{{ '{' }} e164, country, callingCode, nationalNumber, valid {{ '}' }}</code>. The component also adds the <code>tngPhone</code> validator error, and exposes <code>valid</code> and <code>parsed</code> signals.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The country button announces the country and code and opens a list with a search box (a combobox over a listbox). <kbd>↓</kbd> opens it from the button; <kbd>↓</kbd> <kbd>↑</kbd> <kbd>PgUp</kbd> <kbd>PgDn</kbd> choose, <kbd>Enter</kbd> picks, <kbd>Esc</kbd> closes and returns focus to the button. Search matches name, ISO code or calling code.</li>
      <li>Flags are emoji and hidden from assistive technology; the name and calling code are always in text. Some systems draw flag emoji as two letters; switch them off with <code>showFlags</code>.</li>
      <li>Once the field has been left, an implausible length turns the border red, sets <code>aria-invalid</code> and is announced in a live region. All texts (<code>countryLabel</code>, <code>searchLabel</code>, <code>emptyMessage</code>, <code>messages</code>) are inputs.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .note { margin: 0 0 1rem; padding: 0.75rem 1rem; border-left: 3px solid var(--tng-warning, #d97706); background: color-mix(in srgb, var(--tng-warning, #d97706) 10%, var(--tng-surface)); border-radius: 0 8px 8px 0; }
    .muted { color: var(--tng-text-muted); margin: 0; font-size: 0.9rem; overflow-wrap: anywhere; }
    .err { color: var(--tng-danger); margin: 0; font-size: 0.9rem; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; align-items: flex-start; width: 100%; max-width: 30rem; }
    .field { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.85rem; color: var(--tng-text-muted); width: 100%; }
    .plain { font: inherit; height: var(--tng-control-height); padding: 0 0.75rem; border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius); background: var(--tng-surface); color: var(--tng-text); }
    .plain.short { width: 5rem; text-transform: uppercase; }
    .out { margin: 0; width: 100%; padding: 0.6rem 0.8rem; border-radius: 8px; background: var(--tng-surface-raised); font-size: 0.8rem; overflow: auto; }
    .mini { font: inherit; padding: 0.3rem 0.8rem; border: 1px solid var(--tng-border); border-radius: 999px; background: var(--tng-surface); color: var(--tng-text); cursor: pointer; }
    .mini:hover { border-color: var(--tng-primary); }
  `,
})
export class PhoneInputPage {
  protected phone: string | null = null;
  protected readonly country = signal<string | null>(null);

  protected readonly submitted = signal(false);
  protected readonly profile = new FormGroup({
    mobile: new FormControl<TngPhoneValue | null>(null, { validators: [Validators.required] }),
  });

  protected readonly raw = signal('+1 (415) 555-2671');
  protected readonly def = signal('US');
  protected parsed() {
    return tngParsePhone(this.raw(), this.def());
  }

  protected readonly basicCode = `<tng-phone-input
  [(ngModel)]="phone"
  [(country)]="country"
  [preferredCountries]="['US', 'GB', 'IN']"
  autoDetect
  ariaLabel="Mobile number" />`;
  protected readonly basicTs = `import { TngPhoneInput } from 'tesserang';

@Component({ imports: [TngPhoneInput, FormsModule], templateUrl: './contact.html' })
export class Contact {
  phone: string | null = null;      // '+14155552671' or null
  country = signal<string | null>(null); // ISO2, for example 'US'
}`;
  protected readonly reactiveCode = `<form [formGroup]="profile" (ngSubmit)="save()">
  <tng-phone-input formControlName="mobile" valueType="object" country="GB" />
  <!-- errors: required, tngPhone: { reason: 'tooShort' | 'tooLong' } -->
</form>`;
  protected readonly reactiveTs = `profile = new FormGroup({
  mobile: new FormControl<TngPhoneValue | null>(null, { validators: [Validators.required] }),
});
// value: { e164: '+447911123456', country: 'GB', callingCode: '44', nationalNumber: '7911123456', valid: true }`;
  protected readonly parseCode = `import { tngParsePhone } from 'tesserang';

tngParsePhone('+1 (415) 555-2671');
// { country: 'US', callingCode: '1', nationalNumber: '4155552671', e164: '+14155552671',
//   formatted: '(415) 555-2671', valid: true, reason: null }

tngParsePhone('07911 123456', 'GB').e164; // '+447911123456'
tngParsePhone('415 555', 'US').reason;     // 'tooShort'`;
  protected readonly stateCode = `<tng-phone-input tngSize="small" country="IN" />
<tng-phone-input [showFlags]="false" country="BR" />
<tng-phone-input [ngModel]="phone" invalid />
<tng-phone-input [ngModel]="phone" disabled />
<tng-phone-input country="US" fluid placeholder="Phone" />

<!-- Signal Forms -->
<tng-phone-input [formField]="f.phone" />`;
}
