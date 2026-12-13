import { Component } from '@angular/core';
import { TngButton } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngButton, DemoBlock],
  template: `
    <h1>Button</h1>
    <p class="lead">A native button or link with variants, sizes and a loading state.</p>

    <web-demo title="Variants" [code]="variants">
      <button tng-button>Solid</button>
      <button tng-button variant="outline">Outline</button>
      <button tng-button variant="text">Text</button>
      <button tng-button variant="danger">Danger</button>
    </web-demo>

    <web-demo title="Sizes" [code]="sizes">
      <button tng-button size="sm">Small</button>
      <button tng-button size="md">Medium</button>
      <button tng-button size="lg">Large</button>
    </web-demo>

    <web-demo title="States" [code]="states">
      <button tng-button [loading]="true">Saving</button>
      <button tng-button disabled>Disabled</button>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>variant</td><td>'solid' | 'outline' | 'text' | 'danger'</td><td>'solid'</td></tr>
        <tr><td>size</td><td>'sm' | 'md' | 'lg'</td><td>'md'</td></tr>
        <tr><td>loading</td><td>boolean</td><td>false</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class ButtonPage {
  protected readonly variants = `<button tng-button>Solid</button>
<button tng-button variant="outline">Outline</button>
<button tng-button variant="text">Text</button>
<button tng-button variant="danger">Danger</button>`;
  protected readonly sizes = `<button tng-button size="sm">Small</button>
<button tng-button size="md">Medium</button>
<button tng-button size="lg">Large</button>`;
  protected readonly states = `<button tng-button [loading]="true">Saving</button>
<button tng-button disabled>Disabled</button>`;
}
