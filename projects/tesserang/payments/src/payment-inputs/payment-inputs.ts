import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { AbstractControl, ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { TngControlSize } from 'tesserang';
import { tngUid, TngI18n, tngText } from 'tesserang';
import {
  TNG_IBAN_LENGTHS,
  tngCardBrand,
  tngCardBrandInfo,
  TngCardBrand,
  tngCardCvcLength,
  tngCardFormat,
  tngCardMaxLength,
  tngCardNumberCheck,
  tngDigitsOnly,
  tngExpiryCheck,
  tngExpiryFormat,
  TngExpiryFormat,
  tngPostalCheck,
  tngPostalFormat,
  TngPostalFormat,
  tngIbanCheck,
  tngIbanClean,
  tngIbanFormat,
  tngVatCheck,
  tngVatClean,
  tngVatFormat,
  TNG_VAT_COUNTRIES,
} from './payment-logic';

/** The texts of the payment inputs. `{n}` and `{country}` are replaced. Pass a partial object to `messages` to translate or reword. */
export interface TngPaymentMessages {
  /** Card number is empty (shown for a required field that was left). */
  cardEmpty: string;
  /** Card number has too few digits. */
  cardIncomplete: string;
  /** Card number has a length the card type does not use. */
  cardLength: string;
  /** Card number fails the check digit. */
  cardLuhn: string;
  /** The detected card brand is not in `acceptedBrands`; `{brand}` is its name. */
  cardBrand: string;
  /** Visually hidden announcement when a brand is recognised; `{brand}` is its name. */
  brandDetected: string;
  /** Expiry date is empty. */
  expiryEmpty: string;
  /** Expiry date has too few digits. */
  expiryIncomplete: string;
  /** Expiry month is not 01 to 12. */
  expiryMonth: string;
  /** Expiry date has passed. */
  expiryExpired: string;
  /** Expiry date is too far in the future. */
  expiryFar: string;
  /** Cardholder name is empty. */
  holderEmpty: string;
  /** Billing postal code is empty. */
  zipEmpty: string;
  /** Billing postal code does not have the expected format. */
  zipInvalid: string;
  /** Security code is empty. */
  cvcEmpty: string;
  /** Security code has the wrong length; `{n}` is the number of digits. */
  cvcLength: string;
  /** IBAN is empty. */
  ibanEmpty: string;
  /** IBAN starts with an unknown or not accepted country. */
  ibanCountry: string;
  /** IBAN has the wrong length; `{n}` is the length for `{country}`. */
  ibanLength: string;
  /** IBAN has letters where the check digits belong. */
  ibanChars: string;
  /** IBAN check digits do not match. */
  ibanChecksum: string;
  /** Tax id is empty. */
  vatEmpty: string;
  /** Tax id has no known country prefix. */
  vatCountry: string;
  /** Tax id does not have the format of its country; `{example}` shows one. */
  vatFormat: string;
  /** Tax id check digit does not match. */
  vatChecksum: string;
}

/** The English default texts. */
export const TNG_PAYMENT_MESSAGES: Readonly<TngPaymentMessages> = {
  cardEmpty: 'Enter the card number.',
  cardIncomplete: 'The card number is incomplete.',
  cardLength: 'This card number has the wrong number of digits.',
  cardLuhn: 'Check the card number: it does not look right.',
  cardBrand: '{brand} cards are not accepted.',
  brandDetected: '{brand} card detected',
  expiryEmpty: 'Enter the expiry date.',
  expiryIncomplete: 'Enter the expiry as MM/YY.',
  expiryMonth: 'The month must be 01 to 12.',
  expiryExpired: 'This card has expired.',
  expiryFar: 'The expiry date is too far ahead.',
  holderEmpty: 'Enter the name on the card.',
  zipEmpty: 'Enter the billing postal code.',
  zipInvalid: 'Check the billing postal code.',
  cvcEmpty: 'Enter the security code.',
  cvcLength: 'The security code has {n} digits.',
  ibanEmpty: 'Enter the IBAN.',
  ibanCountry: 'The IBAN must start with a supported country code.',
  ibanLength: 'An IBAN from {country} has {n} characters.',
  ibanChars: 'Characters 3 and 4 of an IBAN are digits.',
  ibanChecksum: 'Check the IBAN: the check digits do not match.',
  vatEmpty: 'Enter the tax id.',
  vatCountry: 'Start with a country code such as DE or FR.',
  vatFormat: 'This does not have the format of a tax id from this country, for example {example}.',
  vatChecksum: 'Check the number: its check digit does not match.',
};

/** The texts of the payment inputs: the app's own `messages` first, then the translation of `tng.paymentInputs.messages.<name>`, then English. */
function paymentMessages(i18n: TngI18n, user: Partial<TngPaymentMessages>): TngPaymentMessages {
  const out = { ...TNG_PAYMENT_MESSAGES } as Record<string, string>;
  for (const k of Object.keys(TNG_PAYMENT_MESSAGES)) {
    out[k] = tngText(i18n, 'tng.paymentInputs.messages.' + k, (user as Record<string, string | undefined>)[k], out[k]);
  }
  return out as unknown as TngPaymentMessages;
}

function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}

/**
 * Rewrites an input's text and puts the caret back after the same number of kept characters, so formatting while typing
 * does not throw the caret to the end.
 */
function reformat(el: HTMLInputElement, formatted: string, keep: RegExp, active: boolean): void {
  const caret = el.selectionStart ?? el.value.length;
  const left = el.value.slice(0, caret).replace(keep, '').length;
  el.value = formatted;
  if (!active) return;
  let pos = formatted.length;
  if (left === 0) pos = 0;
  else {
    let seen = 0;
    for (let i = 0; i < formatted.length; i++) {
      if (formatted[i].replace(keep, '') !== '' && ++seen === left) {
        pos = i + 1;
        break;
      }
    }
  }
  el.setSelectionRange(pos, pos);
}

