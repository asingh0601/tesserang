import { Component, signal } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngFormBuilder, TngFormSchema } from 'tesserang/forms';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngFormBuilder, TngButton, DemoBlock],
  template: `
    <h1>Form builder</h1>
    <p class="lead">
      Render a whole form from a JSON schema. The component builds a real Angular reactive <code>FormGroup</code>
      from it (read it as <code>form()</code>), shows validation messages after a field is touched or the form is
      submitted, and hides fields whose <code>showIf</code> condition fails.
    </p>

    <web-demo title="A form from JSON, with sections and a live value" [code]="signupCode" [ts]="signupTs">
      <tng-form-builder #signup [schema]="signupSchema" [(value)]="signupValue" (submitted)="saved.set($event)" submitLabel="Create account" />
      <p class="muted">Valid: <code>{{ signup.valid() }}</code>. Value of the visible fields:</p>
      <pre class="json">{{ json(signupValue()) }}</pre>
      @if (saved(); as s) {
        <p class="muted">Last submitted:</p>
        <pre class="json">{{ json(s) }}</pre>
      }
    </web-demo>

    <web-demo title="Conditional fields with showIf" [code]="condCode" [ts]="condTs">
      <tng-form-builder [schema]="condSchema" [(value)]="condValue" [showReset]="false" submitLabel="Send" />
      <pre class="json">{{ json(condValue()) }}</pre>
    </web-demo>

    <web-demo title="Validation messages you can translate" [code]="msgCode" [ts]="msgTs">
      <tng-form-builder [schema]="msgSchema" [messages]="spanish" submitLabel="Enviar" resetLabel="Borrar" invalidMessage="Corrige los campos marcados." requiredLabel="obligatorio" />
    </web-demo>

    <web-demo title="Every field type" [code]="allCode" [ts]="allTs">
      <tng-form-builder [schema]="allSchema" [(value)]="allValue" [showActions]="false" ariaLabel="All field types" />
      <pre class="json">{{ json(allValue()) }}</pre>
    </web-demo>

    <web-demo title="Read-only and disabled" [code]="roCode" [ts]="roTs">
      <p class="actions">
        <button tng-button variant="outline" size="sm" (click)="readonly.set(!readonly())">{{ readonly() ? 'Make editable' : 'Make read-only' }}</button>
        <button tng-button variant="outline" size="sm" (click)="off.set(!off())">{{ off() ? 'Enable' : 'Disable' }}</button>
      </p>
      <tng-form-builder [schema]="roSchema" [readonly]="readonly()" [disabled]="off()" />
    </web-demo>

    <h2>Schema</h2>
    <p>
      <code>schema.fields</code> lists fields and sections in order. A section is <code>{{ '{' }} title, description, columns, showIf, fields {{ '}' }}</code>.
      Sections only group things visually; every field belongs to one flat form value keyed by <code>name</code>.
      A field has <code>type</code>, <code>label</code>, <code>placeholder</code>, <code>help</code>, <code>options</code>,
      <code>default</code>, <code>required</code>, <code>min</code>, <code>max</code>, <code>minLength</code>,
      <code>maxLength</code>, <code>pattern</code>, <code>showIf</code> and <code>columns</code>.
    </p>
    <ul>
      <li><strong>Types:</strong> text, textarea, number, email, password, tel, url, select, multiselect, radio, checkbox, switch, date, time, slider, rating, tags and file.</li>
      <li><strong>Lists:</strong> for multiselect, tags, file and checkbox groups (a checkbox with <code>options</code>), <code>minLength</code> and <code>maxLength</code> count items.</li>
      <li><strong>Grid:</strong> a four column grid. <code>columns</code> is how many columns a field spans (default 4, the full row). Below 560px of the form's own width every field takes a full row.</li>
      <li><strong>showIf:</strong> a filter-builder rule such as <code>{{ '{' }} field: 'type', operator: 'equals', value: 'company' {{ '}' }}</code>, a group of rules, or an array of rules that must all hold. A hidden field is disabled, so it is neither validated nor part of the value.</li>
      <li><strong>Validation:</strong> messages appear after a field is touched or the form is submitted. Override texts with the <code>messages</code> input (or <code>messages</code> on a field) using <code>{{ '{requiredLength}' }}</code>, <code>{{ '{min}' }}</code>, <code>{{ '{max}' }}</code> and <code>{{ '{label}' }}</code>.</li>
    </ul>
    <p>
      <code>tngBuildFormGroup(schema)</code> builds the same group without the component, for server side checks or tests.
      <code>tngVisibleFieldNames</code>, <code>tngFormDefaults</code> and <code>tngFormErrorMessage</code> are exported too.
    </p>

    <h2>Accessibility</h2>
    <ul>
      <li>Every control has a label (a real <code>label</code> or a group with a legend-style heading), required fields say so to screen readers, and help text and error text are linked with <code>aria-describedby</code>.</li>
      <li>A refused submit shows an alert, marks the controls invalid and moves focus to the first invalid one.</li>
      <li>In read-only mode text, number and rating controls stay readable and focusable; the other controls are disabled.</li>
    </ul>
  `,
  styles: `
    .json {
      margin: 0.5rem 0 0;
      max-height: 16rem;
      overflow: auto;
      font-size: 0.8125rem;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
  `,
})
export class FormBuilderPage {
  protected readonly saved = signal<Record<string, unknown> | null>(null);
  protected readonly readonly = signal(true);
  protected readonly off = signal(false);

