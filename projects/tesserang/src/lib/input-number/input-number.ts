import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { AbstractControl, ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { TngControlSize } from '../input-text/input-text';
import { TngTextPipe } from '../i18n/i18n';

export interface TngInputNumberChange {
  originalEvent: Event | null;
  value: number | null;
}
export type TngInputNumberButtonLayout = 'stacked' | 'horizontal' | 'vertical';

interface Symbols {
  decimal: string;
  group: string;
}

function optNumber(v: unknown): number | undefined {
  if (v === null || v === undefined || v === '') return undefined;
  const n = Number(v);
  return isNaN(n) ? undefined : n;
}

/**
 * A numeric text box with locale aware formatting (`Intl.NumberFormat`), min / max, step buttons and
 * arrow key spinning. The model is a `number | null`.
 *
 * @example
 * ```html
 * <tng-input-number [(ngModel)]="price" mode="currency" currency="USD" locale="en-US" />
 * ```
 */
@Component({
  selector: 'tng-input-number',
  imports: [TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './input-number.scss',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngInputNumber), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => TngInputNumber), multi: true },
  ],
  host: {
    class: 'tng-input-number',
    '[class.tng-input-number--stacked]': 'showButtons() && buttonLayout() === "stacked"',
    '[class.tng-input-number--horizontal]': 'showButtons() && buttonLayout() === "horizontal"',
    '[class.tng-input-number--vertical]': 'showButtons() && buttonLayout() === "vertical"',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-filled]': 'value() !== null',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'showInvalid()',
  },
  template: `
    @if (showButtons() && buttonLayout() === 'horizontal') {
      <button type="button" class="tng-input-number__btn tng-input-number__btn--dec" tabindex="-1" [attr.aria-label]="decrementLabel() | tngText: 'tng.inputNumber.decrementLabel' : 'Decrease'"
        [disabled]="isDisabled() || readonly()" (mousedown)="$event.preventDefault()" (click)="spin(-1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
      </button>
    }
    @if (showButtons() && buttonLayout() === 'vertical') {
      <button type="button" class="tng-input-number__btn tng-input-number__btn--inc" tabindex="-1" [attr.aria-label]="incrementLabel() | tngText: 'tng.inputNumber.incrementLabel' : 'Increase'"
        [disabled]="isDisabled() || readonly()" (mousedown)="$event.preventDefault()" (click)="spin(1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      </button>
    }
    <input
      #inp
      type="text"
      class="tng-inputtext tng-input-number__input"
      [class.tng-inputtext--sm]="tngSize() === 'small'"
      [class.tng-inputtext--lg]="tngSize() === 'large'"
      [class.tng-invalid]="showInvalid()"
      [attr.aria-invalid]="showInvalid() || null"
      role="spinbutton"
      autocomplete="off"
      [attr.inputmode]="inputMode()"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholder() || null"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-valuenow]="value()"
      [attr.aria-valuemin]="min()"
      [attr.aria-valuemax]="max()"
      [value]="text()"
      [disabled]="isDisabled()"
      [readOnly]="readonly()"
      (beforeinput)="onBeforeInput($any($event))"
      (input)="onInputEvent($event)"
      (keydown)="onKeydown($event)"
      (focus)="onFocusEvent($event)"
      (blur)="onBlurEvent($event)"
    />
    @if (showButtons() && buttonLayout() === 'stacked') {
      <span class="tng-input-number__group">
        <button type="button" class="tng-input-number__btn tng-input-number__btn--inc" tabindex="-1" [attr.aria-label]="incrementLabel() | tngText: 'tng.inputNumber.incrementLabel' : 'Increase'"
          [disabled]="isDisabled() || readonly()" (mousedown)="$event.preventDefault()" (click)="spin(1)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
        </button>
        <button type="button" class="tng-input-number__btn tng-input-number__btn--dec" tabindex="-1" [attr.aria-label]="decrementLabel() | tngText: 'tng.inputNumber.decrementLabel' : 'Decrease'"
          [disabled]="isDisabled() || readonly()" (mousedown)="$event.preventDefault()" (click)="spin(-1)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </button>
      </span>
    }
    @if (showButtons() && buttonLayout() === 'horizontal') {
      <button type="button" class="tng-input-number__btn tng-input-number__btn--inc" tabindex="-1" [attr.aria-label]="incrementLabel() | tngText: 'tng.inputNumber.incrementLabel' : 'Increase'"
        [disabled]="isDisabled() || readonly()" (mousedown)="$event.preventDefault()" (click)="spin(1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      </button>
    }
    @if (showButtons() && buttonLayout() === 'vertical') {
      <button type="button" class="tng-input-number__btn tng-input-number__btn--dec" tabindex="-1" [attr.aria-label]="decrementLabel() | tngText: 'tng.inputNumber.decrementLabel' : 'Decrease'"
        [disabled]="isDisabled() || readonly()" (mousedown)="$event.preventDefault()" (click)="spin(-1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
      </button>
    }
  `,
})
export class TngInputNumber implements ControlValueAccessor, Validator {
  /** Number format: decimal (default) or currency. */
  readonly mode = input<'decimal' | 'currency'>('decimal');
  /** ISO 4217 currency code such as "USD"; needed in currency mode. */
  readonly currency = input<string>();
  /** How the currency is shown: symbol (default), code, name or narrowSymbol. */
  readonly currencyDisplay = input<'symbol' | 'code' | 'name' | 'narrowSymbol'>('symbol');
  /** BCP 47 locale used for formatting, such as "en" or "de-DE". */
  readonly locale = input<string>();
  /** Smallest number of fraction digits shown. */
  readonly minFractionDigits = input<number | undefined, unknown>(undefined, { transform: optNumber });
  /** Largest number of fraction digits kept. */
  readonly maxFractionDigits = input<number | undefined, unknown>(undefined, { transform: optNumber });
  /** Shows thousands separators. */
  readonly useGrouping = input(true, { transform: booleanAttribute });
  /**
   * What happens to a typed value outside `min` and `max`. `clamp` (default) replaces it with the nearest limit. `invalid` keeps what was typed, sets the
   * `min` or `max` validator error on the form control and marks the field `aria-invalid`, so the form can say why. The step buttons stay inside the limits either way.
   */
  readonly outOfRange = input<'clamp' | 'invalid'>('clamp');
  /** Keeps every typed decimal: with no `maxFractionDigits` the locale default (3 digits, 2 for currency) no longer rounds. */
  readonly keepDecimals = input(false, { transform: booleanAttribute });
  /** Smallest allowed value; the input is clamped to it (see `outOfRange`). */
  readonly min = input<number | undefined, unknown>(undefined, { transform: optNumber });
  /** Largest allowed value; the input is clamped to it (see `outOfRange`). */
  readonly max = input<number | undefined, unknown>(undefined, { transform: optNumber });
  /** Amount added or removed per step. */
  readonly step = input(1, { transform: numberAttribute });
  /** Shows the increment and decrement buttons. */
  readonly showButtons = input(false, { transform: booleanAttribute });
  /** Placement of the buttons: stacked (default), horizontal or vertical. */
  readonly buttonLayout = input<TngInputNumberButtonLayout>('stacked');
  /** Text shown before the number. */
  readonly prefix = input<string>();
  /** Text shown after the number. */
  readonly suffix = input<string>();
  /** Id set on the inner input element, so an external label can point to it. */
  readonly inputId = input<string>();
  /** Name set on the inner input element. */
  readonly name = input<string>();
  /** Placeholder text shown while the control is empty. */
  readonly placeholder = input<string>();
  /** Accessible name announced by screen readers. */
  readonly ariaLabel = input<string>();
  /** Accessible label of the increment button. */
  readonly incrementLabel = input('Increase');
  /** Accessible label of the decrement button. */
  readonly decrementLabel = input('Decrease');
  /** Visual size of the control: small, medium or large. */
  readonly tngSize = input<TngControlSize>();
  /** Makes the control read-only: the value shows but cannot be changed. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so it cannot be focused or changed. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Stretches the control to the full width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** When false an emptied box becomes 0 on blur. */
  readonly allowEmpty = input(true, { transform: booleanAttribute });
  /** When false the box shows the plain number without grouping, prefix or suffix. */
  readonly format = input(true, { transform: booleanAttribute });

