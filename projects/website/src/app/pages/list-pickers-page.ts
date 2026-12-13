import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngCascadeSelect, TngListbox, TngTreeNode, TngTreeSelect } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './list-pickers-page.en.json';

registerEn('list-pickers', en);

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
  imports: [TngListbox, TngTreeSelect, TngCascadeSelect, FormsModule, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'list-pickers.title' | t }}</h1>
    <p class="lead">
      {{ 'list-pickers.lead' | t }}
    </p>

    <web-demo [title]="'list-pickers.listbox.title' | t" [code]="listboxCode">
      <div style="display: flex; gap: 1.5rem; flex-wrap: wrap">
        <tng-listbox [options]="cities" optionLabel="name" optionValue="code" [(ngModel)]="one" ariaLabel="City" scrollHeight="12rem" />
        <tng-listbox [options]="cities" optionLabel="name" optionValue="code" [multiple]="true" [checkbox]="true" [filter]="true" [(ngModel)]="many" ariaLabel="Cities" scrollHeight="12rem" />
      </div>
      <p class="muted">{{ 'list-pickers.listbox.single' | t }} <code>{{ one() ?? ('list-pickers.listbox.none' | t) }}</code> · {{ 'list-pickers.listbox.multiple' | t }} <code>{{ many().join(', ') || ('list-pickers.listbox.none' | t) }}</code> {{ 'list-pickers.listbox.selectAll' | t }}</p>
    </web-demo>

    <web-demo [title]="'list-pickers.treeSelect.title' | t" [code]="treeSelectCode">
      <tng-tree-select [nodes]="nodes" [(ngModel)]="node" placeholder="Pick a file" [showClear]="true" />
      <tng-tree-select [nodes]="nodes2" selectionMode="checkbox" [(ngModel)]="checked" placeholder="Check files" display="chip" [expandAll]="true" />
      <p class="muted">{{ 'list-pickers.treeSelect.note' | t }}</p>
    </web-demo>

    <web-demo [title]="'list-pickers.cascade.title' | t" [code]="cascadeCode">
      <tng-cascade-select [options]="countries" optionLabel="name" optionValue="code" [(ngModel)]="place" placeholder="Pick a city" [showClear]="true" />
      <p class="muted">{{ 'list-pickers.cascade.selected' | t }} <code>{{ place() ?? ('list-pickers.listbox.none' | t) }}</code></p>
    </web-demo>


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