  protected json(v: unknown): string {
    return JSON.stringify(v, null, 2);
  }

  // ---- sign up ----
  protected readonly signupSchema: TngFormSchema = {
    fields: [
      {
        title: 'Account',
        description: 'How you will sign in.',
        fields: [
          { name: 'username', type: 'text', label: 'Username', required: true, minLength: 3, maxLength: 20, pattern: '[a-z0-9_]+', help: 'Lower case letters, digits and underscores.', columns: 2 },
          { name: 'email', type: 'email', label: 'E-mail', required: true, placeholder: 'you@example.com', columns: 2 },
          { name: 'password', type: 'password', label: 'Password', required: true, minLength: 8, feedback: true },
        ],
      },
      {
        title: 'About you',
        fields: [
          { name: 'birthday', type: 'date', label: 'Birthday', max: '2010-12-31', columns: 2 },
          { name: 'age', type: 'number', label: 'Age', min: 13, max: 120, columns: 1 },
          { name: 'country', type: 'select', label: 'Country', options: ['Germany', 'India', 'Norway', 'Portugal', 'United States'], columns: 1 },
          { name: 'bio', type: 'textarea', label: 'Short bio', maxLength: 160, help: 'At most 160 characters.' },
          { name: 'terms', type: 'checkbox', label: 'I accept the terms of use', required: true },
        ],
      },
    ],
  };
  protected readonly signupValue = signal<Record<string, unknown>>({});
  protected readonly signupCode = `<tng-form-builder #signup [schema]="schema" [(value)]="value" (submitted)="save($event)" submitLabel="Create account" />
<p>Valid: {{ signup.valid() }}</p>
<pre>{{ value() | json }}</pre>`;
  protected readonly signupTs = `schema: TngFormSchema = {
  fields: [
    {
      title: 'Account',
      fields: [
        { name: 'username', type: 'text', label: 'Username', required: true, minLength: 3, pattern: '[a-z0-9_]+', columns: 2 },
        { name: 'email', type: 'email', label: 'E-mail', required: true, columns: 2 },
        { name: 'password', type: 'password', label: 'Password', required: true, minLength: 8 },
      ],
    },
    { name: 'terms', type: 'checkbox', label: 'I accept the terms of use', required: true },
  ],
};
value = signal<Record<string, unknown>>({});
save(v: Record<string, unknown>) { /* only called for a valid form */ }`;

  // ---- conditional ----
  protected readonly condSchema: TngFormSchema = {
    fields: [
      { name: 'type', type: 'radio', label: 'Who is ordering?', options: [{ label: 'A person', value: 'person' }, { label: 'A company', value: 'company' }], default: 'person', required: true },
      { name: 'company', type: 'text', label: 'Company name', required: true, columns: 2, showIf: { field: 'type', operator: 'equals', value: 'company' } },
      { name: 'vat', type: 'text', label: 'VAT number', columns: 2, help: 'Shown only for companies with 10 or more seats.', showIf: [{ field: 'type', operator: 'equals', value: 'company' }, { field: 'seats', operator: 'gte', value: 10 }] },
      { name: 'seats', type: 'slider', label: 'Seats', min: 1, max: 50, default: 5, showIf: { field: 'type', operator: 'equals', value: 'company' } },
      { name: 'gift', type: 'switch', label: 'This is a gift' },
      { name: 'giftNote', type: 'textarea', label: 'Gift note', rows: 2, showIf: { field: 'gift', operator: 'equals', value: true } },
    ],
  };
  protected readonly condValue = signal<Record<string, unknown>>({});
  protected readonly condCode = `<tng-form-builder [schema]="schema" [(value)]="value" [showReset]="false" submitLabel="Send" />`;
  protected readonly condTs = `schema: TngFormSchema = {
  fields: [
    { name: 'type', type: 'radio', label: 'Who is ordering?', options: [{ label: 'A person', value: 'person' }, { label: 'A company', value: 'company' }], default: 'person' },
    // a rule on another field's value
    { name: 'company', type: 'text', label: 'Company name', required: true, showIf: { field: 'type', operator: 'equals', value: 'company' } },
    // an array of rules: all must hold
    { name: 'vat', type: 'text', label: 'VAT number', showIf: [{ field: 'type', operator: 'equals', value: 'company' }, { field: 'seats', operator: 'gte', value: 10 }] },
    { name: 'seats', type: 'slider', label: 'Seats', min: 1, max: 50, default: 5, showIf: { field: 'type', operator: 'equals', value: 'company' } },
    { name: 'gift', type: 'switch', label: 'This is a gift' },
    { name: 'giftNote', type: 'textarea', label: 'Gift note', showIf: { field: 'gift', operator: 'equals', value: true } },
  ],
};`;