  /** Emits the new value when the user changes it. */
  readonly changed = output<TngInputNumberChange>();
  /** Emits the blur event when the input loses focus. */
  readonly blurred = output<Event>();
  /** Emits the focus event when the input gets focus. */
  readonly focused = output<Event>();
  /** Emits the keyboard event on each key press in the input. */
  readonly keyDown = output<KeyboardEvent>();

  protected readonly value = signal<number | null>(null);
  protected readonly text = signal('');
  protected readonly hasFocus = signal(false);
  private readonly cvaDisabled = signal(false);
  private readonly inputRef = viewChild<ElementRef<HTMLInputElement>>('inp');
  private cvaChange: (v: number | null) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  /** `min` or `max` when the value is outside the limits, else null. */
  private readonly rangeError = computed<'min' | 'max' | null>(() => {
    const n = this.value();
    if (n === null) return null;
    const min = this.min();
    const max = this.max();
    if (min !== undefined && n < min) return 'min';
    if (max !== undefined && n > max) return 'max';
    return null;
  });
  protected readonly showInvalid = computed(() => this.invalid() || (this.outOfRange() === 'invalid' && this.rangeError() !== null));
  private cvaValidatorChange: () => void = () => undefined;

  validate(_control: AbstractControl): ValidationErrors | null {
    if (this.outOfRange() !== 'invalid') return null;
    const e = this.rangeError();
    if (!e) return null;
    return e === 'min' ? { min: { min: this.min(), actual: this.value() } } : { max: { max: this.max(), actual: this.value() } };
  }
  registerOnValidatorChange(fn: () => void): void {
    this.cvaValidatorChange = fn;
  }
  private firstLimits = true;
  /** Limits changed after the start: ask the form to run the validator again. */
  private readonly limitsWatch = effect(() => {
    this.min();
    this.max();
    if (this.outOfRange() !== 'invalid') return;
    if (this.firstLimits) this.firstLimits = false;
    else untracked(() => this.cvaValidatorChange());
  });