// ---------------------------------------------------------------------------------------------------------------
// Brand icon
// ---------------------------------------------------------------------------------------------------------------

/**
 * A small drawn card scheme badge (original artwork, not the schemes' logos). Used by the card input and usable on its own.
 *
 * @example
 * ```html
 * <tng-card-brand brand="visa" />
 * ```
 */
@Component({
  selector: 'tng-card-brand',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-card-brand', role: 'img', '[attr.aria-label]': 'name()' },
  template: `
    <svg viewBox="0 0 36 24" aria-hidden="true" focusable="false">
      @switch (brand()) {
        @case ('visa') {
          <rect width="36" height="24" rx="4" fill="#1f3f99" />
          <text x="18" y="16" text-anchor="middle" font-size="10" font-weight="800" font-style="italic" fill="#fff" letter-spacing=".5">VISA</text>
        }
        @case ('mastercard') {
          <rect width="36" height="24" rx="4" fill="#2a2d3a" />
          <circle cx="14.5" cy="12" r="6.5" fill="#d83a3a" />
          <circle cx="21.5" cy="12" r="6.5" fill="#f2a024" fill-opacity=".9" />
        }
        @case ('maestro') {
          <rect width="36" height="24" rx="4" fill="#2a2d3a" />
          <circle cx="14.5" cy="12" r="6.5" fill="#2f6fd0" />
          <circle cx="21.5" cy="12" r="6.5" fill="#d83a3a" fill-opacity=".9" />
        }
        @case ('amex') {
          <rect width="36" height="24" rx="4" fill="#1c8aa8" />
          <text x="18" y="15.5" text-anchor="middle" font-size="8.5" font-weight="800" fill="#fff" letter-spacing=".3">AMEX</text>
        }
        @case ('discover') {
          <rect width="36" height="24" rx="4" fill="#f4f1ea" stroke="#d6d0c2" />
          <circle cx="27" cy="12" r="5" fill="#f08a24" />
          <text x="4" y="14.5" font-size="6.5" font-weight="800" fill="#2a2d3a">DISC</text>
        }
        @case ('jcb') {
          <rect width="36" height="24" rx="4" fill="#0b7a53" />
          <text x="18" y="16" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" letter-spacing=".5">JCB</text>
        }
        @case ('diners') {
          <rect width="36" height="24" rx="4" fill="#eef1f6" stroke="#c9d0dc" />
          <circle cx="18" cy="12" r="7" fill="none" stroke="#2a5a9e" stroke-width="1.6" />
          <text x="18" y="14.7" text-anchor="middle" font-size="7" font-weight="800" fill="#2a5a9e">DC</text>
        }
        @case ('unionpay') {
          <rect width="36" height="24" rx="4" fill="#b32a3a" />
          <text x="18" y="16" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">UP</text>
        }
        @case ('rupay') {
          <rect width="36" height="24" rx="4" fill="#f4f1ea" stroke="#d6d0c2" />
          <rect x="0" y="17" width="36" height="3" fill="#1b8a4a" />
          <text x="18" y="13.5" text-anchor="middle" font-size="7.5" font-weight="800" fill="#2a2d3a">RuPay</text>
        }
        @default {
          <rect width="36" height="24" rx="4" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".55" />
          <rect x="2" y="6" width="32" height="4" fill="currentColor" opacity=".35" />
          <rect x="5" y="15" width="9" height="3" rx="1.5" fill="currentColor" opacity=".45" />
        }
      }
    </svg>
  `,
})
export class TngCardBrandIcon {
  /** The card scheme to draw; `unknown` draws a plain card. */
  readonly brand = input<TngCardBrand>('unknown');
  /** The accessible name; defaults to the scheme name. */
  protected readonly name = computed(() => tngCardBrandInfo(this.brand()).name);
}

// ---------------------------------------------------------------------------------------------------------------
// Card input
// ---------------------------------------------------------------------------------------------------------------

/** The value of a card input. It exists only in memory: the component never logs, stores or sends it. */
export interface TngCardValue {
  /** Card number, digits only. */
  number: string;
  /** Expiry as `MM/YY`, or `MM/YYYY` with `expiryFormat="MM/YYYY"`. */
  expiry: string;
  /** Security code, digits only. */
  cvc: string;
  /** Name on the card; present only when `showHolder` is on. */
  holder?: string;
  /** Billing postal code; present only when `showBillingZip` is on. */
  zip?: string;
}

const EMPTY_CARD: TngCardValue = { number: '', expiry: '', cvc: '' };

/**
 * A card form control: number (grouped by scheme, scheme badge, Luhn check), expiry (MM/YY, rejects past dates) and security
 * code (length by scheme), with the browser autofill hints `cc-number`, `cc-exp` and `cc-csc`. The value is
 * `{ number, expiry, cvc }`; it is never logged, stored or sent by the component. Use the published test numbers (for example
 * `4242 4242 4242 4242`) while developing.
 *
 * @example
 * ```html
 * <tng-card-input [(ngModel)]="card" />
 * ```
 */
