import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngSmsAnalysis, TngSmsBuilder, TngSmsMergeField, TngSmsOptions, tngSmsAnalyze } from 'tesserang/messaging';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngSmsBuilder, FormsModule, DemoBlock],
  template: `
    <h1>SMS composer</h1>
    <p class="lead">
      Write a text message and see what it will cost in segments before anything is sent. The composer detects GSM-7 and Unicode, counts
      segments, highlights merge fields, warns about common compliance and spam problems and shows a phone-style preview. It is UI
      only: it never sends a message and makes no network calls. The form value is the template text.
    </p>

    <web-demo title="Basic, with a live counter" [code]="basicCode" [ts]="basicTs">
      <tng-sms-builder label="Message" placeholder="Type your message" [(ngModel)]="basic" (analysisChange)="basicInfo.set($event)" />
      <p class="muted">
        <code>{{ basicInfo()?.encoding }}</code> · {{ basicInfo()?.units }} units · {{ basicInfo()?.segments }} segment(s) ·
        {{ basicInfo()?.remaining }} left
      </p>
    </web-demo>

    <web-demo title="Merge fields with minimum and maximum segments" [code]="mergeCode" [ts]="mergeTs">
      <tng-sms-builder label="Reminder" [mergeFields]="fields" [(ngModel)]="merge" />
      <p class="muted">
        Merged values change the length, so the composer counts the sample, an empty value and the longest allowed value. A token that
        is not in <code>mergeFields</code> is outlined in red and listed.
      </p>
    </web-demo>

    <web-demo title="Opt-out text, sender prefix, links and spam hints" [code]="complianceCode" [ts]="complianceTs">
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
      <p class="muted">Options now: <code>{{ optionsJson() }}</code></p>
    </web-demo>

    <web-demo title="Unicode and the fix-it buttons" [code]="unicodeCode" [ts]="unicodeTs">
      <tng-sms-builder label="Message" [(ngModel)]="unicode" />
      <p class="muted">
        This starts with curly quotes, an en dash and an emoji. Use the buttons under the warning to swap smart punctuation for plain
        equivalents or to drop every character GSM-7 cannot carry.
      </p>
    </web-demo>

    <web-demo title="Cost estimate" [code]="costCode" [ts]="costTs">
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

    <h2>Pure analysis function</h2>
    <p>
      <code>tngSmsAnalyze(text, options)</code> is exported on its own, with <code>tngSmsSplit</code> and the fix-it helpers, so the same
      maths can run in a form validator or on the server.
    </p>
    <web-demo title="tngSmsAnalyze" [code]="pureCode" [ts]="pureCode">
      <pre class="muted" style="overflow-x: auto; max-width: 100%">{{ pureResult }}</pre>
    </web-demo>

    <h2>Accuracy note</h2>
    <p>
      Segment counting follows the GSM 03.38 rules as implemented here: the basic table and the extension table (the characters
      <code>^ &#123; &#125; \\ [ ~ ] | €</code> and form feed cost two septets), 160 or 70 units for a single segment and 153 or 67 when
      a message is joined, and a character is never split across two segments. Carriers and aggregators may differ, for example in how
      they transliterate accented letters or treat your sender id, so treat the numbers and the cost as an estimate and confirm with your
      provider.
    </p>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The text area is a real <code>textarea</code> with a visible label; the highlight is a hidden mirror behind it.</li>
      <li>
        The insert menu is a button with <code>aria-haspopup="menu"</code>: Enter, Space or the Down arrow opens it, the arrows, Home
        and End move, Enter inserts at the caret, Escape closes and returns focus to the button.
      </li>
      <li>A polite live region announces changes of segment count and encoding, throttled so typing is not read out letter by letter.</li>
      <li>Over-limit and warning messages are tied to the text area with <code>aria-describedby</code>; the invalid state sets <code>aria-invalid</code>.</li>
      <li>Pasted text is normalised (line endings, control and zero-width characters) and the control says how many characters it removed.</li>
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
