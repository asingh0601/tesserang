import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngControlSize } from '../input-text/input-text';
import { tngUid } from '../overlay/overlay';
import { TngI18n, tngText } from '../i18n/i18n';

const MEDIUM = /^(((?=.*[a-z])(?=.*[A-Z]))|((?=.*[a-z])(?=.*[0-9]))|((?=.*[A-Z])(?=.*[0-9])))(?=.{6,})/;
const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.{8,})/;

/**
 * A password box with an optional show / hide toggle and a strength meter shown while it has focus.
 *
 * @example
 * ```html
 * <tng-password [(ngModel)]="pw" [toggleMask]="true" placeholder="Password" />
 * ```
 */
@Component({
  selector: 'tng-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './password.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngPassword), multi: true }],
  host: {
    class: 'tng-password',
    '[class.tng-password--toggle]': 'toggleMask()',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-filled]': 'value().length > 0',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
  },
  template: `
    <input
      #inp
      class="tng-inputtext tng-password__input"
      [class.tng-inputtext--sm]="tngSize() === 'small'"
      [class.tng-inputtext--lg]="tngSize() === 'large'"
      [class.tng-invalid]="invalid()"
      [type]="visible() ? 'text' : 'password'"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholder() || null"
      [attr.autocomplete]="autocomplete() || null"
      [attr.maxlength]="maxLength() ?? null"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-describedby]="feedback() && hasFocus() ? meterId : null"
      [value]="value()"
      [disabled]="isDisabled()"
      (input)="onInputEvent($event)"
      (focus)="onFocusEvent($event)"
      (blur)="onBlurEvent($event)"
      (keyup)="onKeyup()"
    />
    @if (toggleMask()) {
      <button
        type="button"
        class="tng-password__toggle"
        [disabled]="isDisabled()"
        [attr.aria-label]="visible() ? hideText() : showText()"
        [attr.aria-pressed]="visible()"
        (mousedown)="$event.preventDefault()"
        (click)="visible.set(!visible())"
      >
        @if (visible()) {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0112 6c5 0 8.5 4.2 9.5 6-.5 1-1.6 2.5-3.2 3.8M6.7 7.7C4.6 9 3.3 10.8 2.5 12c1 1.8 4.5 6 9.5 6 1.5 0 2.8-.4 4-.9M9.9 9.9a3 3 0 004.2 4.2" /></svg>
        } @else {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12C3.5 10.2 7 6 12 6s8.5 4.2 9.5 6c-1 1.8-4.5 6-9.5 6s-8.5-4.2-9.5-6zM9 12a3 3 0 106 0 3 3 0 10-6 0" /></svg>
        }
      </button>
    }
    @if (feedback() && hasFocus()) {
      <div class="tng-password__panel" [attr.id]="meterId">
        <div class="tng-password__meter" role="presentation">
          <div class="tng-password__bar" [class]="'tng-password__bar tng-password__bar--' + levelName()" [style.width.%]="(level() * 100) / 3"></div>
        </div>
        <div class="tng-password__hint" aria-live="polite">{{ levelText() }}</div>
      </div>
    }
  `,
})
export class TngPassword implements ControlValueAccessor {
  protected readonly meterId = tngUid('tng-password-meter');

  /** Id for the inner input, so an external label can point to it. */
  readonly inputId = input<string>();
  /** Name attribute of the inner input. */
  readonly name = input<string>();
  /** Placeholder text of the input. */
  readonly placeholder = input<string>();
  /** Autocomplete hint for the browser, for example new-password or current-password. */
  readonly autocomplete = input<string>();
  /** Accessible name of the input. */
  readonly ariaLabel = input<string>();
  /** Maximum number of characters the input accepts. */
  readonly maxLength = input<number>();
  /** Shows a button that reveals or hides the password when true. */
  readonly toggleMask = input(false, { transform: booleanAttribute });
  /** Show the strength meter while the box has focus. */
  readonly feedback = input(true, { transform: booleanAttribute });
  /** Stretches the control to the full width of its container when true. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** Disables the control when true. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid when true. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Size of the control: small, medium (default) or large. */
  readonly tngSize = input<TngControlSize>();
  /** Strength hint shown while the input is empty. */
  readonly promptLabel = input('Enter a password');
  /** Strength hint shown for a weak password. */
  readonly weakLabel = input('Weak');
  /** Strength hint shown for a medium password. */
  readonly mediumLabel = input('Medium');
  /** Strength hint shown for a strong password. */
  readonly strongLabel = input('Strong');
  /** Accessible label of the reveal button while the password is hidden. */
  readonly showLabel = input('Show password');
  /** Accessible label of the reveal button while the password is shown. */
  readonly hideLabel = input('Hide password');
  /** Pattern a password must match to count as medium strength. */
  readonly mediumRegex = input<string | RegExp>(MEDIUM);
  /** Pattern a password must match to count as strong strength. */
  readonly strongRegex = input<string | RegExp>(STRONG);

  /** Emits the focus event when the input gains focus. */
  readonly focused = output<Event>();
  /** Emits the blur event when the input loses focus. */
  readonly blurred = output<Event>();

  protected readonly value = signal('');
  protected readonly visible = signal(false);
  protected readonly hasFocus = signal(false);
  private readonly cvaDisabled = signal(false);
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('inp');
  private cvaChange: (v: string) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly level = computed(() => {
    const v = this.value();
    if (!v) return 0;
    const test = (r: string | RegExp): boolean => {
      try {
        const re = typeof r === 'string' ? new RegExp(r) : r;
        re.lastIndex = 0; // a g or y flag would make test() stateful
        return re.test(v);
      } catch {
        return false; // an invalid pattern string must not break rendering
      }
    };
    return test(this.strongRegex()) ? 3 : test(this.mediumRegex()) ? 2 : 1;
  });
  protected readonly levelName = computed(() => ['empty', 'weak', 'medium', 'strong'][this.level()]);
  private readonly i18n = inject(TngI18n);
  protected readonly showText = computed(() => tngText(this.i18n, 'tng.password.showLabel', this.showLabel(), 'Show password'));
  protected readonly hideText = computed(() => tngText(this.i18n, 'tng.password.hideLabel', this.hideLabel(), 'Hide password'));
  protected readonly levelText = computed(
    () =>
      [
        tngText(this.i18n, 'tng.password.promptLabel', this.promptLabel(), 'Enter a password'),
        tngText(this.i18n, 'tng.password.weakLabel', this.weakLabel(), 'Weak'),
        tngText(this.i18n, 'tng.password.mediumLabel', this.mediumLabel(), 'Medium'),
        tngText(this.i18n, 'tng.password.strongLabel', this.strongLabel(), 'Strong'),
      ][this.level()],
  );

  writeValue(v: unknown): void {
    this.value.set(typeof v === 'string' ? v : v === null || v === undefined ? '' : String(v));
  }
  registerOnChange(fn: (v: string) => void): void {
    this.cvaChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }

  focus(): void {
    this.inputRef().nativeElement.focus();
  }

  protected onInputEvent(e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.value.set(v);
    this.cvaChange(v);
  }

  /** Browser autofill sometimes fills without an input event; keep the model in step. */
  protected onKeyup(): void {
    const v = this.inputRef().nativeElement.value;
    if (v !== this.value()) {
      this.value.set(v);
      this.cvaChange(v);
    }
  }

  protected onFocusEvent(e: Event): void {
    this.hasFocus.set(true);
    this.focused.emit(e);
  }

  protected onBlurEvent(e: Event): void {
    this.hasFocus.set(false);
    this.cvaTouched();
    this.blurred.emit(e);
  }
}
