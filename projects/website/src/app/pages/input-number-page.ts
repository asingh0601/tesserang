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

    <h2>API</h2>
    <h3>tng-input-number</h3>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>mode</td><td>'decimal' | 'currency'</td><td>'decimal'</td></tr>
        <tr><td>currency / currencyDisplay / locale</td><td>string</td><td>USD / symbol / en-US</td></tr>
        <tr><td>min / max / step</td><td>number</td><td>- / - / 1</td></tr>
        <tr><td>minFractionDigits / maxFractionDigits</td><td>number</td><td>locale</td></tr>
        <tr><td>showButtons / buttonLayout</td><td>boolean / 'stacked' | 'horizontal' | 'vertical'</td><td>false / 'stacked'</td></tr>
        <tr><td>prefix / suffix</td><td>string</td><td>-</td></tr>
        <tr><td>incrementLabel / decrementLabel</td><td>string (button aria labels)</td><td>Increase / Decrease</td></tr>
        <tr><td>tngSize, fluid, invalid, readonly, disabled, allowEmpty, format</td><td>-</td><td>-</td></tr>
      </tbody>
    </table>
    <p>Outputs: changed ({{ '{' }} originalEvent, value {{ '}' }}), focused, blurred, keyDown.</p>

    <h3>tng-input-mask</h3>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>mask</td><td>string</td><td>''</td></tr>
        <tr><td>slotChar</td><td>string</td><td>'_'</td></tr>
        <tr><td>autoClear</td><td>boolean (clear a partly typed value on blur)</td><td>true</td></tr>
        <tr><td>unmask</td><td>boolean (model holds only typed characters)</td><td>false</td></tr>
      </tbody>
    </table>
    <p>Outputs: completed, changed, focused, blurred.</p>

    <h3>tng-input-otp</h3>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>length</td><td>number</td><td>4</td></tr>
        <tr><td>integerOnly</td><td>boolean</td><td>false</td></tr>
        <tr><td>boxLabel</td><td>string (aria label prefix)</td><td>'Code'</td></tr>
      </tbody>
    </table>
    <p>Outputs: changed ({{ '{' }} originalEvent, value {{ '}' }}), focused, blurred.</p>

    <h3>tng-password</h3>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>toggleMask</td><td>boolean</td><td>false</td></tr>
        <tr><td>feedback</td><td>boolean (strength meter while focused)</td><td>true</td></tr>
        <tr><td>promptLabel / weakLabel / mediumLabel / strongLabel</td><td>string</td><td>English</td></tr>
        <tr><td>showLabel / hideLabel</td><td>string</td><td>Show password / Hide password</td></tr>
        <tr><td>mediumRegex / strongRegex</td><td>string | RegExp</td><td>built in</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .val { color: var(--tng-text-muted); font-size: 0.85rem; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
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
