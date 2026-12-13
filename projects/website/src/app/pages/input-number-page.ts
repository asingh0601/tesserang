import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngInputMask, TngInputNumber, TngInputOtp, TngPassword } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [FormsModule, TngInputNumber, TngInputMask, TngInputOtp, TngPassword, DemoBlock],
  template: `
    <h1>Input number, mask, one time code and password</h1>
    <p class="lead">Form controls for typed values. All four work with ngModel and reactive forms.</p>

    <h2>Input number</h2>
    <p class="lead">Locale aware formatting, min and max, step buttons and arrow key spinning. The model is a number or null.</p>

    <web-demo title="Basic and currency" [code]="numberBasic">
      <tng-input-number [(ngModel)]="qty" [min]="0" [max]="100" />
      <tng-input-number [(ngModel)]="price" mode="currency" currency="USD" locale="en-US" />
      <span class="val">{{ qty() }} / {{ price() }}</span>
    </web-demo>

    <web-demo title="Buttons" [code]="numberButtons">
      <tng-input-number [(ngModel)]="a" [showButtons]="true" [min]="0" [max]="20" />
      <tng-input-number [(ngModel)]="b" [showButtons]="true" buttonLayout="horizontal" [step]="0.25" [maxFractionDigits]="2" />
      <tng-input-number [(ngModel)]="c" [showButtons]="true" buttonLayout="vertical" [min]="0" suffix=" kg" />
    </web-demo>

    <h2>Input mask</h2>
    <p class="lead">A mask of slots: 9 digit, a letter, * letter or digit; anything else is a literal.</p>
    <web-demo title="Phone and code" [code]="maskCode">
      <tng-input-mask [(ngModel)]="phone" mask="(999) 999-9999" placeholder="(555) 123-4567" />
      <tng-input-mask [(ngModel)]="plate" mask="aaa-9999" [unmask]="true" />
      <span class="val">{{ phone() }} | {{ plate() }}</span>
    </web-demo>

    <h2>Input OTP</h2>
    <web-demo title="Six digits" [code]="otpCode">
      <tng-input-otp [(ngModel)]="otp" [length]="6" [integerOnly]="true" />
      <span class="val">{{ otp() }}</span>
    </web-demo>

    <h2>Password</h2>
    <web-demo title="Toggle and strength meter" [code]="passwordCode">
      <tng-password [(ngModel)]="pw" [toggleMask]="true" placeholder="Password" />
      <tng-password [(ngModel)]="pw2" [feedback]="false" [toggleMask]="true" placeholder="No meter" />
    </web-demo>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .val { color: var(--tng-text-muted); font-size: 0.85rem; }
  `,
})
export class InputNumberPage {
  protected readonly qty = signal<number | null>(5);
  protected readonly price = signal<number | null>(1234.5);
  protected readonly a = signal<number | null>(3);
  protected readonly b = signal<number | null>(1.5);
  protected readonly c = signal<number | null>(10);
  protected readonly phone = signal('');
  protected readonly plate = signal('');
  protected readonly otp = signal('');
  protected readonly pw = signal('');
  protected readonly pw2 = signal('');

  protected readonly numberBasic = `<tng-input-number [(ngModel)]="qty" [min]="0" [max]="100" />
<tng-input-number [(ngModel)]="price" mode="currency" currency="USD" locale="en-US" />`;
  protected readonly numberButtons = `<tng-input-number [(ngModel)]="a" [showButtons]="true" [min]="0" [max]="20" />
<tng-input-number [(ngModel)]="b" [showButtons]="true" buttonLayout="horizontal" [step]="0.25" [maxFractionDigits]="2" />
<tng-input-number [(ngModel)]="c" [showButtons]="true" buttonLayout="vertical" [min]="0" suffix=" kg" />`;
  protected readonly maskCode = `<tng-input-mask [(ngModel)]="phone" mask="(999) 999-9999" placeholder="(555) 123-4567" />
<tng-input-mask [(ngModel)]="plate" mask="aaa-9999" [unmask]="true" />`;
  protected readonly otpCode = `<tng-input-otp [(ngModel)]="otp" [length]="6" [integerOnly]="true" />`;
  protected readonly passwordCode = `<tng-password [(ngModel)]="pw" [toggleMask]="true" placeholder="Password" />
<tng-password [(ngModel)]="pw2" [feedback]="false" [toggleMask]="true" />`;
}
