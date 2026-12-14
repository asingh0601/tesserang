import { DOCUMENT } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { AbstractControl, ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngControlSize } from '../input-text/input-text';
import { tngUid } from '../overlay/overlay';
import {
  tngLatinLocale,
  TngDecimal,
  tngCurrencyDecimals,
  tngDecimalFrom,
  tngDecimalFromMinor,
  tngDecimalToNumber,
  tngParseAmount,
  tngRoundDecimal,
  tngSeparatorsOf,
  tngToMinorUnits,
} from './currency-math';

function optNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

/**
 * A money field. The amount is formatted as you type with the locale's grouping and decimal separator, the symbol
 * of the currency sits beside the number, and all arithmetic is done on decimal digits and integer minor units, so
 * there is no floating point error. The model is a `number | null` (major units), or an integer of minor units
 * with `valueType="minor"`.
 *
 * @example
 * ```html
 * <tng-currency-input [ngModel]="amount" currency="EUR" locale="de-DE" />
 * ```
 */
@Component({
  selector: 'tng-currency-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './currency-input.scss',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngCurrencyInput), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => TngCurrencyInput), multi: true },
  ],
  host: {
    class: 'tng-currency-input',
    '[class.tng-currency-input--sm]': 'tngSize() === "small"',
    '[class.tng-currency-input--lg]': 'tngSize() === "large"',
    '[class.tng-focus]': 'focused()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-filled]': 'dec() !== null',
  },
  template: `
    @if (symbol().before) {
      <span class="tng-currency-input__symbol" aria-hidden="true">{{ symbol().text }}</span>
    }
    <input
      #box
      type="text"
      class="tng-currency-input__field"
      autocomplete="off"
      spellcheck="false"
      [attr.inputmode]="places() > 0 ? 'decimal' : 'numeric'"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholder() || null"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-describedby]="descId"
      [attr.aria-invalid]="invalid() ? 'true' : null"
      [disabled]="isDisabled()"
      [readOnly]="readonly()"
      [value]="text()"
      (input)="onInput($event)"
      (paste)="onPaste($event)"
      (keydown)="onKey($event)"
      (focus)="focused.set(true)"
      (blur)="onBlur()"
    />
    @if (!symbol().before) {
      <span class="tng-currency-input__symbol tng-currency-input__symbol--after" aria-hidden="true">{{ symbol().text }}</span>
    }
    @if (showSelector()) {
      <select class="tng-currency-input__select" [attr.aria-label]="currencyText()" [disabled]="isDisabled() || readonly()" (change)="onCurrencyPick($event)">
        @for (c of currencies(); track c) {
          <option [value]="c" [selected]="c === currency()">{{ c }}</option>
        }
      </select>
    }
    <span class="tng-currency-input__sr" [id]="descId">{{ currencyText() }}: {{ currency() }}</span>
  `,
})
export class TngCurrencyInput implements ControlValueAccessor, Validator {
  private readonly doc = inject(DOCUMENT);
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  protected readonly descId = tngUid('tng-cur-desc');

