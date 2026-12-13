import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngBillingPeriod, TngPlan, TngPlanSelection, TngPricingTable } from './pricing-table';

const PLANS: TngPlan[] = [
  { id: 'free', name: 'Starter', price: { monthly: 0, yearly: 0 }, currency: 'USD', features: [{ text: '1 project', included: true }, { text: 'SSO', included: false }], ctaLabel: 'Start free' },
  {
    id: 'pro',
    name: 'Pro',
    price: { monthly: 19, yearly: 190 },
    currency: 'USD',
    highlighted: true,
    badge: 'Most popular',
    features: [{ text: 'Unlimited projects', included: true, hint: 'No cap' }],
    ctaLabel: 'Choose Pro',
  },
  { id: 'ent', name: 'Enterprise', price: { monthly: 49.5, yearly: 500 }, currency: 'USD', features: [], ctaLabel: 'Contact us', disabled: true },
];

@Component({
  imports: [TngPricingTable],
  template: `<tng-pricing-table [plans]="plans" [(billing)]="billing" savingNote="Save 17%" locale="en-US" (planSelected)="picked.push($event)" />`,
})
class Host {
  plans = PLANS;
  billing = signal<TngBillingPeriod>('monthly');
  picked: TngPlanSelection[] = [];
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  return f;
}
const all = (f: { nativeElement: HTMLElement }, sel: string) => Array.from(f.nativeElement.querySelectorAll<HTMLElement>(sel));
const flush = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
};

describe('pricing table', () => {
  it('renders the plans in the given order and formats prices with Intl', async () => {
    const f = await setup();
    expect(all(f, '.tng-pricing__name').map((e) => e.textContent?.trim())).toEqual(['Starter', 'Pro', 'Enterprise']);
    expect(all(f, '.tng-pricing__amount').map((e) => e.textContent?.trim())).toEqual(['Free', '$19', '$49.50']);
    expect(all(f, '.tng-pricing__card')[1].classList.contains('is-highlighted')).toBe(true);
    expect(all(f, '.tng-pricing__badge')[0].textContent).toContain('Most popular');
  });

  it('switches to yearly prices and shows the saving note', async () => {
    const f = await setup();
    expect(f.nativeElement.textContent).not.toContain('Save 17%');
    all(f, '.tng-segmented button')[1].click();
    await flush(f);
    expect(f.componentInstance.billing()).toBe('yearly');
    expect(all(f, '.tng-pricing__amount').map((e) => e.textContent?.trim())).toEqual(['Free', '$190', '$500']);
    expect(all(f, '.tng-pricing__period')[0].textContent).toContain('/ year');
    expect(f.nativeElement.textContent).toContain('Save 17%');
  });

  it('marks included and missing features and keeps the text for assistive technology', async () => {
    const f = await setup();
    const items = all(f, '.tng-pricing__card')[0].querySelectorAll('.tng-pricing__feature');
    expect(items[0].classList.contains('is-off')).toBe(false);
    expect(items[1].classList.contains('is-off')).toBe(true);
    expect(items[1].querySelector('.tng-pricing__sr')?.textContent).toContain('Not included');
    const hint = all(f, '.tng-pricing__hint')[0];
    expect(hint.getAttribute('title')).toBe('No cap');
  });

  it('emits the plan and billing period and respects disabled', async () => {
    const f = await setup();
    all(f, '.tng-pricing__cta')[1].click();
    expect(f.componentInstance.picked.length).toBe(1);
    expect(f.componentInstance.picked[0].plan.id).toBe('pro');
    expect(f.componentInstance.picked[0].billing).toBe('monthly');
    expect((all(f, '.tng-pricing__cta')[2] as HTMLButtonElement).disabled).toBe(true);
  });
});
