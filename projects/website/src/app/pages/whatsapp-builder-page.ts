import { Component, computed, signal } from '@angular/core';
import { TngCopyButton } from 'tesserang';
import { TngWhatsappBuilder, TngWhatsappTemplate, TngWhatsappVariableStyle, tngWhatsappToCloudApiPayload } from 'tesserang/messaging';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngWhatsappBuilder, TngCopyButton, DemoBlock],
  template: `
    <h1>WhatsApp template builder</h1>
    <p class="lead">Design a WhatsApp message template with variables, formatting and buttons, and see it in a phone-style preview as you type.</p>

    <div class="note" role="note">
      <strong>This component only designs the template.</strong>
      It never sends a message, never calls the WhatsApp Business Platform or any Meta API, and uses no WhatsApp artwork. Creating the template,
      its review and approval, and sending messages are done through the official platform by your application. The exported JSON is a convenience
      that matches the documented shape at the time of writing: verify it against the current platform docs before use. The limits are defaults that
      may change: check the current WhatsApp Business Platform docs and override them with the <code>limits</code> input.
    </div>

    <web-demo title="Marketing template with an image header and two buttons" [code]="marketingCode" [ts]="marketingTs">
      <tng-whatsapp-builder [(template)]="marketing" businessName="Tea Studio" (validityChange)="marketingValid.set($event)" />
      <p class="muted">Valid: <code>{{ marketingValid() }}</code></p>
    </web-demo>

    <web-demo title="Authentication template with a copy-code button" [code]="authCode" [ts]="authTs">
      <tng-whatsapp-builder [(template)]="auth" businessName="Northwind Bank" />
    </web-demo>

    <web-demo title="Utility template with a URL variable button and named variables" [code]="utilityCode" [ts]="utilityTs">
      <tng-whatsapp-builder [(template)]="utility" [(variableStyle)]="utilityStyle" businessName="Parcel Hub" chatTheme="dark" />
    </web-demo>

    <web-demo title="Read-only preview" [code]="readonlyCode" [ts]="readonlyTs">
      <tng-whatsapp-builder [template]="marketing()" [readonly]="true" businessName="Tea Studio" />
    </web-demo>

    <web-demo title="Export panel" [code]="exportCode" [ts]="exportTs">
      <div class="export">
        <div class="export__bar">
          <span class="muted">Create-template body for the marketing template above (verify before use)</span>
          <tng-copy-button variant="text" label="Copy JSON" [value]="exportJson()" />
        </div>
        <pre class="export__json" tabindex="0" aria-label="Template JSON">{{ exportJson() }}</pre>
      </div>
    </web-demo>

    <h2>Variables</h2>
    <ul>
      <li><strong>Add variable</strong> inserts the next number (<code>{{ '{' + '{1}' + '}' }}</code>, <code>{{ '{' + '{2}' + '}' }}</code>) at the caret; in named mode it inserts <code>{{ '{' + '{variable_1}' + '}' }}</code>, which you rename in the text.</li>
      <li>Numbered rules: sequential from 1, not at the very start or end of the body, not directly next to each other, and every variable needs an example. Named variables use lowercase letters, digits and underscores, and are paired with the examples in order of first appearance.</li>
      <li>The preview shows the examples in place of the variables, or the variables as written (Show variables / Show examples).</li>
      <li>A URL button may end with <code>&#123;&#123;1&#125;&#125;</code>; it then needs an example address.</li>
    </ul>

    <h2>Formatting</h2>
    <p>
      The body supports the WhatsApp markup <code>*bold*</code>, <code>_italic_</code>, <code>~strike~</code> and triple-backtick monospace, with line breaks. Use the toolbar or
      <kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>B</kbd>, <kbd>I</kbd>, <kbd>Shift</kbd>+<kbd>X</kbd> (strike) and <kbd>Shift</kbd>+<kbd>M</kbd> (monospace); the same action on an already
      wrapped selection removes the markers. The preview builds DOM nodes from a parsed tree, so pasted HTML or script stays plain text. The parser approximates the
      app: markers open after a space or punctuation and close before a non-letter, stay inside one line (monospace may span lines), and unmatched markers stay literal.
    </p>

    <h2>Limits and rules</h2>
    <p>Only the rules in this list are enforced. Every one is a property of the <code>limits</code> input (any subset) and can be overridden. The defaults are written from memory of the public Cloud API documentation: defaults that may change, so check the current WhatsApp Business Platform docs.</p>
    <table>
      <thead><tr><th>Key</th><th>Default</th><th>Rule</th></tr></thead>
      <tbody>
        @for (r of rules; track r[0]) {
          <tr><td><code>{{ r[0] }}</code></td><td>{{ r[1] }}</td><td>{{ r[2] }}</td></tr>
        }
      </tbody>
    </table>
    <p>The name must use lowercase letters, numbers and underscores (and at most <code>nameMaxLength</code> characters). Counters under each field count characters, an emoji counting as one.</p>

    <h2>Checks</h2>
    <p>
      Findings have a severity (error, warning, note) and are listed under the form. Each finding is a button that moves focus to the field it is about. A live region
      announces the summary, and <code>valid</code> (also the <code>validityChange</code> output) is true when no finding is an error. Messages are translatable through
      <code>labels.messages</code>, keyed by issue code.
    </p>

    <h2>Helpers</h2>
    <ul>
      <li><code>tngWhatsappToCloudApiPayload(template, style)</code> returns the create-template body (components with HEADER, BODY, FOOTER and BUTTONS, with example fields). Authentication templates have a fixed format on the platform that this export does not model.</li>
      <li><code>tngWhatsappFromPayload(payload)</code> is a best-effort import that returns the template, the variable style and a list of what it skipped; it never throws.</li>
      <li><code>tngWhatsappValidate</code>, <code>tngWhatsappParseFormatting</code>, <code>tngWhatsappVariables</code> and the other pure helpers are exported for use without the component.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>Every field has a visible label; counters are linked with <code>aria-describedby</code>; invalid fields carry <code>aria-invalid</code>.</li>
      <li>The formatting toolbar is a <code>toolbar</code> of labelled buttons. The emoji picker opens on the button, moves focus into the grid, supports the arrow keys, <kbd>Home</kbd> and <kbd>End</kbd>, and <kbd>Esc</kbd> closes it and returns focus to its button.</li>
      <li>The preview is decorative artwork around readable text: the phone frame is hidden from assistive technology, the message text is not. The preview toggles are buttons with <code>aria-pressed</code>.</li>
      <li>Below 760px of component width the preview stacks under the form. Every text is an input with an English default (<code>labels</code>).</li>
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
    ['nameMaxLength', '512', 'Template name length.'],
    ['headerTextMaxLength', '60', 'Header text length.'],
    ['bodyMaxLength', '1024', 'Body length.'],
    ['footerMaxLength', '60', 'Footer length.'],
    ['buttonTextMaxLength', '25', 'Button label length.'],
    ['maxButtons', '10', 'Buttons in total.'],
    ['maxQuickReplies', '10', 'Quick-reply buttons.'],
    ['maxUrlButtons', '2', 'URL buttons.'],
    ['maxPhoneButtons', '1', 'Phone buttons.'],
    ['maxCopyCodeButtons', '1', 'Copy-code buttons.'],
    ['maxHeaderVariables', '1', 'Different variables in the header text.'],
    ['urlMaxLength', '2000', 'Button address length.'],
    ['phoneMaxLength', '20', 'Phone number length.'],
    ['copyCodeMaxLength', '15', 'Copy-code example length.'],
    ['groupQuickReplies', 'true', 'Quick replies must be next to each other, not split by other buttons.'],
    ['requireMediaExample', 'true', 'A media header needs an example (a warning).'],
    ['requireHttpsUrl', 'false', 'Button addresses must use https.'],
    ['allowFooterVariables', 'false', 'When false, variables in the footer are an error.'],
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