@Component({
  selector: 'tng-card-input',
  imports: [TngCardBrandIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './payment-inputs.scss',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngCardInput), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => TngCardInput), multi: true },
  ],
  host: {
    class: 'tng-pay tng-card-input',
    '[class.tng-pay--sm]': 'tngSize() === "small"',
    '[class.tng-pay--lg]': 'tngSize() === "large"',
    '[class.tng-disabled]': 'isDisabled()',
  },
  template: `
    <div class="tng-pay__field tng-pay__field--wide">
      @if (showLabels()) {
        <label class="tng-pay__label" [for]="numId">{{ numberLabelText() }}</label>
      }
      <div class="tng-pay__box" [class.tng-focus]="focus() === 'n'" [class.tng-invalid]="!!numberError() || invalid()">
        <input
          #num
          class="tng-pay__input"
          type="text"
          inputmode="numeric"
          autocomplete="cc-number"
          autocapitalize="off"
          spellcheck="false"
          [id]="numId"
          [attr.name]="name() ? name() + '-number' : 'cardnumber'"
          [attr.placeholder]="numberPlaceholder()"
          [attr.aria-label]="showLabels() ? null : numberLabelText()"
          [attr.aria-invalid]="numberError() ? 'true' : null"
          [attr.aria-required]="required() ? 'true' : null"
          [attr.aria-describedby]="numberError() ? numErrId : null"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [value]="numberText()"
          (input)="onNumber($event)"
          (focus)="focus.set('n')"
          (blur)="blurField('n')"
        />
        <span class="tng-pay__brand" aria-hidden="true"><tng-card-brand [brand]="brand()" /></span>
      </div>
      @if (acceptedBrands()?.length) {
        <ul class="tng-pay__accepted" [attr.aria-label]="acceptedLabelText()">
          @for (b of acceptedInfo(); track b.brand) {
            <li [class.tng-pay__accepted--dim]="brand() !== 'unknown' && brand() !== b.brand"><span aria-hidden="true"><tng-card-brand [brand]="b.brand" /></span><span class="tng-pay__sr">{{ b.name }}</span></li>
          }
        </ul>
      }
      <span class="tng-pay__sr" role="status">{{ brandNotice() }}</span>
      <p class="tng-pay__error" [id]="numErrId" aria-live="polite">{{ numberError() }}</p>
    </div>
    @if (showHolder()) {
      <div class="tng-pay__field tng-pay__field--wide">
        @if (showLabels()) {
          <label class="tng-pay__label" [for]="holdId">{{ holderLabelText() }}</label>
        }
        <div class="tng-pay__box" [class.tng-focus]="focus() === 'h'" [class.tng-invalid]="!!holderError() || invalid()">
          <input
            #hold
            class="tng-pay__input"
            type="text"
            autocomplete="cc-name"
            autocapitalize="words"
            spellcheck="false"
            [id]="holdId"
            [attr.name]="name() ? name() + '-holder' : 'ccname'"
            [attr.placeholder]="holderPlaceholder() || null"
            [attr.aria-label]="showLabels() ? null : holderLabelText()"
            [attr.aria-invalid]="holderError() ? 'true' : null"
            [attr.aria-required]="required() ? 'true' : null"
            [attr.aria-describedby]="holderError() ? holdErrId : null"
            [disabled]="isDisabled()"
            [readOnly]="readonly()"
            [value]="val().holder ?? ''"
            (input)="onHolder($event)"
            (focus)="focus.set('h')"
            (blur)="blurField('h')"
          />
        </div>
        <p class="tng-pay__error" [id]="holdErrId" aria-live="polite">{{ holderError() }}</p>
      </div>
    }
    <div class="tng-pay__field">
      @if (showLabels()) {
        <label class="tng-pay__label" [for]="expId">{{ expiryLabelText() }}</label>
      }
      <div class="tng-pay__box" [class.tng-focus]="focus() === 'e'" [class.tng-invalid]="!!expiryError() || invalid()">
        <input
          #exp
          class="tng-pay__input"
          type="text"
          inputmode="numeric"
          autocomplete="cc-exp"
          autocapitalize="off"
          spellcheck="false"
          [attr.maxlength]="expiryFormat() === 'MM/YYYY' ? 7 : 5"
          [id]="expId"
          [attr.name]="name() ? name() + '-expiry' : 'cc-exp'"
          [attr.placeholder]="expiryPlaceholderText()"
          [attr.aria-label]="showLabels() ? null : expiryLabelText()"
          [attr.aria-invalid]="expiryError() ? 'true' : null"
          [attr.aria-describedby]="expiryError() ? expErrId : null"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [value]="val().expiry"
          (input)="onExpiry($event)"
          (focus)="focus.set('e')"
          (blur)="blurField('e')"
        />
      </div>
      <p class="tng-pay__error" [id]="expErrId" aria-live="polite">{{ expiryError() }}</p>
    </div>
    <div class="tng-pay__field">
      @if (showLabels()) {
        <label class="tng-pay__label" [for]="cvcId">{{ cvcLabelText() }}</label>
      }
      <div class="tng-pay__box" [class.tng-focus]="focus() === 'c'" [class.tng-invalid]="!!cvcError() || invalid()">
        <input
          #cvc
          class="tng-pay__input"
          type="text"
          inputmode="numeric"
          autocomplete="cc-csc"
          autocapitalize="off"
          spellcheck="false"
          [id]="cvcId"
          [attr.name]="name() ? name() + '-cvc' : 'cvc'"
          [attr.maxlength]="cvcLen()"
          [attr.placeholder]="cvcPlaceholder() || null"
          [attr.aria-label]="showLabels() ? null : cvcLabelText()"
          [attr.aria-invalid]="cvcError() ? 'true' : null"
          [attr.aria-describedby]="cvcError() ? cvcErrId : null"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [value]="val().cvc"
          (input)="onCvc($event)"
          (focus)="focus.set('c')"
          (blur)="blurField('c')"
        />
      </div>
      <p class="tng-pay__error" [id]="cvcErrId" aria-live="polite">{{ cvcError() }}</p>
    </div>
    @if (showBillingZip()) {
      <div class="tng-pay__field tng-pay__field--wide">
        @if (showLabels()) {
          <label class="tng-pay__label" [for]="zipId">{{ zipLabelText() }}</label>
        }
        <div class="tng-pay__box" [class.tng-focus]="focus() === 'z'" [class.tng-invalid]="!!zipError() || invalid()">
          <input
            #zip
            class="tng-pay__input"
            type="text"
            [attr.inputmode]="zipFormat() === 'us' ? 'numeric' : 'text'"
            autocomplete="billing postal-code"
            autocapitalize="characters"
            spellcheck="false"
            [id]="zipId"
            [attr.name]="name() ? name() + '-zip' : 'postal'"
            [attr.placeholder]="zipPlaceholder() || null"
            [attr.aria-label]="showLabels() ? null : zipLabelText()"
            [attr.aria-invalid]="zipError() ? 'true' : null"
            [attr.aria-required]="required() ? 'true' : null"
            [attr.aria-describedby]="zipError() ? zipErrId : null"
            [disabled]="isDisabled()"
            [readOnly]="readonly()"
            [value]="val().zip ?? ''"
            (input)="onZip($event)"
            (focus)="focus.set('z')"
            (blur)="blurField('z')"
          />
        </div>
        <p class="tng-pay__error" [id]="zipErrId" aria-live="polite">{{ zipError() }}</p>
      </div>
    }
  `,
})
export class TngCardInput implements ControlValueAccessor, Validator {
  private readonly num = viewChild.required<ElementRef<HTMLInputElement>>('num');
  private readonly holdEl = viewChild<ElementRef<HTMLInputElement>>('hold');
  private readonly expEl = viewChild<ElementRef<HTMLInputElement>>('exp');
  private readonly cvcEl = viewChild<ElementRef<HTMLInputElement>>('cvc');
  private readonly zipEl = viewChild<ElementRef<HTMLInputElement>>('zip');
  protected readonly holdId = tngUid('tng-card-holder');
  protected readonly holdErrId = tngUid('tng-card-holder-err');
  protected readonly zipId = tngUid('tng-card-zip');
  protected readonly zipErrId = tngUid('tng-card-zip-err');
  protected readonly numId = tngUid('tng-card-num');
  protected readonly expId = tngUid('tng-card-exp');
  protected readonly cvcId = tngUid('tng-card-cvc');
  protected readonly numErrId = tngUid('tng-card-num-err');
  protected readonly expErrId = tngUid('tng-card-exp-err');
  protected readonly cvcErrId = tngUid('tng-card-cvc-err');