  private readonly formatter = computed<Intl.NumberFormat>(() => {
    const currency = this.mode() === 'currency';
    let min = this.minFractionDigits();
    const max = this.maxFractionDigits() ?? (this.keepDecimals() ? 20 : undefined);
    if (min !== undefined && max !== undefined && min > max) min = max;
    const opts: Intl.NumberFormatOptions = {
      style: currency ? 'currency' : 'decimal',
      useGrouping: this.useGrouping(),
      minimumFractionDigits: min,
      maximumFractionDigits: max,
    };
    if (currency) {
      opts.currency = this.currency() || 'USD';
      opts.currencyDisplay = this.currencyDisplay();
    }
    const loc = this.locale() || 'en-US';
    try {
      return new Intl.NumberFormat(loc, opts);
    } catch {
      try {
        return new Intl.NumberFormat('en-US', { ...opts, minimumFractionDigits: undefined, maximumFractionDigits: undefined });
      } catch {
        return new Intl.NumberFormat('en-US');
      }
    }
  });
  private readonly maxDigits = computed(() => this.formatter().resolvedOptions().maximumFractionDigits ?? 0);
  private readonly symbols = computed<Symbols>(() => {
    const parts = new Intl.NumberFormat(this.formatter().resolvedOptions().locale, {
      useGrouping: true,
      minimumFractionDigits: 1,
    }).formatToParts(-1234567.8);
    return {
      decimal: parts.find((p) => p.type === 'decimal')?.value ?? '.',
      group: parts.find((p) => p.type === 'group')?.value ?? ',',
    };
  });
  protected readonly inputMode = computed(() => (this.maxDigits() === 0 && (this.min() ?? -1) >= 0 ? 'numeric' : 'decimal'));

  writeValue(v: unknown): void {
    const n = v === null || v === undefined || v === '' ? null : Number(v);
    const next = n === null || !isFinite(n) ? null : n;
    this.value.set(next);
    const el = this.inputRef()?.nativeElement;
    if (this.hasFocus() && el) {
      const cur = this.parseText(el.value);
      // The model echoes what the user typed (or 0 for an emptied box): leave the box alone while typing.
      if (cur === next || ((el.value === '' || el.value === '-') && (next === null || next === 0))) return;
    }
    this.text.set(this.formatValue(next));
  }
  registerOnChange(fn: (v: number | null) => void): void {
    this.cvaChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }

  focus(): void {
    this.inputRef()?.nativeElement.focus();
  }

  protected onBeforeInput(e: InputEvent): void {
    const t = e.inputType;
    if (t.startsWith('delete') || t.startsWith('history') || t === 'insertCompositionText') return;
    const el = e.target as HTMLInputElement;
    const data = e.data ?? e.dataTransfer?.getData('text') ?? '';
    if (t === 'insertFromPaste' || t === 'insertFromDrop' || data.length > 1) {
      e.preventDefault();
      const clean = this.cleanText(data);
      if (clean) {
        el.setRangeText(clean, el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length, 'end');
        this.process(null);
      }
      return;
    }
    if (!this.allowedChar(data, el)) e.preventDefault();
  }

  protected onInputEvent(e: Event): void {
    this.process(e);
  }

