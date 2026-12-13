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

    <h2>Large lists</h2>
    <p class="lead">
      With <code>virtualScroll</code> the select and multi-select draw only the options in view (a fixed row height, <code>itemSize</code>, 36px by default), so a
      list of 100,000 options opens instantly. Arrow keys, Home, End and type-ahead work over the whole list, and each rendered option carries
      <code>aria-setsize</code> and <code>aria-posinset</code> so screen readers still hear "option 5,000 of 100,000".
    </p>
    <web-demo title="100,000 options" [code]="bigCode" [ts]="bigTs">
      <tng-select [options]="bigOptions" optionLabel="name" optionValue="id" virtualScroll [filter]="true" [(ngModel)]="bigId" placeholder="Pick one of 100,000" ariaLabel="One of 100,000 options" />
      <tng-multi-select [options]="bigOptions" optionLabel="name" optionValue="id" virtualScroll [filter]="true" [maxChips]="2" [(ngModel)]="bigMany" placeholder="Pick several" ariaLabel="Several of 100,000 options" />
      <p class="muted">Selected: <code>{{ bigId() ?? 'none' }}</code> · {{ bigMany().length }} in the multi-select. Try End, Home, or typing "Item 05".</p>
    </web-demo>

    <h3>Server side filtering</h3>
    <p class="lead">
      Turn <code>[filterLocal]="false"</code> off the built-in matching and listen to <code>(filterChange)</code> to load the options that match the text yourself. The chosen
      option stays visible in the field even when a new result no longer contains it.
    </p>
    <web-demo title="Search a pretend server" [code]="serverCode" [ts]="serverTs">
      <tng-select [options]="serverOptions()" optionLabel="name" optionValue="id" [filter]="true" [filterLocal]="false" virtualScroll [(ngModel)]="serverId" (filterChange)="search($event)" placeholder="Search 100,000 customers" ariaLabel="Customer" emptyFilterMessage="No customer matches" />
      <p class="muted" aria-live="polite">{{ serverNote() }}</p>
    </web-demo>

    <web-demo title="Autocomplete" [code]="acCode">
      <tng-autocomplete [suggestions]="hits()" field="name" [(ngModel)]="picked" (search)="onSearch($event)" [dropdown]="true" placeholder="Search a city" [forceSelection]="true" />
      <p class="muted">Model: <code>{{ pickedName() }}</code></p>
    </web-demo>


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

  protected readonly bigOptions = Array.from({ length: 100_000 }, (_, i) => ({ id: i + 1, name: `Item ${String(i + 1).padStart(6, '0')}` }));
  protected readonly bigId = signal<number | null>(null);
  protected readonly bigMany = signal<number[]>([]);

  // a pretend customer table behind a server
  private readonly customers = this.bigOptions.map((o) => ({ id: o.id, name: `Customer ${o.name.slice(5)}` }));
  protected readonly serverOptions = signal(this.customers.slice(0, 50));
  protected readonly serverId = signal<number | null>(null);
  protected readonly serverNote = signal('Type in the search box to ask the server.');
  private timer: ReturnType<typeof setTimeout> | null = null;
  protected search(q: string): void {
    if (this.timer) clearTimeout(this.timer);
    this.serverNote.set('Searching...');
    this.timer = setTimeout(() => {
      const text = q.trim().toLowerCase();
      const hits = text ? this.customers.filter((c) => c.name.toLowerCase().includes(text)) : this.customers;
      this.serverOptions.set(hits.slice(0, 50));
      this.serverNote.set(`${hits.length.toLocaleString()} matches, showing ${Math.min(50, hits.length)}.`);
    }, 300);
  }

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

  protected readonly bigCode = `<tng-select [options]="options" optionLabel="name" optionValue="id" virtualScroll [filter]="true" [(ngModel)]="id" />
<tng-multi-select [options]="options" optionLabel="name" optionValue="id" virtualScroll [filter]="true" [(ngModel)]="ids" />`;
  protected readonly bigTs = `options = Array.from({ length: 100_000 }, (_, i) => ({ id: i + 1, name: 'Item ' + String(i + 1).padStart(6, '0') }));
// itemSize (default 36) must match the real row height; use scrollHeight to change how tall the list is.`;
  protected readonly serverCode = `<tng-select
  [options]="options()" optionLabel="name" optionValue="id"
  [filter]="true" [filterLocal]="false"
  (filterChange)="search($event)" />`;
  protected readonly serverTs = `search(text: string) {
  this.api.customers({ q: text, take: 50 }).subscribe((rows) => this.options.set(rows));
}`;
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
