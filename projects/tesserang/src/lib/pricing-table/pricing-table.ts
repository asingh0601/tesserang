import { ChangeDetectionStrategy, Component, computed, inject, input, model, output, ViewEncapsulation } from '@angular/core';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';
import { TngIcon } from '../shell/icon';
import { TngSegmented, TngSegmentOption } from '../segmented/segmented';

/** Billing period of a plan price. */
export type TngBillingPeriod = 'monthly' | 'yearly';

/** One line in the feature list of a plan. */
export interface TngPlanFeature {
  /** The feature text. */
  text: string;
  /** Whether the plan includes the feature (check mark) or not (cross). */
  included: boolean;
  /** Optional extra explanation shown as a tooltip and read by screen readers. */
  hint?: string;
}

/** A plan card of {@link TngPricingTable}. */
export interface TngPlan {
  /** Unique id of the plan. */
  id: string;
  /** Plan name, for example Pro. */
  name: string;
  /** One sentence describing who the plan is for. */
  description?: string;
  /** Price per month when billed monthly, and the total per year when billed yearly. */
  price: { monthly: number; yearly: number };
  /** ISO 4217 currency code, for example USD. */
  currency: string;
  /** Feature comparison list. */
  features: TngPlanFeature[];
  /** Small label above the name, for example "Most popular". */
  badge?: string;
  /** Emphasises the card as the recommended plan. */
  highlighted?: boolean;
  /** Text of the call to action button. */
  ctaLabel: string;
  /** Disables the call to action, for example for the current plan. */
  disabled?: boolean;
}

/** What {@link TngPricingTable} emits when a call to action is pressed. */
export interface TngPlanSelection {
  /** The plan whose button was pressed. */
  plan: TngPlan;
  /** The billing period selected at that moment. */
  billing: TngBillingPeriod;
}

let nextId = 0;

/**
 * Plan cards with a monthly or yearly toggle and a feature comparison list. The plans keep the order you pass in.
 *
 * @example
 * ```html
 * <tng-pricing-table [plans]="plans" [hideToggle]="true" locale="de-DE" perMonthLabel="/ Monat" freeLabel="Kostenlos" />
 * ```
 */
