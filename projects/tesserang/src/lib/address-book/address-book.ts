import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { TngAddress, TngAddressAutocomplete, TngAddressProvider } from '../address-autocomplete/address-autocomplete';
import { TngButton } from '../button/button';
import { TngDialog } from '../dialog/dialog';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngInputText } from '../input-text/input-text';
import { tngAnnounceText } from '../live-announcer/live-announcer';
import { tngUid } from '../overlay/overlay';
import {
  TNG_ADDR_COUNTRIES,
  TngAddrCountry,
  TngAddrErrors,
  TngAddrField,
  tngAddrCountry,
  tngAddrFindDuplicate,
  tngAddrLines,
  tngAddrNewId,
  tngAddrNormalize,
  tngAddrRemove,
  tngAddrSetDefault,
  tngAddrUpsert,
  tngAddrValidate,
  TngSavedAddress,
} from './address-book-logic';

export * from './address-book-logic';

/** An address type offered in the form, for example Home or Billing. */
export interface TngAddrType {
  /** Stored in `type`. */
  value: string;
  /** Shown to the user. */
  label: string;
}

/** Texts of the address book; set only the ones you want to translate. `{label}`, `{field}`, `{example}` and `{max}` are replaced. */
export interface TngAddressBookMessages {
  listLabel: string;
  add: string;
  edit: string;
  delete: string;
  setDefault: string;
  defaultBadge: string;
  emptyTitle: string;
  emptyText: string;
  addTitle: string;
  editTitle: string;
  save: string;
  cancel: string;
  lookup: string;
  fieldLabel: string;
  fieldType: string;
  fieldCountry: string;
  fieldRecipient: string;
  fieldLine1: string;
  fieldLine2: string;
  fieldCity: string;
  optional: string;
  makeDefault: string;
  required: string;
  invalidPostal: string;
  invalidPostalPlain: string;
  duplicate: string;
  deleteTitle: string;
  deleteText: string;
  confirmDelete: string;
  limitReached: string;
  added: string;
  updated: string;
  removed: string;
  defaultSet: string;
  fixErrors: string;
}

const DEFAULT_MESSAGES: TngAddressBookMessages = {
  listLabel: 'Saved addresses',
  add: 'Add address',
  edit: 'Edit',
  delete: 'Delete',
  setDefault: 'Set as default',
  defaultBadge: 'Default',
  emptyTitle: 'No saved addresses',
  emptyText: 'Add an address and it will be ready to choose next time.',
  addTitle: 'Add address',
  editTitle: 'Edit address',
  save: 'Save address',
  cancel: 'Cancel',
  lookup: 'Search for an address',
  fieldLabel: 'Label',
  fieldType: 'Type',
  fieldCountry: 'Country',
  fieldRecipient: 'Recipient (optional)',
  fieldLine1: 'Street address',
  fieldLine2: 'Apartment, suite (optional)',
  fieldCity: 'City',
  optional: 'optional',
  makeDefault: 'Use as my default address',
  required: 'This field is required.',
  invalidPostal: 'Enter a valid {field}, for example {example}.',
  invalidPostalPlain: 'Enter a valid {field}.',
  duplicate: 'This looks the same as "{label}". You can still save it.',
  deleteTitle: 'Delete this address?',
  deleteText: '"{label}" will be removed from your saved addresses.',
  confirmDelete: 'Delete',
  limitReached: 'You can save up to {max} addresses.',
  added: 'Address {label} added',
  updated: 'Address {label} updated',
  removed: 'Address {label} deleted',
  defaultSet: '{label} is now the default address',
  fixErrors: 'Some fields need attention.',
};

const DEFAULT_TYPES: readonly TngAddrType[] = [
  { value: 'home', label: 'Home' },
  { value: 'work', label: 'Work' },
  { value: 'billing', label: 'Billing' },
  { value: 'shipping', label: 'Shipping' },
  { value: 'other', label: 'Other' },
];

