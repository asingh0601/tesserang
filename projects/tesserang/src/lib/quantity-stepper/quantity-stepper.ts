import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngControlSize } from '../input-text/input-text';
import { tngUid } from '../overlay/overlay';
import { tngClampQuantity, tngFormatQuantity, tngParseQuantity, tngStepQuantity } from './quantity-math';

function optNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

/**
 * A compact minus, number, plus control for quantities. Press and hold a button to repeat with acceleration, type a
 * number (clamped when you leave the field) or use the keys: Up and Down step, Page Up and Page Down take a large step,
 * Home and End jump to the limits. Works with `ngModel`, reactive forms and Signal Forms.
 *
 * @example
 * ```html
 * <tng-quantity-stepper [(ngModel)]="qty" [min]="1" [max]="99" ariaLabel="Quantity" />
 * ```
 */
@Component({
  selector: 'tng-quantity-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './quantity-stepper.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngQuantityStepper), multi: true }],
  host: {
    class: 'tng-quantity',
    role: 'group',
    '[attr.aria-label]': 'groupLabel() || null',
    '[class.tng-quantity--sm]': 'tngSize() === "small"',
    '[class.tng-quantity--lg]': 'tngSize() === "large"',
    '[class.tng-focus]': 'focused()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-readonly]': 'readonly()',
  },
  template: `
    <button
      type="button"
      class="tng-quantity__btn tng-quantity__btn--minus"
      [attr.aria-label]="decLabel()"
      [attr.aria-disabled]="atMin() || readonly() ? 'true' : null"
      [class.tng-quantity__btn--off]="atMin() || readonly()"
      [disabled]="isDisabled()"
      (pointerdown)="press($event, -1)"
      (pointerup)="release()"
      (pointercancel)="release()"
      (pointerleave)="release()"
      (blur)="release()"
      (contextmenu)="$event.preventDefault()"
      (click)="keyClick($event, -1)"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8h9" /></svg>
    </button>
    <input
      #box
      type="text"
      role="spinbutton"
      class="tng-quantity__field"
      autocomplete="off"
      spellcheck="false"
      [attr.inputmode]="fractional() ? 'decimal' : 'numeric'"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholder() || null"
      [attr.aria-label]="fieldLabel()"
      [attr.aria-valuenow]="value() === null ? null : value()"
      [attr.aria-valuemin]="min() === null ? null : min()"
      [attr.aria-valuemax]="max() === null ? null : max()"
      [attr.aria-invalid]="invalid() ? 'true' : null"
      [disabled]="isDisabled()"
      [readOnly]="readonly()"
      [value]="text()"
      (input)="onInput($event)"
      (keydown)="onKey($event)"
      (focus)="focused.set(true)"
      (blur)="onBlur()"
    />
    <button
      type="button"
      class="tng-quantity__btn tng-quantity__btn--plus"
      [attr.aria-label]="incLabel()"
      [attr.aria-disabled]="atMax() || readonly() ? 'true' : null"
      [class.tng-quantity__btn--off]="atMax() || readonly()"
      [disabled]="isDisabled()"
      (pointerdown)="press($event, 1)"
      (pointerup)="release()"
      (pointercancel)="release()"
      (pointerleave)="release()"
      (blur)="release()"
      (contextmenu)="$event.preventDefault()"
      (click)="keyClick($event, 1)"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8h9M8 3.5v9" /></svg>
    </button>
    <span class="tng-quantity__sr" aria-live="polite" [id]="liveId">{{ announce() }}</span>
  `,
})
export class TngQuantityStepper implements ControlValueAccessor {
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  protected readonly liveId = tngUid('tng-qty-live');

