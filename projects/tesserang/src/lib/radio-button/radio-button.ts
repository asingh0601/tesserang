import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  forwardRef,
  inject,
  Injector,
  input,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, NgControl } from '@angular/forms';

/** What `changed` emits when the user picks a radio button. */
export interface TngRadioButtonChange {
  originalEvent: Event;
  value: unknown;
}

/**
 * `<tng-radio-button name="g" [value]="x" [(ngModel)]="picked">`; radios in a group share the model.
 *
 * @example
 * ```html
 * <tng-radio-button name="size" value="Small" [(ngModel)]="size" />
 * ```
 */
@Component({
  selector: 'tng-radio-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './radio-button.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngRadioButton), multi: true }],
  host: {
    class: 'tng-radio',
    '[class.tng-radio--checked]': 'checked()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
  },
  template: `
    <input
      type="radio"
      class="tng-radio__input"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [checked]="checked()"
      [disabled]="isDisabled()"
      [attr.aria-label]="ariaLabel() || null"
      (change)="select($event)"
      (focus)="focused.emit($event)"
      (blur)="onTouched(); blurred.emit($event)"
    />
    <span class="tng-radio__box" aria-hidden="true"><span class="tng-radio__dot"></span></span>
  `,
})
export class TngRadioButton implements ControlValueAccessor {
  /** Every live radio, so radios bound to one shared form control can tell each other about a pick. */
  private static readonly all = new Set<TngRadioButton>();
  private readonly injector = inject(Injector);

  constructor() {
    TngRadioButton.all.add(this);
    inject(DestroyRef).onDestroy(() => TngRadioButton.all.delete(this));
  }

  /** Value this radio button stands for within its group. */
  readonly value = input<unknown>();
  /** Name attribute of the inner input, shared by the radios of a group. */
  readonly name = input<string>();
  /** Id for the inner input, so an external label can point to it. */
  readonly inputId = input<string>();
  /** Accessible name of the radio button. */
  readonly ariaLabel = input<string>();
  /** Disables the radio button when true. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the radio button as invalid when true. */
  readonly invalid = input(false, { transform: booleanAttribute });

  /** Emits the event and this radio button's value when the user picks it. */
  readonly changed = output<TngRadioButtonChange>();
  /** Emits the focus event when the radio button gains focus. */
  readonly focused = output<FocusEvent>();
  /** Emits the blur event when the radio button loses focus. */
  readonly blurred = output<FocusEvent>();

  protected readonly model = signal<unknown>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = () => this.disabled() || this.cvaDisabled();
  protected readonly checked = () => this.model() === this.value();

  private onModelChange: (v: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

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

  protected select(e?: Event): void {
    this.model.set(this.value());
    this.onModelChange(this.value());
    if (e) this.changed.emit({ originalEvent: e, value: this.value() });
    // Radios that share one form control (reactive forms) are not written back by the control itself.
    const control = this.injector.get(NgControl, null)?.control;
    if (!control) return;
    for (const other of TngRadioButton.all) {
      if (other !== this && other.injector.get(NgControl, null)?.control === control) other.model.set(this.value());
    }
  }
}
