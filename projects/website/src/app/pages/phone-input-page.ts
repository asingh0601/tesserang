import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngPhoneInput, TngPhoneValue, tngParsePhone } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './phone-input-page.en.json';

registerEn('phone-input', en);

@Component({
  imports: [TngPhoneInput, FormsModule, ReactiveFormsModule, JsonPipe, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'phone-input.title' | t }}</h1>
    <p class="lead" [tHtml]="'phone-input.lead'"></p>
    <p class="note" [tHtml]="'phone-input.note'"></p>

    <web-demo [title]="'phone-input.demos.basic' | t" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
        <tng-phone-input [(ngModel)]="phone" [(country)]="country" [preferredCountries]="['US', 'GB', 'IN']" autoDetect ariaLabel="Mobile number" />
        <p class="muted">{{ 'phone-input.value' | t }} <code>{{ phone | json }}</code> · {{ 'phone-input.country' | t }} <code>{{ country() }}</code></p>
        <p class="muted" [tHtml]="'phone-input.basic.paste'"></p>
      </div>
    </web-demo>

    <web-demo [title]="'phone-input.demos.reactive' | t" [code]="reactiveCode" [ts]="reactiveTs">
      <form class="stack" [formGroup]="profile" (ngSubmit)="submitted.set(true)">
        <tng-phone-input formControlName="mobile" valueType="object" country="GB" ariaLabel="Mobile number" [invalid]="submitted() && profile.controls.mobile.invalid" />
        @if (profile.controls.mobile.errors; as e) {
          <p class="err">
            @if (e['required']) { {{ 'phone-input.reactive.required' | t }} }
            @if (e['tngPhone']) { {{ 'phone-input.reactive.incomplete' | t: { reason: e['tngPhone'].reason } }} }
          </p>
        }
        <p class="muted">{{ 'phone-input.value' | t }} <code>{{ profile.controls.mobile.value | json }}</code></p>
        <button type="submit" class="mini">{{ 'phone-input.reactive.submit' | t }}</button>
        @if (submitted() && profile.valid) {
          <p class="muted">{{ 'phone-input.reactive.plausible' | t }}</p>
        }
      </form>
    </web-demo>

    <web-demo [title]="'phone-input.demos.parse' | t" [code]="parseCode">
      <div class="stack">
        <label class="field">{{ 'phone-input.parse.text' | t }} <input class="plain" [ngModel]="raw()" (ngModelChange)="raw.set($event)" /></label>
        <label class="field">{{ 'phone-input.parse.defaultCountry' | t }} <input class="plain short" [ngModel]="def()" (ngModelChange)="def.set($event)" maxlength="2" /></label>
        <pre class="out">{{ parsed() | json }}</pre>
      </div>
    </web-demo>

    <web-demo [title]="'phone-input.demos.states' | t" [code]="stateCode">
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

    <h2>{{ 'phone-input.notes.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'phone-input.notes.countries'"></li>
      <li [tHtml]="'phone-input.notes.shared'"></li>
      <li [tHtml]="'phone-input.notes.autoDetect'"></li>
      <li [tHtml]="'phone-input.notes.model'"></li>
    </ul>

    <h2>{{ 'phone-input.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'phone-input.a11y.picker'"></li>
      <li [tHtml]="'phone-input.a11y.flags'"></li>
      <li [tHtml]="'phone-input.a11y.invalid'"></li>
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
