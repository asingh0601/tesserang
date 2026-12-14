import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { TngButton, TngFieldHint, TngFieldPrefix, TngFieldSuffix, TngFormField, TngInputText, TngSelect, TngShowErrorOn } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteI18n, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './form-field-page.en.json';

registerEn('form-field', en);

function notTaken(c: AbstractControl): ValidationErrors | null {
  return String(c.value ?? '').toLowerCase() === 'admin' ? { unique: true } : null;
}

@Component({
  imports: [FormsModule, ReactiveFormsModule, TngButton, TngFieldHint, TngFieldPrefix, TngFieldSuffix, TngFormField, TngInputText, TngSelect, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'form-field.title' | t }}</h1>
    <p class="lead">{{ 'form-field.lead' | t }}</p>

    <h2>{{ 'form-field.labels.heading' | t }}</h2>
    <p>{{ 'form-field.labels.text' | t }}</p>
    <web-demo [title]="'form-field.labels.demo' | t" [code]="labelsCode">
      <div class="stack">
        <tng-form-field [label]="'form-field.labels.top' | t" [hint]="'form-field.labels.hint' | t">
          <input tngInputText [(ngModel)]="name" autocomplete="name" />
        </tng-form-field>
        <tng-form-field labelVariant="over" [label]="'form-field.labels.over' | t">
          <input tngInputText [(ngModel)]="mail" type="email" autocomplete="email" />
        </tng-form-field>
        <tng-form-field labelVariant="in" [label]="'form-field.labels.in' | t">
          <input tngInputText [(ngModel)]="city" autocomplete="address-level2" />
        </tng-form-field>
        <tng-form-field labelVariant="on" [label]="'form-field.labels.on' | t">
          <input tngInputText [(ngModel)]="company" autocomplete="organization" />
        </tng-form-field>
      </div>
    </web-demo>

    <h2>{{ 'form-field.basics.heading' | t }}</h2>
    <p>{{ 'form-field.basics.text' | t }}</p>
    <web-demo [title]="'form-field.basics.demo' | t" [code]="basicsCode">
      <div class="stack">
        <tng-form-field [label]="'form-field.basics.name' | t" [required]="true" [hint]="'form-field.basics.hint' | t">
          <input tngInputText [(ngModel)]="user" />
        </tng-form-field>
        <tng-form-field [label]="'form-field.basics.price' | t">
          <span tngFieldPrefix>$</span>
          <input tngInputText [(ngModel)]="price" inputmode="decimal" />
          <span tngFieldSuffix>{{ 'form-field.basics.unit' | t }}</span>
        </tng-form-field>
        <tng-form-field [label]="'form-field.basics.rich' | t">
          <input tngInputText [(ngModel)]="rich" />
          <span tngFieldHint>{{ 'form-field.basics.richText' | t }} <a href="#" (click)="$event.preventDefault()">{{ 'form-field.basics.richLink' | t }}</a></span>
        </tng-form-field>
      </div>
    </web-demo>

    <h2>{{ 'form-field.errors.heading' | t }}</h2>
    <p>{{ 'form-field.errors.text' | t }}</p>
    <web-demo [title]="'form-field.errors.demo' | t" [code]="errorsCode">
      <form class="stack" [formGroup]="form" novalidate (ngSubmit)="submit()">
        <div class="when">
          <span id="ff-when">{{ 'form-field.errors.when' | t }}</span>
          <tng-select [(ngModel)]="showOn" [ngModelOptions]="{ standalone: true }" [options]="showOnOptions" optionLabel="label" optionValue="value" [ariaLabel]="'form-field.errors.when' | t" />
        </div>
        <tng-form-field [label]="'form-field.errors.email' | t" [showErrorOn]="showOn()">
          <input tngInputText type="email" formControlName="email" autocomplete="email" />
        </tng-form-field>
        <tng-form-field [label]="'form-field.errors.password' | t" [showErrorOn]="showOn()">
          <input tngInputText type="password" formControlName="password" autocomplete="new-password" />
        </tng-form-field>
        <tng-form-field [label]="'form-field.errors.age' | t" [showErrorOn]="showOn()">
          <input tngInputText inputmode="numeric" formControlName="age" />
        </tng-form-field>
        <div class="row">
          <button tng-button type="submit">{{ 'form-field.errors.submit' | t }}</button>
          <button tng-button type="button" variant="outline" (click)="reset()">{{ 'form-field.errors.reset' | t }}</button>
        </div>
        @if (sent()) {
          <p class="muted" role="status">{{ 'form-field.errors.done' | t }}</p>
        }
      </form>
    </web-demo>

    <h2>{{ 'form-field.messages.heading' | t }}</h2>
    <p>{{ 'form-field.messages.text' | t }}</p>
    <web-demo [title]="'form-field.messages.demo' | t" [code]="messagesCode">
      <tng-form-field [label]="'form-field.basics.name' | t" [control]="userCtl" [showErrorOn]="'always'" [messages]="messages">
        <input tngInputText [formControl]="userCtl" />
      </tng-form-field>
    </web-demo>
    <web-demo [title]="'form-field.messages.appWide' | t" [code]="appCode">
      <p class="muted">app.config.ts</p>
    </web-demo>

    <h2>{{ 'form-field.valid.heading' | t }}</h2>
    <p>{{ 'form-field.valid.text' | t }}</p>
    <web-demo [title]="'form-field.valid.demo' | t" [code]="validCode">
      <tng-form-field [label]="'form-field.valid.code' | t" [showValid]="true" [validMessage]="'form-field.valid.ok' | t" [hint]="'form-field.valid.hint' | t" [control]="promoCtl">
        <input tngInputText [formControl]="promoCtl" autocomplete="off" />
      </tng-form-field>
    </web-demo>

    <h2>{{ 'form-field.server.heading' | t }}</h2>
    <p>{{ 'form-field.server.text' | t }}</p>
    <web-demo [title]="'form-field.server.demo' | t" [code]="serverCode">
      <div class="stack">
        <tng-form-field [label]="'form-field.server.email' | t" [error]="serverFailed() ? ('form-field.server.message' | t) : ''">
          <input tngInputText type="email" [(ngModel)]="serverMail" (ngModelChange)="serverFailed.set(false)" autocomplete="email" />
        </tng-form-field>
        <div class="row">
          <button tng-button type="button" (click)="serverFailed.set(true)">{{ 'form-field.server.save' | t }}</button>
        </div>
      </div>
    </web-demo>

    <h2>{{ 'form-field.signal.heading' | t }}</h2>
    <p>{{ 'form-field.signal.text' | t }}</p>
    <web-demo [title]="'form-field.signal.heading' | t" [code]="signalCode">
      <p class="muted">fieldState</p>
    </web-demo>

    <h2>{{ 'form-field.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'form-field.a11y.one' | t }}</li>
      <li>{{ 'form-field.a11y.two' | t }}</li>
      <li>{{ 'form-field.a11y.three' | t }}</li>
      <li>{{ 'form-field.a11y.four' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); }
    .lead { margin: 0 0 1rem; }
    .stack { display: grid; gap: 1rem; width: 100%; max-width: 26rem; min-width: 0; }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .when { display: grid; gap: 0.35rem; color: var(--tng-text-muted); font-size: 0.9rem; }
  `,
})
export class FormFieldPage {
  private readonly fb = inject(FormBuilder);
  private readonly site = inject(SiteI18n);

  protected readonly name = signal('');
  protected readonly mail = signal('');
  protected readonly city = signal('');
  protected readonly company = signal('');
  protected readonly user = signal('');
  protected readonly price = signal('');
  protected readonly rich = signal('');
  protected readonly serverMail = signal('');
  protected readonly serverFailed = signal(false);
  protected readonly sent = signal(false);
  protected readonly showOn = signal<TngShowErrorOn>('touched');

  protected readonly showOnOptions = [
    { value: 'touched', label: 'touched' },
    { value: 'dirty', label: 'dirty' },
    { value: 'submitted', label: 'submitted' },
    { value: 'always', label: 'always' },
  ];

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    age: ['', [Validators.required, Validators.min(18), Validators.pattern(/^\d+$/)]],
  });
  protected readonly userCtl = this.fb.nonNullable.control('admin', [Validators.required, Validators.minLength(4), notTaken]);
  protected readonly promoCtl = this.fb.nonNullable.control('', [Validators.required, Validators.pattern(/^SAVE10$/i)]);
  protected readonly messages = { unique: this.site.t('form-field.messages.taken'), minlength: () => 'Use at least 4 characters' };

  protected submit(): void {
    this.sent.set(this.form.valid);
  }

  protected reset(): void {
    this.form.reset();
    this.sent.set(false);
  }

  protected readonly labelsCode = `<tng-form-field label="Full name" hint="As on your passport">
  <input tngInputText [(ngModel)]="name" autocomplete="name" />
</tng-form-field>
<tng-form-field labelVariant="over" label="Email (over)">
  <input tngInputText [(ngModel)]="mail" type="email" />
</tng-form-field>
<tng-form-field labelVariant="in" label="City (in)">
  <input tngInputText [(ngModel)]="city" />
</tng-form-field>
<tng-form-field labelVariant="on" label="Company (on)">
  <input tngInputText [(ngModel)]="company" />
</tng-form-field>`;

  protected readonly basicsCode = `<tng-form-field label="Username" [required]="true" hint="Letters and digits, no spaces">
  <input tngInputText [(ngModel)]="user" />
</tng-form-field>

<tng-form-field label="Price">
  <span tngFieldPrefix>$</span>
  <input tngInputText [(ngModel)]="price" inputmode="decimal" />
  <span tngFieldSuffix>per month</span>
</tng-form-field>

<tng-form-field label="Rich hint">
  <input tngInputText [(ngModel)]="rich" />
  <span tngFieldHint>Read the <a href="/privacy">privacy notice</a></span>
</tng-form-field>`;

  protected readonly errorsCode = `<form [formGroup]="form" novalidate (ngSubmit)="submit()">
  <tng-form-field label="Email" showErrorOn="touched">
    <input tngInputText type="email" formControlName="email" autocomplete="email" />
  </tng-form-field>
  <tng-form-field label="Password">
    <input tngInputText type="password" formControlName="password" autocomplete="new-password" />
  </tng-form-field>
  <tng-form-field label="Age">
    <input tngInputText inputmode="numeric" formControlName="age" />
  </tng-form-field>
  <button tng-button type="submit">Create account</button>
</form>

// form = fb.nonNullable.group({
//   email: ['', [Validators.required, Validators.email]],
//   password: ['', [Validators.required, Validators.minLength(8)]],
//   age: ['', [Validators.required, Validators.min(18)]],
// });`;

  protected readonly messagesCode = `<tng-form-field label="Username" [control]="userCtl" showErrorOn="always" [messages]="messages">
  <input tngInputText [formControl]="userCtl" />
</tng-form-field>

// messages = {
//   unique: 'That username is taken',
//   minlength: (e) => 'Use at least 4 characters',
// };`;

  protected readonly appCode = `import { provideTngValidationMessages } from 'tesserang';

export const appConfig: ApplicationConfig = {
  providers: [
    provideTngValidationMessages({
      required: 'forms.required', // a TngI18n key, falls back to the text itself
      minlength: 'Use at least {requiredLength} characters',
      unique: (error) => 'Already taken',
    }),
  ],
};`;

  protected readonly validCode = `<tng-form-field label="Promo code" [showValid]="true" validMessage="Code accepted" hint="Try SAVE10" [control]="promo">
  <input tngInputText [formControl]="promo" autocomplete="off" />
</tng-form-field>

// promo = new FormControl('', [Validators.required, Validators.pattern(/^SAVE10$/i)]);`;

  protected readonly serverCode = `<tng-form-field label="Email" [error]="serverFailed() ? ('form-field.server.message' | t) : ''">
  <input tngInputText type="email" [(ngModel)]="email" (ngModelChange)="serverFailed.set(false)" />
</tng-form-field>

// serverError.set('This email is already registered') after a 409 response`;

  protected readonly signalCode = `<tng-form-field label="Email" [fieldState]="form.email()">
  <input tngInputText [formField]="form.email" />
</tng-form-field>`;
}
