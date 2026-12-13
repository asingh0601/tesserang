# WhatsApp template builder

> Design a WhatsApp message template with variables and buttons, with a live preview.

- Docs page: https://tesserang.dev/whatsapp-builder
- Category: Data
- Selectors: `tng-whatsapp-builder`
- Classes: `TngWhatsappBuilder`
- Import from: `tesserang/messaging`

## Overview

Design a WhatsApp message template with variables, formatting and buttons, and see it in a phone-style preview as you type.

## When to use

Use whatsApp template builder when you need this: design a WhatsApp message template with variables and buttons, with a live preview.

## When not to use

If this is not quite what you need, look at: [Email builder](https://tesserang.dev/components/email-builder.md) (drag and drop blocks to design an email and export email safe HTML); [Filter builder](https://tesserang.dev/components/filter-builder.md) (an and/or rule editor that builds a query for a grid or an API); [File manager](https://tesserang.dev/components/file-manager.md) (folders, breadcrumbs, upload, rename, delete and preview of files); [Flow editor](https://tesserang.dev/components/flow-editor.md) (drag nodes and connect them with edges: diagrams and workflows).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngWhatsappBuilder } from 'tesserang/messaging';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-whatsapp-builder />
```

```ts
import { Component } from '@angular/core';
import { TngWhatsappBuilder } from 'tesserang/messaging';

@Component({
  selector: 'app-example',
  imports: [TngWhatsappBuilder],
  template: `
    <tng-whatsapp-builder />
  `,
})
export class Example {}
```

## More examples

### Marketing template with an image header and two buttons

```html
<tng-whatsapp-builder [(template)]="template" businessName="Tea Studio" (validityChange)="valid.set($event)" />
```

```ts
import { TngWhatsappBuilder, TngWhatsappTemplate } from 'tesserang/messaging';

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
}
```

### Authentication template with a copy-code button

```html
<tng-whatsapp-builder [(template)]="template" businessName="Northwind Bank" />
```

```ts
template = signal<TngWhatsappTemplate>({
  name: 'login_code',
  language: 'en_US',
  category: 'authentication',
  body: { text: 'Your verification code is {{1}}. It expires in 10 minutes.', examples: ['482913'] },
  buttons: [{ type: 'copy_code', example: '482913' }],
});
```

### Utility template with a URL variable button and named variables

```html
<tng-whatsapp-builder [(template)]="template" [(variableStyle)]="style" chatTheme="dark" />
```

```ts
style = signal<TngWhatsappVariableStyle>('name');
template = signal<TngWhatsappTemplate>({
  name: 'parcel_shipped',
  language: 'en_GB',
  category: 'utility',
  header: { type: 'text', text: 'Parcel {{order_no}} is on its way', example: 'PH-1042' },
  body: { text: 'Hello {{first_name}}, your parcel should reach you by {{delivery_day}}.', examples: ['Asha', 'Thursday'] },
  buttons: [{ type: 'url', text: 'Track parcel', url: 'https://example.com/track/{{1}}', example: 'https://example.com/track/PH-1042' }],
});
```

### Read-only preview

```html
<tng-whatsapp-builder [template]="template()" [readonly]="true" />
```

```ts
// Shows only the phone preview, for example in a template list or an approval screen.
template = input.required<TngWhatsappTemplate>();
```

### Export panel

```html
<pre>{{ json() }}</pre>
<tng-copy-button variant="text" label="Copy JSON" [value]="json()" />
```

```ts
import { tngWhatsappToCloudApiPayload } from 'tesserang/messaging';

json = computed(() => JSON.stringify(tngWhatsappToCloudApiPayload(this.template(), 'number'), null, 2));
// Your application sends this body to the official platform. The component never does.
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngWhatsappBuilder (`tng-whatsapp-builder`)

Import: `import { TngWhatsappBuilder } from 'tesserang/messaging';`

