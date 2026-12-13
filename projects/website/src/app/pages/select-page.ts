import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngAutocomplete, TngAutocompleteSearch, TngMultiSelect, TngSelect } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './select-page.en.json';

registerEn('select', en);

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
  imports: [TngSelect, TngMultiSelect, TngAutocomplete, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'select.title' | t }}</h1>
    <p class="lead" [tHtml]="'select.lead'"></p>

    <web-demo [title]="'select.demos.select.title' | t" [code]="selectCode">
      <tng-select [options]="cities" optionLabel="name" [(ngModel)]="city" [placeholder]="'select.demos.select.pickCity' | t" [showClear]="true" />
      <tng-select [options]="cities" optionLabel="name" optionValue="code" [filter]="true" [(ngModel)]="code" [placeholder]="'select.demos.select.withSearch' | t" />
      <tng-select [options]="cities" optionLabel="name" [disabled]="true" [placeholder]="'select.demos.select.disabled' | t" />
      <p class="muted" [tHtml]="'select.demos.select.status'" [tHtmlParams]="{ city: city()?.name ?? ('select.none' | t), code: code() ?? ('select.none' | t) }"></p>
    </web-demo>

    <web-demo [title]="'select.demos.grouped.title' | t" [code]="groupCode">
      <tng-select [options]="groups" [group]="true" optionLabel="name" [(ngModel)]="grouped" [placeholder]="'select.demos.grouped.grouped' | t" />
      <tng-select [options]="cities" optionLabel="name" [(ngModel)]="custom" [placeholder]="'select.demos.grouped.custom' | t">
        <ng-template #item let-c><b>{{ c.code }}</b>&nbsp;{{ c.name }}<small class="muted">&nbsp;· {{ c.country }}</small></ng-template>
      </tng-select>
    </web-demo>

    <web-demo [title]="'select.demos.multi.title' | t" [code]="multiCode">
      <tng-multi-select [options]="cities" optionLabel="name" [(ngModel)]="many" [placeholder]="'select.demos.multi.placeholder' | t" [filter]="true" [showClear]="true" [maxChips]="3" />
      <p class="muted">{{ 'select.demos.multi.selected' | t: { count: many().length } }}</p>
    </web-demo>

    <h2>{{ 'select.large.heading' | t }}</h2>
    <p class="lead" [tHtml]="'select.large.lead'"></p>
    <web-demo [title]="'select.large.title' | t" [code]="bigCode" [ts]="bigTs">
      <tng-select [options]="bigOptions" optionLabel="name" optionValue="id" virtualScroll [filter]="true" [(ngModel)]="bigId" [placeholder]="'select.large.pickOne' | t" [ariaLabel]="'select.large.oneOf' | t" />
      <tng-multi-select [options]="bigOptions" optionLabel="name" optionValue="id" virtualScroll [filter]="true" [maxChips]="2" [(ngModel)]="bigMany" [placeholder]="'select.large.pickSeveral' | t" [ariaLabel]="'select.large.severalOf' | t" />
      <p class="muted" [tHtml]="'select.large.status'" [tHtmlParams]="{ id: bigId() ?? ('select.none' | t), count: bigMany().length }"></p>
    </web-demo>

    <h3>{{ 'select.server.heading' | t }}</h3>
    <p class="lead" [tHtml]="'select.server.lead'"></p>
    <web-demo [title]="'select.server.title' | t" [code]="serverCode" [ts]="serverTs">
      <tng-select [options]="serverOptions()" optionLabel="name" optionValue="id" [filter]="true" [filterLocal]="false" virtualScroll [(ngModel)]="serverId" (filterChange)="search($event)" [placeholder]="'select.server.placeholder' | t" [ariaLabel]="'select.server.ariaLabel' | t" [emptyFilterMessage]="'select.server.emptyFilter' | t" />
      <p class="muted" aria-live="polite">{{ serverNote().key | t: serverNote().params }}</p>
    </web-demo>

    <web-demo [title]="'select.demos.autocomplete.title' | t" [code]="acCode">
      <tng-autocomplete [suggestions]="hits()" field="name" [(ngModel)]="picked" (search)="onSearch($event)" [dropdown]="true" [placeholder]="'select.demos.autocomplete.placeholder' | t" [forceSelection]="true" />
      <p class="muted" [tHtml]="'select.demos.autocomplete.model'" [tHtmlParams]="{ name: picked() ? pickedName() : ('select.none' | t) }"></p>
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
  protected readonly serverNote = signal<{ key: string; params?: Record<string, string | number> }>({ key: 'select.server.hint' });
  private timer: ReturnType<typeof setTimeout> | null = null;
  protected search(q: string): void {
    if (this.timer) clearTimeout(this.timer);
    this.serverNote.set({ key: 'select.server.searching' });
    this.timer = setTimeout(() => {
      const text = q.trim().toLowerCase();
      const hits = text ? this.customers.filter((c) => c.name.toLowerCase().includes(text)) : this.customers;
      this.serverOptions.set(hits.slice(0, 50));
      this.serverNote.set({ key: 'select.server.matches', params: { total: hits.length.toLocaleString(), shown: Math.min(50, hits.length) } });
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