  /** The card details (two-way): `{ number, expiry, cvc }`. Held in memory only. */
  readonly value = model<TngCardValue>({ ...EMPTY_CARD });
  /** Treats an empty field as an error (validation) and sets `aria-required`. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Replaces some of the texts (partial object). */
  readonly messages = input<Partial<TngPaymentMessages>>({});
  /** Shows the visible labels above the fields; when off, the labels become accessible names only. */
  readonly showLabels = input(true, { transform: booleanAttribute });
  /** Label of the card number field. */
  readonly numberLabel = input('Card number');
  /** Label of the expiry field. */
  readonly expiryLabel = input('Expiry');
  /** Label of the security code field. */
  readonly cvcLabel = input('CVC');
  /** Placeholder of the card number field. */
  readonly numberPlaceholder = input('1234 1234 1234 1234');
  /** Placeholder of the expiry field. Left at its default it follows `expiryFormat` (`MM/YY` or `MM/YYYY`). */
  readonly expiryPlaceholder = input('MM/YY');
  /**
   * How the expiry is written and stored: `MM/YY` (default) or `MM/YYYY`, for gateways that want the four digit year. With
   * `MM/YYYY` the date is only complete with four year digits, and a stored `MM/YY` value is widened to `20YY` when written to the control.
   */
  readonly expiryFormat = input<TngExpiryFormat>('MM/YY');
  /** Adds a cardholder name field after the card number (value `holder`, browser hint `cc-name`). It must be filled for the control to be valid. */
  readonly showHolder = input(false, { transform: booleanAttribute });
  /** Label of the cardholder name field. */
  readonly holderLabel = input('Name on card');
  /** Placeholder of the cardholder name field. */
  readonly holderPlaceholder = input('');
  /** Adds a billing postal code field after the security code (value `zip`, browser hint `billing postal-code`). It must be filled and well formed for the control to be valid. */
  readonly showBillingZip = input(false, { transform: booleanAttribute });
  /** Label of the billing postal code field. */
  readonly zipLabel = input('Billing postal code');
  /** Placeholder of the billing postal code field. */
  readonly zipPlaceholder = input('');
  /** How the billing postal code is cleaned and checked: `any` (default, loose) or `us` (five digits or ZIP+4). */
  readonly zipFormat = input<TngPostalFormat>('any');
  /**
   * Moves focus to the next field when the current one is complete while typing: card number (a valid number of its
   * usual length) to the holder or expiry, expiry to the security code, security code to the postal code. Off with `[autoAdvance]="false"`.
   */
  readonly autoAdvance = input(true, { transform: booleanAttribute });
  /** Placeholder of the security code field. */
  readonly cvcPlaceholder = input('');
  /** Prefix of the name attributes of the three inputs. Leave empty for the standard autofill names. */
  readonly name = input<string | null | undefined>();
  /** Shows the values without letting the user change them. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks all three fields as invalid. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Visual size of the control: small, medium or large. */
  readonly tngSize = input<TngControlSize>();
  /** Restricts the accepted card brands. Shows a row of the accepted marks under the number, dims the others, and flags a detected brand that is not listed. */
  readonly acceptedBrands = input<readonly TngCardBrand[] | null>(null);
  /** Label of the accepted brands row (screen readers). */
  readonly acceptedLabel = input('Accepted cards');
  /** Reference date for the expiry check; defaults to today. Useful for tests. */
  readonly now = input<Date | null>(null);
  /** Emits the recognised card scheme whenever it changes. */
  readonly brandChange = output<TngCardBrand>();