  protected onKeydown(e: KeyboardEvent): void {
    this.keyDown.emit(e);
    if (e.defaultPrevented || this.readonly()) return;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.spin(1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.spin(-1);
    } else if (e.key === 'Enter') this.commit();
  }

  protected onFocusEvent(e: Event): void {
    this.hasFocus.set(true);
    this.focused.emit(e);
  }

  protected onBlurEvent(e: Event): void {
    this.hasFocus.set(false);
    this.commit();
    this.cvaTouched();
    this.blurred.emit(e);
  }

  protected spin(dir: number): void {
    if (this.isDisabled() || this.readonly()) return;
    const step = this.step() || 1;
    const decimals = Math.max(this.maxDigits(), (String(step).split('.')[1] ?? '').length);
    const base = this.parseText(this.inputRef()?.nativeElement.value ?? '') ?? this.value() ?? 0;
    const n = this.clamp(Number((base + dir * step).toFixed(decimals)));
    this.setValue(n);
    this.setText(this.formatValue(n));
    this.changed.emit({ originalEvent: null, value: n });
  }

  private process(e: Event | null): void {
    const el = this.inputRef()?.nativeElement;
    if (!el) return;
    this.text.set(el.value);
    this.setValue(this.parseText(el.value));
    this.changed.emit({ originalEvent: e, value: this.value() });
  }

  private commit(): void {
    let n = this.value();
    if (n === null && !this.allowEmpty()) n = 0;
    if (n !== null) {
      if (this.outOfRange() === 'clamp') n = this.clamp(n);
      if (this.format() || this.maxFractionDigits() !== undefined || this.keepDecimals()) n = Number(n.toFixed(Math.min(this.maxDigits(), 100)));
    }
    this.setValue(n);
    this.setText(this.formatValue(n));
  }

  private setValue(n: number | null): void {
    if (n !== this.value()) {
      this.value.set(n);
      this.cvaChange(n);
    }
  }

  private setText(s: string): void {
    this.text.set(s);
    const el = this.inputRef()?.nativeElement;
    if (el && el.value !== s) el.value = s;
  }

  private clamp(n: number): number {
    const min = this.min();
    const max = this.max();
    if (min !== undefined && n < min) return min;
    if (max !== undefined && n > max) return max;
    return n;
  }

  private formatValue(n: number | null): string {
    if (n === null) return '';
    if (!this.format()) return String(n);
    return (this.prefix() ?? '') + this.formatter().format(n) + (this.suffix() ?? '');
  }

  /** Locale aware parse of what the box holds; null while it is empty or incomplete ("-", "."). */
  private parseText(text: string): number | null {
    if (!text) return null;
    const { decimal, group } = this.symbols();
    let s = text;
    const p = this.prefix();
    const x = this.suffix();
    if (p) s = s.split(p).join('');
    if (x) s = s.split(x).join('');
    const neg = /[-−–]/.test(s) || /^\(.*\)$/.test(s.trim());
    s = s.split(group).join('').replace(/[\s  ]/g, '');
    if (decimal !== '.') s = s.split(decimal).join('.');
    s = s.replace(/[^0-9.]/g, '');
    if (s === '' || s === '.' || (s.match(/\./g)?.length ?? 0) > 1) return null;
    const n = Number(s);
    return isFinite(n) ? (neg ? -n : n) : null;
  }

  /** What may be pasted: digits, the locale's decimal separator and a minus. */
  private cleanText(text: string): string {
    const { decimal, group } = this.symbols();
    let s = text.split(group).join('').replace(/[\s  ]/g, '');
    if (decimal !== '.') s = s.split(decimal).join('.');
    const neg = /^[-−]/.test(s.trim()) && (this.min() ?? -1) < 0;
    s = s.replace(/[^0-9.]/g, '');
    if (this.maxDigits() === 0) s = s.split('.')[0];
    else {
      const [a, ...rest] = s.split('.');
      s = rest.length ? a + '.' + rest.join('') : a;
    }
    return (neg ? '-' : '') + (decimal !== '.' ? s.replace('.', decimal) : s);
  }

  private allowedChar(ch: string, el: HTMLInputElement): boolean {
    if (/^[0-9]$/.test(ch)) return true;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const rest = el.value.slice(0, start) + el.value.slice(end);
    if (ch === '-') return (this.min() ?? -1) < 0 && !/[-−]/.test(rest);
    if (ch === this.symbols().decimal) return this.maxDigits() > 0 && !rest.includes(this.symbols().decimal);
    return false;
  }
}