  /** The quantity (two-way); `null` while the field is empty. */
  readonly value = model<number | null>(null);
  /** Smallest allowed quantity; `null` for no lower limit. Defaults to 0, so a quantity cannot go negative. */
  readonly min = input<number | null, unknown>(0, { transform: optNumber });
  /** Largest allowed quantity; `null` for no upper limit. */
  readonly max = input<number | null, unknown>(null, { transform: optNumber });
  /** Distance between two quantities for the buttons and the Up and Down keys. Decimals such as 0.1 are exact. */
  readonly step = input(1, { transform: numberAttribute });
  /** Distance for Page Up and Page Down; defaults to ten steps. */
  readonly pageStep = input<number | null, unknown>(null, { transform: optNumber });
  /** Lets the field stay empty (the value is `null`); otherwise an empty field returns to the lower limit when left. */
  readonly allowEmpty = input(false, { transform: booleanAttribute });
  /** Milliseconds a button is held before it starts to repeat. */
  readonly holdDelay = input(450, { transform: numberAttribute });
  /** Milliseconds between the first repeats; the interval shortens while the button stays down. */
  readonly repeatInterval = input(180, { transform: numberAttribute });
  /** Accessible name of the whole group. */
  readonly groupLabel = input<string | null | undefined>();
  /** Accessible name of the minus button. */
  readonly decrementLabel = input('Decrease quantity');
  /** Accessible name of the plus button. */
  readonly incrementLabel = input('Increase quantity');
  /** Hint text shown while the field is empty. */
  readonly placeholder = input<string | null | undefined>();
  /** The name attribute of the input. */
  readonly name = input<string | null | undefined>();
  /** Shows the quantity without letting the user change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Visual size of the control: small, medium or large. */
  readonly tngSize = input<TngControlSize>();
  /** The id set on the inner input, so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** Accessible name of the number field when there is no visible label. */
  readonly ariaLabel = input<string | null | undefined>('Quantity');
  /** Emits the new quantity every time the user changes it. */
  readonly quantityChange = output<number | null>();

  private readonly i18n = inject(TngI18n);
  protected readonly decLabel = computed(() => tngText(this.i18n, 'tng.quantityStepper.decrementLabel', this.decrementLabel(), 'Decrease quantity'));
  protected readonly incLabel = computed(() => tngText(this.i18n, 'tng.quantityStepper.incrementLabel', this.incrementLabel(), 'Increase quantity'));
  protected readonly fieldLabel = computed(() => {
    const v = this.ariaLabel();
    return v == null ? null : tngText(this.i18n, 'tng.quantityStepper.ariaLabel', v, 'Quantity') || null;
  });

  protected readonly text = signal('');
  protected readonly focused = signal(false);
  protected readonly announce = signal('');
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly limits = computed(() => ({ min: this.min(), max: this.max(), step: this.step() }));
  protected readonly fractional = computed(() => !Number.isInteger(this.step()) || !Number.isInteger(this.min() ?? 0));
  protected readonly atMin = computed(() => this.value() !== null && this.min() !== null && this.value()! <= this.min()!);
  protected readonly atMax = computed(() => this.value() !== null && this.max() !== null && this.value()! >= this.max()!);