  protected readonly focus = signal<'n' | 'e' | 'c' | 'h' | 'z' | null>(null);
  private readonly touchedFields = signal({ n: false, e: false, c: false, h: false, z: false });
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly val = computed(() => this.value() ?? EMPTY_CARD);
  protected readonly numberText = computed(() => tngCardFormat(this.val().number));
  /** The card scheme recognised from the leading digits (`unknown` while undecided). */
  readonly brand = computed(() => tngCardBrand(this.val().number));
  protected readonly brandName = computed(() => tngCardBrandInfo(this.brand()).name);
  protected readonly brandNotice = computed(() => (this.brand() === 'unknown' ? '' : fill(this.msg().brandDetected, { brand: this.brandName() })));
  protected readonly brandRejected = computed(() => { const a = this.acceptedBrands(); return !!a && a.length > 0 && this.brand() !== 'unknown' && !a.includes(this.brand()); });
  protected readonly acceptedInfo = computed(() => (this.acceptedBrands() ?? []).map((b) => tngCardBrandInfo(b)));
  protected readonly numberLabelText = computed(() => tngText(this.i18n, 'tng.paymentInputs.numberLabel', this.numberLabel(), 'Card number'));
  protected readonly expiryLabelText = computed(() => tngText(this.i18n, 'tng.paymentInputs.expiryLabel', this.expiryLabel(), 'Expiry'));
  protected readonly cvcLabelText = computed(() => tngText(this.i18n, 'tng.paymentInputs.cvcLabel', this.cvcLabel(), 'CVC'));
  protected readonly expiryPlaceholderText = computed(() => {
    const t = tngText(this.i18n, 'tng.paymentInputs.expiryPlaceholder', this.expiryPlaceholder(), 'MM/YY');
    return this.expiryFormat() === 'MM/YYYY' && t === 'MM/YY' ? 'MM/YYYY' : t;
  });
  protected readonly holderLabelText = computed(() => tngText(this.i18n, 'tng.paymentInputs.holderLabel', this.holderLabel(), 'Name on card'));
  protected readonly zipLabelText = computed(() => tngText(this.i18n, 'tng.paymentInputs.zipLabel', this.zipLabel(), 'Billing postal code'));
  protected readonly acceptedLabelText = computed(() => tngText(this.i18n, 'tng.paymentInputs.acceptedLabel', this.acceptedLabel(), 'Accepted cards'));
  protected readonly cvcLen = computed(() => tngCardCvcLength(this.val().number));
  private readonly i18n = inject(TngI18n);
  private readonly msg = computed<TngPaymentMessages>(() => paymentMessages(this.i18n, this.messages()));

  /** Problem of each field, regardless of whether the user has been there yet. */
  private readonly problems = computed(() => {
    const v = this.val();
    const n = tngCardNumberCheck(v.number);
    const e = tngExpiryCheck(v.expiry, this.now() ?? new Date(), this.expiryFormat());
    const cvcLen = this.cvcLen();
    const cvc = v.cvc === '' ? 'empty' : v.cvc.length !== cvcLen ? 'length' : null;
    const h = this.showHolder() && !(v.holder ?? '').trim() ? 'empty' : null;
    const z = this.showBillingZip() ? tngPostalCheck(v.zip ?? '', this.zipFormat()) : null;
    return { n: n.problem ?? null, e: e.problem ?? null, c: cvc, h, z };
  });

  protected readonly numberError = computed(() => {
    const p = this.problems().n;
    if (this.brandRejected()) return fill(this.msg().cardBrand, { brand: this.brandName() });
    if (!p) return '';
    const touched = this.touchedFields().n;
    // a number that is as long as it can be, or has all its digits but a wrong check digit, is reported at once
    if (p === 'luhn' || p === 'length') return this.msg()[p === 'luhn' ? 'cardLuhn' : 'cardLength'];
    if (p === 'empty') return touched && this.required() ? this.msg().cardEmpty : '';
    return touched ? this.msg().cardIncomplete : '';
  });
  protected readonly expiryError = computed(() => {
    const p = this.problems().e;
    const touched = this.touchedFields().e;
    if (!p) return '';
    if (p === 'empty') return touched && this.required() ? this.msg().expiryEmpty : '';
    if (p === 'incomplete') return touched ? this.msg().expiryIncomplete.replace('MM/YY', this.expiryFormat()) : '';
    if (p === 'month' || p === 'expired' || p === 'far') {
      // complete input: show the reason straight away
      return this.msg()[p === 'month' ? 'expiryMonth' : p === 'expired' ? 'expiryExpired' : 'expiryFar'];
    }
    return '';
  });
  protected readonly cvcError = computed(() => {
    const p = this.problems().c;
    const touched = this.touchedFields().c;
    if (!p || !touched) return '';
    if (p === 'empty') return this.required() ? this.msg().cvcEmpty : '';
    return fill(this.msg().cvcLength, { n: this.cvcLen() });
  });

  protected readonly holderError = computed(() => (this.problems().h && this.touchedFields().h && this.required() ? this.msg().holderEmpty : ''));
  protected readonly zipError = computed(() => {
    const p = this.problems().z;
    if (!p || !this.touchedFields().z) return '';
    if (p === 'empty') return this.required() ? this.msg().zipEmpty : '';
    return this.msg().zipInvalid;
  });

  private onModelChange: (v: TngCardValue) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;
  private lastBrand: TngCardBrand = 'unknown';

  // ---- forms API ------------------------------------------------------------------------------