  /** ISO 4217 currency code (two-way). Sets the symbol and the default number of decimals. */
  readonly currency = model('USD');
  /** Currency codes offered in a selector next to the amount. Leave empty (or one entry) for no selector. */
  readonly currencies = input<readonly string[]>([]);
  /** Locale tag for separators and symbol placement. Defaults to the `lang` of the page, then `en-US`. */
  readonly locale = input<string | null | undefined>();
  /** How the currency is written beside the number: its symbol, narrow symbol, ISO code or full name. */
  readonly currencyDisplay = input<'symbol' | 'narrowSymbol' | 'code' | 'name'>('symbol');
  /** What the model holds: the amount (`number`, major units) or an integer of minor units (cents). */
  readonly valueType = input<'number' | 'minor'>('number');
  /** Number of decimals; the default comes from the currency (JPY 0, USD 2, KWD 3). */
  readonly decimals = input<number | null, unknown>(null, { transform: optNumber });
  /** Smallest allowed amount in major units; applied when the field is left and reported as a `min` error. */
  readonly min = input<number | null, unknown>(null, { transform: optNumber });
  /** Largest allowed amount in major units; applied when the field is left and reported as a `max` error. */
  readonly max = input<number | null, unknown>(null, { transform: optNumber });
  /** Amount added by the arrow keys, in major units (Shift or Page keys use ten times as much). */
  readonly step = input(1, { transform: numberAttribute });
  /** Allows negative amounts. */
  readonly allowNegative = input(false, { transform: booleanAttribute });
  /** Hint text shown while the field is empty. */
  readonly placeholder = input<string | null | undefined>();
  /** Accessible name of the currency selector and prefix of the currency announcement. */
  readonly currencyLabel = input('Currency');
  /** The name attribute of the input. */
  readonly name = input<string | null | undefined>();
  /** Shows the amount without letting the user change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Visual size of the control: small, medium or large. */
  readonly tngSize = input<TngControlSize>();
  /** Makes the control fill the width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** The id set on the inner input, so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** Accessible name for assistive technology when there is no visible label. */
  readonly ariaLabel = input<string | null | undefined>();

  private readonly i18n = inject(TngI18n);
  protected readonly currencyText = computed(() => tngText(this.i18n, 'tng.currencyInput.currencyLabel', this.currencyLabel(), 'Currency'));
  protected readonly dec = signal<TngDecimal | null>(null);
  protected readonly text = signal('');
  protected readonly focused = signal(false);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  protected readonly loc = computed(() => this.locale() || this.doc.documentElement?.lang || 'en-US');
  protected readonly seps = computed(() => tngSeparatorsOf(this.loc()));
  protected readonly places = computed(() => this.decimals() ?? tngCurrencyDecimals(this.currency(), this.loc()));
  private readonly intFmt = computed(() => new Intl.NumberFormat(tngLatinLocale(this.loc()), { maximumFractionDigits: 0, useGrouping: true }));
  protected readonly showSelector = computed(() => this.currencies().length > 1);
  protected readonly symbol = computed(() => {
    try {
      const parts = new Intl.NumberFormat(tngLatinLocale(this.loc()), { style: 'currency', currency: this.currency(), currencyDisplay: this.currencyDisplay() }).formatToParts(1);
      const ci = parts.findIndex((p) => p.type === 'currency');
      const ii = parts.findIndex((p) => p.type === 'integer');
      return { text: parts[ci]?.value ?? this.currency(), before: ci <= ii };
    } catch {
      return { text: this.currency(), before: true };
    }
  });
  private readonly minMinor = computed(() => (this.min() === null ? null : tngToMinorUnits(this.min()!, this.places())));
  private readonly maxMinor = computed(() => (this.max() === null ? null : tngToMinorUnits(this.max()!, this.places())));

  private onModelChange: (v: unknown) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;
  private lastDecimals: number | null = null;

  constructor() {
    // decimals, locale or currency changed: re-round the amount and redraw the text
    effect(() => {
      const d = this.places();
      this.seps();
      this.intFmt();
      untracked(() => this.onFormatChange(d));
    });
  }

  private onFormatChange(d: number): void {
    const cur = this.dec();
    const decimalsChanged = this.lastDecimals !== null && this.lastDecimals !== d;
    this.lastDecimals = d;
    if (cur && decimalsChanged && cur.frac.length > d) {
      this.dec.set(tngRoundDecimal(cur, d));
      this.emit();
    }
    this.text.set(this.dec() ? this.format(this.dec()!, false, true) : this.text() === '-' ? '-' : '');
  }

  // ---- forms API ------------------------------------------------------------------------------

