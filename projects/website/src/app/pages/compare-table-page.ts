import { Component } from '@angular/core';
import { TngCompareGroup, TngComparePlan, TngCompareTable } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './compare-table-page.en.json';

registerEn('compare-table', en);

@Component({
  imports: [TngCompareTable, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'compare-table.title' | t }}</h1>
    <p class="lead">{{ 'compare-table.lead' | t }}</p>

    <h2>{{ 'compare-table.basic.heading' | t }}</h2>
    <web-demo [title]="'compare-table.basic.demo' | t" [code]="basicCode">
      <tng-compare-table class="full" [label]="'compare-table.basic.label' | t" highlight="pro" [plans]="plans" [groups]="groups" />
    </web-demo>

    <h2>{{ 'compare-table.stack.heading' | t }}</h2>
    <p [tHtml]="'compare-table.stack.intro'"></p>
    <web-demo [title]="'compare-table.stack.demo' | t" [code]="stackCode">
      <tng-compare-table class="full" [label]="'compare-table.basic.label' | t" [stackBelow]="640" currency="EUR" locale="de-DE" [plans]="plans" [groups]="groups" />
    </web-demo>

    <h2>{{ 'compare-table.cells.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'compare-table.cells.bool'"></li>
      <li [tHtml]="'compare-table.cells.text'"></li>
      <li [tHtml]="'compare-table.cells.price'"></li>
      <li [tHtml]="'compare-table.cells.free'"></li>
      <li [tHtml]="'compare-table.cells.array'"></li>
    </ul>

    <h2>{{ 'compare-table.api.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'compare-table.api.plans'"></li>
      <li [tHtml]="'compare-table.api.highlight'"></li>
      <li [tHtml]="'compare-table.api.currency'"></li>
      <li [tHtml]="'compare-table.api.labels'"></li>
    </ul>

    <h2>{{ 'compare-table.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'compare-table.a11y.table'"></li>
      <li>{{ 'compare-table.a11y.cells' | t }}</li>
      <li>{{ 'compare-table.a11y.scroll' | t }}</li>
      <li>{{ 'compare-table.a11y.dark' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .full { display: block; width: 100%; min-width: 0; }
  `,
})
export class CompareTablePage {
  protected readonly plans: TngComparePlan[] = [
    { id: 'free', name: 'Free', description: '$0' },
    { id: 'pro', name: 'Pro', description: '$29 / month', badge: 'Popular' },
    { id: 'team', name: 'Team', description: '$79 / month' },
  ];
  protected readonly groups: TngCompareGroup[] = [
    {
      label: 'Cases',
      icon: 'check',
      rows: [
        { label: 'Active cases', hint: 'At the same time', cells: { free: '3', pro: '50', team: 'Unlimited' } },
        { label: 'Document generation', cells: { free: false, pro: true, team: true } },
        { label: 'E-filing', cells: { free: false, pro: { text: 'Per filing', included: true }, team: true } },
      ],
    },
    {
      label: 'Pricing',
      rows: [
        { label: 'Per extra seat', cells: { free: { free: true }, pro: { price: 9, unit: '/ month' }, team: { price: 7.5, unit: '/ month' } } },
        { label: 'Support', cells: ['Community', 'E-mail', null] },
      ],
    },
  ];

  protected readonly basicCode = `<tng-compare-table
  label="Plans compared"
  highlight="pro"
  [plans]="plans"
  [groups]="groups" />`;
  protected readonly stackCode = `<!-- below 640px each row becomes a card; prices use the currency and locale -->
<tng-compare-table [stackBelow]="640" currency="EUR" locale="de-DE" [plans]="plans" [groups]="groups" />`;
}