  writeValue(v: unknown): void {
    const o = (v ?? {}) as Partial<TngCardValue>;
    let digits = tngDigitsOnly(o.expiry ?? '');
    // a stored MM/YY becomes MM/20YY when the control wants four year digits
    if (this.expiryFormat() === 'MM/YYYY' && digits.length === 4) digits = digits.slice(0, 2) + '20' + digits.slice(2);
    const next: TngCardValue = {
      number: tngDigitsOnly(o.number ?? '').slice(0, 19),
      expiry: tngExpiryFormat(digits, this.expiryFormat()),
      cvc: tngDigitsOnly(o.cvc ?? '').slice(0, 4),
    };
    if (o.holder !== undefined) next.holder = String(o.holder);
    if (o.zip !== undefined) next.zip = tngPostalFormat(String(o.zip), this.zipFormat());
    this.value.set(next);
    this.lastBrand = this.brand();
  }
  registerOnChange(fn: (v: TngCardValue) => void): void {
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
  /** Reports `card` errors per field: `{ card: { number?, expiry?, cvc? } }` with the reason codes. An untouched empty control is valid unless `required`. */
  validate(control: AbstractControl): ValidationErrors | null {
    const v = (control.value ?? EMPTY_CARD) as TngCardValue;
    if (!v.number && !v.expiry && !v.cvc && !v.holder && !v.zip && !this.required()) return null;
    const n = tngCardNumberCheck(v.number ?? '');
    const e = tngExpiryCheck(v.expiry ?? '', this.now() ?? new Date(), this.expiryFormat());
    const cvcOk = (v.cvc ?? '').length === tngCardCvcLength(v.number ?? '');
    const a = this.acceptedBrands();
    const rejected = !!a && a.length > 0 && n.brand !== 'unknown' && !a.includes(n.brand);
    const holder = this.showHolder() && !(v.holder ?? '').trim() ? 'empty' : null;
    const zip = this.showBillingZip() ? tngPostalCheck(v.zip ?? '', this.zipFormat()) : null;
    if (n.valid && e.valid && cvcOk && !rejected && !holder && !zip) return null;
    const card: { number?: string; expiry?: string; cvc?: string; holder?: string; zip?: string } = {};
    if (holder) card.holder = holder;
    if (zip) card.zip = zip;
    if (rejected) card.number = 'brand';
    else if (!n.valid) card.number = n.problem;
    if (!e.valid) card.expiry = e.problem;
    if (!cvcOk) card.cvc = (v.cvc ?? '') === '' ? 'empty' : 'length';
    return { card };
  }

  /** Moves focus to the card number. */
  focusNumber(): void {
    this.num().nativeElement.focus();
  }

  // ---- editing --------------------------------------------------------------------------------

  private commit(next: TngCardValue): void {
    this.value.set(next);
    this.onModelChange(next);
    this.onValidatorChange();
    const b = tngCardBrand(next.number);
    if (b !== this.lastBrand) {
      this.lastBrand = b;
      this.brandChange.emit(b);
    }
  }

  protected onNumber(e: Event): void {
    const el = e.target as HTMLInputElement;
    const digits = tngDigitsOnly(el.value);
    const cut = digits.slice(0, tngCardMaxLength(digits));
    reformat(el, tngCardFormat(cut), /\D/g, this.focus() === 'n');
    let cvc = this.val().cvc;
    const len = tngCardCvcLength(cut);
    if (cvc.length > len) cvc = cvc.slice(0, len);
    this.commit({ ...this.val(), number: cut, cvc });
    if (this.typedIn(e) && tngCardNumberCheck(cut).valid && cut.length === this.usualLength(cut)) this.advance(this.holdEl() ?? this.expEl());
  }

  /** The length a number of this scheme usually has: 16 when the scheme allows it, otherwise its longest. */
  private usualLength(number: string): number {
    const l = tngCardBrandInfo(tngCardBrand(number)).lengths;
    return l.includes(16) ? 16 : l[l.length - 1];
  }

  private typedIn(e: Event): boolean {
    return !!(e as InputEvent).inputType?.startsWith('insert');
  }

  private advance(next: ElementRef<HTMLInputElement> | undefined): void {
    if (!this.autoAdvance() || this.readonly() || !next || next.nativeElement.disabled) return;
    next.nativeElement.focus();
  }

  protected onHolder(e: Event): void {
    const el = e.target as HTMLInputElement;
    this.commit({ ...this.val(), holder: el.value });
  }

  protected onZip(e: Event): void {
    const el = e.target as HTMLInputElement;
    const text = tngPostalFormat(el.value, this.zipFormat());
    if (el.value !== text) el.value = text;
    this.commit({ ...this.val(), zip: text });
  }

  protected onExpiry(e: Event): void {
    const el = e.target as HTMLInputElement;
    const ie = e as InputEvent;
    const digits = tngDigitsOnly(el.value);
    const fmt = this.expiryFormat();
    let d = digits;
    // autofill or paste of MM/YY into a four digit year field: widen the year
    if (fmt === 'MM/YYYY' && d.length === 4 && (ie.inputType === 'insertFromPaste' || ie.inputType === 'insertReplacementText' || !ie.inputType)) d = d.slice(0, 2) + '20' + d.slice(2);
    let text = tngExpiryFormat(d, fmt);
    // typing the second digit adds the slash; deleting does not bring it back
    if (ie.inputType?.startsWith('insert') && d.length === 2 && text.length === 2 && Number(text) >= 1 && Number(text) <= 12) text += '/';
    el.value = text;
    this.commit({ ...this.val(), expiry: text });
    if (this.typedIn(e) && tngExpiryCheck(text, this.now() ?? new Date(), fmt).valid) this.advance(this.cvcEl());
  }

  protected onCvc(e: Event): void {
    const el = e.target as HTMLInputElement;
    const cvc = tngDigitsOnly(el.value).slice(0, this.cvcLen());
    if (el.value !== cvc) el.value = cvc;
    this.commit({ ...this.val(), cvc });
    if (this.typedIn(e) && cvc.length === this.cvcLen()) this.advance(this.zipEl());
  }

  protected blurField(f: 'n' | 'e' | 'c' | 'h' | 'z'): void {
    this.focus.set(null);
    this.touchedFields.update((t) => ({ ...t, [f]: true }));
    this.onTouched();
  }
}

// ---------------------------------------------------------------------------------------------------------------
// IBAN input
// ---------------------------------------------------------------------------------------------------------------

/**
 * An IBAN field. Typing or pasting (with or without spaces, in any case) shows the IBAN in blocks of four and the model
 * holds the compact upper case IBAN. It checks the country, its length and the mod 97 check digits; it does not
 * prove that the account exists.
 *
 * @example
 * ```html
 * <tng-iban-input [(ngModel)]="iban" ariaLabel="IBAN" />
 * ```
 */
@Component({
  selector: 'tng-iban-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './payment-inputs.scss',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngIbanInput), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => TngIbanInput), multi: true },
  ],
  host: {
    class: 'tng-pay tng-iban-input',
    '[class.tng-pay--sm]': 'tngSize() === "small"',
    '[class.tng-pay--lg]': 'tngSize() === "large"',
    '[class.tng-disabled]': 'isDisabled()',
  },
  template: `
    <div class="tng-pay__field tng-pay__field--wide">
      @if (label()) {
        <label class="tng-pay__label" [for]="id()">{{ label() }}</label>
      }
      <div class="tng-pay__box" [class.tng-focus]="focused()" [class.tng-invalid]="!!error() || invalid()">
        <input
          #box
          class="tng-pay__input tng-pay__input--mono"
          type="text"
          inputmode="text"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          [id]="id()"
          [attr.name]="name() || null"
          [attr.placeholder]="placeholder() || null"
          [attr.aria-label]="label() ? null : ariaLabelText()"
          [attr.aria-invalid]="error() ? 'true' : null"
          [attr.aria-required]="required() ? 'true' : null"
          [attr.aria-describedby]="errId"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [value]="text()"
          (input)="onInput($event)"
          (focus)="focused.set(true)"
          (blur)="onBlur()"
        />
        @if (check().valid) {
          <svg class="tng-pay__ok" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>
        }
      </div>
      <p class="tng-pay__error" [id]="errId" aria-live="polite">{{ error() }}</p>
    </div>
  `,
})
export class TngIbanInput implements ControlValueAccessor, Validator {
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  protected readonly errId = tngUid('tng-iban-err');
  private readonly uid = tngUid('tng-iban');

