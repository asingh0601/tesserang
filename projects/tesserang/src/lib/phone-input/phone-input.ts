import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  OnDestroy,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
} from '@angular/core';
import { AbstractControl, ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { scrollIntoContainer } from '../common/list-utils';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngControlSize } from '../input-text/input-text';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';
import {
  TNG_COUNTRIES,
  TngCountry,
  tngCaretAfterDigits,
  tngDigitsBefore,
  tngFindCountry,
  tngFlagEmoji,
  tngFormatNational,
  tngParsePhone,
  TngParsedPhone,
  tngPlausible,
  tngStrictCheck,
  tngRegionOfLocale,
} from './phone-data';

/** The model when `valueType` is `object`. */
export interface TngPhoneValue {
  /** E.164 string, for example `+14155552671`. */
  e164: string;
  /** ISO2 of the selected country. */
  country: string;
  /** Calling code without the plus sign. */
  callingCode: string;
  /** National significant digits. */
  nationalNumber: string;
  /** True when the length is plausible for the country (not carrier verification). */
  valid: boolean;
}

/**
 * True when the system draws flag emoji as pictures (not as two letters). Tested once with a canvas and cached;
 * on the server and when no canvas is available it answers yes.
 */
let flagEmojiSupport: boolean | undefined;
export function tngFlagEmojiSupported(doc?: Document): boolean {
  if (flagEmojiSupport !== undefined) return flagEmojiSupport;
  try {
    const canvas = (doc ?? (typeof document === 'undefined' ? undefined : document))?.createElement('canvas');
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return true;
    canvas.width = 32;
    canvas.height = 32;
    ctx.textBaseline = 'top';
    ctx.font = '24px sans-serif';
    ctx.fillText('\u{1F1FA}\u{1F1F8}', 0, 0);
    const px = ctx.getImageData(0, 0, 32, 32).data;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] > 0 && (px[i] !== px[i + 1] || px[i + 1] !== px[i + 2])) return (flagEmojiSupport = true);
    }
    return (flagEmojiSupport = false);
  } catch {
    return true;
  }
}

/** Marks an `ng-template` as the flag of a country in the button and the list; the context's `$implicit` is the country. */
@Directive({ selector: 'ng-template[tngPhoneFlag]' })
export class TngPhoneFlag {}

/**
 * A phone number field with a searchable country picker and a national number box that groups digits as you
 * type. The model is the number in E.164 form (`+14155552671`) or an object, `null` while empty. Validation is a
 * plausibility check on the digit count of the country; it cannot tell whether the number is assigned or reachable.
 *
 * Slot: put `<ng-template tngPhoneFlag let-country>` inside the element to draw the flag yourself (an `<img>`, an icon) in the button and the list;
 * the template context's `$implicit` is the country. Without it flags are emoji, or a two-letter code where the system has no flag emoji.
 *
 * @example
 * ```html
 * <tng-phone-input formControlName="mobile" valueType="object" country="GB" />
 * ```
 */
