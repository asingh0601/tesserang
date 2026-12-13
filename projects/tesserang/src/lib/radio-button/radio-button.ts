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

/** `<tng-radio-button name="g" [value]="x" [(ngModel)]="picked">`; radios in a group share the model. */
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
      [id]="inputId() || null"
      [attr.name]="name() || null"
      [checked]="checked()"
      [disabled]="isDisabled()"
      [attr.aria-label]="ariaLabel() || null"
      (change)="select()"
      (focus)="focused.emit($event)"
      (blur)="onTouched(); blurred.emit($event)"
    />
    <span class="tng-radio__box" aria-hidden="true"><span class="tng-radio__dot"></span></span>
  `,
})
export class TngRadioButton implements ControlValueAccessor {
  private readonly cdr = inject(ChangeDetectorRef);

  readonly value = input<unknown>();
  readonly name = input<string>();
  readonly inputId = input<string>();
  readonly ariaLabel = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });

  readonly focused = output<FocusEvent>();
  readonly blurred = output<FocusEvent>();

  protected readonly model = signal<unknown>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = () => this.disabled() || this.cvaDisabled();
  protected readonly checked = () => this.model() === this.value();

  private onModelChange: (v: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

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

  protected select(): void {
    this.model.set(this.value());
    this.onModelChange(this.value());
  }
}
