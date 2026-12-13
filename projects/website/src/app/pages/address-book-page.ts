import { Component, computed, signal } from '@angular/core';
import { TNG_ADDR_COUNTRIES, tngDemoAddressProvider, TngAddrCountry, TngAddressBook, TngSavedAddress } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngAddressBook, DemoBlock],
  template: `
    <h1>Address book</h1>
    <p class="lead">
      Saved addresses as cards. Pick one, add, edit and delete through a dialog whose labels follow the country (State and ZIP code,
      Province and Postal code, County and Postcode), set a default, and get a warning when the same address is saved twice.
      Bind <code>[(addresses)]</code> and <code>[(selectedId)]</code>.
    </p>

    <web-demo title="Choose a delivery address" [code]="basicCode" [ts]="basicTs">
      <tng-address-book [(addresses)]="saved" [(selectedId)]="chosen" [maxAddresses]="5" (addressRemoved)="log('Deleted ' + $event.label)" (addressAdded)="log('Added ' + $event.label)" (defaultChanged)="log($event.label + ' is the default')" />
      <p class="muted">Delivering to: <strong>{{ chosenLabel() }}</strong>. {{ last() }}</p>
    </web-demo>

    <web-demo title="Address search in the form" [code]="lookupCode" [ts]="lookupTs">
      <tng-address-book [(addresses)]="searchable" [provider]="provider" />
    </web-demo>

    <web-demo title="Empty state, your own countries and labels" [code]="emptyCode">
      <tng-address-book [(addresses)]="empty" [countries]="countries" defaultCountry="CH" [types]="types" [messages]="{ emptyTitle: 'No delivery points yet', add: 'New delivery point' }" />
    </web-demo>

    <web-demo title="Read only and disabled" [code]="readonlyCode">
      <tng-address-book [addresses]="saved()" [readonly]="true" [selectable]="false" ariaLabel="Billing addresses" />
      <tng-address-book [addresses]="saved()" [disabled]="true" />
    </web-demo>

    <h2>Behaviour</h2>
    <ul>
      <li>Exactly one address is the default. The first one saved becomes it; deleting the default promotes the first that is left; making another the default clears the flag on the rest. The list is tidied when it is bound: addresses without an id get one.</li>
      <li>The form checks required fields and the postal code of the chosen country (built in: US, CA, GB, AU, DE, FR, NL, IN). Pass <code>countries</code> to use your own, with a <code>postalPattern</code> per country; a country without one accepts any postal code.</li>
      <li>An address with the same street, city, postal code and country as a saved one is flagged under the form. It is a warning only; the user may still save.</li>
      <li>Delete always asks first. <code>maxAddresses</code> turns the Add button off at the limit and says why.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>Selecting uses real radio buttons in a radio group named by <code>ariaLabel</code>: Tab enters the group, the arrow keys move and select, and the whole card is the click target. With <code>selectable</code> off the list is a plain list.</li>
      <li>Edit, Set as default and Delete are buttons whose spoken name includes the address label ("Edit Work"). The dialog traps focus, closes with Escape and returns focus to the button that opened it. After a delete focus moves to the Add button.</li>
      <li>Errors are tied to their field with <code>aria-describedby</code>; on a failed save focus moves to the first wrong field and a live region says so. Adds, edits, deletes and default changes are announced.</li>
      <li>Cards sit in a responsive grid and the form drops to one column on a phone; colours come from the theme tokens so dark mode follows.</li>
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
  protected readonly last = signal('');
  protected readonly chosenLabel = computed(() => this.saved().find((a) => a.id === this.chosen())?.label ?? 'nothing chosen');

  protected readonly searchable = signal<TngSavedAddress[]>([]);
  protected readonly provider = tngDemoAddressProvider;

  protected readonly empty = signal<TngSavedAddress[]>([]);
  protected readonly countries: TngAddrCountry[] = [
    ...TNG_ADDR_COUNTRIES,
    { code: 'CH', name: 'Switzerland', regionLabel: 'Canton', regionRequired: false, postalLabel: 'Postal code', postalPattern: '^\\d{4}$', postalExample: '8001', lastLine: 'postal-city' },
  ];
  protected readonly types = [{ value: 'door', label: 'Front door' }, { value: 'locker', label: 'Parcel locker' }];

  protected log(text: string): void {
    this.last.set(text + '.');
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
