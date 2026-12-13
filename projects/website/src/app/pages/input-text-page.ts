import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngInputText, TngTextarea } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [FormsModule, TngInputText, TngTextarea, DemoBlock],
  template: `
    <h1>Input text</h1>
    <p class="lead">Styles a native input or textarea and keeps a filled state for floating labels.</p>

    <web-demo title="Basic" [code]="basic">
      <input tngInputText placeholder="Your name" [(ngModel)]="name" />
      <span class="muted">Value: {{ name() || 'empty' }}</span>
    </web-demo>

    <web-demo title="Sizes" [code]="sizes">
      <input tngInputText tngSize="small" placeholder="Small" />
      <input tngInputText placeholder="Medium" />
      <input tngInputText tngSize="large" placeholder="Large" />
    </web-demo>

    <web-demo title="States" [code]="states">
      <input tngInputText placeholder="Invalid" invalid />
      <input tngInputText placeholder="Disabled" disabled />
    </web-demo>

    <web-demo title="Textarea" [code]="area">
      <textarea tngTextarea autoResize fluid placeholder="Type a few lines, the box grows"></textarea>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>tngSize</td><td>'small' | 'large'</td><td>medium</td></tr>
        <tr><td>fluid</td><td>boolean</td><td>false</td></tr>
        <tr><td>invalid</td><td>boolean</td><td>false</td></tr>
        <tr><td>autoResize (textarea)</td><td>boolean</td><td>false</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); }
    .lead { margin: 0 0 1rem; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class InputTextPage {
  protected readonly name = signal('');
  protected readonly basic = `<input tngInputText placeholder="Your name" [(ngModel)]="name" />`;
  protected readonly sizes = `<input tngInputText tngSize="small" />
<input tngInputText />
<input tngInputText tngSize="large" />`;
  protected readonly states = `<input tngInputText invalid />
<input tngInputText disabled />`;
  protected readonly area = `<textarea tngTextarea autoResize fluid></textarea>`;
}