  /** The IBAN without spaces, upper case (two-way). */
  readonly value = model('');
  /** Visible label above the field; leave empty for none and set `ariaLabel`. */
  readonly label = input('');
  /** Accessible name used when there is no visible label. */
  readonly ariaLabel = input('IBAN');
  /** The id of the inner input, so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** Limits the accepted countries to this list of codes (for example the SEPA countries); other countries are rejected. */
  readonly countries = input<readonly string[] | null>(null);
  /** Treats an empty field as an error (validation) and sets `aria-required`. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Replaces some of the texts (partial object). */
  readonly messages = input<Partial<TngPaymentMessages>>({});
  /** Hint text shown while the field is empty. */
  readonly placeholder = input<string | null | undefined>('DE89 3704 0044 0532 0130 00');
  /** The name attribute of the input. */
  readonly name = input<string | null | undefined>();
  /** Shows the IBAN without letting the user change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Visual size of the control: small, medium or large. */
  readonly tngSize = input<TngControlSize>();

  protected readonly id = computed(() => this.inputId() || this.uid);
  protected readonly focused = signal(false);
  private readonly touched = signal(false);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly text = computed(() => tngIbanFormat(this.value()));
  protected readonly ariaLabelText = computed(() => tngText(this.i18n, 'tng.ibanInput.ariaLabel', this.ariaLabel(), 'IBAN'));
  private readonly i18n = inject(TngI18n);
  private readonly msg = computed<TngPaymentMessages>(() => paymentMessages(this.i18n, this.messages()));
  protected readonly check = computed(() => this.checkOf(this.value()));

  protected readonly error = computed(() => {
    const c = this.check();
    const raw = this.value();
    if (c.valid) return '';
    const m = this.msg();
    if (c.problem === 'empty') return this.touched() && this.required() ? m.ibanEmpty : '';
    if (c.problem === 'country') return this.touched() || raw.length >= 2 ? m.ibanCountry : '';
    if (c.problem === 'length') return this.touched() ? fill(m.ibanLength, { n: c.expectedLength ?? '', country: c.country ?? '' }) : '';
    if (c.problem === 'chars') return raw.length >= 4 ? m.ibanChars : '';
    return m.ibanChecksum;
  });

  private onModelChange: (v: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;

  private checkOf(v: string) {
    const c = tngIbanCheck(v);
    const list = this.countries();
    if (c.valid && list && c.country && !list.includes(c.country)) return { ...c, valid: false, problem: 'country' as const };
    return c;
  }

  writeValue(v: unknown): void {
    this.value.set(typeof v === 'string' ? tngIbanClean(v).slice(0, 34) : '');
  }
  registerOnChange(fn: (v: string) => void): void {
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
  /** Reports an `iban` error with the reason (`country`, `length`, `chars` or `checksum`); an empty value is valid unless `required`. */
  validate(control: AbstractControl): ValidationErrors | null {
    const v = typeof control.value === 'string' ? control.value : '';
    const c = this.checkOf(v);
    if (c.valid) return null;
    if (c.problem === 'empty') return this.required() ? { iban: { reason: 'empty' } } : null;
    return { iban: { reason: c.problem, expectedLength: c.expectedLength } };
  }

  /** Moves focus to the input. */
  focus(): void {
    this.box().nativeElement.focus();
  }

  protected onInput(e: Event): void {
    const el = e.target as HTMLInputElement;
    let clean = tngIbanClean(el.value);
    const known = TNG_IBAN_LENGTHS[clean.slice(0, 2)];
    clean = clean.slice(0, known ?? 34);
    reformat(el, tngIbanFormat(clean), /[^0-9a-zA-Z]/g, this.focused());
    this.value.set(clean);
    this.onModelChange(clean);
    this.onValidatorChange();
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.touched.set(true);
    this.onTouched();
  }
}

// ---------------------------------------------------------------------------------------------------------------
// VAT input
// ---------------------------------------------------------------------------------------------------------------

/**
 * A VAT or tax id field for EU countries, Northern Ireland, the UK, Norway, Switzerland, India (GSTIN) and Australia (ABN).
 * It formats the id and checks its format and, where the country has a simple rule, its check digit. A passing id is only
 * well formed: it may still be unregistered, so confirm business customers with the tax authority (VIES for the EU).
 *
 * @example
 * ```html
 * <tng-vat-input [(ngModel)]="vatId" ariaLabel="VAT id" />
 * ```
 */
@Component({
  selector: 'tng-vat-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './payment-inputs.scss',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngVatInput), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => TngVatInput), multi: true },
  ],
  host: {
    class: 'tng-pay tng-vat-input',
    '[class.tng-pay--sm]': 'tngSize() === "small"',
    '[class.tng-pay--lg]': 'tngSize() === "large"',
    '[class.tng-disabled]': 'isDisabled()',
  },
  template: `
    <div class="tng-pay__field tng-pay__field--wide">
      @if (label()) {
        <label class="tng-pay__label" [for]="id()">{{ label() }}</label>
      }
      <div class="tng-pay__box" [class.tng-focus]="focused()" [class.tng-invalid]="!!error() || invalid()">
        <input
          #box
          class="tng-pay__input tng-pay__input--mono"
          type="text"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          [id]="id()"
          [attr.name]="name() || null"
          [attr.placeholder]="shownPlaceholder()"
          [attr.aria-label]="label() ? null : ariaLabelText()"
          [attr.aria-invalid]="error() ? 'true' : null"
          [attr.aria-required]="required() ? 'true' : null"
          [attr.aria-describedby]="errId"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [value]="text()"
          (input)="onInput($event)"
          (focus)="focused.set(true)"
          (blur)="onBlur()"
        />
        @if (check().valid) {
          <svg class="tng-pay__ok" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>
        }
      </div>
      <p class="tng-pay__hint">{{ hintText() }}</p>
      <p class="tng-pay__error" [id]="errId" aria-live="polite">{{ error() }}</p>
    </div>
  `,
})
export class TngVatInput implements ControlValueAccessor, Validator {
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  protected readonly errId = tngUid('tng-vat-err');
  private readonly uid = tngUid('tng-vat');

