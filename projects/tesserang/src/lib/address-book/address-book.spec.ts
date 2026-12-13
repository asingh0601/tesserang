import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngAddressBook } from './address-book';
import {
  TNG_ADDR_COUNTRIES,
  TngSavedAddress,
  tngAddrFindDuplicate,
  tngAddrKey,
  tngAddrLines,
  tngAddrNormalize,
  tngAddrRemove,
  tngAddrSetDefault,
  tngAddrUpsert,
  tngAddrValidate,
} from './address-book-logic';

const home: TngSavedAddress = { id: 'h', label: 'Home', type: 'home', line1: '12 Oak Street', city: 'Springfield', region: 'IL', postalCode: '62704', country: 'US', isDefault: true };
const work: TngSavedAddress = { id: 'w', label: 'Work', type: 'work', line1: '1 Market Square', line2: 'Floor 4', city: 'London', region: '', postalCode: 'SW1A 1AA', country: 'GB' };

describe('address logic', () => {
  it('validates required fields and the postal code of the chosen country', () => {
    expect(tngAddrValidate(home, TNG_ADDR_COUNTRIES)).toEqual({});
    expect(tngAddrValidate({}, TNG_ADDR_COUNTRIES)).toEqual({ label: 'required', line1: 'required', city: 'required', country: 'required', postalCode: 'required' });
    expect(tngAddrValidate({ ...home, postalCode: 'ABCDE' }, TNG_ADDR_COUNTRIES).postalCode).toBe('invalid');
    expect(tngAddrValidate({ ...home, region: ' ' }, TNG_ADDR_COUNTRIES).region).toBe('required');
    expect(tngAddrValidate({ ...work, region: '' }, TNG_ADDR_COUNTRIES)).toEqual({});
    expect(tngAddrValidate({ ...work, postalCode: '62704' }, TNG_ADDR_COUNTRIES).postalCode).toBe('invalid');
  });

  it('accepts any postal code for a country without a pattern, even a broken one', () => {
    const odd = [{ code: 'XX', name: 'Nowhere', regionLabel: 'Area', regionRequired: false, postalLabel: 'Code' }, { code: 'YY', name: 'Broken', regionLabel: 'R', regionRequired: false, postalLabel: 'C', postalPattern: '([' }];
    expect(tngAddrValidate({ ...home, country: 'XX', postalCode: '!!' }, odd)).toEqual({});
    expect(tngAddrValidate({ ...home, country: 'YY', postalCode: '!!' }, odd)).toEqual({});
    expect(tngAddrValidate({ ...home, country: 'ZZ' }, odd)).toEqual({});
  });

  it('formats the last line in the order of the country', () => {
    expect(tngAddrLines(home, TNG_ADDR_COUNTRIES)).toEqual(['12 Oak Street', 'Springfield, IL 62704', 'United States']);
    expect(tngAddrLines(work, TNG_ADDR_COUNTRIES)).toEqual(['1 Market Square', 'Floor 4', 'London SW1A 1AA', 'United Kingdom']);
    expect(tngAddrLines({ ...home, country: 'DE', region: '', postalCode: '10115', city: 'Berlin' }, TNG_ADDR_COUNTRIES)[1]).toBe('10115 Berlin');
    expect(tngAddrLines({ ...home, country: 'ZZ' }, TNG_ADDR_COUNTRIES).at(-1)).toBe('ZZ');
  });

  it('finds duplicates ignoring case, spacing and punctuation, and ignores the address being edited', () => {
    const same = { ...home, id: 'new', label: 'Copy', line1: '12  oak street.', city: 'SPRINGFIELD' };
    expect(tngAddrKey(same)).toBe(tngAddrKey(home));
    expect(tngAddrFindDuplicate([home, work], same)?.id).toBe('h');
    expect(tngAddrFindDuplicate([home, work], same, 'h')).toBeUndefined();
    expect(tngAddrFindDuplicate([home], { ...same, line1: '99 Other Road' })).toBeUndefined();
    expect(tngAddrFindDuplicate([home], { ...same, line1: '' })).toBeUndefined();
    expect(tngAddrFindDuplicate([], same)).toBeUndefined();
  });

  it('keeps exactly one default and generates missing or repeated ids', () => {
    const n = tngAddrNormalize([
      { ...home, id: '', isDefault: true },
      { ...work, id: '', isDefault: true },
      { ...work, id: 'x' },
      { ...work, id: 'x' },
    ]);
    expect(n.filter((a) => a.isDefault).length).toBe(1);
    expect(n[0].isDefault).toBe(true);
    expect(new Set(n.map((a) => a.id)).size).toBe(4);
    expect(n.every((a) => a.id)).toBe(true);
    expect(tngAddrNormalize([{ ...work, id: 'only' }])[0].isDefault).toBe(true);
    expect(tngAddrNormalize(null)).toEqual([]);
    expect(tngAddrNormalize(undefined)).toEqual([]);
    expect(tngAddrNormalize([null as any, 'x' as any])).toEqual([]);
  });

  it('sets, removes and upserts without mutating the input', () => {
    const list = [home, work];
    const frozen = JSON.stringify(list);
    const d = tngAddrSetDefault(list, 'w');
    expect(d.map((a) => !!a.isDefault)).toEqual([false, true]);
    expect(tngAddrSetDefault(list, 'nope').map((a) => !!a.isDefault)).toEqual([true, false]);
    const r = tngAddrRemove(list, 'h');
    expect(r.length).toBe(1);
    expect(r[0].isDefault).toBe(true);
    expect(tngAddrRemove(list, 'nope').length).toBe(2);
    expect(tngAddrRemove([], 'h')).toEqual([]);
    const u = tngAddrUpsert(list, { ...work, label: 'Office', isDefault: true });
    expect(u.find((a) => a.id === 'w')!.label).toBe('Office');
    expect(u.find((a) => a.id === 'h')!.isDefault).toBe(false);
    expect(tngAddrUpsert([], { ...work, id: 'n' })[0].isDefault).toBe(true);
    expect(JSON.stringify(list)).toBe(frozen);
  });
});

