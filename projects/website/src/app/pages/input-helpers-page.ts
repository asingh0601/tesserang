import { Component, inject, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngFormField, TngInputMask, TngInputNumber, TngInputText, TngKeyFilter, TngPhoneInput, TngPhoneValue, TngSelect, TngTextCase, TngTimePicker } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteI18n, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './input-helpers-page.en.json';

registerEn('input-helpers', en);

interface Dial {
  iso: string;
  name: string;
  dial: string;
}

@Component({
  imports: [
    FormsModule,
    ReactiveFormsModule,
    TngFormField,
    TngInputMask,
    TngInputNumber,
    TngInputText,
    TngKeyFilter,
    TngPhoneInput,
    TngSelect,
    TngTextCase,
    TngTimePicker,
    DemoBlock,
    SiteTranslatePipe,
  ],
  template: `
    <h1>{{ 'input-helpers.title' | t }}</h1>
    <p class="lead">{{ 'input-helpers.lead' | t }}</p>

    <h2>{{ 'input-helpers.keyFilter.heading' | t }}</h2>
    <p>{{ 'input-helpers.keyFilter.text' | t }}</p>
    <web-demo [title]="'input-helpers.keyFilter.demo' | t" [code]="keyCode">
      <div class="stack">
        <tng-form-field [label]="'input-helpers.keyFilter.digits' | t">
          <input tngInputText inputmode="numeric" tngKeyFilter="digits" [(ngModel)]="digits" />
        </tng-form-field>
        <tng-form-field [label]="'input-helpers.keyFilter.zip' | t">
          <input tngInputText inputmode="numeric" tngKeyFilter="digits" [tngKeyFilterMax]="5" tngKeyFilterSanitize autocomplete="postal-code" [(ngModel)]="zip" />
        </tng-form-field>
        <tng-form-field [label]="'input-helpers.keyFilter.card' | t" [hint]="'input-helpers.keyFilter.cardHint' | t">
          <input tngInputText inputmode="numeric" tngKeyFilter="digits" [tngKeyFilterMax]="16" tngKeyFilterSanitize autocomplete="cc-number" [(ngModel)]="cardNo" />
        </tng-form-field>
        <tng-form-field [label]="'input-helpers.keyFilter.regex' | t">
          <input tngInputText [tngKeyFilter]="hexLetters" [(ngModel)]="letters" />
        </tng-form-field>
        <p class="muted">{{ 'input-helpers.keyFilter.value' | t: { value: zip() + ' / ' + cardNo() } }}</p>
      </div>
    </web-demo>

    <h2>{{ 'input-helpers.textCase.heading' | t }}</h2>
    <p>{{ 'input-helpers.textCase.text' | t }}</p>
    <web-demo [title]="'input-helpers.textCase.demo' | t" [code]="caseCode">
      <div class="stack">
        <tng-form-field [label]="'input-helpers.textCase.name' | t">
          <input tngInputText tngTextCase="title" autocomplete="name" [(ngModel)]="personName" />
        </tng-form-field>
        <tng-form-field [label]="'input-helpers.textCase.code' | t">
          <input tngInputText tngTextCase="upper" tngTextCaseOn="input" autocapitalize="characters" [(ngModel)]="codeText" />
        </tng-form-field>
        <tng-form-field [label]="'input-helpers.textCase.sentence' | t">
          <input tngInputText tngTextCase="sentence" [(ngModel)]="note" />
        </tng-form-field>
      </div>
    </web-demo>

    <h2>{{ 'input-helpers.mask.heading' | t }}</h2>
    <p>{{ 'input-helpers.mask.text' | t }}</p>
    <web-demo [title]="'input-helpers.mask.demo' | t" [code]="maskCode">
      <div class="stack">
        <tng-form-field [label]="'input-helpers.mask.ssn' | t">
          <tng-input-mask mask="999-99-9999" [secret]="true" [unmask]="true" [(ngModel)]="ssn" [(revealed)]="revealed" />
        </tng-form-field>
        <p class="muted">{{ 'input-helpers.mask.value' | t: { value: ssn() } }}</p>
      </div>
    </web-demo>

    <h2>{{ 'input-helpers.number.heading' | t }}</h2>
    <p>{{ 'input-helpers.number.text' | t }}</p>
    <web-demo [title]="'input-helpers.number.range' | t" [code]="rangeCode">
      <div class="stack">
        <tng-form-field [label]="'input-helpers.number.clamp' | t">
          <tng-input-number [min]="1" [max]="10" [(ngModel)]="clamped" />
        </tng-form-field>
        <tng-form-field [label]="'input-helpers.number.invalid' | t" [control]="rangeCtl" showErrorOn="always" [messages]="rangeMessages">
          <tng-input-number [min]="1" [max]="10" outOfRange="invalid" [formControl]="rangeCtl" />
        </tng-form-field>
        <p class="muted">{{ 'input-helpers.number.value' | t: { value: clamped() + ' / ' + rangeCtl.value } }}</p>
      </div>
    </web-demo>
    <web-demo [title]="'input-helpers.number.decimals' | t" [code]="decimalsCode">
      <div class="stack">
        <tng-form-field [label]="'input-helpers.number.rounded' | t">
          <tng-input-number [(ngModel)]="roundedNo" />
        </tng-form-field>
        <tng-form-field [label]="'input-helpers.number.kept' | t">
          <tng-input-number [keepDecimals]="true" [(ngModel)]="keptNo" />
        </tng-form-field>
        <p class="muted">{{ 'input-helpers.number.value' | t: { value: roundedNo() + ' / ' + keptNo() } }}</p>
      </div>
    </web-demo>

    <h2>{{ 'input-helpers.time.heading' | t }}</h2>
    <p>{{ 'input-helpers.time.text' | t }}</p>
    <web-demo [title]="'input-helpers.time.demo' | t" [code]="timeCode">
      <div class="stack">
        <tng-form-field [label]="'input-helpers.time.empty' | t">
          <tng-time-picker valueType="string" emptyValue="" [(ngModel)]="timeEmpty" />
        </tng-form-field>
        <tng-form-field [label]="'input-helpers.time.null' | t">
          <tng-time-picker valueType="string" [(ngModel)]="timeNull" />
        </tng-form-field>
        <p class="muted">{{ 'input-helpers.time.value' | t: { value: json(timeEmpty()) + ' / ' + json(timeNull()) } }}</p>
      </div>
    </web-demo>

    <h2>{{ 'input-helpers.select.heading' | t }}</h2>
    <p>{{ 'input-helpers.select.text' | t }}</p>
    <web-demo [title]="'input-helpers.select.demo' | t" [code]="selectCode">
      <div class="stack">
        <tng-form-field [label]="'input-helpers.select.label' | t">
          <tng-select [options]="dials" [optionLabelFn]="dialLabel" [selectedLabelFn]="dialShort" [(ngModel)]="dial" />
        </tng-form-field>
      </div>
    </web-demo>
    <web-demo [title]="'input-helpers.select.valid' | t" [code]="validCode">
      <div class="stack">
        <tng-form-field [label]="'input-helpers.select.validLabel' | t">
          <tng-select [options]="plans" [valid]="!!plan()" [(ngModel)]="plan" [showClear]="true" />
        </tng-form-field>
      </div>
    </web-demo>

    <h2>{{ 'input-helpers.phone.heading' | t }}</h2>
    <p>{{ 'input-helpers.phone.text' | t }}</p>
    <web-demo [title]="'input-helpers.phone.demo' | t" [code]="phoneCode">
      <div class="stack">
        <tng-form-field [label]="'input-helpers.phone.label' | t" [control]="phoneCtl" showErrorOn="always" [messages]="phoneMessages" [hint]="'input-helpers.phone.try' | t">
          <tng-phone-input country="US" [strict]="true" [validator]="no555" valueType="object" [formControl]="phoneCtl" />
        </tng-form-field>
      </div>
    </web-demo>

    <h2>{{ 'input-helpers.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'input-helpers.a11y.one' | t }}</li>
      <li>{{ 'input-helpers.a11y.two' | t }}</li>
      <li>{{ 'input-helpers.a11y.three' | t }}</li>
      <li>{{ 'input-helpers.a11y.four' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); }
    .lead { margin: 0 0 1rem; }
    .stack { display: grid; gap: 1rem; width: 100%; max-width: 26rem; min-width: 0; }
    .muted { margin: 0; overflow-wrap: anywhere; }
  `,
})
export class InputHelpersPage {
  private readonly site = inject(SiteI18n);

