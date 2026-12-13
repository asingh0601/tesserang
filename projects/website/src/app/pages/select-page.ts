import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngAutocomplete, TngAutocompleteSearch, TngMultiSelect, TngSelect } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

interface City {
  name: string;
  country: string;
  code: string;
}

const CITIES: City[] = [
  { name: 'Amsterdam', country: 'Netherlands', code: 'AMS' },
  { name: 'Berlin', country: 'Germany', code: 'BER' },
  { name: 'Lisbon', country: 'Portugal', code: 'LIS' },
  { name: 'Madrid', country: 'Spain', code: 'MAD' },
  { name: 'Mumbai', country: 'India', code: 'BOM' },
  { name: 'Nairobi', country: 'Kenya', code: 'NBO' },
  { name: 'Oslo', country: 'Norway', code: 'OSL' },
  { name: 'Toronto', country: 'Canada', code: 'YYZ' },
  { name: 'Vienna', country: 'Austria', code: 'VIE' },
  { name: 'Wellington', country: 'New Zealand', code: 'WLG' },
];

@Component({
  imports: [TngSelect, TngMultiSelect, TngAutocomplete, FormsModule, DemoBlock],
  template: `
    <h1>Select, multi-select and autocomplete</h1>
    <p class="lead">
      Three ways to choose from a list. All of them work with <code>ngModel</code> and reactive forms, open a panel
      attached to the page body (so a scrolling card never clips it) and are fully keyboard operable.
    </p>

    <web-demo title="Select" [code]="selectCode">
      <tng-select [options]="cities" optionLabel="name" [(ngModel)]="city" placeholder="Pick a city" [showClear]="true" />
      <tng-select [options]="cities" optionLabel="name" optionValue="code" [filter]="true" [(ngModel)]="code" placeholder="With search" />
      <tng-select [options]="cities" optionLabel="name" [disabled]="true" placeholder="Disabled" />
      <p class="muted">Selected: <code>{{ city()?.name ?? 'none' }}</code> · <code>{{ code() ?? 'none' }}</code></p>
    </web-demo>

    <web-demo title="Grouped and custom options" [code]="groupCode">
      <tng-select [options]="groups" [group]="true" optionLabel="name" [(ngModel)]="grouped" placeholder="Grouped" />
      <tng-select [options]="cities" optionLabel="name" [(ngModel)]="custom" placeholder="Custom item">
        <ng-template #item let-c><b>{{ c.code }}</b>&nbsp;{{ c.name }}<small class="muted">&nbsp;· {{ c.country }}</small></ng-template>
      </tng-select>
    </web-demo>

    <web-demo title="Multi-select" [code]="multiCode">
      <tng-multi-select [options]="cities" optionLabel="name" [(ngModel)]="many" placeholder="Pick cities" [filter]="true" [showClear]="true" [maxChips]="3" />
      <p class="muted">{{ many().length }} selected</p>
    </web-demo>

    <web-demo title="Autocomplete" [code]="acCode">
      <tng-autocomplete [suggestions]="hits()" field="name" [(ngModel)]="picked" (search)="onSearch($event)" [dropdown]="true" placeholder="Search a city" [forceSelection]="true" />
      <p class="muted">Model: <code>{{ pickedName() }}</code></p>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Applies to</th></tr></thead>
      <tbody>
        <tr><td>options</td><td>unknown[]</td><td>select, multi-select</td></tr>
        <tr><td>optionLabel, optionValue, optionDisabled</td><td>string (field path)</td><td>select, multi-select</td></tr>
        <tr><td>group, optionGroupLabel, optionGroupChildren</td><td>boolean, string</td><td>select</td></tr>
        <tr><td>filter, filterBy, filterPlaceholder</td><td>boolean, string</td><td>select, multi-select</td></tr>
        <tr><td>showClear</td><td>boolean</td><td>select, multi-select</td></tr>
        <tr><td>display, maxChips, showToggleAll</td><td>'chip' | 'comma', number, boolean</td><td>multi-select</td></tr>
        <tr><td>suggestions, field, minLength, delay, dropdown, forceSelection, loading</td><td></td><td>autocomplete</td></tr>
        <tr><td>placeholder, disabled, invalid, fluid, dataKey, scrollHeight, emptyMessage</td><td></td><td>all</td></tr>
        <tr><td>(changed) (opened) (closed) (cleared) (filtered)</td><td>outputs</td><td>select, multi-select</td></tr>
        <tr><td>(search) (selected) (cleared)</td><td>outputs</td><td>autocomplete</td></tr>
        <tr><td>#item, #selectedItem</td><td>ng-template</td><td>select (#item also on the others)</td></tr>
      </tbody>
    </table>
  `,
})
export class SelectPage {
  protected readonly cities = CITIES;
  protected readonly city = signal<City | null>(null);
  protected readonly code = signal<string | null>('LIS');
  protected readonly grouped = signal<City | null>(null);
  protected readonly custom = signal<City | null>(null);
  protected readonly many = signal<City[]>([CITIES[0], CITIES[4]]);
  protected readonly picked = signal<City | string | null>(null);
  protected readonly hits = signal<City[]>([]);

  protected readonly groups = [
    { label: 'Europe', items: CITIES.filter((c) => ['Netherlands', 'Germany', 'Portugal', 'Spain', 'Norway', 'Austria'].includes(c.country)) },
    { label: 'Elsewhere', items: CITIES.filter((c) => !['Netherlands', 'Germany', 'Portugal', 'Spain', 'Norway', 'Austria'].includes(c.country)) },
  ];

  protected pickedName(): string {
    const p = this.picked();
    return !p ? 'none' : typeof p === 'string' ? p : p.name;
  }

  protected onSearch(e: TngAutocompleteSearch): void {
    const q = e.query.toLowerCase();
    this.hits.set(CITIES.filter((c) => !q || c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)));
  }

  protected readonly selectCode = `<tng-select
  [options]="cities"
  optionLabel="name"
  [(ngModel)]="city"
  placeholder="Pick a city"
  [showClear]="true" />

<tng-select [options]="cities" optionLabel="name" optionValue="code" [filter]="true" [(ngModel)]="code" />`;

  protected readonly groupCode = `<tng-select [options]="groups" [group]="true" optionLabel="name" [(ngModel)]="grouped" />

<tng-select [options]="cities" optionLabel="name" [(ngModel)]="custom">
  <ng-template #item let-c><b>{{ '{{ c.code }}' }}</b> {{ '{{ c.name }}' }}</ng-template>
</tng-select>`;

  protected readonly multiCode = `<tng-multi-select
  [options]="cities"
  optionLabel="name"
  [(ngModel)]="many"
  [filter]="true"
  [maxChips]="3" />`;

  protected readonly acCode = `<tng-autocomplete
  [suggestions]="hits()"
  field="name"
  [(ngModel)]="picked"
  (search)="onSearch($event)"
  [dropdown]="true"
  [forceSelection]="true" />

onSearch(e: TngAutocompleteSearch) {
  this.hits.set(cities.filter(c => c.name.toLowerCase().includes(e.query.toLowerCase())));
}`;
}
