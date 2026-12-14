import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  LOCALE_ID,
  Injector,
  input,
  numberAttribute,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';
import { TngTimeSpinner } from './time-spinner';
import {
  tngFormatTime,
  tngFormatTime24,
  tngParseTime,
  tngSecondsToTime,
  tngTimeFromDate,
  TngTimeParts,
  tngTimeToSeconds,
  TngTimeValueType,
} from './time-utils';

/** The value of a time picker: a `Date` (only its time is used), a `'HH:mm'` / `'HH:mm:ss'` string, or null. */
export type TngTimeValue = Date | string | null;

const hourFormatAttr = (v: unknown): 12 | 24 | 'auto' => (v === 'auto' ? 'auto' : +(v as number) === 12 ? 12 : 24);
function localeHours(locale: string): 12 | 24 {
  try {
    return new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12 ? 12 : 24;
  } catch {
    return 24;
  }
}


function limitSeconds(v: Date | string | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const p = v instanceof Date ? tngTimeFromDate(v) : tngParseTime(v);
  return p ? tngTimeToSeconds(p) : null;
}

/**
 * A time of day: a typed field plus spinner columns for hours, minutes, optional seconds and AM/PM, in a popup or inline.
 *
 * Value: with `valueType="date"` (default) a `Date` whose date part is ignored (on write the picker keeps the date
 * part of the last `Date` it was given, otherwise today's); with `valueType="string"` a 24 hour string `'HH:mm'`
 * (`'HH:mm:ss'` when `showSeconds`). Works with `ngModel`, reactive forms and Signal Forms.
 *
 * Typing parses leniently (`14:05`, `9:30 pm`, `930pm`, `9`). In the spinner: ArrowUp and ArrowDown step, PageUp and
 * PageDown take a bigger step, Home and End jump to the limits, digits type a value, A and P set AM and PM.
 *
 * @example
 * ```html
 * <tng-time-picker [(ngModel)]="start" valueType="string"
 *   [stepMinute]="15" min="09:00" max="17:30" />
 * ```
 */
