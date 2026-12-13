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

export interface TngSwitchChange {
  originalEvent: Event;
  checked: boolean;
}

/**
 * `<tng-toggle-switch [(ngModel)]="on" />` binds a boolean.
 *
 * @example
 * ```html
 * <tng-toggle-switch [formField]="f.alerts" />
 * ```
 */
@Component({
  selector: 'tng-toggle-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './toggle-switch.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngToggleSwitch), multi: true }],
  host: {
    class: 'tng-switch',
    '[class.tng-switch--checked]': 'model() === true',
    '[class.tng-disabled]': 'isDisabled()',
  },
  template: `
    <input
      type="checkbox"
      role="switch"
      class="tng-switch__input"
      [attr.id]="inputId() || null"
      [checked]="model() === true"
      [disabled]="isDisabled()"
      [attr.aria-label]="ariaLabel() || null"
      (change)="toggle($event)"
      (blur)="onTouched()"
    />
    <span class="tng-switch__track" aria-hidden="true"><span class="tng-switch__handle"></span></span>
  `,
})
export class TngToggleSwitch implements ControlValueAccessor {

  /** The id applied to the inner input so an external label can point at it. */
  readonly inputId = input<string>();
  /** Accessible name announced by screen readers. */
  readonly ariaLabel = input<string>();
  /** Disables the control and blocks user interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Emits the new state when the user flips the switch. */
  readonly changed = output<TngSwitchChange>();

  protected readonly model = signal<boolean | null>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = () => this.disabled() || this.cvaDisabled();

  private onModelChange: (v: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(v: unknown): void {
    this.model.set(v === true);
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
    this.model.set(on);
    this.onModelChange(on);
    this.changed.emit({ originalEvent: e, checked: on });
  }
}