  private onModelChange: (v: number | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private holdTimer: ReturnType<typeof setTimeout> | null = null;
  private suppressClick = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.release());
  }

  // ---- forms API ------------------------------------------------------------------------------

  writeValue(v: unknown): void {
    const n = typeof v === 'number' && Number.isFinite(v) ? v : null;
    this.value.set(n);
    this.text.set(tngFormatQuantity(n));
  }
  registerOnChange(fn: (v: number | null) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }

  /** Moves focus to the number field. */
  focus(): void {
    this.box().nativeElement.focus();
  }

  // ---- changes --------------------------------------------------------------------------------

  private set(v: number | null, redraw = true): void {
    if (v === this.value()) {
      if (redraw) this.draw(v);
      return;
    }
    this.value.set(v);
    if (redraw) this.draw(v);
    this.onModelChange(v);
    this.quantityChange.emit(v);
  }

  private draw(v: number | null): void {
    const t = tngFormatQuantity(v);
    this.text.set(t);
    const el = this.box().nativeElement;
    if (el.value !== t) el.value = t;
  }

  private stepBy(steps: number, say = true): boolean {
    if (this.isDisabled() || this.readonly()) return false;
    const before = this.value();
    const next = tngStepQuantity(before, steps, this.limits());
    this.set(next);
    if (say) this.announce.set(String(next));
    return next !== before;
  }

  // ---- buttons and long press -----------------------------------------------------------------

  protected press(e: PointerEvent, dir: 1 | -1): void {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (this.isDisabled() || this.readonly()) return;
    this.release();
    this.suppressClick = true;
    if (e.pointerType !== 'mouse') e.preventDefault();
    if (!this.stepBy(dir)) return;
    let interval = Math.max(20, this.repeatInterval());
    const tick = () => {
      if (!this.stepBy(dir, false)) {
        this.release();
        return;
      }
      interval = Math.max(30, interval * 0.85);
      this.holdTimer = setTimeout(tick, interval);
    };
    this.holdTimer = setTimeout(tick, Math.max(0, this.holdDelay()));
  }

  /** Stops a running long press. */
  protected release(): void {
    if (this.holdTimer !== null) {
      clearTimeout(this.holdTimer);
      this.holdTimer = null;
      this.announce.set(String(this.value() ?? ''));
    }
  }

  /** A click without a pointer press first is a keyboard activation (Space or Enter on a button). */
  protected keyClick(e: MouseEvent, dir: 1 | -1): void {
    if (this.suppressClick && e.detail > 0) {
      this.suppressClick = false;
      return;
    }
    this.suppressClick = false;
    this.stepBy(dir);
  }

  // ---- typing ---------------------------------------------------------------------------------

  protected onInput(e: Event): void {
    const el = e.target as HTMLInputElement;
    const clean = el.value.replace(/[^\d.,\-+\s]/g, '');
    if (clean !== el.value) el.value = clean;
    this.text.set(clean);
    const n = tngParseQuantity(clean);
    if (n === null) {
      if (clean === '' && this.allowEmpty()) this.set(null, false);
      return;
    }
    // valid numbers inside the limits are applied while typing; the rest waits for the field to be left
    if (n === tngClampQuantity(n, this.limits())) this.set(n, false);
  }

  protected onKey(e: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    const page = this.pageStep();
    const big = page !== null && this.step() > 0 ? Math.max(1, Math.round(page / this.step())) : 10;
    switch (e.key) {
      case 'ArrowUp':
        this.commit();
        this.stepBy(1);
        break;
      case 'ArrowDown':
        this.commit();
        this.stepBy(-1);
        break;
      case 'PageUp':
        this.commit();
        this.stepBy(big);
        break;
      case 'PageDown':
        this.commit();
        this.stepBy(-big);
        break;
      case 'Home':
        if (this.min() === null) return;
        this.set(this.min());
        this.announce.set(String(this.min()));
        break;
      case 'End':
        if (this.max() === null) return;
        this.set(this.max());
        this.announce.set(String(this.max()));
        break;
      case 'Enter':
        this.commit();
        return;
      default:
        return;
    }
    e.preventDefault();
  }

  /** Applies the typed text: clamps it into the limits and redraws it. An empty field returns to the lower limit. */
  private commit(): void {
    const n = tngParseQuantity(this.text());
    if (n === null) {
      if (this.text().trim() === '' && this.allowEmpty()) {
        this.set(null);
        return;
      }
      const fallback = this.value() ?? tngClampQuantity(0, this.limits());
      this.set(tngClampQuantity(fallback, this.limits()));
      return;
    }
    this.set(tngClampQuantity(n, this.limits()));
  }

  protected onBlur(): void {
    this.focused.set(false);
    if (!this.isDisabled() && !this.readonly()) this.commit();
    this.onTouched();
  }
}
