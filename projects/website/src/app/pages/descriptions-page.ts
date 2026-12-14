import { Component } from '@angular/core';
import { TngDescription, TngDescriptionItem, TngDescriptions, TngTag } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './descriptions-page.en.json';

registerEn('descriptions', en);

@Component({
  imports: [TngDescriptions, TngDescription, TngTag, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'descriptions.title' | t }}</h1>
    <p class="lead">{{ 'descriptions.lead' | t }}</p>

    <h2>{{ 'descriptions.data.heading' | t }}</h2>
    <web-demo [title]="'descriptions.data.demo' | t" [code]="dataCode">
      <tng-descriptions class="full" [title]="'descriptions.data.caseTitle' | t" [columns]="2" bordered [items]="items" />
    </web-demo>

    <h2>{{ 'descriptions.markup.heading' | t }}</h2>
    <p [tHtml]="'descriptions.markup.intro'"></p>
    <web-demo [title]="'descriptions.markup.demo' | t" [code]="markupCode">
      <tng-descriptions class="full" [title]="'descriptions.data.caseTitle' | t" [columns]="2" [items]="items.slice(0, 2)">
        <tng-description label="Status"><tng-tag severity="success" dot>Paid</tng-tag></tng-description>
        <tng-description label="Reference" copyable copy="DV-1042">DV-1042</tng-description>
      </tng-descriptions>
    </web-demo>

    <h2>{{ 'descriptions.layouts.heading' | t }}</h2>
    <web-demo [title]="'descriptions.layouts.vertical' | t" [code]="verticalCode">
      <tng-descriptions class="full" ariaLabel="Vertical" layout="vertical" [columns]="3" size="sm" [items]="items" />
    </web-demo>
    <web-demo [title]="'descriptions.layouts.stacked' | t" [code]="stackedCode">
      <tng-descriptions class="full" ariaLabel="Stacked" layout="stacked" [items]="items.slice(0, 3)" />
    </web-demo>

    <h2>{{ 'descriptions.api.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'descriptions.api.items'"></li>
      <li [tHtml]="'descriptions.api.columns'"></li>
      <li [tHtml]="'descriptions.api.copy'"></li>
      <li [tHtml]="'descriptions.api.empty'"></li>
    </ul>

    <h2>{{ 'descriptions.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'descriptions.a11y.dl'"></li>
      <li [tHtml]="'descriptions.a11y.name'"></li>
      <li>{{ 'descriptions.a11y.copy' | t }}</li>
      <li>{{ 'descriptions.a11y.dark' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .full { display: block; width: 100%; min-width: 0; }
  `,
})
export class DescriptionsPage {
  protected readonly items: TngDescriptionItem[] = [
    { label: 'Reference', value: 'DV-1042', copyable: true },
    { label: 'Court', value: 'Kings County' },
    { label: 'Filed', value: '12 Nov 2026' },
    { label: 'Judge', value: null },
    { label: 'Notes', value: 'Uncontested, both parties signed the settlement.', span: 2 },
  ];

  protected readonly dataCode = `<tng-descriptions title="Case" [columns]="2" bordered [items]="[
  { label: 'Reference', value: 'DV-1042', copyable: true },
  { label: 'Court', value: 'Kings County' },
  { label: 'Judge', value: null },
  { label: 'Notes', value: 'Uncontested.', span: 2 }
]" />`;
  protected readonly markupCode = `<tng-descriptions title="Case" [columns]="2" [items]="items">
  <tng-description label="Status"><tng-tag severity="success" dot>Paid</tng-tag></tng-description>
  <tng-description label="Reference" copyable copy="DV-1042">DV-1042</tng-description>
</tng-descriptions>`;
  protected readonly verticalCode = `<tng-descriptions ariaLabel="Case" layout="vertical" [columns]="3" size="sm" [items]="items" />`;
  protected readonly stackedCode = `<tng-descriptions ariaLabel="Case" layout="stacked" [items]="items" />`;
}
