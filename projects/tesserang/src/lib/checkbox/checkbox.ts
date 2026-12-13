import {
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  forwardRef,
  inject,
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
 */
@Component({
  selector: 'tng-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './checkbox.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngCheckbox), multi: true }],
  host: {
    class: 'tng-checkbox',
    '[class.tng-checkbox--checked]': 'checked()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
  },
  template: `
    <input
      type="checkbox"
      class="tng-checkbox__input"
      [id]="inputId() || null"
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
  private readonly cdr = inject(ChangeDetectorRef);

  readonly binary = input(false, { transform: booleanAttribute });
  readonly value = input<unknown>();
  readonly name = input<string>();
  readonly inputId = input<string>();
  readonly ariaLabel = input<string>();
  readonly tabindex = input<number>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly trueValue = input<unknown>(true);
  readonly falseValue = input<unknown>(false);

  readonly changed = output<TngCheckboxChange>();
  readonly focused = output<FocusEvent>();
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
    this.cdr.markForCheck();
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
    this.cdr.markForCheck();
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