@Component({
  imports: [TngAddressBook],
  template: `<tng-address-book [(addresses)]="list" [(selectedId)]="sel" [readonly]="ro" [maxAddresses]="max" [disabled]="off" (addressAdded)="added.push($event)" (addressRemoved)="removed.push($event)" (defaultChanged)="defaults.push($event)" />`,
})
class Host {
  list: TngSavedAddress[] = [{ ...home }, { ...work }];
  sel: string | null = null;
  ro = false;
  off = false;
  max: number | null = null;
  added: TngSavedAddress[] = [];
  removed: TngSavedAddress[] = [];
  defaults: TngSavedAddress[] = [];
}

async function render(setup: (h: Host) => void = () => undefined) {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  setup(f.componentInstance);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const q = (f: { nativeElement: any }, sel: string) => (f.nativeElement as HTMLElement).querySelector(sel) as HTMLElement;
const qa = (f: { nativeElement: any }, sel: string) => Array.from((f.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(sel));
const d = (sel: string) => document.querySelector(sel) as HTMLElement;
const type = (_f: any, id: string, value: string) => {
  const el = document.querySelector(`[id$="-${id}"]`) as HTMLInputElement;
  el.value = value;
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
};
const settle = async (f: any) => {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
};

describe('TngAddressBook', () => {
  it('lists the addresses with default badge, type and country-ordered lines', async () => {
    const f = await render();
    const cards = qa(f, '.tng-addrbook__card');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('Default');
    expect(cards[0].textContent).toContain('Springfield, IL 62704');
    expect(cards[1].textContent).toContain('London SW1A 1AA');
    expect(q(f, '.tng-addrbook__list').getAttribute('role')).toBe('radiogroup');
  });

  it('shows an empty state when there are no addresses', async () => {
    const f = await render((h) => (h.list = []));
    expect(q(f, '.tng-addrbook__empty')).toBeTruthy();
    expect(q(f, '.tng-addrbook__empty-title').textContent).toContain('No saved addresses');
    expect(q(f, '.tng-addrbook__add')).toBeTruthy();
  });

  it('selects an address with the radio and updates selectedId', async () => {
    const f = await render();
    const radios = qa(f, '.tng-addrbook__radio') as HTMLInputElement[];
    radios[1].click();
    await settle(f);
    expect(f.componentInstance.sel).toBe('w');
    expect(qa(f, '.tng-addrbook__card')[1].classList.contains('tng-addrbook__card--selected')).toBe(true);
    expect(radios[1].checked).toBe(true);
  });

  it('adds an address through the dialog and makes the first one the default', async () => {
    const f = await render((h) => (h.list = []));
    q(f, '.tng-addrbook__add').click();
    await settle(f);
    type(f, 'label', 'Studio');
    type(f, 'line1', '5 Pine Road');
    type(f, 'city', 'Austin');
    type(f, 'region', 'TX');
    type(f, 'postalCode', '78701');
    await settle(f);
    (d('.tng-addrbook__form') as HTMLFormElement).dispatchEvent(new Event('submit', { cancelable: true }));
    await settle(f);
    expect(f.componentInstance.list.length).toBe(1);
    expect(f.componentInstance.list[0]).toMatchObject({ label: 'Studio', line1: '5 Pine Road', country: 'US', isDefault: true });
    expect(f.componentInstance.added.length).toBe(1);
    expect(q(f, '.tng-addrbook__card').textContent).toContain('Studio');
  });

  it('shows required and postal-code errors with country labels and does not save', async () => {
    const f = await render();
    q(f, '.tng-addrbook__add').click();
    await settle(f);
    (d('.tng-addrbook__form') as HTMLFormElement).dispatchEvent(new Event('submit', { cancelable: true }));
    await settle(f);
    expect(Array.from(document.querySelectorAll('.tng-addrbook__error')).length).toBeGreaterThanOrEqual(4);
    expect(f.componentInstance.list.length).toBe(2);
    type(f, 'country', 'GB');
    await settle(f);
    expect(d('.tng-addrbook__form').textContent).toContain('Postcode');
    expect(d('.tng-addrbook__form').textContent).toContain('County (optional)');
    type(f, 'postalCode', '12345');
    await settle(f);
    expect(d('.tng-addrbook__form').textContent).toContain('Enter a valid Postcode, for example SW1A 1AA.');
  });

  it('warns about a duplicate address but still lets it be saved', async () => {
    const f = await render();
    q(f, '.tng-addrbook__add').click();
    await settle(f);
    type(f, 'label', 'Copy');
    type(f, 'line1', '12 oak street');
    type(f, 'city', 'springfield');
    type(f, 'region', 'IL');
    type(f, 'postalCode', '62704');
    await settle(f);
    expect(d('.tng-addrbook__warn').textContent).toContain('"Home"');
    (d('.tng-addrbook__form') as HTMLFormElement).dispatchEvent(new Event('submit', { cancelable: true }));
    await settle(f);
    expect(f.componentInstance.list.length).toBe(3);
  });

  it('edits an address in place', async () => {
    const f = await render();
    (qa(f, '.tng-addrbook__edit')[1] as HTMLButtonElement).click();
    await settle(f);
    expect((d('[id$="-label"]') as HTMLInputElement).value).toBe('Work');
    type(f, 'label', 'Office');
    await settle(f);
    (d('.tng-addrbook__form') as HTMLFormElement).dispatchEvent(new Event('submit', { cancelable: true }));
    await settle(f);
    expect(f.componentInstance.list.map((a) => a.label)).toEqual(['Home', 'Office']);
    expect(f.componentInstance.list[1].id).toBe('w');
  });

  it('asks before deleting, deletes on confirm and promotes a new default', async () => {
    const f = await render((h) => (h.sel = 'h'));
    (qa(f, '.tng-addrbook__delete')[0] as HTMLButtonElement).click();
    await settle(f);
    expect(d('.tng-addrbook__confirm').textContent).toContain('"Home"');
    expect(f.componentInstance.list.length).toBe(2);
    (d('.tng-addrbook__confirm-delete') as HTMLButtonElement).click();
    await settle(f);
    expect(f.componentInstance.list.length).toBe(1);
    expect(f.componentInstance.list[0].isDefault).toBe(true);
    expect(f.componentInstance.removed[0].id).toBe('h');
    expect(f.componentInstance.sel).toBe('w');
  });

  it('sets another address as the default', async () => {
    const f = await render();
    (qa(f, '.tng-addrbook__setdefault')[0] as HTMLButtonElement).click();
    await settle(f);
    expect(f.componentInstance.list.map((a) => !!a.isDefault)).toEqual([false, true]);
    expect(f.componentInstance.defaults[0].id).toBe('w');
  });

  it('is read only without edit controls and respects the limit and disabled', async () => {
    const f = await render((h) => (h.ro = true));
    expect(q(f, '.tng-addrbook__add')).toBeFalsy();
    expect(q(f, '.tng-addrbook__edit')).toBeFalsy();
    expect(q(f, '.tng-addrbook__delete')).toBeFalsy();
    TestBed.resetTestingModule();
    const g = await render((h) => (h.max = 2));
    expect((q(g, '.tng-addrbook__add') as HTMLButtonElement).disabled).toBe(true);
    expect(q(g, '.tng-addrbook__limit').textContent).toContain('2');
    TestBed.resetTestingModule();
    const h = await render((x) => (x.off = true));
    expect((qa(h, '.tng-addrbook__radio') as HTMLInputElement[]).every((r) => r.disabled)).toBe(true);
  });

  it('repairs a list without ids or with two defaults and writes it back', async () => {
    const f = await render((h) => (h.list = [{ ...home, id: '' as string, isDefault: true }, { ...work, id: '', isDefault: true }]));
    expect(f.componentInstance.list.every((a) => !!a.id)).toBe(true);
    expect(f.componentInstance.list.filter((a) => a.isDefault).length).toBe(1);
  });
});