const fill = (text: string, vars: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

interface Form {
  label: string;
  type: string;
  recipient: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

const BLANK: Form = { label: '', type: 'home', recipient: '', line1: '', line2: '', city: '', region: '', postalCode: '', country: 'US', isDefault: false };

/**
 * A list of saved addresses shown as cards. Pick one with the radio buttons (`[(selectedId)]`), add, edit and delete
 * through a dialog whose labels follow the country (State and ZIP code, Province and Postal code, County and Postcode...),
 * mark one as the default, and get a warning when an address is already saved. Ships eight countries; pass your own to `countries`.
 *
 * @example
 * ```html
 * <tng-address-book [(addresses)]="saved" [(selectedId)]="shipTo" [maxAddresses]="5" />
 * ```
 */
@Component({
  selector: 'tng-address-book',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, TngDialog, TngButton, TngInputText, TngAddressAutocomplete],
  styleUrl: './address-book.scss',
  host: { class: 'tng-addrbook', '[class.tng-addrbook--readonly]': 'readonly()', '[class.tng-addrbook--disabled]': 'disabled()' },
  template: `
    @if (!readonly()) {
      <div class="tng-addrbook__bar">
        <button tng-button size="sm" type="button" class="tng-addrbook__add" [disabled]="!canAdd()" (click)="startAdd()">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
          {{ msgs().add }}
        </button>
        @if (!canAdd() && !disabled()) {
          <span class="tng-addrbook__limit">{{ fillText(msgs().limitReached, { max: maxAddresses() ?? 0 }) }}</span>
        }
      </div>
    }

    @if (list().length === 0) {
      <div class="tng-addrbook__empty">
        <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
        <p class="tng-addrbook__empty-title">{{ msgs().emptyTitle }}</p>
        <p class="tng-addrbook__empty-text">{{ msgs().emptyText }}</p>
      </div>
    } @else {
      <div class="tng-addrbook__list" [attr.role]="selectable() ? 'radiogroup' : 'list'" [attr.aria-label]="ariaLabel() || msgs().listLabel">
        @for (c of cards(); track c.a.id) {
          <div class="tng-addrbook__card" [class.tng-addrbook__card--selected]="c.selected" [attr.role]="selectable() ? null : 'listitem'">
            @if (selectable()) {
              <label class="tng-addrbook__pick">
                <input type="radio" class="tng-addrbook__radio" [name]="uid" [value]="c.a.id" [checked]="c.selected" [disabled]="disabled()" (change)="select(c.a.id)" />
                <span class="tng-addrbook__mark" aria-hidden="true"></span>
                <ng-container *ngTemplateOutlet="bodyTpl; context: { $implicit: c }" />
              </label>
            } @else {
              <div class="tng-addrbook__pick">
                <ng-container *ngTemplateOutlet="bodyTpl; context: { $implicit: c }" />
              </div>
            }
            @if (!readonly()) {
              <div class="tng-addrbook__actions">
                <button tng-button size="sm" variant="text" type="button" class="tng-addrbook__edit" [disabled]="disabled()" (click)="startEdit(c.a)">{{ msgs().edit }}<span class="tng-addrbook__sr"> {{ c.a.label }}</span></button>
                @if (!c.a.isDefault) {
                  <button tng-button size="sm" variant="text" type="button" class="tng-addrbook__setdefault" [disabled]="disabled()" (click)="makeDefault(c.a)">{{ msgs().setDefault }}<span class="tng-addrbook__sr">: {{ c.a.label }}</span></button>
                }
                <button tng-button size="sm" variant="text" type="button" class="tng-addrbook__delete" [disabled]="disabled()" (click)="askDelete(c.a)">{{ msgs().delete }}<span class="tng-addrbook__sr"> {{ c.a.label }}</span></button>
              </div>
            }
          </div>
        }
      </div>
    }
    <div class="tng-addrbook__sr" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>

    <tng-dialog [(visible)]="formOpen" [header]="editingId() ? msgs().editTitle : msgs().addTitle" width="36rem">
      <form class="tng-addrbook__form" [id]="formId" novalidate (submit)="submit($event)">
        @if (provider()) {
          <div class="tng-addrbook__field tng-addrbook__field--wide">
            <label [for]="fid('lookup')">{{ msgs().lookup }}</label>
            <tng-address-autocomplete [inputId]="fid('lookup')" [provider]="provider()" [(value)]="lookupText" fluid (addressSelected)="fromLookup($event)" />
          </div>
        }
        <div class="tng-addrbook__field">
          <label [for]="fid('label')">{{ msgs().fieldLabel }}</label>
          <input tngInputText fluid [id]="fid('label')" [value]="f().label" [invalid]="!!err('label')" [attr.aria-invalid]="err('label') ? 'true' : null" [attr.aria-describedby]="err('label') ? fid('label') + '-e' : null" autocomplete="off" maxlength="60" (input)="set('label', $event)" (blur)="touch('label')" />
          @if (err('label'); as m) {
            <span class="tng-addrbook__error" [id]="fid('label') + '-e'">{{ m }}</span>
          }
        </div>
        <div class="tng-addrbook__field">
          <label [for]="fid('type')">{{ msgs().fieldType }}</label>
          <select class="tng-addrbook__select" [id]="fid('type')" (change)="set('type', $event)">
            @for (t of typeList(); track t.value) {
              <option [value]="t.value" [selected]="t.value === f().type">{{ t.label }}</option>
            }
          </select>
        </div>
        <div class="tng-addrbook__field tng-addrbook__field--wide">
          <label [for]="fid('country')">{{ msgs().fieldCountry }}</label>
          <select class="tng-addrbook__select" [id]="fid('country')" (change)="set('country', $event)">
            @for (c of countries(); track c.code) {
              <option [value]="c.code" [selected]="c.code === f().country">{{ c.name }}</option>
            }
          </select>
        </div>
        <div class="tng-addrbook__field tng-addrbook__field--wide">
          <label [for]="fid('recipient')">{{ msgs().fieldRecipient }}</label>
          <input tngInputText fluid [id]="fid('recipient')" [value]="f().recipient" autocomplete="name" maxlength="80" (input)="set('recipient', $event)" />
        </div>
        <div class="tng-addrbook__field tng-addrbook__field--wide">
          <label [for]="fid('line1')">{{ msgs().fieldLine1 }}</label>
          <input tngInputText fluid [id]="fid('line1')" [value]="f().line1" [invalid]="!!err('line1')" [attr.aria-invalid]="err('line1') ? 'true' : null" [attr.aria-describedby]="err('line1') ? fid('line1') + '-e' : null" autocomplete="address-line1" maxlength="120" (input)="set('line1', $event)" (blur)="touch('line1')" />
          @if (err('line1'); as m) {
            <span class="tng-addrbook__error" [id]="fid('line1') + '-e'">{{ m }}</span>
          }
        </div>
        <div class="tng-addrbook__field tng-addrbook__field--wide">
          <label [for]="fid('line2')">{{ msgs().fieldLine2 }}</label>
          <input tngInputText fluid [id]="fid('line2')" [value]="f().line2" autocomplete="address-line2" maxlength="120" (input)="set('line2', $event)" />
        </div>
        <div class="tng-addrbook__field">
          <label [for]="fid('city')">{{ msgs().fieldCity }}</label>
          <input tngInputText fluid [id]="fid('city')" [value]="f().city" [invalid]="!!err('city')" [attr.aria-invalid]="err('city') ? 'true' : null" [attr.aria-describedby]="err('city') ? fid('city') + '-e' : null" autocomplete="address-level2" maxlength="80" (input)="set('city', $event)" (blur)="touch('city')" />
          @if (err('city'); as m) {
            <span class="tng-addrbook__error" [id]="fid('city') + '-e'">{{ m }}</span>
          }
        </div>
        <div class="tng-addrbook__field">
          <label [for]="fid('region')">{{ country()?.regionLabel ?? msgs().regionFallback }}{{ country()?.regionRequired === false ? ' (' + msgs().optional + ')' : '' }}</label>
          <input tngInputText fluid [id]="fid('region')" [value]="f().region" [invalid]="!!err('region')" [attr.aria-invalid]="err('region') ? 'true' : null" [attr.aria-describedby]="err('region') ? fid('region') + '-e' : null" autocomplete="address-level1" maxlength="80" (input)="set('region', $event)" (blur)="touch('region')" />
          @if (err('region'); as m) {
            <span class="tng-addrbook__error" [id]="fid('region') + '-e'">{{ m }}</span>
          }
        </div>
        <div class="tng-addrbook__field">
          <label [for]="fid('postalCode')">{{ country()?.postalLabel ?? msgs().postalFallback }}</label>
          <input tngInputText fluid [id]="fid('postalCode')" [value]="f().postalCode" [placeholder]="country()?.postalExample ?? ''" [invalid]="!!err('postalCode')" [attr.aria-invalid]="err('postalCode') ? 'true' : null" [attr.aria-describedby]="err('postalCode') ? fid('postalCode') + '-e' : null" autocomplete="postal-code" maxlength="20" (input)="set('postalCode', $event)" (blur)="touch('postalCode')" />
          @if (err('postalCode'); as m) {
            <span class="tng-addrbook__error" [id]="fid('postalCode') + '-e'">{{ m }}</span>
          }
        </div>
        <label class="tng-addrbook__check tng-addrbook__field--wide">
          <input type="checkbox" [checked]="f().isDefault" (change)="setDefaultFlag($event)" />
          <span>{{ msgs().makeDefault }}</span>
        </label>
        @if (duplicate(); as d) {
          <p class="tng-addrbook__warn tng-addrbook__field--wide" role="status">{{ fillText(msgs().duplicate, { label: d.label }) }}</p>
        }
      </form>
      <div tngFooter class="tng-addrbook__footer">
        <button tng-button variant="outline" type="button" (click)="formOpen.set(false)">{{ msgs().cancel }}</button>
        <button tng-button type="submit" class="tng-addrbook__save" [attr.form]="formId">{{ msgs().save }}</button>
      </div>
    </tng-dialog>

    <tng-dialog [(visible)]="confirmOpen" [header]="msgs().deleteTitle" width="26rem">
      <p class="tng-addrbook__confirm">{{ fillText(msgs().deleteText, { label: pendingDelete()?.label ?? '' }) }}</p>
      <div tngFooter class="tng-addrbook__footer">
        <button tng-button variant="outline" type="button" (click)="confirmOpen.set(false)">{{ msgs().cancel }}</button>
        <button tng-button variant="danger" type="button" class="tng-addrbook__confirm-delete" (click)="confirmDelete()">{{ msgs().confirmDelete }}</button>
      </div>
    </tng-dialog>

    <ng-template #bodyTpl let-c>
      <span class="tng-addrbook__body">
        <span class="tng-addrbook__head">
          <strong class="tng-addrbook__name">{{ c.a.label }}</strong>
          @if (c.typeLabel) {
            <span class="tng-addrbook__type">{{ c.typeLabel }}</span>
          }
          @if (c.a.isDefault) {
            <span class="tng-addrbook__badge">{{ msgs().defaultBadge }}</span>
          }
        </span>
        @if (c.a.recipient) {
          <span class="tng-addrbook__line">{{ c.a.recipient }}</span>
        }
        @for (l of c.lines; track $index) {
          <span class="tng-addrbook__line">{{ l }}</span>
        }
      </span>
    </ng-template>
  `,
})
export class TngAddressBook {
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);

  /** The saved addresses (two-way). The list is tidied: every address gets an id and exactly one is the default. */
  readonly addresses = model<TngSavedAddress[]>([]);
  /** The id of the chosen address (two-way); null when none is chosen. */
  readonly selectedId = model<string | null>(null);
  /** Countries and their labels and postal rules; replaces the built-in set. */
  readonly countries = input<readonly TngAddrCountry[]>(TNG_ADDR_COUNTRIES);
  /** Address types offered in the form. */
  readonly types = input<readonly TngAddrType[]>(DEFAULT_TYPES);
  /** Country code preselected for a new address. */
  readonly defaultCountry = input('US');
  /** Lets the user choose one address (radio buttons). */
  readonly selectable = input(true, { transform: booleanAttribute });
  /** Shows the addresses without add, edit, delete and default controls (choosing still works unless disabled). */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables every control. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Most addresses the user can save; leave empty for no limit. */
  readonly maxAddresses = input<number | null, unknown>(null, { transform: (v) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)) });
  /** Your address lookup (as for `tng-address-autocomplete`); when set the form starts with a search box that fills the fields. */
  readonly provider = input<TngAddressProvider | null | undefined>();
  /** Accessible name of the list. */
  readonly ariaLabel = input<string | null | undefined>();
  /** Texts of the address book; set only the ones you want to translate. */
  readonly messages = input<Partial<TngAddressBookMessages>>({});

  /** Emits the address after it was added. */
  readonly addressAdded = output<TngSavedAddress>();
  /** Emits the address after it was edited. */
  readonly addressUpdated = output<TngSavedAddress>();
  /** Emits the address after it was deleted. */
  readonly addressRemoved = output<TngSavedAddress>();
  /** Emits the address that became the default. */
  readonly defaultChanged = output<TngSavedAddress>();

  protected readonly uid = tngUid('tng-addrbook');
  protected readonly formId = this.uid + '-form';
  protected readonly msgs = computed<TngAddressBookMessages & { regionFallback: string; postalFallback: string }>(() => {
    const own = this.messages() ?? {};
    const out = { ...DEFAULT_MESSAGES } as TngAddressBookMessages & { regionFallback: string; postalFallback: string };
    for (const k of Object.keys(DEFAULT_MESSAGES) as (keyof TngAddressBookMessages)[]) {
      out[k] = tngText(this.i18n, 'tng.addressBook.messages.' + k, own[k], DEFAULT_MESSAGES[k]);
    }
    out.regionFallback = tngText(this.i18n, 'tng.addressBook.region', undefined, 'Region');
    out.postalFallback = tngText(this.i18n, 'tng.addressBook.postalCode', undefined, 'Postal code');
    return out;
  });
  /** The address types with the built-in labels translated (types passed by the app are shown as given). */
  protected readonly typeList = computed<readonly TngAddrType[]>(() => {
    const list = this.types();
    return list === DEFAULT_TYPES ? list.map((t) => ({ value: t.value, label: tngText(this.i18n, 'tng.addressBook.types.' + t.value, undefined, t.label) })) : list;
  });
  protected readonly announcement = signal('');
  protected readonly formOpen = signal(false);
  protected readonly confirmOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly pendingDelete = signal<TngSavedAddress | null>(null);
  protected readonly lookupText = signal('');
  protected readonly f = signal<Form>(BLANK);
  private readonly submitted = signal(false);
  private readonly touched = signal<ReadonlySet<string>>(new Set());

  protected readonly list = computed(() => tngAddrNormalize(this.addresses()));
  protected readonly canAdd = computed(() => !this.disabled() && (this.maxAddresses() === null || this.list().length < this.maxAddresses()!));
  protected readonly country = computed(() => tngAddrCountry(this.countries(), this.f().country));
  protected readonly cards = computed(() => {
    const sel = this.selectedId();
    const countries = this.countries();
    const types = this.typeList();
    return this.list().map((a) => ({
      a,
      selected: sel === a.id,
      lines: tngAddrLines(a, countries),
      typeLabel: types.find((t) => t.value === a.type)?.label ?? '',
    }));
  });
  private readonly rawErrors = computed<TngAddrErrors>(() => tngAddrValidate(this.f(), this.countries()));
  protected readonly duplicate = computed(() => {
    const f = this.f();
    if (!this.formOpen()) return undefined;
    return tngAddrFindDuplicate(this.list(), { id: '', label: f.label, line1: f.line1, line2: f.line2, city: f.city, region: f.region, postalCode: f.postalCode, country: f.country }, this.editingId());
  });
  protected readonly fillText = fill;

  constructor() {
    // Give every address an id and keep exactly one default, writing the tidy list back to the model once.
    effect(() => {
      const raw = this.addresses();
      const tidy = tngAddrNormalize(raw);
      if (JSON.stringify(tidy) !== JSON.stringify(raw)) untracked(() => this.addresses.set(tidy));
    });
  }

  protected fid(name: string): string {
    return `${this.uid}-${name}`;
  }

  protected err(field: TngAddrField): string | null {
    const e = this.rawErrors()[field];
    if (!e || !(this.submitted() || this.touched().has(field))) return null;
    const m = this.msgs();
    if (e === 'required') return m.required;
    const c = this.country();
    return c?.postalExample ? fill(m.invalidPostal, { field: c.postalLabel, example: c.postalExample }) : fill(m.invalidPostalPlain, { field: c?.postalLabel ?? '' });
  }

  protected touch(field: string): void {
    this.touched.update((s) => new Set(s).add(field));
  }

  protected set(field: keyof Form, e: Event): void {
    const v = (e.target as HTMLInputElement | HTMLSelectElement).value;
    this.f.update((x) => ({ ...x, [field]: v }));
  }

  protected setDefaultFlag(e: Event): void {
    const checked = (e.target as HTMLInputElement).checked;
    this.f.update((x) => ({ ...x, isDefault: checked }));
  }

  private say(text: string): void {
    this.announcement.update((cur) => tngAnnounceText(text, cur));
  }

  /** Opens the form for a new address. */
  startAdd(): void {
    if (!this.canAdd() || this.readonly()) return;
    const countries = this.countries();
    const code = tngAddrCountry(countries, this.defaultCountry())?.code ?? countries[0]?.code ?? '';
    this.f.set({ ...BLANK, country: code, type: this.types()[0]?.value ?? '' });
    this.editingId.set(null);
    this.open();
  }

  /** Opens the form for an existing address. */
  startEdit(a: TngSavedAddress): void {
    if (this.readonly() || this.disabled()) return;
    this.f.set({
      label: a.label ?? '',
      type: a.type ?? this.types()[0]?.value ?? '',
      recipient: a.recipient ?? '',
      line1: a.line1 ?? '',
      line2: a.line2 ?? '',
      city: a.city ?? '',
      region: a.region ?? '',
      postalCode: a.postalCode ?? '',
      country: a.country ?? '',
      isDefault: !!a.isDefault,
    });
    this.editingId.set(a.id);
    this.open();
  }

  private open(): void {
    this.submitted.set(false);
    this.touched.set(new Set());
    this.lookupText.set('');
    this.formOpen.set(true);
  }

  protected fromLookup(a: TngAddress): void {
    const code = tngAddrCountry(this.countries(), a.country)?.code ?? this.f().country;
    this.f.update((x) => ({ ...x, line1: a.line1 || x.line1, line2: a.line2 ?? '', city: a.city || x.city, region: a.region ?? '', postalCode: a.postalCode || x.postalCode, country: code }));
    this.lookupText.set('');
  }

  protected submit(e: Event): void {
    e.preventDefault();
    this.submitted.set(true);
    if (Object.keys(this.rawErrors()).length) {
      this.say(this.msgs().fixErrors);
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('.tng-addrbook__form [aria-invalid="true"]')?.focus(), { injector: this.injector });
      return;
    }
    const x = this.f();
    const id = this.editingId();
    const before = this.list();
    const old = id ? before.find((a) => a.id === id) : undefined;
    const entry: TngSavedAddress = {
      id: old?.id ?? tngAddrNewId(),
      label: x.label.trim(),
      type: x.type || undefined,
      recipient: x.recipient.trim() || undefined,
      line1: x.line1.trim(),
      line2: x.line2.trim() || undefined,
      city: x.city.trim(),
      region: x.region.trim(),
      postalCode: x.postalCode.trim(),
      country: x.country,
      isDefault: x.isDefault || (old ? !!old.isDefault : before.length === 0),
    };
    this.addresses.set(tngAddrUpsert(before, entry));
    const saved = this.list().find((a) => a.id === entry.id) ?? entry;
    if (old) {
      this.addressUpdated.emit(saved);
      this.say(fill(this.msgs().updated, { label: saved.label }));
    } else {
      this.addressAdded.emit(saved);
      this.say(fill(this.msgs().added, { label: saved.label }));
    }
    if (saved.isDefault && !old?.isDefault && before.length > 0) this.defaultChanged.emit(saved);
    this.formOpen.set(false);
  }

  /** Makes an address the default. */
  makeDefault(a: TngSavedAddress): void {
    if (this.readonly() || this.disabled()) return;
    this.addresses.set(tngAddrSetDefault(this.list(), a.id));
    const now = this.list().find((x) => x.id === a.id) ?? a;
    this.defaultChanged.emit(now);
    this.say(fill(this.msgs().defaultSet, { label: a.label }));
  }

  /** Asks the user to confirm deleting an address. */
  askDelete(a: TngSavedAddress): void {
    if (this.readonly() || this.disabled()) return;
    this.pendingDelete.set(a);
    this.confirmOpen.set(true);
  }

  protected confirmDelete(): void {
    const a = this.pendingDelete();
    this.confirmOpen.set(false);
    this.pendingDelete.set(null);
    if (!a) return;
    const next = tngAddrRemove(this.list(), a.id);
    this.addresses.set(next);
    if (this.selectedId() === a.id) this.selectedId.set(next.find((x) => x.isDefault)?.id ?? null);
    this.addressRemoved.emit(a);
    this.say(fill(this.msgs().removed, { label: a.label }));
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('.tng-addrbook__add, .tng-addrbook__radio, .tng-addrbook__actions button')?.focus(), { injector: this.injector });
  }

  /** Chooses an address. */
  select(id: string): void {
    if (this.disabled() || !this.list().some((a) => a.id === id)) return;
    this.selectedId.set(id);
  }
}
