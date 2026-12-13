import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngCascadeSelect, TngListbox, TngTreeNode, TngTreeSelect } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

interface City {
  name: string;
  code: string;
  country: string;
}

const CITIES: City[] = [
  { name: 'Amsterdam', code: 'AMS', country: 'Netherlands' },
  { name: 'Berlin', code: 'BER', country: 'Germany' },
  { name: 'Lisbon', code: 'LIS', country: 'Portugal' },
  { name: 'Madrid', code: 'MAD', country: 'Spain' },
  { name: 'Mumbai', code: 'BOM', country: 'India' },
  { name: 'Oslo', code: 'OSL', country: 'Norway' },
  { name: 'Toronto', code: 'YYZ', country: 'Canada' },
];

function files(): TngTreeNode[] {
  return [
    { label: 'Documents', icon: 'folder', children: [{ label: 'Resume.pdf', icon: 'file' }, { label: 'Invoices', icon: 'folder', children: [{ label: '2025.xlsx', icon: 'file' }, { label: '2026.xlsx', icon: 'file' }] }] },
    { label: 'Pictures', icon: 'folder', children: [{ label: 'Holiday.png', icon: 'file' }] },
    { label: 'notes.txt', icon: 'file' },
  ];
}

@Component({
  imports: [TngListbox, TngTreeSelect, TngCascadeSelect, FormsModule, DemoBlock],
  template: `
    <h1>Listbox, tree select and cascade select</h1>
    <p class="lead">
      Three more ways to choose from structured data. The dropdowns open a panel attached to the page body and are
      fully keyboard operable.
    </p>

    <web-demo title="Listbox" [code]="listboxCode">
      <div style="display: flex; gap: 1.5rem; flex-wrap: wrap">
        <tng-listbox [options]="cities" optionLabel="name" optionValue="code" [(ngModel)]="one" ariaLabel="City" scrollHeight="12rem" />
        <tng-listbox [options]="cities" optionLabel="name" optionValue="code" [multiple]="true" [checkbox]="true" [filter]="true" [(ngModel)]="many" ariaLabel="Cities" scrollHeight="12rem" />
      </div>
      <p class="muted">Single: <code>{{ one() ?? 'none' }}</code> · multiple: <code>{{ many().join(', ') || 'none' }}</code> (Ctrl+A selects all)</p>
    </web-demo>

    <web-demo title="Tree select" [code]="treeSelectCode">
      <tng-tree-select [nodes]="nodes" [(ngModel)]="node" placeholder="Pick a file" [showClear]="true" />
      <tng-tree-select [nodes]="nodes2" selectionMode="checkbox" [(ngModel)]="checked" placeholder="Check files" display="chip" [expandAll]="true" />
      <p class="muted">The model is the node object (or an array of them).</p>
    </web-demo>

    <web-demo title="Cascade select" [code]="cascadeCode">
      <tng-cascade-select [options]="countries" optionLabel="name" optionValue="code" [(ngModel)]="place" placeholder="Pick a city" [showClear]="true" />
      <p class="muted">Selected: <code>{{ place() ?? 'none' }}</code></p>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Applies to</th></tr></thead>
      <tbody>
        <tr><td>options, optionLabel, optionValue, optionDisabled, dataKey</td><td></td><td>listbox, cascade-select</td></tr>
        <tr><td>multiple, checkbox, filter, filterBy, group</td><td>boolean, string</td><td>listbox</td></tr>
        <tr><td>nodes, selectionMode, display, expandAll</td><td>TngTreeNode[], 'single' | 'multiple' | 'checkbox'</td><td>tree-select</td></tr>
        <tr><td>optionChildren</td><td>string (default 'children')</td><td>cascade-select</td></tr>
        <tr><td>placeholder, showClear, size</td><td></td><td>tree-select, cascade-select</td></tr>
        <tr><td>disabled, invalid, fluid, ariaLabel, scrollHeight</td><td></td><td>all (scrollHeight not on cascade-select)</td></tr>
        <tr><td>(changed)</td><td>outputs</td><td>all</td></tr>
        <tr><td>(opened) (closed)</td><td>outputs</td><td>tree-select, cascade-select</td></tr>
        <tr><td>#item</td><td>ng-template</td><td>listbox</td></tr>
      </tbody>
    </table>
  `,
})
export class ListPickersPage {
  protected readonly cities = CITIES;
  protected readonly one = signal<string | null>('LIS');
  protected readonly many = signal<string[]>(['AMS', 'OSL']);
  protected readonly nodes = files();
  protected readonly nodes2 = files();
  protected readonly node = signal<TngTreeNode | TngTreeNode[] | null>(null);
  protected readonly checked = signal<TngTreeNode | TngTreeNode[] | null>([]);
  protected readonly place = signal<string | null>(null);
  protected readonly countries = [
    { name: 'Germany', code: 'DE', children: [{ name: 'Berlin', code: 'BER' }, { name: 'Munich', code: 'MUC' }] },
    {
      name: 'India',
      code: 'IN',
      children: [
        { name: 'Maharashtra', code: 'MH', children: [{ name: 'Mumbai', code: 'BOM' }, { name: 'Pune', code: 'PNQ' }] },
        { name: 'Delhi', code: 'DEL' },
      ],
    },
    { name: 'Portugal', code: 'PT', children: [{ name: 'Lisbon', code: 'LIS' }, { name: 'Porto', code: 'OPO' }] },
  ];

  protected readonly listboxCode = `<tng-listbox [options]="cities" optionLabel="name" optionValue="code" [(ngModel)]="one" />

<tng-listbox
  [options]="cities" optionLabel="name" optionValue="code"
  [multiple]="true" [checkbox]="true" [filter]="true"
  [(ngModel)]="many" />`;
  protected readonly treeSelectCode = `<tng-tree-select [nodes]="nodes" [(ngModel)]="node" placeholder="Pick a file" [showClear]="true" />

<tng-tree-select [nodes]="nodes" selectionMode="checkbox" [(ngModel)]="checked" display="chip" />`;
  protected readonly cascadeCode = `<tng-cascade-select
  [options]="countries"
  optionLabel="name"
  optionValue="code"
  [(ngModel)]="place" />

countries = [{ name: 'Germany', code: 'DE', children: [{ name: 'Berlin', code: 'BER' }] }];`;
}
