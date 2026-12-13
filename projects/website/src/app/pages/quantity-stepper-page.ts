import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngQuantityStepper } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './quantity-stepper-page.en.json';

registerEn('quantity-stepper', en);

@Component({
  imports: [TngQuantityStepper, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'quantity-stepper.title' | t }}</h1>
    <p class="lead" [tHtml]="'quantity-stepper.lead'"></p>

    <web-demo [title]="'quantity-stepper.demos.basic' | t" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
      <div class="row">
        <tng-quantity-stepper [(ngModel)]="qty" [min]="1" [max]="99" ariaLabel="Quantity" />
        <span class="muted">{{ 'quantity-stepper.value' | t: { value: qty } }}</span>
      </div>
      </div>
    </web-demo>

    <web-demo [title]="'quantity-stepper.demos.decimal' | t" [code]="decimalCode">
      <div class="stack">
      <div class="row">
        <tng-quantity-stepper [(ngModel)]="kg" [min]="0" [max]="5" [step]="0.1" [pageStep]="1" ariaLabel="Weight in kilograms" />
        <span class="muted">{{ 'quantity-stepper.kg' | t: { value: kg } }}</span>
      </div>
      </div>
    </web-demo>

    <web-demo [title]="'quantity-stepper.demos.variants' | t" [code]="variantsCode">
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
        <span class="muted">{{ 'quantity-stepper.adjust' | t: { value: adjust } }}</span>
      </div>
      </div>
    </web-demo>

    <web-demo [title]="'quantity-stepper.demos.empty' | t" [code]="emptyCode">
      <div class="stack">
      <div class="row">
        <tng-quantity-stepper [(ngModel)]="opt" [allowEmpty]="true" [placeholder]="'quantity-stepper.none' | t" ariaLabel="Optional quantity" />
        <span class="muted">{{ 'quantity-stepper.value' | t: { value: opt === null ? 'null' : opt } }}</span>
      </div>
      </div>
    </web-demo>

    <h2>{{ 'quantity-stepper.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'quantity-stepper.a11y.spinbutton'"></li>
      <li [tHtml]="'quantity-stepper.a11y.keys'"></li>
      <li [tHtml]="'quantity-stepper.a11y.clamp'"></li>
      <li [tHtml]="'quantity-stepper.a11y.limit'"></li>
      <li [tHtml]="'quantity-stepper.a11y.hold'"></li>
      <li [tHtml]="'quantity-stepper.a11y.touch'"></li>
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