@Component({
  selector: 'tng-pricing-table',
  imports: [TngIcon, TngSegmented, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-pricing' },
  styleUrl: './pricing-table.scss',
  template: `
    @if (!hideToggle()) {
      <div class="tng-pricing__bar">
        <tng-segmented [options]="options()" [value]="billing()" [label]="billingLabel() | tngText: 'tng.pricingTable.billingLabel' : 'Billing period'" (valueChange)="setBilling($event)" />
        <span class="tng-pricing__saving" role="status">
          @if (billing() === 'yearly' && savingNote()) {
            <span class="tng-pricing__pill">{{ savingNote() }}</span>
          }
        </span>
      </div>
    }
    <div class="tng-pricing__grid">
      @for (p of plans(); track p.id) {
        <article class="tng-pricing__card" [class.is-highlighted]="p.highlighted" [attr.aria-labelledby]="uid + '-n-' + p.id">
          @if (p.badge) {
            <span class="tng-pricing__badge">{{ p.badge }}</span>
          }
          <h3 class="tng-pricing__name" [id]="uid + '-n-' + p.id">{{ p.name }}</h3>
          @if (p.description) {
            <p class="tng-pricing__desc">{{ p.description }}</p>
          }
          <p class="tng-pricing__price">
            @if (amount(p) === 0) {
              <span class="tng-pricing__amount">{{ freeLabel() | tngText: 'tng.pricingTable.freeLabel' : 'Free' }}</span>
            } @else {
              <span class="tng-pricing__amount">{{ format(p) }}</span>
              <span class="tng-pricing__period">{{ billing() === 'yearly' ? (perYearLabel() | tngText: 'tng.pricingTable.perYearLabel' : '/ year') : (perMonthLabel() | tngText: 'tng.pricingTable.perMonthLabel' : '/ month') }}</span>
            }
          </p>
          <ul class="tng-pricing__features">
            @for (f of p.features ?? []; track $index) {
              <li class="tng-pricing__feature" [class.is-off]="!f.included">
                <tng-icon class="tng-pricing__mark" [name]="f.included ? 'check' : 'x'" />
                <span class="tng-pricing__sr">{{ f.included ? (includedLabel() | tngText: 'tng.pricingTable.includedLabel' : 'Included') : (notIncludedLabel() | tngText: 'tng.pricingTable.notIncludedLabel' : 'Not included') }}:</span>
                <span class="tng-pricing__ftext">{{ f.text }}</span>
                @if (f.hint) {
                  <span class="tng-pricing__hint" tabindex="0" role="note" [attr.aria-label]="f.hint" [attr.title]="f.hint">?</span>
                }
              </li>
            }
          </ul>
          <button type="button" class="tng-pricing__cta" [class.is-primary]="p.highlighted" [disabled]="p.disabled" [attr.aria-describedby]="uid + '-n-' + p.id" (click)="planSelected.emit({ plan: p, billing: billing() })">
            {{ p.ctaLabel }}
          </button>
        </article>
      }
    </div>
  `,
})
export class TngPricingTable {
  /** Plans to show as cards, in display order. */
  readonly plans = input<TngPlan[]>([]);
  /** Two-way billing period, monthly or yearly. */
  readonly billing = model<TngBillingPeriod>('monthly');
  /** Text shown next to the toggle while yearly billing is selected, for example "Save 20%". Empty shows nothing. */
  readonly savingNote = input('');
  /** Hides the billing toggle, for example when only one period is offered. */
  readonly hideToggle = input(false);
  /** Locale for number formatting, for example en-US; defaults to the browser locale. */
  readonly locale = input<string | undefined>(undefined);
  /** Accessible name of the billing toggle. */
  readonly billingLabel = input('Billing period');
  /** Label of the monthly option. */
  readonly monthlyLabel = input('Monthly');
  /** Label of the yearly option. */
  readonly yearlyLabel = input('Yearly');
  /** Text after the price while billed monthly. */
  readonly perMonthLabel = input('/ month');
  /** Text after the price while billed yearly. */
  readonly perYearLabel = input('/ year');
  /** Text shown instead of a price of zero. */
  readonly freeLabel = input('Free');
  /** Screen reader text before an included feature. */
  readonly includedLabel = input('Included');
  /** Screen reader text before a feature the plan lacks. */
  readonly notIncludedLabel = input('Not included');

  /** Emits the plan and the billing period when a call to action is pressed. */
  readonly planSelected = output<TngPlanSelection>();

  private readonly i18n = inject(TngI18n);
  protected readonly uid = `tng-pricing-${++nextId}`;
  protected readonly options = computed<TngSegmentOption<TngBillingPeriod>[]>(() => [
    { label: tngText(this.i18n, 'tng.pricingTable.monthlyLabel', this.monthlyLabel(), 'Monthly'), value: 'monthly' },
    { label: tngText(this.i18n, 'tng.pricingTable.yearlyLabel', this.yearlyLabel(), 'Yearly'), value: 'yearly' },
  ]);

  protected setBilling(v: TngBillingPeriod | undefined): void {
    if (v) this.billing.set(v);
  }

  protected amount(p: TngPlan): number {
    const n = this.billing() === 'yearly' ? p.price?.yearly : p.price?.monthly;
    return typeof n === 'number' ? n : Number(n ?? 0);
  }

  /** The price of a plan for the selected period, formatted with Intl.NumberFormat. */
  protected format(p: TngPlan): string {
    const n = this.amount(p);
    try {
      return new Intl.NumberFormat(this.locale(), {
        style: 'currency',
        currency: p.currency,
        minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
        maximumFractionDigits: 2,
      }).format(n);
    } catch {
      return `${p.currency} ${n}`;
    }
  }
}
