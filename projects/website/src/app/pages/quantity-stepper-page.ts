import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngQuantityStepper } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngQuantityStepper, FormsModule, DemoBlock],
  template: `
    <h1>Quantity stepper</h1>
    <p class="lead">
      A compact minus, number, plus control for quantities. Hold a button to repeat with acceleration, type a number (it is
      clamped when you leave the field) or use the keyboard. It works with <code>ngModel</code>, reactive forms and Signal Forms.
    </p>

    <web-demo title="Basic, with limits" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
      <div class="row">
        <tng-quantity-stepper [(ngModel)]="qty" [min]="1" [max]="99" ariaLabel="Quantity" />
        <span class="muted">Value: {{ qty }}</span>
      </div>
      </div>
    </web-demo>

    <web-demo title="Decimal steps" [code]="decimalCode">
      <div class="stack">
      <div class="row">
        <tng-quantity-stepper [(ngModel)]="kg" [min]="0" [max]="5" [step]="0.1" [pageStep]="1" ariaLabel="Weight in kilograms" />
        <span class="muted">{{ kg }} kg (0.1 + 0.2 stays 0.3)</span>
      </div>
      </div>
    </web-demo>

    <web-demo title="Sizes, read-only, disabled and negative values" [code]="variantsCode">
      <div class="stack">
      <div class="row">
        <tng-quantity-stepper tngSize="small" [ngModel]="2" ariaLabel="Small" />
        <tng-quantity-stepper [ngModel]="2" ariaLabel="Medium" />
        <tng-quantity-stepper tngSize="large" [ngModel]="2" ariaLabel="Large" />
      </div>
      <div class="row">
        <tng-quantity-stepper [ngModel]="3" [readonly]="true" ariaLabel="Read-only" />
        <tng-quantity-stepper [ngModel]="3" [disabled]="true" ariaLabel="Disabled" />
        <tng-quantity-stepper [(ngModel)]="adjust" [min]="-20" [max]="20" ariaLabel="Stock adjustment" />
        <span class="muted">Stock adjustment: {{ adjust }}</span>
      </div>
      </div>
    </web-demo>

    <web-demo title="Empty allowed" [code]="emptyCode">
      <div class="stack">
      <div class="row">
        <tng-quantity-stepper [(ngModel)]="opt" [allowEmpty]="true" placeholder="none" ariaLabel="Optional quantity" />
        <span class="muted">Value: {{ opt === null ? 'null' : opt }}</span>
      </div>
      </div>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The number field is a <code>spinbutton</code> with <code>aria-valuenow</code>, <code>aria-valuemin</code> and <code>aria-valuemax</code>. The two buttons are named by <code>decrementLabel</code> and <code>incrementLabel</code>, and a live region speaks the new value.</li>
      <li>Up and Down step, Page Up and Page Down take a large step (ten steps, or <code>pageStep</code>), Home and End jump to the limits, Enter applies typed text. Space and Enter on a button step once.</li>
      <li>Typed text is clamped to the limits when you leave the field. An empty field returns to the minimum, unless <code>allowEmpty</code> is set.</li>
      <li>A button at its limit is marked <code>aria-disabled</code> but keeps focus, so a keyboard user is not thrown out of the control.</li>
      <li>Holding a button repeats after <code>holdDelay</code> and speeds up; it stops on pointer up, pointer leave, cancel, blur and at the limit.</li>
      <li>The buttons are 44 px wide and tall (also the small size on touch screens). Colours come from the <code>--tng-*</code> tokens, so dark mode follows the theme.</li>
    </ul>
  `,
  styles: `
    .stack { min-width: 0; width: 100%; }
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .row { display: flex; align-items: center; flex-wrap: wrap; gap: 1rem; margin: 0.5rem 0; }
    .muted { color: var(--tng-text-muted); font-size: 0.875rem; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class QuantityStepperPage {
  protected qty = 1;
  protected kg = 0.1;
  protected adjust = 0;
  protected opt: number | null = null;

  protected readonly basicCode = `<tng-quantity-stepper [(ngModel)]="qty" [min]="1" [max]="99" ariaLabel="Quantity" />`;
  protected readonly basicTs = `import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngQuantityStepper } from 'tesserang';

@Component({
  imports: [TngQuantityStepper, FormsModule],
  template: \`<tng-quantity-stepper [(ngModel)]="qty" [min]="1" [max]="99" ariaLabel="Quantity" />\`,
})
export class Cart {
  qty = 1;
}

// The pure helpers are exported too:
// tngStepQuantity(0.1, 2, { step: 0.1 })  -> 0.3
// tngClampQuantity(120, { max: 99 })      -> 99
// tngParseQuantity('1,5')                 -> 1.5`;
  protected readonly decimalCode = `<tng-quantity-stepper [(ngModel)]="kg" [min]="0" [max]="5" [step]="0.1" [pageStep]="1" ariaLabel="Weight in kilograms" />`;
  protected readonly variantsCode = `<tng-quantity-stepper tngSize="small" [ngModel]="2" ariaLabel="Small" />
<tng-quantity-stepper tngSize="large" [ngModel]="2" ariaLabel="Large" />
<tng-quantity-stepper [ngModel]="3" [readonly]="true" ariaLabel="Read-only" />
<tng-quantity-stepper [ngModel]="3" [disabled]="true" ariaLabel="Disabled" />
<!-- a lower limit below zero allows negative quantities -->
<tng-quantity-stepper [(ngModel)]="adjust" [min]="-20" [max]="20" ariaLabel="Stock adjustment" />`;
  protected readonly emptyCode = `<tng-quantity-stepper [(ngModel)]="opt" [allowEmpty]="true" placeholder="none" ariaLabel="Optional quantity" />`;
}
