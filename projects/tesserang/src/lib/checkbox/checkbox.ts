import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  input,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface TngCheckboxChange {
  originalEvent: Event;
  checked: boolean;
}

/**
 * `<tng-checkbox [binary]="true">` binds a boolean (or trueValue / falseValue).
 * `<tng-checkbox [value]="x">` adds or removes x in an array model.
 *
 * @example
 * ```html
 * <tng-checkbox [binary]="true" [formField]="f.agree" />
 * ```
 */
@Component({
  selector: 'tng-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './checkbox.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngCheckbox), multi: true }],
  host: {
    '[class.tng-invalid]': 'invalid()',
    '[class]': '"tng-checkbox tng-checkbox--" + size() + (tone() ? " tng-checkbox--tone-" + tone() : "")',
    '[class.tng-checkbox--checked]': 'checked()',
    '[class.tng-disabled]': 'isDisabled()',
  },
  template: `
    <input
      type="checkbox"
      class="tng-checkbox__input"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [checked]="checked()"
      [disabled]="isDisabled()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.tabindex]="tabindex()"
      (change)="toggle($event)"
      (focus)="focused.emit($event)"
      (blur)="touch(); blurred.emit($event)"
    />
    <span class="tng-checkbox__box" aria-hidden="true">
      @if (checked()) {
        <svg viewBox="0 0 16 16" class="tng-checkbox__tick"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
      }
    </span>
  `,
})
export class TngCheckbox implements ControlValueAccessor {

  /** Toggles a single true/false value instead of adding to a group array. */
  readonly binary = input(false, { transform: booleanAttribute });
  /** Value added to the group array when checked in group mode. */
  readonly value = input<unknown>();
  /** The name attribute of the native checkbox. */
  readonly name = input<string>();
  /** The id set on the inner input, so an external label can point at it. */
  readonly inputId = input<string>();
  /** Accessible name for assistive technology when there is no visible label. */
  readonly ariaLabel = input<string>();
  /** Tab order of the control. */
  readonly tabindex = input<number>();
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Size of the box: sm (1rem), md (1.25rem, default) or lg (1.6rem). */
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Colour of the checked box: primary (default), success, warning, danger or info. */
  readonly tone = input<'primary' | 'success' | 'warning' | 'danger' | 'info' | null | undefined>();
  /** Model value when checked in binary mode. */
  readonly trueValue = input<unknown>(true);
  /** Model value when unchecked in binary mode. */
  readonly falseValue = input<unknown>(false);

  /** Emits when the user toggles the checkbox. */
  readonly changed = output<TngCheckboxChange>();
  /** Emits when the checkbox receives focus. */
  readonly focused = output<FocusEvent>();
  /** Emits when the checkbox loses focus. */
  readonly blurred = output<FocusEvent>();

  protected readonly model = signal<unknown>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = () => this.disabled() || this.cvaDisabled();
  protected readonly checked = () => {
    const m = this.model();
    if (this.binary()) return m === this.trueValue() || m === true;
    return Array.isArray(m) && m.includes(this.value());
  };

  private onModelChange: (v: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  protected touch(): void {
    this.onTouched();
  }

  writeValue(v: unknown): void {
    this.model.set(v);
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

  protected toggle(e: Event): void {
    const on = (e.target as HTMLInputElement).checked;
    let next: unknown;
    if (this.binary()) {
      next = on ? this.trueValue() : this.falseValue();
    } else {
      const arr = Array.isArray(this.model()) ? [...(this.model() as unknown[])] : [];
      next = on ? [...arr, this.value()] : arr.filter((x) => x !== this.value());
    }
    this.model.set(next);
    this.onModelChange(next);
    this.changed.emit({ originalEvent: e, checked: on });
  }
}