  writeValue(v: unknown): void {
    const d = this.places();
    let dec: TngDecimal | null = null;
    if (typeof v === 'number' && Number.isFinite(v)) {
      dec = this.valueType() === 'minor' ? tngDecimalFromMinor(BigInt(Math.round(v)), d) : tngRoundDecimal(tngDecimalFrom(v)!, d);
    }
    this.dec.set(dec);
    this.text.set(dec ? this.format(dec, false, true) : '');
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
  /** Adds `min` or `max` errors (with the limit and the actual amount) when the value is outside the range. */
  validate(control: AbstractControl): ValidationErrors | null {
    const v = control.value;
    if (typeof v !== 'number' || !Number.isFinite(v)) return null;
    const d = this.places();
    const minor = this.valueType() === 'minor' ? BigInt(Math.round(v)) : tngToMinorUnits(v, d);
    const lo = this.minMinor();
    const hi = this.maxMinor();
    if (lo !== null && minor < lo) return { min: { min: this.min(), actual: v } };
    if (hi !== null && minor > hi) return { max: { max: this.max(), actual: v } };
    return null;
  }

  /** Moves focus to the input. */
  focus(): void {
    this.box().nativeElement.focus();
  }

  // ---- formatting -----------------------------------------------------------------------------

  /** Text for an amount. `point` keeps a typed decimal separator; `pad` fills the decimals with zeros. */
  private format(dec: TngDecimal, point: boolean, pad: boolean): string {
    const d = this.places();
    const int = this.intFmt().format(BigInt(dec.int));
    const frac = pad ? dec.frac.padEnd(d, '0') : dec.frac;
    const showPoint = d > 0 && (pad ? frac.length > 0 : frac.length > 0 || point);
    return (dec.neg ? '-' : '') + int + (showPoint ? this.seps().decimal + frac : '');
  }

  private emit(): void {
    const dec = this.dec();
    let out: number | null = null;
    if (dec) out = this.valueType() === 'minor' ? Number(tngToMinorUnits(dec, this.places())) : tngDecimalToNumber(dec);
    this.onModelChange(out);
    this.onValidatorChange();
  }

  private maxIntDigits(): number {
    return Math.max(1, 15 - this.places());
  }

  // ---- editing --------------------------------------------------------------------------------

  protected onInput(e: Event): void {
    const el = e.target as HTMLInputElement;
    const ie = e as InputEvent;
    const D = this.seps().decimal;
    let raw = el.value;
    const caret = el.selectionStart ?? raw.length;
    // the other of "." and "," also means a decimal point when typed
    if (ie.inputType === 'insertText' && (ie.data === '.' || ie.data === ',') && ie.data !== D && this.places() > 0 && caret > 0) {
      raw = raw.slice(0, caret - 1) + D + raw.slice(caret);
    }
    this.applyRaw(el, raw, caret);
  }

  /** Reads edited text strictly (typing), updates the model and redraws with the caret kept in place. */
  private applyRaw(el: HTMLInputElement, raw: string, caret: number): void {
    const d = this.places();
    const r = tngParseAmount(raw, this.seps(), { decimals: d, allowNegative: this.allowNegative(), truncate: true, mode: 'strict' });
    let dec = r.decimal;
    if (dec && dec.int.length > this.maxIntDigits()) dec = { ...dec, int: dec.int.slice(0, this.maxIntDigits()) };
    const totalDigits = raw.replace(/\D/g, '').length;
    const rightDigits = raw.slice(caret).replace(/\D/g, '').length;
    const afterPoint = r.decimalIndex >= 0 && caret > r.decimalIndex;
    this.dec.set(dec);
    const text = dec ? this.format(dec, r.hasDecimalPoint, false) : r.negative ? '-' : '';
    this.text.set(text);
    el.value = text;
    if (this.doc.activeElement === el) {
      const digitsNow = text.replace(/\D/g, '').length;
      const left = Math.max(0, digitsNow - Math.min(rightDigits, digitsNow, totalDigits));
      let pos: number;
      if (left === 0) pos = text.startsWith('-') ? 1 : 0;
      else {
        let seen = 0;
        pos = text.length;
        for (let i = 0; i < text.length; i++) {
          if (text[i] >= '0' && text[i] <= '9' && ++seen === left) {
            pos = i + 1;
            break;
          }
        }
        const pt = text.indexOf(this.seps().decimal);
        const intLen = pt >= 0 ? text.slice(0, pt).replace(/\D/g, '').length : -1;
        if (pt >= 0 && afterPoint && left === intLen) pos = pt + 1;
      }
      if (rightDigits === 0 && !(afterPoint && !dec)) pos = text.length;
      el.setSelectionRange(pos, pos);
    }
    this.emit();
  }

  protected onPaste(e: ClipboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    const el = e.target as HTMLInputElement;
    const clip = e.clipboardData?.getData('text') ?? '';
    const d = this.places();
    const r = tngParseAmount(clip, this.seps(), { decimals: d, allowNegative: this.allowNegative(), mode: 'smart' });
    if (!r.decimal) return;
    e.preventDefault();
    let dec = r.decimal;
    if (dec.int.length > this.maxIntDigits()) dec = { ...dec, int: dec.int.slice(0, this.maxIntDigits()) };
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? start;
    if (start === 0 && end === el.value.length) {
      // the whole field is replaced: keep the pasted amount, rounded half away from zero
      this.dec.set(dec);
      const text = this.format(dec, false, false);
      this.text.set(text);
      el.value = text;
      el.setSelectionRange(text.length, text.length);
      this.emit();
      return;
    }
    // pasted into the middle of existing text: insert its plain form and read the result as typed text
    const piece = (dec.neg ? '-' : '') + dec.int + (dec.frac ? this.seps().decimal + dec.frac : '');
    const raw = el.value.slice(0, start) + piece + el.value.slice(end);
    this.applyRaw(el, raw, start + piece.length);
  }

  protected onKey(e: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    let dir = 0;
    let mult = 1;
    switch (e.key) {
      case 'ArrowUp':
        dir = 1;
        mult = e.shiftKey ? 10 : 1;
        break;
      case 'ArrowDown':
        dir = -1;
        mult = e.shiftKey ? 10 : 1;
        break;
      case 'PageUp':
        dir = 1;
        mult = 10;
        break;
      case 'PageDown':
        dir = -1;
        mult = 10;
        break;
      case 'Enter':
        this.commit();
        return;
      default:
        return;
    }
    e.preventDefault();
    this.stepBy(dir * mult);
  }

  private stepBy(times: number): void {
    const d = this.places();
    const cur = this.dec();
    const stepMinor = tngToMinorUnits(this.step() > 0 ? this.step() : 1, d) || 1n;
    let minor = cur ? tngToMinorUnits(cur, d) : 0n;
    if (!cur && this.minMinor() !== null && this.minMinor()! > 0n && times > 0) minor = this.minMinor()! - stepMinor * BigInt(times);
    minor += stepMinor * BigInt(times);
    minor = this.clamp(minor);
    const dec = tngDecimalFromMinor(minor, d);
    this.dec.set(dec);
    const el = this.box().nativeElement;
    const text = this.format(dec, false, true);
    this.text.set(text);
    el.value = text;
    this.emit();
  }

  private clamp(minor: bigint): bigint {
    let m = minor;
    const lo = this.minMinor();
    const hi = this.maxMinor();
    if (!this.allowNegative() && m < 0n) m = 0n;
    if (lo !== null && m < lo) m = lo;
    if (hi !== null && m > hi) m = hi;
    return m;
  }

  /** Applies min and max and shows the amount with all its decimals. */
  private commit(): void {
    const cur = this.dec();
    if (!cur) {
      if (this.text() === '-') {
        this.text.set('');
        this.box().nativeElement.value = '';
      }
      return;
    }
    const d = this.places();
    const minor = tngToMinorUnits(cur, d);
    const clamped = this.clamp(minor);
    const dec = clamped === minor ? tngRoundDecimal(cur, d) : tngDecimalFromMinor(clamped, d);
    const changed = clamped !== minor;
    this.dec.set(dec);
    const text = this.format(dec, false, true);
    this.text.set(text);
    this.box().nativeElement.value = text;
    if (changed) this.emit();
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.commit();
    this.onTouched();
  }

  protected onCurrencyPick(e: Event): void {
    this.currency.set((e.target as HTMLSelectElement).value);
    queueMicrotask(() => this.emit());
  }
}
