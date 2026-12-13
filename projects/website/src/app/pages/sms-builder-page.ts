import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngSmsAnalysis, TngSmsBuilder, TngSmsMergeField, TngSmsOptions, tngSmsAnalyze } from 'tesserang/messaging';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './sms-builder-page.en.json';

registerEn('sms-builder', en);

@Component({
  imports: [TngSmsBuilder, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'sms-builder.title' | t }}</h1>
    <p class="lead">{{ 'sms-builder.lead' | t }}</p>

    <web-demo [title]="'sms-builder.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-sms-builder label="Message" placeholder="Type your message" [(ngModel)]="basic" (analysisChange)="basicInfo.set($event)" />
      <p class="muted">
        <code>{{ basicInfo()?.encoding }}</code> · {{ 'sms-builder.demos.basic.counts' | t: { units: basicInfo()?.units ?? '', segments: basicInfo()?.segments ?? '', remaining: basicInfo()?.remaining ?? '' } }}
      </p>
    </web-demo>

    <web-demo [title]="'sms-builder.demos.merge.title' | t" [code]="mergeCode" [ts]="mergeTs">
      <tng-sms-builder label="Reminder" [mergeFields]="fields" [(ngModel)]="merge" />
      <p class="muted" [tHtml]="'sms-builder.demos.merge.note'"></p>
    </web-demo>

    <web-demo [title]="'sms-builder.demos.compliance.title' | t"[code]="complianceCode" [ts]="complianceTs">
      <tng-sms-builder
        label="Promotion"
        optOutText="Reply STOP to opt out"
        senderPrefix="Northwind: "
        [shortLinkLength]="23"
        [capsRatio]="0.6"
        [punctuationRunLimit]="3"
        [spamWords]="spam"
        [(options)]="options"
        [(ngModel)]="promo"
      />
      <p class="muted">{{ 'sms-builder.demos.compliance.options' | t }} <code>{{ optionsJson() }}</code></p>
    </web-demo>

    <web-demo [title]="'sms-builder.demos.unicode.title' | t" [code]="unicodeCode" [ts]="unicodeTs">
      <tng-sms-builder label="Message" [(ngModel)]="unicode" />
      <p class="muted">{{ 'sms-builder.demos.unicode.note' | t }}</p>
    </web-demo>

    <web-demo [title]="'sms-builder.demos.cost.title' | t"[code]="costCode" [ts]="costTs">
      <tng-sms-builder
        label="Broadcast"
        [mergeFields]="fields"
        [pricePerSegment]="0.0079"
        currency="USD"
        [recipients]="2500"
        [maxSegments]="3"
        [(ngModel)]="broadcast"
      />
    </web-demo>

    <h2>{{ 'sms-builder.demos.pure.heading' | t }}</h2>
    <p [tHtml]="'sms-builder.demos.pure.text'"></p>
    <web-demo [title]="'sms-builder.demos.pure.title' | t" [code]="pureCode" [ts]="pureCode">
      <pre class="muted" style="overflow-x: auto; max-width: 100%">{{ pureResult }}</pre>
    </web-demo>

    <h2>{{ 'sms-builder.accuracy.heading' | t }}</h2>
    <p [tHtml]="'sms-builder.accuracy.text'"></p>

    <h2>{{ 'sms-builder.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'sms-builder.a11y.textarea'"></li>
      <li [tHtml]="'sms-builder.a11y.menu'"></li>
      <li>{{ 'sms-builder.a11y.live' | t }}</li>
      <li [tHtml]="'sms-builder.a11y.describedby'"></li>
      <li>{{ 'sms-builder.a11y.paste' | t }}</li>
    </ul>
  `,
})
export class SmsBuilderPage {
  protected readonly basic = signal('Your table is booked for Friday at 7 pm. See you soon!');
  protected readonly basicInfo = signal<TngSmsAnalysis | null>(null);
  protected readonly merge = signal('Hi {{first_name}}, your appointment is on {{date}}. Your code is {{code}}.');
  protected readonly promo = signal('FLASH SALE!!! Free shipping on everything today only. Shop now at https://shop.example.com/summer-sale-2027?ref=sms');
  protected readonly options = signal<Partial<TngSmsOptions>>({});
  protected readonly unicode = signal('“See you at 7” – it’s going to be great \u{1F389}');
  protected readonly broadcast = signal('Hi {{first_name}}, our spring clearance starts tomorrow.');

  protected readonly spam = ['free', 'winner', 'urgent'];
  protected readonly fields: TngSmsMergeField[] = [
    { label: 'First name', token: '{{first_name}}', sample: 'Priya', maxLength: 24 },
    { label: 'Appointment date', token: '{{date}}', sample: 'Fri 14 Jan', maxLength: 16 },
    { label: 'Code', token: '{{code}}', sample: '482913', maxLength: 6 },
  ];

  protected optionsJson(): string {
    return JSON.stringify(this.options());
  }

  protected readonly pureResult = [tngSmsAnalyze('Hello'), tngSmsAnalyze('Price: €5 {now}'), tngSmsAnalyze('Hi \u{1F600}'), tngSmsAnalyze('a'.repeat(161))]
    .map((a) => `${a.encoding} units=${a.units} segments=${a.segments} perSegment=${a.perSegment} remaining=${a.remaining} length=${a.length}`)
    .join('\n');

  protected readonly basicCode = `<tng-sms-builder
  label="Message"
  placeholder="Type your message"
  [(ngModel)]="text"
  (analysisChange)="info.set($event)" />`;
  protected readonly basicTs = `text = signal('Your table is booked for Friday at 7 pm.');
info = signal<TngSmsAnalysis | null>(null);`;

  protected readonly mergeCode = `<tng-sms-builder label="Reminder" [mergeFields]="fields" [(ngModel)]="text" />`;
  protected readonly mergeTs = `fields: TngSmsMergeField[] = [
  { label: 'First name', token: '{{first_name}}', sample: 'Priya', maxLength: 24 },
  { label: 'Code', token: '{{code}}', sample: '482913', maxLength: 6 },
];`;

  protected readonly complianceCode = `<tng-sms-builder
  label="Promotion"
  optOutText="Reply STOP to opt out"
  senderPrefix="Northwind: "
  [shortLinkLength]="23"
  [capsRatio]="0.6"
  [punctuationRunLimit]="3"
  [spamWords]="spam"
  [(options)]="options"
  [(ngModel)]="text" />`;
  protected readonly complianceTs = `spam = ['free', 'winner', 'urgent'];
options = signal<Partial<TngSmsOptions>>({});`;

  protected readonly unicodeCode = `<tng-sms-builder label="Message" [(ngModel)]="text" />`;
  protected readonly unicodeTs = `text = signal('"See you at 7" - it is going to be great (with curly quotes and an emoji)');`;

  protected readonly costCode = `<tng-sms-builder
  label="Broadcast"
  [mergeFields]="fields"
  [pricePerSegment]="0.0079"
  currency="USD"
  [recipients]="2500"
  [maxSegments]="3"
  [(ngModel)]="text" />`;
  protected readonly costTs = `// Estimate = segments x recipients x price, shown as a range when merged values change the segment count.
recipients = 2500;`;

  protected readonly pureCode = `import { tngSmsAnalyze } from 'tesserang/messaging';

tngSmsAnalyze('Hello');
// { encoding: 'GSM-7', units: 5, segments: 1, perSegment: 160, remaining: 155, nonGsmChars: [], length: 5 }

tngSmsAnalyze('Hi (emoji)');
// encoding 'UCS-2': an emoji is 2 units (a surrogate pair) but 1 character

// Count each {{token}} as 12 characters:
tngSmsAnalyze('Hi {{first_name}}', { mergeSampleLength: 12 });`;
}
