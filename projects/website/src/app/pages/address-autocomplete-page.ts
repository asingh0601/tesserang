import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngAddress, TngAddressAutocomplete, TngAddressProvider, TngAddressSuggestion, TngCodeBlock, tngDemoAddressProvider } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './address-autocomplete-page.en.json';

registerEn('address-autocomplete', en);

const lines = (...l: string[]) => l.join('\n');

@Component({
  imports: [TngAddressAutocomplete, TngCodeBlock, FormsModule, ReactiveFormsModule, JsonPipe, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'address-autocomplete.title' | t }}</h1>
    <p class="lead" [tHtml]="'address-autocomplete.lead'"></p>

    <web-demo [title]="'address-autocomplete.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
        <tng-address-autocomplete [provider]="demo" [(ngModel)]="text" (addressSelected)="selected.set($event)" fluid placeholder="Try baker, tokyo or 1600" ariaLabel="Address" />
        <p class="muted">{{ 'address-autocomplete.demos.basic.text' | t }} <code>{{ text }}</code></p>
        <pre class="out">{{ selected() | json }}</pre>
        <p class="muted">{{ 'address-autocomplete.demos.basic.note' | t }}</p>
      </div>
    </web-demo>

    <web-demo [title]="'address-autocomplete.demos.reactive.title' | t" [code]="reactiveCode" [ts]="reactiveTs">
      <div class="stack">
        <tng-address-autocomplete [provider]="demo" [formControl]="street" [minChars]="2" [invalid]="street.touched && street.invalid" fluid placeholder="Start typing a street" ariaLabel="Delivery address" (addressSelected)="onPick($event)">
          <ng-template #item let-s>
            <strong>{{ s.address.line1 }}</strong>
            <small class="muted">{{ s.address.city }}, {{ s.address.country }}</small>
          </ng-template>
        </tng-address-autocomplete>
        @if (street.touched && street.invalid) {
          <p class="err">{{ 'address-autocomplete.demos.reactive.error' | t }}</p>
        }
        <div class="fields">
          <label>{{ 'address-autocomplete.demos.reactive.city' | t }} <input class="plain" [value]="picked()?.city ?? ''" readonly /></label>
          <label>{{ 'address-autocomplete.demos.reactive.postalCode' | t }} <input class="plain" [value]="picked()?.postalCode ?? ''" readonly /></label>
          <label>{{ 'address-autocomplete.demos.reactive.country' | t }} <input class="plain" [value]="picked()?.country ?? ''" readonly /></label>
          <label>{{ 'address-autocomplete.demos.reactive.coordinates' | t }} <input class="plain" [value]="coords()" readonly /></label>
        </div>
      </div>
    </web-demo>

    <web-demo [title]="'address-autocomplete.demos.states.title' | t" [code]="statesCode">
      <div class="stack">
        <label class="field">{{ 'address-autocomplete.demos.states.slow' | t }} <tng-address-autocomplete [provider]="slow" [debounce]="100" fluid placeholder="Type three letters" ariaLabel="Slow provider" /></label>
        <label class="field">{{ 'address-autocomplete.demos.states.empty' | t }} <tng-address-autocomplete [provider]="empty" [debounce]="100" fluid placeholder="Type three letters" ariaLabel="Empty provider" /></label>
        <label class="field">{{ 'address-autocomplete.demos.states.failing' | t }} <tng-address-autocomplete [provider]="failing" [debounce]="100" fluid placeholder="Type three letters" ariaLabel="Failing provider" /></label>
        <label class="field">{{ 'address-autocomplete.demos.states.disabled' | t }} <tng-address-autocomplete [provider]="demo" disabled fluid ariaLabel="Disabled" /></label>
        <label class="field">{{ 'address-autocomplete.demos.states.small' | t }} <tng-address-autocomplete [provider]="demo" tngSize="small" fluid ariaLabel="Small" /></label>
        <label class="field">{{ 'address-autocomplete.demos.states.large' | t }} <tng-address-autocomplete [provider]="demo" tngSize="large" fluid ariaLabel="Large" /></label>
      </div>
    </web-demo>

    <h2>{{ 'address-autocomplete.provider.heading' | t }}</h2>
    <p [tHtml]="'address-autocomplete.provider.intro'"></p>
    <h3>{{ 'address-autocomplete.provider.nominatim' | t }}</h3>
    <tng-code-block [code]="nominatimCode" language="ts" />
    <h3>{{ 'address-autocomplete.provider.mapbox' | t }}</h3>
    <tng-code-block [code]="mapboxCode" language="ts" />
    <h3>{{ 'address-autocomplete.provider.google' | t }}</h3>
    <tng-code-block [code]="googleCode" language="ts" />

    <h2>{{ 'address-autocomplete.notes.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'address-autocomplete.notes.limits'"></li>
      <li [tHtml]="'address-autocomplete.notes.model'"></li>
      <li [tHtml]="'address-autocomplete.notes.searchError'"></li>
    </ul>

    <h2>{{ 'address-autocomplete.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'address-autocomplete.a11y.combobox'"></li>
      <li [tHtml]="'address-autocomplete.a11y.keys'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); margin: 0; font-size: 0.9rem; overflow-wrap: anywhere; }
    small.muted { display: block; font-size: 0.85em; }
    .err { color: var(--tng-danger); margin: 0; font-size: 0.9rem; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; align-items: flex-start; width: 100%; max-width: 32rem; }
    .field { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.85rem; color: var(--tng-text-muted); width: 100%; }
    .fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 0.6rem; width: 100%; font-size: 0.8rem; color: var(--tng-text-muted); }
    .fields label { display: flex; flex-direction: column; gap: 0.2rem; min-width: 0; }
    .plain { font: inherit; width: 100%; box-sizing: border-box; height: var(--tng-control-height); padding: 0 0.75rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface-raised); color: var(--tng-text); }
    .out { margin: 0; width: 100%; padding: 0.6rem 0.8rem; border-radius: 8px; background: var(--tng-surface-raised); font-size: 0.8rem; overflow: auto; }
    h3 { margin: 1.25rem 0 0.4rem; font-size: 1rem; }
  `,
})
export class AddressAutocompletePage {
  protected text = '';
  protected readonly selected = signal<TngAddress | null>(null);
  protected readonly picked = signal<TngAddress | null>(null);
  protected readonly street = new FormControl('', { nonNullable: true, validators: [Validators.required] });

  protected readonly demo: TngAddressProvider = (q, s) => tngDemoAddressProvider(q, s, 300);
  protected readonly slow: TngAddressProvider = (q, s) => tngDemoAddressProvider(q, s, 2000);
  protected readonly empty: TngAddressProvider = () => Promise.resolve([] as TngAddressSuggestion[]);
  protected readonly failing: TngAddressProvider = () => Promise.reject(new Error('Provider offline'));

  protected onPick(a: TngAddress): void {
    this.picked.set(a);
  }
  protected coords(): string {
    const a = this.picked();
    return a?.lat !== undefined && a?.lng !== undefined ? `${a.lat}, ${a.lng}` : '';
  }

  protected readonly basicCode = `<tng-address-autocomplete
  [provider]="provider"
  [(ngModel)]="text"
  (addressSelected)="selected.set($event)"
  fluid placeholder="Start typing an address" ariaLabel="Address" />`;
  protected readonly basicTs = lines(
    "import { TngAddress, TngAddressAutocomplete, tngDemoAddressProvider } from 'tesserang';",
    '',
    "@Component({ imports: [TngAddressAutocomplete, FormsModule], templateUrl: './shipping.html' })",
    'export class Shipping {',
    "  text = '';",
    '  selected = signal<TngAddress | null>(null);',
    '  // your own function with the same shape talks to your service; this one filters a fake list',
    '  provider: TngAddressProvider = (query, signal) => tngDemoAddressProvider(query, signal);',
    '}',
  );
  protected readonly reactiveCode = `<tng-address-autocomplete [provider]="provider" [formControl]="street" [minChars]="2" (addressSelected)="onPick($event)">
  <ng-template #item let-s>
    <strong>{{ s.address.line1 }}</strong>
    <small>{{ s.address.city }}, {{ s.address.country }}</small>
  </ng-template>
</tng-address-autocomplete>`;
  protected readonly reactiveTs = lines(
    "street = new FormControl('', { nonNullable: true, validators: [Validators.required] });",
    '',
    'onPick(a: TngAddress) {',
    '  // { line1, line2?, city, region, postalCode, country, lat?, lng?, formatted }',
    '  this.form.patchValue({ city: a.city, postalCode: a.postalCode, country: a.country });',
    '}',
  );
  protected readonly statesCode = lines(
    '<tng-address-autocomplete [provider]="slow" [debounce]="100" />   <!-- spinner and aria-busy -->',
    '<tng-address-autocomplete [provider]="empty" />                    <!-- "No addresses found" -->',
    '<tng-address-autocomplete [provider]="failing" (searchError)="log($event)" />',
    '',
    '<!-- Signal Forms -->',
    '<tng-address-autocomplete [provider]="provider" [formField]="f.address" />',
  );

  protected readonly nominatimCode = lines(
    '// Your own Nominatim server: https://nominatim.example.com (the public server forbids autocomplete use)',
    'export const nominatimProvider: TngAddressProvider = async (query, signal) => {',
    "  const url = 'https://nominatim.example.com/search?format=jsonv2&addressdetails=1&limit=8&q=' + encodeURIComponent(query);",
    '  const res = await fetch(url, { signal });',
    "  if (!res.ok) throw new Error('Nominatim ' + res.status);",
    '  const rows: any[] = await res.json();',
    '  return rows.map((r) => ({',
    '    id: String(r.place_id),',
    '    address: {',
    "      line1: [r.address.house_number, r.address.road].filter(Boolean).join(' ') || r.name || r.display_name,",
    "      city: r.address.city ?? r.address.town ?? r.address.village ?? '',",
    "      region: r.address.state ?? '',",
    "      postalCode: r.address.postcode ?? '',",
    "      country: r.address.country ?? '',",
    '      lat: +r.lat,',
    '      lng: +r.lon,',
    '      formatted: r.display_name,',
    '    },',
    '  }));',
    '};',
  );
  protected readonly mapboxCode = lines(
    '// Use a URL-restricted public token, or call Mapbox from your own server',
    'export const mapboxProvider = (token: string): TngAddressProvider => async (query, signal) => {',
    "  const url = 'https://api.mapbox.com/search/geocode/v6/forward?autocomplete=true&limit=8&types=address&q=' + encodeURIComponent(query) + '&access_token=' + token;",
    '  const res = await fetch(url, { signal });',
    "  if (!res.ok) throw new Error('Mapbox ' + res.status);",
    '  const body = await res.json();',
    '  return body.features.map((f: any) => ({',
    '    id: f.id,',
    '    address: {',
    "      line1: f.properties.name,",
    "      city: f.properties.context.place?.name ?? '',",
    "      region: f.properties.context.region?.region_code ?? '',",
    "      postalCode: f.properties.context.postcode?.name ?? '',",
    "      country: f.properties.context.country?.name ?? '',",
    '      lat: f.properties.coordinates.latitude,',
    '      lng: f.properties.coordinates.longitude,',
    '      formatted: f.properties.full_address,',
    '    },',
    '  }));',
    '};',
  );
  protected readonly googleCode = lines(
    '// Browser keys can be abused; ask Google through a small endpoint of your own that holds the key.',
    'export const googleProvider: TngAddressProvider = async (query, signal) => {',
    "  const res = await fetch('/api/places/autocomplete?q=' + encodeURIComponent(query), { signal });",
    "  if (!res.ok) throw new Error('Places ' + res.status);",
    '  // your endpoint calls places:autocomplete, then Place Details for the picked place; map to TngAddress here',
    '  const rows: any[] = await res.json();',
    '  return rows.map((r) => ({ id: r.placeId, label: r.mainText, secondary: r.secondaryText, address: r.address }));',
    '};',
    '',
    '// An Observable works as well:  provider = (q) => this.http.get<TngAddressSuggestion[]>("/api/address", { params: { q } });',
    '// (HttpClient cancels the request when the component unsubscribes, which happens when a newer query starts.)',
  );
}
