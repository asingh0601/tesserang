import { Component, computed, inject, signal } from '@angular/core';
import { TNG_ADDR_COUNTRIES, tngDemoAddressProvider, TngAddrCountry, TngAddressBook, TngSavedAddress } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteI18n, SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './address-book-page.en.json';

registerEn('address-book', en);

@Component({
  imports: [TngAddressBook, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'address-book.title' | t }}</h1>
    <p class="lead" [tHtml]="'address-book.lead'"></p>

    <web-demo [title]="'address-book.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-address-book [(addresses)]="saved" [(selectedId)]="chosen" [maxAddresses]="5" (addressRemoved)="log('address-book.log.deleted', $event.label)" (addressAdded)="log('address-book.log.added', $event.label)" (defaultChanged)="log('address-book.log.default', $event.label)" />
      <p class="muted">{{ 'address-book.basic.deliveringTo' | t }} <strong>{{ chosenLabel() }}</strong>. {{ lastText() }}</p>
    </web-demo>

    <web-demo [title]="'address-book.lookup.title' | t" [code]="lookupCode" [ts]="lookupTs">
      <tng-address-book [(addresses)]="searchable" [provider]="provider" />
    </web-demo>

    <web-demo [title]="'address-book.empty.title' | t" [code]="emptyCode">
      <tng-address-book [(addresses)]="empty" [countries]="countries" defaultCountry="CH" [types]="types" [messages]="{ emptyTitle: 'No delivery points yet', add: 'New delivery point' }" />
    </web-demo>

    <web-demo [title]="'address-book.readonly.title' | t" [code]="readonlyCode">
      <tng-address-book [addresses]="saved()" [readonly]="true" [selectable]="false" [ariaLabel]="'address-book.readonly.label' | t" />
      <tng-address-book [addresses]="saved()" [disabled]="true" />
    </web-demo>

    <h2>{{ 'address-book.behaviour.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'address-book.behaviour.default'"></li>
      <li [tHtml]="'address-book.behaviour.form'"></li>
      <li [tHtml]="'address-book.behaviour.duplicate'"></li>
      <li [tHtml]="'address-book.behaviour.delete'"></li>
    </ul>

    <h2>{{ 'address-book.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'address-book.a11y.select'"></li>
      <li [tHtml]="'address-book.a11y.buttons'"></li>
      <li [tHtml]="'address-book.a11y.errors'"></li>
      <li [tHtml]="'address-book.a11y.layout'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.9rem; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class AddressBookPage {
  protected readonly saved = signal<TngSavedAddress[]>([
    { id: 'home', label: 'Home', type: 'home', recipient: 'Maya Chen', line1: '418 Maple Avenue', line2: 'Apt 3B', city: 'Portland', region: 'OR', postalCode: '97205', country: 'US', isDefault: true },
    { id: 'office', label: 'Office', type: 'work', line1: '221B Baker Street', city: 'London', region: '', postalCode: 'NW1 6XE', country: 'GB' },
    { id: 'depot', label: 'Warehouse', type: 'shipping', line1: 'Industriestrasse 12', city: 'Munich', region: 'Bavaria', postalCode: '80339', country: 'DE' },
  ]);
  protected readonly chosen = signal<string | null>('home');
  private readonly i18n = inject(SiteI18n);
  protected readonly last = signal<{ key: string; label: string } | null>(null);
  protected readonly lastText = computed(() => {
    const l = this.last();
    return l ? this.i18n.t(l.key, { label: l.label }) : '';
  });
  protected readonly chosenLabel = computed(() => this.saved().find((a) => a.id === this.chosen())?.label ?? this.i18n.t('address-book.nothingChosen'));

  protected readonly searchable = signal<TngSavedAddress[]>([]);
  protected readonly provider = tngDemoAddressProvider;

  protected readonly empty = signal<TngSavedAddress[]>([]);
  protected readonly countries: TngAddrCountry[] = [
    ...TNG_ADDR_COUNTRIES,
    { code: 'CH', name: 'Switzerland', regionLabel: 'Canton', regionRequired: false, postalLabel: 'Postal code', postalPattern: '^\\d{4}$', postalExample: '8001', lastLine: 'postal-city' },
  ];
  protected readonly types = [{ value: 'door', label: 'Front door' }, { value: 'locker', label: 'Parcel locker' }];

  protected log(key: string, label: string): void {
    this.last.set({ key, label });
  }

  protected readonly basicCode = `<tng-address-book
  [(addresses)]="saved"
  [(selectedId)]="chosen"
  [maxAddresses]="5"
  (addressAdded)="log('Added ' + $event.label)"
  (addressRemoved)="log('Deleted ' + $event.label)"
  (defaultChanged)="log($event.label + ' is the default')"
/>`;
  protected readonly basicTs = `import { signal } from '@angular/core';
import { TngAddressBook, TngSavedAddress } from 'tesserang';

saved = signal<TngSavedAddress[]>([
  { id: 'home', label: 'Home', type: 'home', line1: '418 Maple Avenue', city: 'Portland', region: 'OR', postalCode: '97205', country: 'US', isDefault: true },
]);
chosen = signal<string | null>('home');`;

  protected readonly lookupCode = `<tng-address-book [(addresses)]="searchable" [provider]="provider" />`;
  protected readonly lookupTs = `// Any address provider works, the same function as for tng-address-autocomplete:
provider: TngAddressProvider = (query, signal) => fetchSuggestions(query, signal);`;

  protected readonly emptyCode = `<tng-address-book
  [(addresses)]="empty"
  [countries]="countries"
  defaultCountry="CH"
  [types]="[{ value: 'door', label: 'Front door' }, { value: 'locker', label: 'Parcel locker' }]"
  [messages]="{ emptyTitle: 'No delivery points yet', add: 'New delivery point' }"
/>`;

  protected readonly readonlyCode = `<tng-address-book [addresses]="saved()" [readonly]="true" [selectable]="false" ariaLabel="Billing addresses" />
<tng-address-book [addresses]="saved()" [disabled]="true" />`;
}