  // ---- messages ----
  protected readonly msgSchema: TngFormSchema = {
    fields: [
      { name: 'nombre', type: 'text', label: 'Nombre', required: true, minLength: 3, columns: 2 },
      { name: 'edad', type: 'number', label: 'Edad', min: 18, max: 99, columns: 2 },
      { name: 'codigo', type: 'text', label: 'Codigo', pattern: '[A-Z]{3}-[0-9]{3}', help: 'Formato ABC-123.', messages: { pattern: 'Usa el formato ABC-123' } },
    ],
  };
  protected readonly spanish = {
    required: '{label} es obligatorio',
    minlength: 'Escribe al menos {requiredLength} caracteres',
    min: 'El valor minimo es {min}',
    max: 'El valor maximo es {max}',
  };
  protected readonly msgCode = `<tng-form-builder [schema]="schema" [messages]="spanish" submitLabel="Enviar" resetLabel="Borrar"
  invalidMessage="Corrige los campos marcados." requiredLabel="obligatorio" />`;
  protected readonly msgTs = `spanish = {
  required: '{label} es obligatorio',
  minlength: 'Escribe al menos {requiredLength} caracteres',
  min: 'El valor minimo es {min}',
  max: 'El valor maximo es {max}',
};
// a field can override one message: { name: 'codigo', pattern: '[A-Z]{3}-[0-9]{3}', messages: { pattern: 'Usa el formato ABC-123' } }`;

  // ---- all types ----
  protected readonly allSchema: TngFormSchema = {
    fields: [
      { name: 'text', type: 'text', label: 'Text', placeholder: 'Anything', columns: 2 },
      { name: 'email', type: 'email', label: 'Email', columns: 2 },
      { name: 'tel', type: 'tel', label: 'Phone', columns: 2 },
      { name: 'url', type: 'url', label: 'Website', columns: 2 },
      { name: 'password', type: 'password', label: 'Password', columns: 2 },
      { name: 'number', type: 'number', label: 'Number', min: 0, max: 10, step: 0.5, columns: 2 },
      { name: 'select', type: 'select', label: 'Select', options: ['Small', 'Medium', 'Large'], columns: 2 },
      { name: 'multiselect', type: 'multiselect', label: 'Multi-select', options: ['Red', 'Green', 'Blue'], columns: 2 },
      { name: 'date', type: 'date', label: 'Date', columns: 2 },
      { name: 'time', type: 'time', label: 'Time', columns: 2 },
      { name: 'tags', type: 'tags', label: 'Tags', placeholder: 'Type and press Enter', columns: 2 },
      { name: 'slider', type: 'slider', label: 'Slider', min: 0, max: 100, default: 40, columns: 2 },
      { name: 'rating', type: 'rating', label: 'Rating', default: 3, columns: 2 },
      { name: 'radio', type: 'radio', label: 'Radio', options: ['One', 'Two', 'Three'], default: 'Two', columns: 2 },
      { name: 'checks', type: 'checkbox', label: 'Checkbox group', options: ['Mail', 'SMS', 'Push'], default: ['Mail'], columns: 2 },
      { name: 'checkbox', type: 'checkbox', label: 'Checkbox', columns: 1 },
      { name: 'switch', type: 'switch', label: 'Switch', columns: 1 },
      { name: 'textarea', type: 'textarea', label: 'Textarea', rows: 3 },
      { name: 'file', type: 'file', label: 'Files', multiple: true, accept: 'image/*,.pdf' },
    ],
  };
  protected readonly allValue = signal<Record<string, unknown>>({});
  protected readonly allCode = `<tng-form-builder [schema]="schema" [(value)]="value" [showActions]="false" />`;
  protected readonly allTs = `// type: text | textarea | number | email | password | tel | url | select | multiselect | radio
//       | checkbox | switch | date | time | slider | rating | tags | file
schema: TngFormSchema = { fields: [{ name: 'rating', type: 'rating', label: 'Rating', default: 3 } /* ... */] };`;

  // ---- read-only ----
  protected readonly roSchema: TngFormSchema = {
    fields: [
      { name: 'name', type: 'text', label: 'Name', default: 'Ana Souza', columns: 2 },
      { name: 'role', type: 'select', label: 'Role', options: ['Engineer', 'Designer'], default: 'Engineer', columns: 2 },
      { name: 'rating', type: 'rating', label: 'Performance', default: 4, columns: 2 },
      { name: 'remote', type: 'switch', label: 'Works remotely', default: true, columns: 2 },
    ],
  };
  protected readonly roCode = `<tng-form-builder [schema]="schema" [readonly]="readonly()" [disabled]="off()" />`;
  protected readonly roTs = `readonly = signal(true);
off = signal(false);`;
}