A composer for WhatsApp Business message templates with a live phone-style preview. It is a user interface only: it never sends a message, never calls any WhatsApp or Meta API and uses no brand artwork. Sending and template approval are done through the official platform by your application, not by this component. Keyboard in the body: Ctrl or Cmd+B bold, +I italic, +Shift+X strikethrough, +Shift+M monospace.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `limits` | `Partial<TngWhatsappLimits>` | `{}` | Overrides of the limits and rules (any subset). The defaults are written from memory of the public Cloud API documentation and may change: check the current WhatsApp Business Platform docs. |
| `labels` | `TngWhatsappLabelsInput` | `{}` | Overrides of the visible texts and validation messages, for translation. |
| `languages` | `TngWhatsappLanguage[]` | `DEFAULT_LANGUAGES` | Languages offered by the language select; the current language is always offered too. |
| `emojis` | `readonly TngWhatsappEmojiGroup[]` | `TNG_WHATSAPP_EMOJIS` | Emoji groups of the picker (a built-in set is the default; nothing is loaded from the network). |
| `readonly` | `boolean` | `false` | Shows only the preview, with no form. |
| `disabled` | `boolean` | `false` | Disables every field. |
| `businessName` | `string` | `''` | Name shown in the preview's chat header. |
| `timestamp` | `string` | `'10:24'` | Time shown under the message in the preview. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(template)]` | `TngWhatsappTemplate` | `tngWhatsappEmptyTemplate()` | The template being edited (two-way: `[(template)]`); `templateChange` fires on every edit. |
| `[(variableStyle)]` | `TngWhatsappVariableStyle` | `'number'` | `number` for `{{1}}` variables or `name` for `{{first_name}}` (two-way). |
| `[(previewMode)]` | `'examples' \| 'variables'` | `'examples'` | Whether the preview shows the examples in place of the variables or the variables as written (two-way). |
| `[(chatTheme)]` | `'light' \| 'dark'` | `'light'` | Chat theme of the preview, independent of the page theme (two-way). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(validityChange)` | `boolean` | Emits whether the template has no errors; fires on start and whenever the result changes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `toCloudApiPayload` | `(): TngWhatsappCloudApiPayload` | Builds the JSON body used to create the template; a convenience that matches the documented shape at the time of writing, so verify it before use. |
| `loadPayload` | `(payload: unknown): TngWhatsappImportResult` | Loads a creation body (object or JSON text) into the builder, best effort, and returns what was skipped. |
| `validate` | `(): TngWhatsappIssue[]` | Returns the current findings, the same list the checks panel shows. |
| `insertVariable` | `(): void` | Inserts the next variable at the caret of the body. |
| `focusField` | `(field: string): void` | Focuses the control of a field name from a finding, for example `body`, `header.text` or `button.0.url`. |

## Accessibility and keyboard

- **Add variable** inserts the next number (`{{ '{' + '{1}' + '}' }}`, `{{ '{' + '{2}' + '}' }}`) at the caret; in named mode it inserts `{{ '{' + '{variable_1}' + '}' }}`, which you rename in the text.
- Numbered rules: sequential from 1, not at the very start or end of the body, not directly next to each other, and every variable needs an example. Named variables use lowercase letters, digits and underscores, and are paired with the examples in order of first appearance.
- The preview shows the examples in place of the variables, or the variables as written (Show variables / Show examples).
- A URL button may end with ``; it then needs an example address.
- Every field has a visible label; counters are linked with `aria-describedby`; invalid fields carry `aria-invalid`.
- The formatting toolbar is a `toolbar` of labelled buttons. The emoji picker opens on the button, moves focus into the grid, supports the arrow keys, `Home` and `End`, and `Esc` closes it and returns focus to its button.
- The preview is decorative artwork around readable text: the phone frame is hidden from assistive technology, the message text is not. The preview toggles are buttons with `aria-pressed`.
- Below 760px of component width the preview stacks under the form. Every text is an input with an English default (`labels`).
- Findings have a severity (error, warning, note) and are listed under the form. Each finding is a button that moves focus to the field it is about. A live region announces the summary, and `valid` (also the `validityChange` output) is true when no finding is an error. Messages are translatable through `labels.messages`, keyed by issue code.
- TngWhatsappBuilder: Keyboard in the body: Ctrl or Cmd+B bold, +I italic, +Shift+X strikethrough, +Shift+M monospace.

## Related

- [Email builder](https://tesserang.dev/components/email-builder.md): Drag and drop blocks to design an email and export email safe HTML.
- [Filter builder](https://tesserang.dev/components/filter-builder.md): An and/or rule editor that builds a query for a grid or an API.
- [File manager](https://tesserang.dev/components/file-manager.md): Folders, breadcrumbs, upload, rename, delete and preview of files.
- [Flow editor](https://tesserang.dev/components/flow-editor.md): Drag nodes and connect them with edges: diagrams and workflows.

---

Source of truth: https://tesserang.dev/whatsapp-builder (this file is generated by `tools/gen-llm.mjs`).
