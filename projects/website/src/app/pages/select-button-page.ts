import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngSelectButton } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [FormsModule, TngSelectButton, DemoBlock],
  template: `
    <h1>Select button</h1>
    <p class="lead">A row of toggle buttons bound to one value, or to an array with multiple.</p>

    <web-demo title="Single" [code]="single">
      <tng-select-button [(ngModel)]="view" [options]="views" optionLabel="label" optionValue="value" [allowEmpty]="false" />
      <span class="val">{{ view() }}</span>
    </web-demo>

    <web-demo title="Multiple" [code]="multi">
      <tng-select-button [(ngModel)]="days" [options]="dayOptions" [multiple]="true" />
      <span class="val">{{ days() }}</span>
    </web-demo>

    <web-demo title="Custom item and disabled option" [code]="custom">
      <tng-select-button [(ngModel)]="plan" [options]="plans" optionLabel="name" optionValue="id" optionDisabled="soon">
        <ng-template #item let-o>
          <strong>{{ o.name }}</strong>
          <small>{{ o.price }}</small>
        </ng-template>
      </tng-select-button>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>options</td><td>unknown[]</td><td>-</td></tr>
        <tr><td>optionLabel / optionValue / optionDisabled</td><td>field name</td><td>label / value / disabled</td></tr>
        <tr><td>multiple</td><td>boolean</td><td>false</td></tr>
        <tr><td>allowEmpty</td><td>boolean</td><td>true</td></tr>
        <tr><td>dataKey</td><td>string (compare objects by this field)</td><td>-</td></tr>
        <tr><td>invalid, disabled</td><td>boolean</td><td>false</td></tr>
      </tbody>
    </table>
    <p>Outputs: changed, optionClicked. Template: <code>#item</code> with the option as implicit and index.</p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .val { color: var(--tng-text-muted); font-size: 0.85rem; }
    small { margin-left: 0.4rem; opacity: 0.75; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class SelectButtonPage {
  protected readonly views = [
    { label: 'List', value: 'list' },
    { label: 'Grid', value: 'grid' },
    { label: 'Table', value: 'table' },
  ];
  protected readonly dayOptions = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  protected readonly plans = [
    { id: 'free', name: 'Free', price: '$0' },
    { id: 'pro', name: 'Pro', price: '$9' },
    { id: 'team', name: 'Team', price: '$29', soon: true },
  ];
  protected readonly view = signal('list');
  protected readonly days = signal<string[]>(['Mon']);
  protected readonly plan = signal('free');

  protected readonly single = `<tng-select-button [(ngModel)]="view" [options]="views"
  optionLabel="label" optionValue="value" [allowEmpty]="false" />`;
  protected readonly multi = `<tng-select-button [(ngModel)]="days" [options]="dayOptions" [multiple]="true" />`;
  protected readonly custom = `<tng-select-button [(ngModel)]="plan" [options]="plans"
  optionLabel="name" optionValue="id" optionDisabled="soon">
  <ng-template #item let-o>
    <strong>{{ o.name }}</strong>
    <small>{{ o.price }}</small>
  </ng-template>
</tng-select-button>`;
}