  protected readonly digits = signal('');
  protected readonly zip = signal('');
  protected readonly cardNo = signal('');
  protected readonly letters = signal('');
  protected readonly hexLetters = /[a-fA-F]/;

  protected readonly personName = signal('');
  protected readonly codeText = signal('');
  protected readonly note = signal('');

  protected readonly ssn = signal('');
  protected readonly revealed = signal(false);

  protected readonly clamped = signal<number | null>(15);
  protected readonly rangeCtl = new FormControl<number | null>(15);
  protected readonly rangeMessages = { min: this.site.t('input-helpers.number.rangeError'), max: this.site.t('input-helpers.number.rangeError') };
  protected readonly roundedNo = signal<number | null>(null);
  protected readonly keptNo = signal<number | null>(null);

  protected readonly timeEmpty = signal<string | null>('09:30');
  protected readonly timeNull = signal<string | null>('09:30');

  protected readonly dials: Dial[] = [
    { iso: 'US', name: 'United States', dial: '+1' },
    { iso: 'GB', name: 'United Kingdom', dial: '+44' },
    { iso: 'IN', name: 'India', dial: '+91' },
    { iso: 'DE', name: 'Germany', dial: '+49' },
  ];
  protected readonly dial = signal<Dial | null>(this.dials[0]);
  protected readonly dialLabel = (o: unknown): string => `${(o as Dial).dial} (${(o as Dial).name})`;
  protected readonly dialShort = (o: unknown): string => (o as Dial).dial;
  protected readonly plans = ['Free', 'Team', 'Business'];
  protected readonly plan = signal<string | null>('Team');

