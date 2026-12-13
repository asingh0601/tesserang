import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngIcon } from '../shell/icon';

export interface TngToggleButtonChange {
  originalEvent: Event;
  checked: boolean;
}

/**
 * A button that stays pressed. Labels and icons can differ between the on and off state; the model is a boolean.
 *
 * @example
 * ```html
 * <tng-toggle-button [(ngModel)]="on" onLabel="Subscribed" offLabel="Subscribe" onIcon="check" offIcon="bell" />
 * ```
 */
@Component({
  selector: 'tng-toggle-button',
  imports: [TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngToggleButton), multi: true }],
  host: { class: 'tng-toggle-button-host', '[class.tng-fluid]': 'fluid()' },
  template: `
    <button
      type="button"
      class="tng-toggle-button"
      [class.tng-toggle-button--on]="checked()"
      [class.tng-toggle-button--sm]="size() === 'small'"
      [class.tng-toggle-button--lg]="size() === 'large'"
      [class.tng-invalid]="invalid()"
      [class.tng-fluid]="fluid()"
      [disabled]="isDisabled()"
      [attr.id]="inputId() || null"
      [attr.aria-pressed]="checked()"
      [attr.aria-label]="ariaLabel() || null"
      (click)="toggle($event)"
      (blur)="onTouched()"
    >
      @if (currentIcon(); as ic) {
        <tng-icon [name]="ic" />
      }
      @if (currentLabel(); as l) {
        <span class="tng-toggle-button__label">{{ l }}</span>
      }
    </button>
  `,
  styles: `
    .tng-toggle-button-host {
      display: inline-block;
    }
    .tng-toggle-button-host.tng-fluid {
      display: block;
    }
    .tng-toggle-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      box-sizing: border-box;
      min-height: var(--tng-control-height);
      padding: 0 1rem;
      font: inherit;
      font-size: var(--tng-font-size);
      font-weight: 500;
      color: var(--tng-text);
      background: var(--tng-surface);
      border: 1px solid var(--tng-border-strong);
      border-radius: var(--tng-radius);
      cursor: pointer;
      transition:
        background-color var(--tng-transition),
        border-color var(--tng-transition),
        color var(--tng-transition),
        box-shadow var(--tng-transition);
    }
    .tng-toggle-button.tng-fluid {
      width: 100%;
    }
    .tng-toggle-button--sm {
      min-height: 2rem;
      padding: 0 0.75rem;
      font-size: 0.8125rem;
    }
    .tng-toggle-button--lg {
      min-height: 3rem;
      padding: 0 1.25rem;
      font-size: 1.0625rem;
    }
    .tng-toggle-button:hover:not(:disabled):not(.tng-toggle-button--on) {
      background: var(--tng-surface-raised);
      border-color: var(--tng-primary);
    }
    .tng-toggle-button:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
      border-color: var(--tng-primary);
    }
    .tng-toggle-button--on {
      background: var(--tng-primary);
      border-color: var(--tng-primary);
      color: var(--tng-on-primary);
    }
    .tng-toggle-button--on:hover:not(:disabled) {
      background: var(--tng-primary-hover);
    }
    .tng-toggle-button.tng-invalid {
      border-color: var(--tng-danger);
    }
    .tng-toggle-button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    @media (prefers-reduced-motion: reduce) {
      .tng-toggle-button {
        transition: none;
      }
    }
  `,
})
export class TngToggleButton implements ControlValueAccessor {

  /** Text shown while the button is on. */
  readonly onLabel = input('');
  /** Text shown while the button is off. */
  readonly offLabel = input('');
  /** `tng-icon` names. */
  readonly onIcon = input<string>();
  /** `tng-icon` name shown while the button is off. */
  readonly offIcon = input<string>();
  /** Size of the control: small, medium (default) or large. */
  readonly size = input<'small' | 'large' | null | undefined>();
  /** Disables the control and blocks user interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Stretches the control to the full width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** The id applied to the inner input so an external label can point at it. */
  readonly inputId = input<string>();
  /** Accessible name announced by screen readers. */
  readonly ariaLabel = input<string>();

  /** Emits the new state when the user toggles the button. */
  readonly changed = output<TngToggleButtonChange>();

  protected readonly checked = signal(false);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly currentLabel = computed(() => (this.checked() ? this.onLabel() : this.offLabel()));
  protected readonly currentIcon = computed(() => (this.checked() ? (this.onIcon() ?? this.offIcon()) : (this.offIcon() ?? this.onIcon())));

  private onModelChange: (v: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

  protected toggle(e: Event): void {
    const next = !this.checked();
    this.checked.set(next);
    this.onModelChange(next);
    this.changed.emit({ originalEvent: e, checked: next });
  }

  writeValue(v: unknown): void {
    this.checked.set(!!v);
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
}
