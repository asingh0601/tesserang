import { Component, signal } from '@angular/core';
import { TngBillingPeriod, TngPlan, TngPlanSelection, TngPricingTable } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './pricing-table-page.en.json';

registerEn('pricing-table', en);

@Component({
  imports: [TngPricingTable, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'pricing-table.title' | t }}</h1>
    <p class="lead">{{ 'pricing-table.lead' | t }}</p>

    <web-demo [title]="'pricing-table.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-pricing-table [plans]="plans" [(billing)]="billing" savingNote="Save 20% with yearly billing" locale="en-US" (planSelected)="picked.set($event)" />
      <p class="muted" [tHtml]="'pricing-table.demos.basic.status'" [tHtmlParams]="{ billing: billing(), selected: picked() ? picked()!.plan.name + ' (' + picked()!.billing + ')' : ('pricing-table.demos.basic.none' | t) }"></p>
    </web-demo>

    <web-demo [title]="'pricing-table.demos.euro.title' | t" [code]="euroCode" [ts]="euroTs">
      <tng-pricing-table [plans]="euroPlans" [hideToggle]="true" locale="de-DE" perMonthLabel="/ Monat" freeLabel="Kostenlos" />
    </web-demo>

    <h2>{{ 'pricing-table.notes.heading' | t }}</h2>
    <p [tHtml]="'pricing-table.notes.text'"></p>
    <h2>{{ 'pricing-table.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'pricing-table.a11y.cards'"></li>
      <li>{{ 'pricing-table.a11y.icons' | t }}</li>
      <li>{{ 'pricing-table.a11y.toggle' | t }}</li>
      <li [tHtml]="'pricing-table.a11y.hint'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); margin: 1rem 0 0; }
  `,
})
export class PricingTablePage {
  protected readonly billing = signal<TngBillingPeriod>('monthly');
  protected readonly picked = signal<TngPlanSelection | null>(null);

  protected readonly plans: TngPlan[] = [
    {
      id: 'starter',
      name: 'Starter',
      description: 'For side projects and trying things out.',
      price: { monthly: 0, yearly: 0 },
      currency: 'USD',
      ctaLabel: 'Start for free',
      features: [
        { text: '3 projects', included: true },
        { text: '1 GB storage', included: true },
        { text: 'Community support', included: true },
        { text: 'Audit log', included: false },
        { text: 'Single sign-on', included: false },
      ],
    },
    {
      id: 'pro',
      name: 'Pro',
      description: 'For teams shipping every week.',
      price: { monthly: 19, yearly: 182 },
      currency: 'USD',
      badge: 'Most popular',
      highlighted: true,
      ctaLabel: 'Choose Pro',
      features: [
        { text: 'Unlimited projects', included: true },
        { text: '100 GB storage', included: true },
        { text: 'Priority support', included: true, hint: 'Answered within one business day' },
        { text: 'Audit log', included: true },
        { text: 'Single sign-on', included: false },
      ],
    },
    {
      id: 'business',
      name: 'Business',
      description: 'For companies with security needs.',
      price: { monthly: 49.5, yearly: 475 },
      currency: 'USD',
      ctaLabel: 'Current plan',
      disabled: true,
      features: [
        { text: 'Everything in Pro', included: true },
        { text: '1 TB storage', included: true },
        { text: 'Dedicated support', included: true },
        { text: 'Audit log', included: true },
        { text: 'Single sign-on', included: true, hint: 'SAML and OIDC' },
      ],
    },
  ];

  protected readonly euroPlans: TngPlan[] = [
    { id: 'a', name: 'Basis', price: { monthly: 0, yearly: 0 }, currency: 'EUR', ctaLabel: 'Auswählen', features: [{ text: '3 Projekte', included: true }, { text: 'E-Mail-Support', included: false }] },
    { id: 'b', name: 'Team', price: { monthly: 1299.9, yearly: 12000 }, currency: 'EUR', highlighted: true, badge: 'Empfohlen', ctaLabel: 'Auswählen', features: [{ text: 'Unbegrenzte Projekte', included: true }, { text: 'E-Mail-Support', included: true }] },
  ];

  protected readonly basicCode = `<tng-pricing-table
  [plans]="plans"
  [(billing)]="billing"
  savingNote="Save 20% with yearly billing"
  locale="en-US"
  (planSelected)="choose($event)" />`;
  protected readonly basicTs = `import { TngBillingPeriod, TngPlan, TngPlanSelection, TngPricingTable } from 'tesserang';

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
}`;
  protected readonly euroCode = `<tng-pricing-table [plans]="plans" [hideToggle]="true" locale="de-DE" perMonthLabel="/ Monat" freeLabel="Kostenlos" />`;
  protected readonly euroTs = `plans: TngPlan[] = [
  { id: 'a', name: 'Basis', price: { monthly: 0, yearly: 0 }, currency: 'EUR', ctaLabel: 'Auswählen', features: [] },
  { id: 'b', name: 'Team', price: { monthly: 1299.9, yearly: 12000 }, currency: 'EUR', highlighted: true, ctaLabel: 'Auswählen', features: [] },
];`;
}