  /** The id without spaces, upper case, with its country prefix (two-way). */
  readonly value = model('');
  /** Fixes the country: `DE` (or `GR` for Greece) lets users type the number without the prefix; needed for India and Australia, which have none. */
  readonly country = input<string | null | undefined>();
  /** Visible label above the field; leave empty for none and set `ariaLabel`. */
  readonly label = input('');
  /** Accessible name used when there is no visible label. */
  readonly ariaLabel = input('VAT id');
  /** The id of the inner input, so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** A note under the field; the default reminds users that the check covers the format only. Empty text hides it. */
  readonly hint = input('Format check only; it does not confirm the number is registered.');
  /** Treats an empty field as an error (validation) and sets `aria-required`. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Replaces some of the texts (partial object). */
  readonly messages = input<Partial<TngPaymentMessages>>({});
  /** Hint text shown while the field is empty; defaults to an example of the chosen country. */
  readonly placeholder = input<string | null | undefined>();
  /** The name attribute of the input. */
  readonly name = input<string | null | undefined>();
  /** Shows the id without letting the user change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Visual size of the control: small, medium or large. */
  readonly tngSize = input<TngControlSize>();

  protected readonly id = computed(() => this.inputId() || this.uid);
  protected readonly focused = signal(false);
  private readonly touched = signal(false);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly text = computed(() => tngVatFormat(this.value(), this.country()));
  protected readonly ariaLabelText = computed(() => tngText(this.i18n, 'tng.vatInput.ariaLabel', this.ariaLabel(), 'VAT id'));
  protected readonly hintText = computed(() => tngText(this.i18n, 'tng.vatInput.hint', this.hint(), 'Format check only; it does not confirm the number is registered.'));
  protected readonly check = computed(() => tngVatCheck(this.value(), this.country()));
  private readonly i18n = inject(TngI18n);
  private readonly msg = computed<TngPaymentMessages>(() => paymentMessages(this.i18n, this.messages()));
  protected readonly shownPlaceholder = computed(() => {
    if (this.placeholder()) return this.placeholder();
    const code = (this.country() ?? 'DE').toUpperCase() === 'GR' ? 'EL' : (this.country() ?? 'DE').toUpperCase();
    return TNG_VAT_COUNTRIES.find((c) => c.code === code)?.example ?? 'DE136695976';
  });

  protected readonly error = computed(() => {
    const c = this.check();
    if (c.valid) return '';
    const m = this.msg();
    if (c.problem === 'empty') return this.touched() && this.required() ? m.vatEmpty : '';
    if (!this.touched()) return c.problem === 'checksum' ? m.vatChecksum : '';
    if (c.problem === 'country') return m.vatCountry;
    if (c.problem === 'format') {
      const meta = TNG_VAT_COUNTRIES.find((x) => x.code === c.country);
      return fill(m.vatFormat, { example: meta?.example ?? '' });
    }
    return m.vatChecksum;
  });

  private onModelChange: (v: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;

  writeValue(v: unknown): void {
    this.value.set(typeof v === 'string' ? tngVatClean(v).slice(0, 20) : '');
  }
  registerOnChange(fn: (v: string) => void): void {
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
  /** Reports a `vat` error with the reason (`country`, `format` or `checksum`); an empty value is valid unless `required`. */
  validate(control: AbstractControl): ValidationErrors | null {
    const v = typeof control.value === 'string' ? control.value : '';
    const c = tngVatCheck(v, this.country());
    if (c.valid) return null;
    if (c.problem === 'empty') return this.required() ? { vat: { reason: 'empty' } } : null;
    return { vat: { reason: c.problem, country: c.country } };
  }

  /** Moves focus to the input. */
  focus(): void {
    this.box().nativeElement.focus();
  }

  protected onInput(e: Event): void {
    const el = e.target as HTMLInputElement;
    const clean = tngVatClean(el.value).slice(0, 20);
    reformat(el, tngVatFormat(clean, this.country()), /[\s.\-/]/g, this.focused());
    this.value.set(clean);
    this.onModelChange(clean);
    this.onValidatorChange();
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.touched.set(true);
    this.onTouched();
  }
}
