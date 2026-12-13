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

export interface TngSwitchChange {
  originalEvent: Event;
  checked: boolean;
}

/** `<tng-toggle-switch [(ngModel)]="on" />` binds a boolean. */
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
      [id]="inputId() || null"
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
  private readonly cdr = inject(ChangeDetectorRef);

  readonly inputId = input<string>();
  readonly ariaLabel = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly changed = output<TngSwitchChange>();

  protected readonly model = signal<boolean | null>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = () => this.disabled() || this.cvaDisabled();

  private onModelChange: (v: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(v: unknown): void {
    this.model.set(v === true);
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
    this.model.set(on);
    this.onModelChange(on);
    this.changed.emit({ originalEvent: e, checked: on });
  }
}
