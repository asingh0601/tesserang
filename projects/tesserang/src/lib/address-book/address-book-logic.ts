/** One saved address in an address book. */
export interface TngSavedAddress {
  /** Stable identifier; generated when you leave it out. */
  id: string;
  /** Short name the user gives it, for example "Home" or "Head office". */
  label: string;
  /** What it is for: a value from the `types` input, for example `home` or `billing`. */
  type?: string;
  /** Who the address belongs to or who receives mail there. */
  recipient?: string;
  /** Street and number. */
  line1: string;
  /** Apartment, suite or other second line. */
  line2?: string;
  city: string;
  /** State, province or region. */
  region: string;
  postalCode: string;
  /** Country code from the `countries` input, for example `US`. */
  country: string;
  /** The address used when none is chosen; at most one address is the default. */
  isDefault?: boolean;
}

/** How one country's address form looks: its labels and the rules for its postal code. */
export interface TngAddrCountry {
  /** Two letter code stored in the address. */
  code: string;
  /** Name shown in the country list. */
  name: string;
  /** Label of the state or province box, for example "State" or "County". */
  regionLabel: string;
  /** Whether the region must be filled in. */
  regionRequired: boolean;
  /** Label of the postal code box, for example "ZIP code" or "Postcode". */
  postalLabel: string;
  /** Pattern a postal code must match; leave out to accept any non-empty text. */
  postalPattern?: string;
  /** Example shown as the placeholder of the postal code box. */
  postalExample?: string;
  /** Order of the last line: `city-region-postal` (default), `postal-city` (for example Germany) or `city-postal`. */
  lastLine?: 'city-region-postal' | 'postal-city' | 'city-postal';
}

/** A small built-in set of countries. Pass your own list to the `countries` input to replace it. */
export const TNG_ADDR_COUNTRIES: readonly TngAddrCountry[] = [
  { code: 'US', name: 'United States', regionLabel: 'State', regionRequired: true, postalLabel: 'ZIP code', postalPattern: '^\\d{5}(-\\d{4})?$', postalExample: '94105' },
  { code: 'CA', name: 'Canada', regionLabel: 'Province', regionRequired: true, postalLabel: 'Postal code', postalPattern: '^[A-Za-z]\\d[A-Za-z][ -]?\\d[A-Za-z]\\d$', postalExample: 'K1A 0B1' },
  { code: 'GB', name: 'United Kingdom', regionLabel: 'County', regionRequired: false, postalLabel: 'Postcode', postalPattern: '^[A-Za-z]{1,2}\\d[A-Za-z\\d]?\\s?\\d[A-Za-z]{2}$', postalExample: 'SW1A 1AA', lastLine: 'city-postal' },
  { code: 'AU', name: 'Australia', regionLabel: 'State or territory', regionRequired: true, postalLabel: 'Postcode', postalPattern: '^\\d{4}$', postalExample: '2000' },
  { code: 'DE', name: 'Germany', regionLabel: 'State', regionRequired: false, postalLabel: 'Postal code', postalPattern: '^\\d{5}$', postalExample: '10115', lastLine: 'postal-city' },
  { code: 'FR', name: 'France', regionLabel: 'Region', regionRequired: false, postalLabel: 'Postal code', postalPattern: '^\\d{5}$', postalExample: '75001', lastLine: 'postal-city' },
  { code: 'NL', name: 'Netherlands', regionLabel: 'Province', regionRequired: false, postalLabel: 'Postal code', postalPattern: '^\\d{4}\\s?[A-Za-z]{2}$', postalExample: '1012 AB', lastLine: 'postal-city' },
  { code: 'IN', name: 'India', regionLabel: 'State', regionRequired: true, postalLabel: 'PIN code', postalPattern: '^\\d{6}$', postalExample: '560001' },
];

/** The fields that can have an error. */
export type TngAddrField = 'label' | 'line1' | 'city' | 'region' | 'postalCode' | 'country';

/** Which fields are wrong and why: `required` (empty) or `invalid` (does not match the postal pattern). */
export type TngAddrErrors = Partial<Record<TngAddrField, 'required' | 'invalid'>>;

