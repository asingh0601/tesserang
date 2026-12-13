import { Component, computed, signal } from '@angular/core';
import { TngCopyButton } from 'tesserang';
import { TngWhatsappBuilder, TngWhatsappTemplate, TngWhatsappVariableStyle, tngWhatsappToCloudApiPayload } from 'tesserang/messaging';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './whatsapp-builder-page.en.json';

registerEn('whatsapp-builder', en);

@Component({
  imports: [TngWhatsappBuilder, TngCopyButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'whatsapp-builder.title' | t }}</h1>
    <p class="lead">{{ 'whatsapp-builder.lead' | t }}</p>

    <div class="note" role="note" [tHtml]="'whatsapp-builder.note'"></div>

    <web-demo [title]="'whatsapp-builder.demos.marketing.title' | t" [code]="marketingCode" [ts]="marketingTs">
      <tng-whatsapp-builder [(template)]="marketing" businessName="Tea Studio" (validityChange)="marketingValid.set($event)" />
      <p class="muted">{{ 'whatsapp-builder.demos.marketing.valid' | t }} <code>{{ marketingValid() }}</code></p>
    </web-demo>

    <web-demo [title]="'whatsapp-builder.demos.auth' | t" [code]="authCode" [ts]="authTs">
      <tng-whatsapp-builder [(template)]="auth" businessName="Northwind Bank" />
    </web-demo>

    <web-demo [title]="'whatsapp-builder.demos.utility' | t" [code]="utilityCode" [ts]="utilityTs">
      <tng-whatsapp-builder [(template)]="utility" [(variableStyle)]="utilityStyle" businessName="Parcel Hub" chatTheme="dark" />
    </web-demo>

    <web-demo [title]="'whatsapp-builder.demos.readonly' | t" [code]="readonlyCode" [ts]="readonlyTs">
      <tng-whatsapp-builder [template]="marketing()" [readonly]="true" businessName="Tea Studio" />
    </web-demo>

    <web-demo [title]="'whatsapp-builder.demos.export.title' | t" [code]="exportCode" [ts]="exportTs">
      <div class="export">
        <div class="export__bar">
          <span class="muted">{{ 'whatsapp-builder.demos.export.caption' | t }}</span>
          <tng-copy-button variant="text" [label]="'whatsapp-builder.demos.export.copy' | t" [value]="exportJson()" />
        </div>
        <pre class="export__json" tabindex="0" [attr.aria-label]="'whatsapp-builder.demos.export.jsonLabel' | t">{{ exportJson() }}</pre>
      </div>
    </web-demo>

    <h2>{{ 'whatsapp-builder.variables.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'whatsapp-builder.variables.add'"></li>
      <li>{{ 'whatsapp-builder.variables.rules' | t }}</li>
      <li>{{ 'whatsapp-builder.variables.preview' | t }}</li>
      <li [tHtml]="'whatsapp-builder.variables.url'"></li>
    </ul>

    <h2>{{ 'whatsapp-builder.formatting.heading' | t }}</h2>
    <p [tHtml]="'whatsapp-builder.formatting.text'"></p>

    <h2>{{ 'whatsapp-builder.limits.heading' | t }}</h2>
    <p [tHtml]="'whatsapp-builder.limits.intro'"></p>
    <table>
      <thead><tr><th>{{ 'whatsapp-builder.limits.key' | t }}</th><th>{{ 'whatsapp-builder.limits.default' | t }}</th><th>{{ 'whatsapp-builder.limits.rule' | t }}</th></tr></thead>
      <tbody>
        @for (r of rules; track r[0]) {
          <tr><td><code>{{ r[0] }}</code></td><td>{{ r[1] }}</td><td>{{ r[2] | t }}</td></tr>
        }
      </tbody>
    </table>
    <p [tHtml]="'whatsapp-builder.limits.name'"></p>

    <h2>{{ 'whatsapp-builder.checks.heading' | t }}</h2>
    <p [tHtml]="'whatsapp-builder.checks.text'"></p>

    <h2>{{ 'whatsapp-builder.helpers.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'whatsapp-builder.helpers.payload'"></li>
      <li [tHtml]="'whatsapp-builder.helpers.import'"></li>
      <li [tHtml]="'whatsapp-builder.helpers.pure'"></li>
    </ul>

    <h2>{{ 'whatsapp-builder.accessibility.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'whatsapp-builder.accessibility.fields'"></li>
      <li [tHtml]="'whatsapp-builder.accessibility.toolbar'"></li>
      <li [tHtml]="'whatsapp-builder.accessibility.preview'"></li>
      <li [tHtml]="'whatsapp-builder.accessibility.narrow'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); margin: 0.75rem 0 0; }
    .note { margin: 0 0 1.25rem; padding: 0.85rem 1rem; border: 1px solid var(--tng-warning); border-inline-start-width: 5px; border-radius: var(--tng-radius); background: color-mix(in srgb, var(--tng-warning) 10%, var(--tng-surface)); }
    .export { width: 100%; }
    .export__bar { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; justify-content: space-between; margin-bottom: 0.5rem; }
    .export__bar .muted { margin: 0; }
    .export__json { margin: 0; padding: 0.85rem 1rem; max-height: 22rem; overflow: auto; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface-raised); color: var(--tng-text); font-size: 0.8125rem; line-height: 1.5; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .export__json:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; vertical-align: top; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; white-space: nowrap; }
    td:first-child { white-space: nowrap; }
  `,
})
export class WhatsappBuilderPage {
  protected readonly marketing = signal<TngWhatsappTemplate>({
    name: 'spring_tea_sale',
    language: 'en_US',
    category: 'marketing',
    header: { type: 'image', mediaUrl: '', example: 'https://example.com/media/spring-tea.jpg' },
    body: {
      text: 'Hi {{1}}, our *spring tea sale* is on until Sunday.\nTake {{2}} off any tin with code ~SPRING~ _below_.',
      examples: ['Asha', '20%'],
    },
    footer: { text: 'Reply STOP to opt out' },
    buttons: [
      { type: 'url', text: 'Shop the sale', url: 'https://example.com/sale' },
      { type: 'quick_reply', text: 'Not now' },
    ],
  });
  protected readonly marketingValid = signal(false);

  protected readonly auth = signal<TngWhatsappTemplate>({
    name: 'login_code',
    language: 'en_US',
    category: 'authentication',
    header: { type: 'none' },
    body: { text: 'Your verification code is {{1}}. It expires in 10 minutes. Do not share it with anyone.', examples: ['482913'] },
    footer: { text: 'Northwind Bank' },
    buttons: [{ type: 'copy_code', example: '482913' }],
  });

  protected readonly utility = signal<TngWhatsappTemplate>({
    name: 'parcel_shipped',
    language: 'en_GB',
    category: 'utility',
    header: { type: 'text', text: 'Parcel {{order_no}} is on its way', example: 'PH-1042' },
    body: {
      text: 'Hello {{first_name}}, your parcel left our depot today and should reach you by {{delivery_day}}.',
      examples: ['Asha', 'Thursday'],
    },
    buttons: [
      { type: 'url', text: 'Track parcel', url: 'https://example.com/track/{{1}}', example: 'https://example.com/track/PH-1042' },
      { type: 'phone', text: 'Call support', phone: '+441632960000' },
    ],
  });
  protected readonly utilityStyle = signal<TngWhatsappVariableStyle>('name');

  protected readonly exportJson = computed(() => JSON.stringify(tngWhatsappToCloudApiPayload(this.marketing(), 'number'), null, 2));

  protected readonly rules: [string, string, string][] = [
    ['nameMaxLength', '512', 'whatsapp-builder.limits.rules.nameMaxLength'],
    ['headerTextMaxLength', '60', 'whatsapp-builder.limits.rules.headerTextMaxLength'],
    ['bodyMaxLength', '1024', 'whatsapp-builder.limits.rules.bodyMaxLength'],
    ['footerMaxLength', '60', 'whatsapp-builder.limits.rules.footerMaxLength'],
    ['buttonTextMaxLength', '25', 'whatsapp-builder.limits.rules.buttonTextMaxLength'],
    ['maxButtons', '10', 'whatsapp-builder.limits.rules.maxButtons'],
    ['maxQuickReplies', '10', 'whatsapp-builder.limits.rules.maxQuickReplies'],
    ['maxUrlButtons', '2', 'whatsapp-builder.limits.rules.maxUrlButtons'],
    ['maxPhoneButtons', '1', 'whatsapp-builder.limits.rules.maxPhoneButtons'],
    ['maxCopyCodeButtons', '1', 'whatsapp-builder.limits.rules.maxCopyCodeButtons'],
    ['maxHeaderVariables', '1', 'whatsapp-builder.limits.rules.maxHeaderVariables'],
    ['urlMaxLength', '2000', 'whatsapp-builder.limits.rules.urlMaxLength'],
    ['phoneMaxLength', '20', 'whatsapp-builder.limits.rules.phoneMaxLength'],
    ['copyCodeMaxLength', '15', 'whatsapp-builder.limits.rules.copyCodeMaxLength'],
    ['groupQuickReplies', 'true', 'whatsapp-builder.limits.rules.groupQuickReplies'],
    ['requireMediaExample', 'true', 'whatsapp-builder.limits.rules.requireMediaExample'],
    ['requireHttpsUrl', 'false', 'whatsapp-builder.limits.rules.requireHttpsUrl'],
    ['allowFooterVariables', 'false', 'whatsapp-builder.limits.rules.allowFooterVariables'],
  ];

  protected readonly marketingCode = `<tng-whatsapp-builder [(template)]="template" businessName="Tea Studio" (validityChange)="valid.set($event)" />`;
  protected readonly marketingTs = `import { TngWhatsappBuilder, TngWhatsappTemplate } from 'tesserang/messaging';

@Component({ imports: [TngWhatsappBuilder], templateUrl: './template-editor.html' })
export class TemplateEditor {
  valid = signal(false);
  template = signal<TngWhatsappTemplate>({
    name: 'spring_tea_sale',
    language: 'en_US',
    category: 'marketing',
    header: { type: 'image', example: 'https://example.com/media/spring-tea.jpg' },
    body: { text: 'Hi {{1}}, our *spring tea sale* is on until Sunday.', examples: ['Asha'] },
    footer: { text: 'Reply STOP to opt out' },
    buttons: [
      { type: 'url', text: 'Shop the sale', url: 'https://example.com/sale' },
      { type: 'quick_reply', text: 'Not now' },
    ],
  });
}`;
  protected readonly authCode = `<tng-whatsapp-builder [(template)]="template" businessName="Northwind Bank" />`;
  protected readonly authTs = `template = signal<TngWhatsappTemplate>({
  name: 'login_code',
  language: 'en_US',
  category: 'authentication',
  body: { text: 'Your verification code is {{1}}. It expires in 10 minutes.', examples: ['482913'] },
  buttons: [{ type: 'copy_code', example: '482913' }],
});`;
  protected readonly utilityCode = `<tng-whatsapp-builder [(template)]="template" [(variableStyle)]="style" chatTheme="dark" />`;
  protected readonly utilityTs = `style = signal<TngWhatsappVariableStyle>('name');
template = signal<TngWhatsappTemplate>({
  name: 'parcel_shipped',
  language: 'en_GB',
  category: 'utility',
  header: { type: 'text', text: 'Parcel {{order_no}} is on its way', example: 'PH-1042' },
  body: { text: 'Hello {{first_name}}, your parcel should reach you by {{delivery_day}}.', examples: ['Asha', 'Thursday'] },
  buttons: [{ type: 'url', text: 'Track parcel', url: 'https://example.com/track/{{1}}', example: 'https://example.com/track/PH-1042' }],
});`;
  protected readonly readonlyCode = `<tng-whatsapp-builder [template]="template()" [readonly]="true" />`;
  protected readonly readonlyTs = `// Shows only the phone preview, for example in a template list or an approval screen.
template = input.required<TngWhatsappTemplate>();`;
  protected readonly exportCode = `<pre>{{ json() }}</pre>
<tng-copy-button variant="text" label="Copy JSON" [value]="json()" />`;
  protected readonly exportTs = `import { tngWhatsappToCloudApiPayload } from 'tesserang/messaging';

json = computed(() => JSON.stringify(tngWhatsappToCloudApiPayload(this.template(), 'number'), null, 2));
// Your application sends this body to the official platform. The component never does.`;
}