@Component({
  selector: 'tng-time-picker',
  imports: [NgTemplateOutlet, TngTimeSpinner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './time-picker.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngTimePicker), multi: true }],
  host: {
    class: 'tng-time-picker',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-time-picker--sm]': 'size() === "small"',
    '[class.tng-time-picker--lg]': 'size() === "large"',
  },
  template: `
    @if (inline()) {
      <ng-container *ngTemplateOutlet="panel" />
    } @else {
      <div #field class="tng-time-picker__field" [class.tng-time-picker__field--open]="isOpen()">
        <input
          class="tng-time-picker__input"
          type="text"
          autocomplete="off"
          role="combobox"
          aria-haspopup="dialog"
          [attr.aria-expanded]="isOpen()"
          [attr.aria-controls]="isOpen() ? uid : null"
          [attr.aria-label]="ariaLabel() || null"
          [attr.aria-invalid]="invalid() || null"
          [attr.id]="inputId() || null"
          [placeholder]="placeholder()"
          [value]="display()"
          [disabled]="isDisabled()"
          (click)="open()"
          (keydown)="onInputKey($event)"
          (change)="onTyped($event)"
          (blur)="onTouched()"
        />
        <button
          type="button"
          class="tng-time-picker__toggle"
          tabindex="-1"
          [attr.aria-label]="tx().toggle"
          [disabled]="isDisabled()"
          (click)="toggleOpen()"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
        </button>
      </div>
    }

    <ng-template #panel>
      <div
        class="tng-time-picker__panel"
        [class.tng-time-picker__panel--inline]="inline()"
        [id]="uid"
        [attr.data-tng-tp]="uid"
        role="dialog"
        [attr.aria-label]="ariaLabel() || tx().toggle"
        (keydown)="onPanelKey($event)"
      >
        <tng-time-spinner
          [time]="spinnerTime()"
          (timeChange)="onSpin($event)"
          [hourFormat]="hours()"
          [showSeconds]="showSeconds()"
          [stepHour]="stepHour()"
          [stepMinute]="stepMinute()"
          [stepSecond]="stepSecond()"
          [minSeconds]="minSec()"
          [maxSeconds]="maxSec()"
          [disabled]="isDisabled()"
          [hourLabel]="tx().hour"
          [minuteLabel]="tx().minute"
          [secondLabel]="tx().second"
          [meridiemLabel]="tx().meridiem"
          [amLabel]="tx().am"
          [pmLabel]="tx().pm"
          [incrementLabel]="tx().increment"
          [decrementLabel]="tx().decrement"
        />
        @if (showNow() || showClear()) {
          <div class="tng-time-picker__foot">
            @if (showNow()) {
              <button type="button" class="tng-time-picker__link" [disabled]="isDisabled()" (click)="pickNow()">{{ tx().now }}</button>
            }
            @if (showClear()) {
              <button type="button" class="tng-time-picker__link" [disabled]="isDisabled()" (click)="clear()">{{ tx().clear }}</button>
            }
          </div>
        }
      </div>
    </ng-template>
  `,
})
export class TngTimePicker implements ControlValueAccessor, OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly i18n = inject(TngI18n);
  private readonly vcr = inject(ViewContainerRef);
  private readonly injector = inject(Injector);
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panel');
  private readonly field = viewChild<ElementRef<HTMLElement>>('field');

  /** What the model holds: a `Date` (only the time is used) or a 24 hour string `'HH:mm'` / `'HH:mm:ss'`. */
  readonly valueType = input<TngTimeValueType>('date');
  /** With `valueType="string"`, what clearing the picker emits: `''` (like a native time input) or `null` (default). Dates always use `null`. */
  readonly emptyValue = input<'' | null>(null);
  /** 12 or 24 hour clock (display and spinner; a string value is always 24 hour). */
  /** 12 or 24 hour clock, or `auto` to follow the locale (`locale`, else the app's locale). */
  readonly hourFormat = input<12 | 24 | 'auto', unknown>(24, { transform: hourFormatAttr });
  /** Locale used by `hourFormat="auto"`. */
  readonly locale = input<string | undefined>(undefined);
  private readonly appLocale = inject(LOCALE_ID);
  /** The clock actually shown. */
  protected readonly hours = computed<12 | 24>(() => {
    const h = this.hourFormat();
    return h === 'auto' ? localeHours(this.locale() || this.appLocale) : h;
  });
  /** Includes seconds. */
  readonly showSeconds = input(false, { transform: booleanAttribute });
  /** Hour step of the spinner buttons and arrow keys. */
  readonly stepHour = input(1, { transform: numberAttribute });
  /** Minute step of the spinner buttons and arrow keys. */
  readonly stepMinute = input(1, { transform: numberAttribute });
  /** Second step of the spinner buttons and arrow keys. */
  readonly stepSecond = input(1, { transform: numberAttribute });
  /** Earliest time: a `Date` (its time is used) or an `'HH:mm'` string. */
  readonly min = input<Date | string | null>(null);
  /** Latest time: a `Date` (its time is used) or an `'HH:mm'` string. */
  readonly max = input<Date | string | null>(null);
  /** Hint text shown while no time is chosen. */
  readonly placeholder = input('');
  /** Accessible name for assistive technology when there is no visible label. */
  readonly ariaLabel = input<string>();
  /** The id set on the inner input, so an external label can point at it. */
  readonly inputId = input<string>();
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Makes the control fill the width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** Shows the spinner in the page, always open, instead of a popup from an input. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Size of the control: small, medium (default) or large. */
  readonly size = input<'small' | 'large' | null | undefined>();
  /** Shows a button that sets the current time. */
  readonly showNow = input(true, { transform: booleanAttribute });
  /** Shows a button that clears the value. */
  readonly showClear = input(true, { transform: booleanAttribute });
  /** Text of the now button. */
  readonly nowLabel = input('Now');
  /** Text of the clear button. */
  readonly clearLabel = input('Clear');
  /** Accessible text of the button that opens the spinner. */
  readonly toggleLabel = input('Choose time');
  /** Accessible name of the hours column. */
  readonly hourLabel = input('Hours');
  /** Accessible name of the minutes column. */
  readonly minuteLabel = input('Minutes');
  /** Accessible name of the seconds column. */
  readonly secondLabel = input('Seconds');
  /** Accessible name of the AM/PM column. */
  readonly meridiemLabel = input('AM or PM');
  /** Text for AM. */
  readonly amLabel = input('AM');
  /** Text for PM. */
  readonly pmLabel = input('PM');
  /** Accessible prefix of the spinner's up buttons. */
  readonly incrementLabel = input('Increase');
  /** Accessible prefix of the spinner's down buttons. */
  readonly decrementLabel = input('Decrease');

  /** Emits the new value (in the `valueType`) when the user picks, types or clears a time. */
  readonly changed = output<TngTimeValue>();
  /** Emits when the popup opens. */
  readonly opened = output<void>();
  /** Emits when the popup closes. */
  readonly closed = output<void>();

  protected readonly uid = tngUid('tng-tp');
  /** True while the popup is open. */
  readonly isOpen = signal(false);

  private readonly parts = signal<TngTimeParts | null>(null);
  private baseDate: Date | null = null;
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = () => this.disabled() || this.cvaDisabled();

  private onChange: (v: TngTimeValue) => void = () => {};
  protected onTouched: () => void = () => {};
  private panel: TngOverlayPanel | null = null;

  protected readonly tx = computed(() => {
    const i = this.i18n;
    return {
      now: tngText(i, 'tng.timePicker.nowLabel', this.nowLabel(), 'Now'),
      clear: tngText(i, 'tng.timePicker.clearLabel', this.clearLabel(), 'Clear'),
      toggle: tngText(i, 'tng.timePicker.toggleLabel', this.toggleLabel(), 'Choose time'),
      hour: tngText(i, 'tng.timePicker.hourLabel', this.hourLabel(), 'Hours'),
      minute: tngText(i, 'tng.timePicker.minuteLabel', this.minuteLabel(), 'Minutes'),
      second: tngText(i, 'tng.timePicker.secondLabel', this.secondLabel(), 'Seconds'),
      meridiem: tngText(i, 'tng.timePicker.meridiemLabel', this.meridiemLabel(), 'AM or PM'),
      am: tngText(i, 'tng.timePicker.amLabel', this.amLabel(), 'AM'),
      pm: tngText(i, 'tng.timePicker.pmLabel', this.pmLabel(), 'PM'),
      increment: tngText(i, 'tng.timePicker.incrementLabel', this.incrementLabel(), 'Increase'),
      decrement: tngText(i, 'tng.timePicker.decrementLabel', this.decrementLabel(), 'Decrease'),
    };
  });

  protected readonly minSec = computed(() => limitSeconds(this.min()));
  protected readonly maxSec = computed(() => limitSeconds(this.max()));

  protected readonly display = computed(() => {
    const p = this.parts();
    return p ? tngFormatTime(p, this.hours(), this.showSeconds(), this.tx().am, this.tx().pm) : '';
  });

  /** What the spinner shows: the value, or the earliest allowed time (or midnight) while there is none. */
  protected readonly spinnerTime = computed(() => this.parts() ?? tngSecondsToTime(this.minSec() ?? 0));

  // ---- forms ----

  writeValue(v: unknown): void {
    let p: TngTimeParts | null = null;
    if (v instanceof Date) {
      p = tngTimeFromDate(v);
      if (p) this.baseDate = new Date(v.getFullYear(), v.getMonth(), v.getDate());
    } else if (typeof v === 'string') {
      p = tngParseTime(v);
    }
    this.parts.set(p);
  }
  registerOnChange(fn: (v: TngTimeValue) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }

  private toValue(p: TngTimeParts | null): TngTimeValue {
    if (!p) return this.valueType() === 'string' ? this.emptyValue() : null;
    if (this.valueType() === 'string') return tngFormatTime24(p, this.showSeconds());
    const b = this.baseDate ?? new Date();
    return new Date(b.getFullYear(), b.getMonth(), b.getDate(), p.h, p.m, this.showSeconds() ? p.s : 0);
  }

  private set(p: TngTimeParts | null): void {
    const clean = p && !this.showSeconds() ? { ...p, s: 0 } : p;
    this.parts.set(clean);
    const v = this.toValue(clean);
    this.onChange(v);
    this.changed.emit(v);
  }

  private clamp(p: TngTimeParts): TngTimeParts {
    const t = tngTimeToSeconds(p);
    const mn = this.minSec();
    const mx = this.maxSec();
    if (mn !== null && t < mn) return tngSecondsToTime(mn);
    if (mx !== null && t > mx) return tngSecondsToTime(mx);
    return p;
  }

  // ---- popup ----

  /** Opens the popup (not in inline mode). */
  open(): void {
    if (this.inline() || this.isOpen() || this.isDisabled()) return;
    const tpl = this.panelTpl();
    const field = this.field();
    if (!tpl || !field) return;
    this.panel = new TngOverlayPanel(this.vcr, () => field.nativeElement, {
      template: () => tpl,
      onOutside: () => this.close(false),
      onAutoClose: () => this.afterClose(),
      placement: () => 'bottom-start',
      matchWidth: false,
      offset: 6,
      zIndex: 1400,
    });
    this.panel.open();
    this.isOpen.set(true);
    this.opened.emit();
    afterNextRender(
      () => this.doc.querySelector<HTMLElement>(`[data-tng-tp="${this.uid}"] [data-tng-spin]`)?.focus(),
      { injector: this.injector },
    );
  }

  /** Opens the popup when closed and closes it when open. */
  toggleOpen(): void {
    if (this.isOpen()) this.close(true);
    else this.open();
  }

  /** Closes the popup; with `focusInput` the typed field gets focus back. */
  close(focusInput: boolean): void {
    if (!this.panel) return;
    this.panel.close();
    this.afterClose();
    if (focusInput) this.field()?.nativeElement.querySelector('input')?.focus();
  }

  private afterClose(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.panel = null;
    this.onTouched();
    this.closed.emit();
  }

  ngOnDestroy(): void {
    this.panel?.close();
  }

  // ---- interaction ----

  protected onSpin(p: TngTimeParts): void {
    this.set(this.clamp(p));
  }

  protected pickNow(): void {
    const d = new Date();
    this.set(this.clamp({ h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() }));
  }

  /** Clears the value. */
  clear(): void {
    this.set(null);
    if (!this.inline()) this.close(true);
  }

  protected onTyped(e: Event): void {
    const input = e.target as HTMLInputElement;
    if (input.value === this.display()) return;
    if (!input.value.trim()) {
      if (this.parts()) this.set(null);
      return;
    }
    const p = tngParseTime(input.value);
    if (!p) {
      input.value = this.display();
      return;
    }
    this.set(this.clamp(p));
    input.value = this.display();
  }

  protected onInputKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' && !this.isOpen()) {
      e.preventDefault();
      this.open();
    } else if (e.key === 'Escape' && this.isOpen()) {
      this.close(false);
    } else if (e.key === 'Enter') {
      // commit what was typed before the browser's own change event
      this.onTyped(e);
    }
  }

  protected onPanelKey(e: KeyboardEvent): void {
    if (this.inline()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.close(true);
    } else if (e.key === 'Enter' && (e.target as HTMLElement).hasAttribute('data-tng-spin')) {
      e.preventDefault();
      this.close(true);
    } else if (e.key === 'Tab') {
      const panel = e.currentTarget as HTMLElement;
      const tabbables = Array.from(panel.querySelectorAll<HTMLElement>('[data-tng-spin], button:not(:disabled):not([tabindex="-1"])'));
      const edge = e.shiftKey ? tabbables[0] : tabbables[tabbables.length - 1];
      if (e.target === edge) this.close(true);
    }
  }
}
