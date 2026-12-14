# Pricing table

> Plan cards with a billing toggle and a feature list.

- Docs page: https://tesserang.dev/pricing-table
- Category: Display
- Selectors: `tng-pricing-table`
- Classes: `TngPricingTable`
- Import from: `tesserang`

## When to use

Use pricing table when you need this: plan cards with a billing toggle and a feature list.

## When not to use

If this is not quite what you need, look at: [Compare table](https://tesserang.dev/components/compare-table.md) (feature matrix of plans: ticks, text, prices, a highlighted plan, cards on a phone); [Account blocks](https://tesserang.dev/components/auth-blocks.md) (login card, code verification, profile menu, API keys and sessions); [Descriptions](https://tesserang.dev/components/descriptions.md) (label and value pairs in columns with copy buttons and three layouts); [Tag, avatar, card, stat](https://tesserang.dev/components/display.md) (labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngPricingTable } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-pricing-table [plans]="plans" [hideToggle]="true" locale="de-DE" perMonthLabel="/ Monat" freeLabel="Kostenlos" />
```

```ts
import { Component } from '@angular/core';
import { TngPricingTable } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngPricingTable],
  template: `
    <tng-pricing-table [plans]="plans" [hideToggle]="true" locale="de-DE" perMonthLabel="/ Monat" freeLabel="Kostenlos" />
  `,
})
export class Example {
  protected readonly plans = []; // your data
}
```

## More examples

### pricing-table.demos.basic.title

```html
<tng-pricing-table
  [plans]="plans"
  [(billing)]="billing"
  savingNote="Save 20% with yearly billing"
  locale="en-US"
  (planSelected)="choose($event)" />
```

```ts
import { TngBillingPeriod, TngPlan, TngPlanSelection, TngPricingTable } from 'tesserang';

@Component({ imports: [TngPricingTable], templateUrl: './plans.html' })
export class Plans {
  billing = signal<TngBillingPeriod>('monthly');
  plans: TngPlan[] = [
    { id: 'starter', name: 'Starter', price: { monthly: 0, yearly: 0 }, currency: 'USD', ctaLabel: 'Start for free',
      features: [{ text: '3 projects', included: true }, { text: 'Audit log', included: false }] },
    { id: 'pro', name: 'Pro', price: { monthly: 19, yearly: 182 }, currency: 'USD', badge: 'Most popular', highlighted: true,
      ctaLabel: 'Choose Pro', features: [{ text: 'Priority support', included: true, hint: 'Within one business day' }] },
  ];
  choose(s: TngPlanSelection) { console.log(s.plan.id, s.billing); }
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngPricingTable (`tng-pricing-table`)

Import: `import { TngPricingTable } from 'tesserang';`

Plan cards with a monthly or yearly toggle and a feature comparison list. The plans keep the order you pass in.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `plans` | `TngPlan[]` | `[]` | Plans to show as cards, in display order. |
| `savingNote` | `string` | `''` | Text shown next to the toggle while yearly billing is selected, for example "Save 20%". Empty shows nothing. |
| `hideToggle` | `boolean` | `false` | Hides the billing toggle, for example when only one period is offered. |
| `locale` | `string` | `undefined` | Locale for number formatting, for example en-US; defaults to the browser locale. |
| `billingLabel` | `string` | `'Billing period'` | Accessible name of the billing toggle. |
| `monthlyLabel` | `string` | `'Monthly'` | Label of the monthly option. |
| `yearlyLabel` | `string` | `'Yearly'` | Label of the yearly option. |
| `perMonthLabel` | `string` | `'/ month'` | Text after the price while billed monthly. |
| `perYearLabel` | `string` | `'/ year'` | Text after the price while billed yearly. |
| `freeLabel` | `string` | `'Free'` | Text shown instead of a price of zero. |
| `includedLabel` | `string` | `'Included'` | Screen reader text before an included feature. |
| `notIncludedLabel` | `string` | `'Not included'` | Screen reader text before a feature the plan lacks. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(billing)]` | `TngBillingPeriod` | `'monthly'` | Two-way billing period, monthly or yearly. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(planSelected)` | `TngPlanSelection` | Emits the plan and the billing period when a call to action is pressed. |

## Related

- [Compare table](https://tesserang.dev/components/compare-table.md): Feature matrix of plans: ticks, text, prices, a highlighted plan, cards on a phone.
- [Account blocks](https://tesserang.dev/components/auth-blocks.md): Login card, code verification, profile menu, API keys and sessions.
- [Descriptions](https://tesserang.dev/components/descriptions.md): Label and value pairs in columns with copy buttons and three layouts.
- [Tag, avatar, card, stat](https://tesserang.dev/components/display.md): Labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks.

---

Source of truth: https://tesserang.dev/pricing-table (this file is generated by `tools/gen-llm.mjs`).