let counter = 0;
/** A new unique id for an address. */
export function tngAddrNewId(): string {
  counter += 1;
  return `addr-${Date.now().toString(36)}-${counter}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Finds a country by code or by name (case-insensitive), or undefined. */
export function tngAddrCountry(countries: readonly TngAddrCountry[], codeOrName: string | null | undefined): TngAddrCountry | undefined {
  const k = (codeOrName ?? '').trim().toLowerCase();
  if (!k) return undefined;
  return countries.find((c) => c.code.toLowerCase() === k) ?? countries.find((c) => c.name.toLowerCase() === k);
}

const clean = (s: string | null | undefined) => (s ?? '').normalize('NFKC').toLowerCase().replace(/[.,;#]/g, ' ').replace(/\s+/g, ' ').trim();

/** A comparison key of an address: lower case, punctuation and extra spaces removed. Two addresses with the same key are duplicates. */
export function tngAddrKey(a: Pick<TngSavedAddress, 'line1' | 'line2' | 'city' | 'region' | 'postalCode' | 'country'>): string {
  return [a.line1, a.line2, a.city, a.region, a.postalCode, a.country].map(clean).join('|');
}

/** The saved address that has the same street, city, postal code and country as `a` (ignoring `ignoreId`), or undefined. */
export function tngAddrFindDuplicate(list: readonly TngSavedAddress[], a: TngSavedAddress, ignoreId?: string | null): TngSavedAddress | undefined {
  const key = tngAddrKey(a);
  if (!clean(a.line1)) return undefined;
  return list.find((x) => x.id !== ignoreId && tngAddrKey(x) === key);
}

/** Checks an address against its country's rules; returns the fields with a problem (empty object when it is fine). */
export function tngAddrValidate(a: Partial<TngSavedAddress>, countries: readonly TngAddrCountry[]): TngAddrErrors {
  const e: TngAddrErrors = {};
  const c = tngAddrCountry(countries, a.country);
  if (!(a.label ?? '').trim()) e.label = 'required';
  if (!(a.line1 ?? '').trim()) e.line1 = 'required';
  if (!(a.city ?? '').trim()) e.city = 'required';
  if (!a.country) e.country = 'required';
  if (c?.regionRequired && !(a.region ?? '').trim()) e.region = 'required';
  const postal = (a.postalCode ?? '').trim();
  if (!postal) e.postalCode = 'required';
  else if (c?.postalPattern) {
    try {
      if (!new RegExp(c.postalPattern).test(postal)) e.postalCode = 'invalid';
    } catch {
      /* a broken pattern accepts everything */
    }
  }
  return e;
}

/** The lines of an address for display: street, second line, the city line in the country's order, and the country name. */
export function tngAddrLines(a: TngSavedAddress, countries: readonly TngAddrCountry[]): string[] {
  const c = tngAddrCountry(countries, a.country);
  const order = c?.lastLine ?? 'city-region-postal';
  const city = (a.city ?? '').trim();
  const region = (a.region ?? '').trim();
  const postal = (a.postalCode ?? '').trim();
  let last: string;
  if (order === 'postal-city') last = [postal, city].filter(Boolean).join(' ');
  else if (order === 'city-postal') last = [city, postal].filter(Boolean).join(' ');
  else last = [[city, region].filter(Boolean).join(', '), postal].filter(Boolean).join(' ');
  return [a.line1, a.line2, last, c?.name ?? a.country].map((s) => (s ?? '').trim()).filter(Boolean);
}

/** Makes a list safe to show: every entry has an id (generated when missing or repeated), at most one is the default, and the first becomes the default when none is. */
export function tngAddrNormalize(list: readonly TngSavedAddress[] | null | undefined): TngSavedAddress[] {
  const seen = new Set<string>();
  let hasDefault = false;
  const out = (Array.isArray(list) ? list : []).filter((a) => a && typeof a === 'object').map((a) => {
    let id = typeof a.id === 'string' && a.id ? a.id : tngAddrNewId();
    while (seen.has(id)) id = tngAddrNewId();
    seen.add(id);
    const isDefault = !!a.isDefault && !hasDefault;
    if (isDefault) hasDefault = true;
    return { ...a, id, isDefault };
  });
  if (out.length && !hasDefault) out[0] = { ...out[0], isDefault: true };
  return out;
}

/** Makes one address the default and clears the flag on the others. An unknown id changes nothing. */
export function tngAddrSetDefault(list: readonly TngSavedAddress[], id: string): TngSavedAddress[] {
  if (!list.some((a) => a.id === id)) return [...list];
  return list.map((a) => (a.isDefault === (a.id === id) ? a : { ...a, isDefault: a.id === id }));
}

/** Removes an address; when it was the default the first remaining one becomes the default. */
export function tngAddrRemove(list: readonly TngSavedAddress[], id: string): TngSavedAddress[] {
  const next = list.filter((a) => a.id !== id);
  return tngAddrNormalize(next);
}

/** Adds an address or replaces the one with the same id. A new default clears the flag on the others; the first address ever added is the default. */
export function tngAddrUpsert(list: readonly TngSavedAddress[], entry: TngSavedAddress): TngSavedAddress[] {
  const exists = list.some((a) => a.id === entry.id);
  const next = exists ? list.map((a) => (a.id === entry.id ? entry : a)) : [...list, entry];
  const withFlag = entry.isDefault ? next.map((a) => (a.id === entry.id ? a : a.isDefault ? { ...a, isDefault: false } : a)) : next;
  return tngAddrNormalize(withFlag);
}