  protected readonly phoneCtl = new FormControl<TngPhoneValue | null>(null);
  protected readonly no555 = (v: TngPhoneValue): boolean | string => (v.nationalNumber.startsWith('555') ? this.site.t('input-helpers.phone.own') : true);
  protected readonly phoneMessages = {
    tngPhone: (e: unknown): string => {
      const err = e as { reason?: string; message?: string };
      if (err.message) return err.message;
      switch (err.reason) {
        case 'tooShort':
          return this.site.t('input-helpers.phone.tooShort');
        case 'tooLong':
          return this.site.t('input-helpers.phone.tooLong');
        case 'noCountry':
          return this.site.t('input-helpers.phone.noCountry');
        default:
          return this.site.t('input-helpers.phone.invalid');
      }
    },
  };

  protected json(v: unknown): string {
    return JSON.stringify(v);
  }

  protected readonly keyCode = `<input tngInputText inputmode="numeric" tngKeyFilter="digits" [(ngModel)]="digits" />

<!-- capped at 5, also for paste and drop; sanitised on every input event -->
<input tngInputText inputmode="numeric" tngKeyFilter="digits"
       [tngKeyFilterMax]="5" tngKeyFilterSanitize autocomplete="postal-code" [(ngModel)]="zip" />

<!-- your own pattern, tested per character -->
<input tngInputText [tngKeyFilter]="/[a-fA-F]/" [(ngModel)]="letters" />`;

  protected readonly caseCode = `<input tngInputText tngTextCase="title" [(ngModel)]="name" />
<input tngInputText tngTextCase="upper" tngTextCaseOn="input" autocapitalize="characters" [(ngModel)]="code" />
<input tngInputText tngTextCase="sentence" [(ngModel)]="note" />`;

  protected readonly maskCode = `<tng-input-mask mask="999-99-9999" [secret]="true" [unmask]="true"
                [(ngModel)]="ssn" [(revealed)]="revealed"
                showLabel="Show value" hideLabel="Hide value" />`;

  protected readonly rangeCode = `<!-- clamp (default): 15 becomes 10 -->
<tng-input-number [min]="1" [max]="10" [(ngModel)]="clamped" />

<!-- invalid: 15 stays, the control gets a max error and aria-invalid -->
<tng-form-field label="Invalid, 1 to 10" [control]="ctl" showErrorOn="always">
  <tng-input-number [min]="1" [max]="10" outOfRange="invalid" [formControl]="ctl" />
</tng-form-field>`;

  protected readonly decimalsCode = `<tng-input-number [(ngModel)]="rounded" />                      <!-- 1.23456 shows 1.235 -->
<tng-input-number [keepDecimals]="true" [(ngModel)]="kept" />   <!-- 1.23456 stays -->`;

  protected readonly timeCode = `<tng-time-picker valueType="string" emptyValue="" [(ngModel)]="a" />  <!-- cleared: '' -->
<tng-time-picker valueType="string" [(ngModel)]="b" />                <!-- cleared: null -->`;

  protected readonly selectCode = `<tng-select [options]="dials" [optionLabelFn]="dialLabel" [selectedLabelFn]="dialShort" [(ngModel)]="dial" />

// dialLabel = (o: unknown) => o.dial + ' (' + o.name + ')';   // list and search
// dialShort = (o: unknown) => o.dial;                         // the closed field

<!-- codes translated through TngI18n: looks up 'countries.US' for the option 'US' -->
<tng-select [options]="['US', 'GB']" optionLabelPrefix="countries." [(ngModel)]="country" />`;

  protected readonly validCode = `<tng-select [options]="plans" [valid]="!!plan()" [(ngModel)]="plan" [showClear]="true" />`;

  protected readonly phoneCode = `<tng-form-field label="US mobile number" [control]="phone" showErrorOn="always" [messages]="messages">
  <tng-phone-input country="US" [strict]="true" [validator]="no555" valueType="object" [formControl]="phone" />
</tng-form-field>

// no555 = (v: TngPhoneValue) => v.nationalNumber.startsWith('555') ? 'We do not accept 555 numbers' : true;
// messages = { tngPhone: (e) => e.message ?? 'Enter a valid phone number' };`;
}
