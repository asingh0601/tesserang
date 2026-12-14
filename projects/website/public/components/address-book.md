# Address book

> Pick, add, edit and delete saved addresses, with a default address.

- Docs page: https://tesserang.dev/address-book
- Category: Form
- Selectors: `tng-address-book`
- Classes: `TngAddressBook`
- Import from: `tesserang`

## When to use

Use address book when you need this: pick, add, edit and delete saved addresses, with a default address.

## When not to use

If this is not quite what you need, look at: [Address autocomplete](https://tesserang.dev/components/address-autocomplete.md) (suggest addresses from any provider you plug in); [Range slider](https://tesserang.dev/components/date-range-slider.md) (pick a number or date range by dragging two handles); [Form wizard with autosave](https://tesserang.dev/components/form-wizard.md) (a multi step form with per step validation, draft autosave and a saved status indicator); [Permission tags](https://tesserang.dev/components/permission-tags.md) (edit a set of permissions as tags with grouped suggestions and implied permissions).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngAddressBook } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-address-book [(addresses)]="saved" [(selectedId)]="shipTo" [maxAddresses]="5" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngAddressBook } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngAddressBook],
  template: `
    <tng-address-book [(addresses)]="saved" [(selectedId)]="shipTo" [maxAddresses]="5" />
  `,
})
export class Example {
  protected readonly saved = signal<any>(null); // set the initial value
  protected readonly shipTo = signal<any>(null); // set the initial value
}
```

## More examples

### address-book.basic.title

```html
<tng-address-book
  [(addresses)]="saved"
  [(selectedId)]="chosen"
  [maxAddresses]="5"
  (addressAdded)="log('Added ' + $event.label)"
  (addressRemoved)="log('Deleted ' + $event.label)"
  (defaultChanged)="log($event.label + ' is the default')"
/>
```

```ts
import { signal } from '@angular/core';
import { TngAddressBook, TngSavedAddress } from 'tesserang';

saved = signal<TngSavedAddress[]>([
  { id: 'home', label: 'Home', type: 'home', line1: '418 Maple Avenue', city: 'Portland', region: 'OR', postalCode: '97205', country: 'US', isDefault: true },
]);
chosen = signal<string | null>('home');
```

### address-book.lookup.title

```html
<tng-address-book [(addresses)]="searchable" [provider]="provider" />
```

```ts
// Any address provider works, the same function as for tng-address-autocomplete:
provider: TngAddressProvider = (query, signal) => fetchSuggestions(query, signal);
```

### address-book.empty.title

```html
<tng-address-book
  [(addresses)]="empty"
  [countries]="countries"
  defaultCountry="CH"
  [types]="[{ value: 'door', label: 'Front door' }, { value: 'locker', label: 'Parcel locker' }]"
  [messages]="{ emptyTitle: 'No delivery points yet', add: 'New delivery point' }"
/>
```

### address-book.readonly.title

```html
<tng-address-book [addresses]="saved()" [readonly]="true" [selectable]="false" ariaLabel="Billing addresses" />
<tng-address-book [addresses]="saved()" [disabled]="true" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngAddressBook (`tng-address-book`)

Import: `import { TngAddressBook } from 'tesserang';`

A list of saved addresses shown as cards. Pick one with the radio buttons (`[(selectedId)]`), add, edit and delete through a dialog whose labels follow the country (State and ZIP code, Province and Postal code, County and Postcode...), mark one as the default, and get a warning when an address is already saved. Ships eight countries; pass your own to `countries`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `countries` | `readonly TngAddrCountry[]` | `TNG_ADDR_COUNTRIES` | Countries and their labels and postal rules; replaces the built-in set. |
| `types` | `readonly TngAddrType[]` | `DEFAULT_TYPES` | Address types offered in the form. |
| `defaultCountry` | `string` | `'US'` | Country code preselected for a new address. |
| `selectable` | `boolean` | `true` | Lets the user choose one address (radio buttons). |
| `readonly` | `boolean` | `false` | Shows the addresses without add, edit, delete and default controls (choosing still works unless disabled). |
| `disabled` | `boolean` | `false` | Disables every control. |
| `maxAddresses` | `number, unknown` | `null` | Most addresses the user can save; leave empty for no limit. |
| `provider` | `TngAddressProvider` |  | Your address lookup (as for `tng-address-autocomplete`); when set the form starts with a search box that fills the fields. |
| `ariaLabel` | `string` |  | Accessible name of the list. |
| `messages` | `Partial<TngAddressBookMessages>` | `{}` | Texts of the address book; set only the ones you want to translate. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(addresses)]` | `TngSavedAddress[]` | `[]` | The saved addresses (two-way). The list is tidied: every address gets an id and exactly one is the default. |
| `[(selectedId)]` | `string` | `null` | The id of the chosen address (two-way); null when none is chosen. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(addressAdded)` | `TngSavedAddress` | Emits the address after it was added. |
| `(addressUpdated)` | `TngSavedAddress` | Emits the address after it was edited. |
| `(addressRemoved)` | `TngSavedAddress` | Emits the address after it was deleted. |
| `(defaultChanged)` | `TngSavedAddress` | Emits the address that became the default. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `startAdd` | `(): void` | Opens the form for a new address. |
| `startEdit` | `(a: TngSavedAddress): void` | Opens the form for an existing address. |
| `makeDefault` | `(a: TngSavedAddress): void` | Makes an address the default. |
| `askDelete` | `(a: TngSavedAddress): void` | Asks the user to confirm deleting an address. |
| `select` | `(id: string): void` | Chooses an address. |

## Related

- [Address autocomplete](https://tesserang.dev/components/address-autocomplete.md): Suggest addresses from any provider you plug in.
- [Range slider](https://tesserang.dev/components/date-range-slider.md): Pick a number or date range by dragging two handles.
- [Form wizard with autosave](https://tesserang.dev/components/form-wizard.md): A multi step form with per step validation, draft autosave and a saved status indicator.
- [Permission tags](https://tesserang.dev/components/permission-tags.md): Edit a set of permissions as tags with grouped suggestions and implied permissions.

---

Source of truth: https://tesserang.dev/address-book (this file is generated by `tools/gen-llm.mjs`).