@Component({
  selector: 'tng-phone-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet],
  styleUrls: ['../common/list.scss', './phone-input.scss'],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngPhoneInput), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => TngPhoneInput), multi: true },
  ],
  host: {
    class: 'tng-phone-input',
    '[class.tng-phone-input--sm]': 'tngSize() === "small"',
    '[class.tng-phone-input--lg]': 'tngSize() === "large"',
    '[class.tng-focus]': 'focused() || open()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid() || showInvalid()',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-filled]': 'digits().length > 0',
  },
  template: `
    <button
      #trigger
      type="button"
      class="tng-phone-input__country"
      aria-haspopup="listbox"
      [attr.aria-expanded]="open()"
      [attr.aria-label]="triggerLabel()"
      [disabled]="isDisabled() || readonly()"
      (click)="toggle()"
      (keydown)="onTriggerKey($event)"
      (focus)="focused.set(true); active = true"
      (blur)="focused.set(false); onFocusLeave($event)"
    >
      @if (current(); as c) {
        <ng-container *ngTemplateOutlet="flagTpl; context: { $implicit: c }" />
        @if (showDialCode()) {
          <span class="tng-phone-input__dial" aria-hidden="true">+{{ c.dial }}</span>
        }
      } @else {
        <span class="tng-phone-input__dial" aria-hidden="true">+</span>
      }
      <svg class="tng-phone-input__chev" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
    </button>
    <input
      #num
      type="tel"
      class="tng-phone-input__number"
      inputmode="tel"
      autocomplete="tel-national"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholderText() || null"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-invalid]="invalid() || showInvalid() ? 'true' : null"
      [disabled]="isDisabled()"
      [readOnly]="readonly()"
      [value]="text()"
      (input)="onInput($event)"
      (focus)="focused.set(true); active = true"
      (blur)="onBlur($event)"
    />
    <span class="tng-phone-input__sr" role="status" aria-live="polite">{{ showInvalid() ? reasonText() : '' }}</span>

    <ng-template #flagTpl let-c>
      @switch (flagMode()) {
        @case ('slot') {
          <span class="tng-phone-input__flag" aria-hidden="true"><ng-container *ngTemplateOutlet="flagSlot()!; context: { $implicit: c, iso2: c.iso2 }" /></span>
        }
        @case ('img') {
          <img class="tng-phone-input__flag tng-phone-input__flag-img" alt="" aria-hidden="true" [src]="flagUrl()!(c.iso2)" />
        }
        @case ('emoji') {
          <span class="tng-phone-input__flag" aria-hidden="true">{{ flagOf(c) }}</span>
        }
        @case ('chip') {
          <span class="tng-phone-input__iso tng-phone-input__chip" aria-hidden="true">{{ c.iso2 }}</span>
        }
        @default {
          <span class="tng-phone-input__iso" aria-hidden="true">{{ c.iso2 }}</span>
        }
      }
    </ng-template>

    <ng-template #panelTpl>
      <div class="tng-list-panel tng-phone-input__panel" (focusin)="active = true" (mousedown)="onPanelMouseDown($event)">
        <div class="tng-list-panel__header">
          <input
            #search
            type="text"
            class="tng-list-panel__filter"
            role="combobox"
            autocomplete="off"
            aria-autocomplete="list"
            aria-expanded="true"
            [id]="searchId"
            [attr.aria-controls]="listId"
            [attr.aria-activedescendant]="activeOptId()"
            [attr.aria-label]="searchText()"
            [placeholder]="searchText()"
            [value]="query()"
            (input)="onSearch($event)"
            (keydown)="onSearchKey($event)"
            (blur)="onFocusLeave($event)"
          />
        </div>
        <div #scroll class="tng-list-panel__scroll" style="max-height: 15rem">
          <ul class="tng-list-panel__list" role="listbox" [id]="listId" [attr.aria-label]="countryText()">
            @for (c of items(); track c.iso2 + c.dial; let i = $index) {
              <li
                class="tng-list-panel__option tng-phone-input__option"
                [class.tng-phone-input__option--split]="i === preferredCount() - 1 && i < items().length - 1"
                [class.tng-focus]="i === activeIdx()"
                role="option"
                [id]="optId(i)"
                [attr.aria-selected]="c.iso2 === country()"
                (click)="pick(c)"
                (mouseenter)="activeIdx.set(i)"
              >
                @if (flagMode() !== 'iso') {
                  <ng-container *ngTemplateOutlet="flagTpl; context: { $implicit: c }" />
                }
                <span class="tng-phone-input__name">{{ c.name }}</span>
                <span class="tng-phone-input__code">{{ flagMode() === 'iso' ? c.iso2 + ' ' : '' }}+{{ c.dial }}</span>
              </li>
            } @empty {
              <li class="tng-list-panel__empty" role="option" aria-disabled="true">{{ emptyText() }}</li>
            }
          </ul>
        </div>
      </div>
    </ng-template>
  `,
})
export class TngPhoneInput implements ControlValueAccessor, Validator, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly i18n = inject(TngI18n);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly num = viewChild.required<ElementRef<HTMLInputElement>>('num');
  private readonly scroll = viewChild<ElementRef<HTMLElement>>('scroll');
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panelTpl');

  /** ISO2 code of the selected country (two-way). Picking a country or pasting a `+` number updates it. */
  readonly country = model<string | null>(null);
  /** Replaces the built-in country list. */
  readonly countries = input<readonly TngCountry[] | null | undefined>();
  /** ISO2 codes shown first in the picker, in this order. */
  readonly preferredCountries = input<readonly string[]>([]);
  /** What the model holds: the E.164 string, or an object with the parts. */
  readonly valueType = input<'e164' | 'object'>('e164');
  /** Picks the country from the browser language (`navigator.language`) when none is set. Does nothing during server rendering. */
  readonly autoDetect = input(false, { transform: booleanAttribute });
  /**
   * Shows a flag beside each country. Emoji is used where the system can draw it, otherwise the ISO code in a small chip;
   * when false the ISO code is shown as plain text.
   */
  readonly showFlags = input(true, { transform: booleanAttribute });
  /** Returns the image address of a country flag from its ISO2 code (for example `iso => '/flags/' + iso + '.svg'`); replaces the emoji. */
  readonly flagUrl = input<((iso2: string) => string) | null | undefined>();
  /** Shows the dial code (+1) in the country button; false gives a compact button. */
  readonly showDialCode = input(true, { transform: booleanAttribute });
  /** Fires when the country list opens. */
  readonly opened = output<void>();
  /** Fires when the country list closes. */
  readonly closed = output<void>();
  /** Fires with the same value the model receives (the E.164 string or the object, `null` while empty). */
  readonly changed = output<TngPhoneValue | string | null>();
  /** Fires only when focus really leaves the control, including its country list. */
  readonly blurred = output<void>();
  /** Hint text of the number box; the default is an example in the country's national format. */
  readonly placeholder = input<string | null | undefined>();
  /** Accessible name of the country button (the current country is appended) and of the country list. */
  readonly countryLabel = input('Country');
  /** Placeholder and accessible name of the search box in the country list. */
  readonly searchLabel = input('Search countries');
  /** Text shown when no country matches the search. */
  readonly emptyMessage = input('No countries found');
  /** Text announced when the number is too short, too long or has no country. */
  readonly messages = input<{ tooShort: string; tooLong: string; noCountry: string; invalid?: string }>({
    tooShort: 'Phone number is too short',
    tooLong: 'Phone number is too long',
    noCountry: 'Choose a country',
    invalid: 'Enter a valid phone number',
  });
  /**
   * Strict validity on top of the length check: North American numbers must follow the NANP (area code and exchange
   * start with 2-9 and are not N11), and countries with a known leading-digit rule (for example the United Kingdom
   * has no numbers starting with 4 or 6) are held to it. Reports reason `invalid`. Still not a check that the number is assigned.
   */
  readonly strict = input(false, { transform: booleanAttribute });
  /**
   * Your own rule, run after the built-in checks passed, with the parsed number. Return `true` (or nothing) when the
   * number is fine, `false` to mark it invalid with the default message, or a text to mark it invalid with that message.
   */
  readonly validator = input<((value: TngPhoneValue) => boolean | string | null | undefined) | null | undefined>();
  /** The name attribute of the number input. */
  readonly name = input<string | null | undefined>();
  /** Shows the number without letting the user change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Visual size of the control: small, medium or large. */
  readonly tngSize = input<TngControlSize>();
  /** Makes the control fill the width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** The id set on the number input, so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** Accessible name for the number input when there is no visible label. */
  readonly ariaLabel = input<string | null | undefined>();

  private readonly flagSlot = contentChild(TngPhoneFlag, { read: TemplateRef });
  private readonly emojiOk = signal(true);
  protected readonly flagMode = computed<'slot' | 'img' | 'emoji' | 'chip' | 'iso'>(() => {
    if (!this.showFlags()) return 'iso';
    if (this.flagSlot()) return 'slot';
    if (this.flagUrl()) return 'img';
    return this.emojiOk() ? 'emoji' : 'chip';
  });
  /** True once a control of this component took focus and no blur was reported yet. */
  protected active = false;
  protected readonly digits = signal('');
  protected readonly focused = signal(false);
  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly activeIdx = signal(0);
  private readonly touched = signal(false);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  private readonly list = computed<readonly TngCountry[]>(() => this.countries() ?? TNG_COUNTRIES);
  protected readonly current = computed(() => tngFindCountry(this.country(), this.list()));
  protected readonly text = computed(() => tngFormatNational(this.digits(), this.current()?.pattern ?? ''));

  /** The number as parsed from the current digits and country (including the `strict` and `validator` checks). */
  readonly parsed = computed(() => {
    const c = this.current();
    const d = this.digits();
    if (!d) return { country: c?.iso2 ?? null, callingCode: c?.dial ?? null, nationalNumber: '', e164: null as string | null, formatted: '', valid: false, reason: 'empty' as TngParsedPhone['reason'] };
    if (!c) return { country: null, callingCode: null, nationalNumber: d, e164: null as string | null, formatted: tngFormatNational(d, ''), valid: false, reason: 'noCountry' as TngParsedPhone['reason'] };
    let reason: TngParsedPhone['reason'] = tngPlausible(d, c) ?? (c.dial.length + d.length > 15 ? ('tooLong' as const) : null);
    if (reason === null && this.strict()) reason = tngStrictCheck(d, c);
    return { country: c.iso2, callingCode: c.dial, nationalNumber: d, e164: `+${c.dial}${d}` as string | null, formatted: this.text(), valid: reason === null, reason };
  });
  /** What the custom `validator` said about the current number: null when fine, otherwise the message to show. */
  private readonly customError = computed<string | null>(() => {
    const p = this.parsed();
    return p.reason === null ? this.runValidator(p) : null;
  });
  /** True while the field is empty or the number passes the length check, the `strict` rules and the `validator` (never a carrier verification). */
  readonly valid = computed(() => !this.digits() || (this.parsed().valid && this.customError() === null));
  protected readonly showInvalid = computed(() => this.touched() && !this.valid());
  protected readonly reasonText = computed(() => {
    const r = this.parsed().reason;
    const m = this.messages();
    const custom = this.customError();
    if (custom !== null) return custom;
    return r === 'tooShort'
      ? tngText(this.i18n, 'tng.phoneInput.messages.tooShort', m.tooShort, 'Phone number is too short')
      : r === 'tooLong'
        ? tngText(this.i18n, 'tng.phoneInput.messages.tooLong', m.tooLong, 'Phone number is too long')
        : r === 'noCountry'
          ? tngText(this.i18n, 'tng.phoneInput.messages.noCountry', m.noCountry, 'Choose a country')
          : r === 'invalid'
            ? tngText(this.i18n, 'tng.phoneInput.messages.invalid', m.invalid, 'Enter a valid phone number')
            : '';
  });
  protected readonly countryText = computed(() => tngText(this.i18n, 'tng.phoneInput.countryLabel', this.countryLabel(), 'Country'));
  protected readonly searchText = computed(() => tngText(this.i18n, 'tng.phoneInput.searchLabel', this.searchLabel(), 'Search countries'));
  protected readonly emptyText = computed(() => tngText(this.i18n, 'tng.phoneInput.emptyMessage', this.emptyMessage(), 'No countries found'));
  protected readonly placeholderText = computed(() => {
    const p = this.placeholder();
    if (p) return p;
    const c = this.current();
    return c ? (c.example ?? tngFormatNational('2345678901234567'.slice(0, c.max), c.pattern)) : '';
  });
  protected readonly triggerLabel = computed(() => {
    const c = this.current();
    return c ? `${this.countryText()}: ${c.name} +${c.dial}` : this.countryText();
  });

  protected readonly searchId = tngUid('tng-phone-q');
  protected readonly listId = tngUid('tng-phone-list');
  private readonly uid = tngUid('tng-phone-opt');
  protected optId(i: number): string {
    return `${this.uid}-${i}`;
  }

  private readonly rows = computed(() => {
    const q = this.query().trim().toLowerCase().replace(/^\+/, '');
    const all = this.list();
    const pref = this.preferredCountries()
      .map((p) => tngFindCountry(p, all))
      .filter((c): c is TngCountry => !!c);
    const match = (c: TngCountry) => !q || c.name.toLowerCase().includes(q) || c.iso2.toLowerCase() === q || c.dial.startsWith(q);
    if (q) return { items: all.filter(match), preferred: 0 };
    const rest = all.filter((c) => !pref.includes(c));
    return { items: [...pref, ...rest], preferred: pref.length };
  });
  protected readonly items = computed(() => this.rows().items);
  protected readonly preferredCount = computed(() => this.rows().preferred);
  protected readonly activeOptId = computed(() => (this.open() && this.items().length ? this.optId(this.activeIdx()) : null));

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.host.nativeElement, {
    template: () => this.panelTpl(),
    onOutside: () => this.close(false),
    onAutoClose: () => {
      if (!this.open()) return;
      this.open.set(false);
      this.closed.emit();
      this.checkBlurSoon();
    },
    matchWidth: false,
  });

  private onModelChange: (v: unknown) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;

  constructor() {
    // strict and validator change what validate() answers: tell the form
    effect(() => {
      this.strict();
      this.validator();
      untracked(() => this.onValidatorChange());
    });
    afterNextRender(() => {
      this.emojiOk.set(tngFlagEmojiSupported(this.doc));
      if (this.autoDetect() && !this.country()) {
        const nav = this.doc.defaultView?.navigator;
        const region = [nav?.language, ...(nav?.languages ?? [])].map((l) => tngRegionOfLocale(l)).find((r) => r && tngFindCountry(r, this.list()));
        if (region) {
          this.country.set(region);
          this.emit();
        }
      }
    });
    afterRenderEffect(() => {
      // tell a wrapping tng-float-label how wide the country button is, so its resting label clears it
      this.current();
      this.showDialCode();
      this.flagMode();
      this.isDisabled();
      // the float label may be the direct parent or further up (float-label > input-group > phone input + addons): measure from its left edge
      const parent = this.host.nativeElement.closest<HTMLElement>('.tng-float-label');
      if (parent) {
        const trigger = this.trigger().nativeElement.getBoundingClientRect();
        const start = parent.getBoundingClientRect().left;
        const offset = trigger.width ? Math.max(0, trigger.right - start) : 0;
        parent.style.setProperty('--tng-float-label-offset', `${Math.round(offset)}px`);
      }
    });
  }

  writeValue(v: unknown): void {
    const s = typeof v === 'string' ? v : v && typeof v === 'object' ? ((v as Partial<TngPhoneValue>).e164 ?? '') : '';
    if (!s) {
      this.digits.set('');
      return;
    }
    const p = tngParsePhone(s, this.country(), this.list());
    if (p.country) this.country.set(p.country);
    this.digits.set(p.nationalNumber);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }
  /** Adds the error `tngPhone` (with a `reason`) when the number is not plausible for its country. */
  validate(control: AbstractControl): ValidationErrors | null {
    const v = control.value;
    const s = typeof v === 'string' ? v : v && typeof v === 'object' ? ((v as Partial<TngPhoneValue>).e164 ?? '') : '';
    if (!s) return null;
    const p = tngParsePhone(s, this.country(), this.list(), { strict: this.strict() });
    if (!p.valid) return { tngPhone: { reason: p.reason } };
    const custom = this.runValidator(p);
    return custom === null ? null : { tngPhone: { reason: 'invalid', message: custom } };
  }
  ngOnDestroy(): void {
    this.panel.close();
  }

  private runValidator(p: { e164: string | null; country: string | null; callingCode: string | null; nationalNumber: string; valid: boolean }): string | null {
    const fn = this.validator();
    if (!fn || !p.e164 || !p.country || !p.callingCode) return null;
    const out = fn({ e164: p.e164, country: p.country, callingCode: p.callingCode, nationalNumber: p.nationalNumber, valid: p.valid });
    if (out === true || out === null || out === undefined || out === '') return null;
    return typeof out === 'string' ? out : tngText(this.i18n, 'tng.phoneInput.messages.invalid', this.messages().invalid, 'Enter a valid phone number');
  }

  /** Moves focus to the number box. */
  focus(): void {
    this.num().nativeElement.focus();
  }

  protected flagOf(c: TngCountry): string {
    return tngFlagEmoji(c.iso2);
  }

  private emit(): void {
    const p = this.parsed();
    let out: unknown = null;
    if (p.e164 && p.country && p.callingCode) {
      out = this.valueType() === 'object' ? ({ e164: p.e164, country: p.country, callingCode: p.callingCode, nationalNumber: p.nationalNumber, valid: p.valid } satisfies TngPhoneValue) : p.e164;
    }
    this.onModelChange(out);
    this.onValidatorChange();
    this.changed.emit(out as TngPhoneValue | string | null);
  }

  protected onInput(e: Event): void {
    const el = e.target as HTMLInputElement;
    const raw = el.value;
    let caretDigits = tngDigitsBefore(raw, el.selectionStart ?? raw.length);
    const plus = raw.indexOf('+');
    if (plus >= 0 || raw.startsWith('00')) {
      const p = tngParsePhone(plus >= 0 ? raw.slice(plus) : raw, this.country(), this.list());
      const c = tngFindCountry(p.country, this.list());
      if (c) {
        this.country.set(c.iso2);
        this.digits.set(p.nationalNumber.slice(0, c.max));
        caretDigits = this.digits().length;
      } else {
        this.digits.set(raw.replace(/\D/g, '').slice(0, 15));
        caretDigits = this.digits().length;
      }
    } else {
      const c = this.current();
      let d = raw.replace(/\D/g, '');
      const before = d.length;
      if (c?.trunk && d.startsWith(c.trunk) && d.length > c.trunk.length) d = d.slice(c.trunk.length);
      caretDigits = Math.max(0, caretDigits - (before - d.length));
      d = d.slice(0, c?.max ?? 15);
      this.digits.set(d);
      caretDigits = Math.min(caretDigits, d.length);
    }
    const formatted = this.text();
    el.value = formatted;
    if (this.doc.activeElement === el) {
      const pos = tngCaretAfterDigits(formatted, caretDigits);
      el.setSelectionRange(pos, pos);
    }
    this.emit();
  }

  protected onBlur(e: FocusEvent): void {
    this.focused.set(false);
    this.onFocusLeave(e);
  }

  /** Reports a real blur: focus moved outside the control and its country list. */
  protected onFocusLeave(e: FocusEvent): void {
    const next = e.relatedTarget as Node | null;
    if (next && this.contains(next)) return;
    // with the list open and no target the list is closing (or about to take focus); close() checks again
    if (!next && this.open()) return;
    this.reportBlur();
  }

  private contains(n: Node): boolean {
    return this.host.nativeElement.contains(n) || !!this.doc.getElementById(this.searchId)?.closest('.tng-phone-input__panel')?.contains(n);
  }

  private reportBlur(): void {
    this.active = false;
    this.touched.set(true);
    this.onTouched();
    this.blurred.emit();
  }

  private checkBlurSoon(): void {
    setTimeout(() => {
      const a = this.doc.activeElement;
      if (this.active && !this.open() && !(a && this.contains(a))) this.reportBlur();
    });
  }

  // ---- country picker -------------------------------------------------------------------------

  protected toggle(): void {
    if (this.open()) this.close(true);
    else this.openPanel();
  }

  private openPanel(): void {
    if (this.open() || this.isDisabled() || this.readonly()) return;
    this.query.set('');
    const at = this.items().findIndex((c) => c.iso2 === this.country());
    this.activeIdx.set(Math.max(0, at));
    this.open.set(true);
    this.panel.open();
    this.opened.emit();
    queueMicrotask(() => {
      this.doc.getElementById(this.searchId)?.focus();
      this.scrollActive();
    });
  }

  private close(returnFocus: boolean): void {
    if (!this.open()) return;
    this.panel.close();
    this.open.set(false);
    this.closed.emit();
    if (returnFocus) this.trigger().nativeElement.focus();
    this.checkBlurSoon();
  }

  protected pick(c: TngCountry): void {
    this.country.set(c.iso2);
    this.digits.update((d) => d.slice(0, c.max));
    this.close(false);
    this.focus();
    this.emit();
  }

  protected onPanelMouseDown(e: MouseEvent): void {
    // keep focus in the search box when clicking inside the panel, except on the box itself
    if ((e.target as HTMLElement).tagName !== 'INPUT') e.preventDefault();
  }

  protected onSearch(e: Event): void {
    this.query.set((e.target as HTMLInputElement).value);
    this.activeIdx.set(0);
    queueMicrotask(() => this.panel.position());
  }

  private scrollActive(): void {
    scrollIntoContainer(this.scroll()?.nativeElement, this.doc.getElementById(this.optId(this.activeIdx())));
  }

  protected onSearchKey(e: KeyboardEvent): void {
    const n = this.items().length;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault();
        if (n) this.activeIdx.set((this.activeIdx() + (e.key === 'ArrowDown' ? 1 : -1) + n) % n);
        this.scrollActive();
        break;
      case 'Home':
      case 'End':
        if (e.ctrlKey || !this.query()) {
          e.preventDefault();
          this.activeIdx.set(e.key === 'Home' ? 0 : Math.max(0, n - 1));
          this.scrollActive();
        }
        break;
      case 'PageDown':
      case 'PageUp':
        e.preventDefault();
        this.activeIdx.set(Math.max(0, Math.min(n - 1, this.activeIdx() + (e.key === 'PageDown' ? 8 : -8))));
        this.scrollActive();
        break;
      case 'Enter': {
        e.preventDefault();
        const c = this.items()[this.activeIdx()];
        if (c) this.pick(c);
        break;
      }
      case 'Escape':
        e.preventDefault();
        this.close(true);
        break;
      case 'Tab':
        this.close(false);
        break;
    }
  }

  protected onTriggerKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.openPanel();
    }
  }
}
