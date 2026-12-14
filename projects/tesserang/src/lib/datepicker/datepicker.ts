import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  LOCALE_ID,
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
import { TngI18n, TngTextPipe } from '../i18n/i18n';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';
import { TngControlSize } from '../input-text/input-text';
import { TngTimeSpinner } from '../time-picker/time-spinner';
import { tngParseTime, tngTimeFromDate, TngTimeParts } from '../time-picker/time-utils';

export type TngDateSelectionMode = 'single' | 'range';
export type TngDateRange = [Date | null, Date | null];
export type TngDateValue = Date | TngDateRange | null;
/** What the picker writes and emits: dates, or (with `valueType="string"`) local ISO strings. */
export type TngDatePickerValue = TngDateValue | string | readonly string[];
type View = 'day' | 'month' | 'year';

interface Cell {
  date: Date;
  key: string;
  n: number;
  outside: boolean;
  disabled: boolean;
  today: boolean;
  selected: boolean;
  inRange: boolean;
  edge: boolean;
  focus: boolean;
  aria: string;
}

/** A time at the end of typed text: `14:30`, `2:30 pm`, `9 pm`. The first group is the time, the match starts at its separator. */
const TIME_TAIL = /(?:^|[\s,T])(\d{1,2}(?:[:.]\d{2}){1,2}\s*(?:[ap]\.?m\.?)?|\d{1,2}\s*[ap]\.?m\.?)\s*$/i;

const hourFormatAttr = (v: unknown): 12 | 24 | 'auto' => (v === 'auto' ? 'auto' : +(v as number) === 12 ? 12 : 24);
function localeHours(locale: string): 12 | 24 {
  try {
    return new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12 ? 12 : 24;
  } catch {
    return 24;
  }
}

const day0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const same = (a: Date | null, b: Date | null) => !!a && !!b && a.getTime() === b.getTime();
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const keyOf = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
/** Moves by whole months, clamping the day (31 Jan + 1 month = 28/29 Feb). */
function addMonths(d: Date, n: number): Date {
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  return new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), last));
}
const ISO_LOCAL = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/;
const TIME_ONLY = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;

/** Reads `yyyy-MM-dd`, `yyyy-MM-ddTHH:mm[:ss]` and `HH:mm[:ss]` as LOCAL time (`new Date('2026-05-01')` would be UTC and can shift the day). */
function parseLocal(v: unknown): Date | null {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  if (typeof v === 'number') return isNaN(new Date(v).getTime()) ? null : new Date(v);
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (!s) return null;
  const a = ISO_LOCAL.exec(s);
  if (a) return new Date(+a[1], +a[2] - 1, +a[3], +(a[4] ?? 0), +(a[5] ?? 0), +(a[6] ?? 0));
  const b = TIME_ONLY.exec(s);
  if (b) {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate(), +b[1], +b[2], +(b[3] ?? 0));
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function asDate(v: unknown): Date | null {
  const d = parseLocal(v);
  return d ? day0(d) : null;
}


type PatternPart = { lit: string } | { tok: string };

/** Splits a PrimeNG style pattern into tokens and literal text (single quotes escape; two quotes are one quote). */
function patternParts(pattern: string): PatternPart[] {
  const out: PatternPart[] = [];
  let lit = '';
  const flush = () => {
    if (lit) out.push({ lit });
    lit = '';
  };
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === "'") {
      if (pattern[i + 1] === "'") {
        lit += "'";
        i++;
      } else {
        const end = pattern.indexOf("'", i + 1);
        lit += pattern.slice(i + 1, end < 0 ? undefined : end);
        i = end < 0 ? pattern.length : end;
      }
    } else if ('dDmMyo'.includes(c)) {
      flush();
      const two = pattern[i + 1] === c;
      out.push({ tok: two ? c + c : c });
      if (two) i++;
    } else lit += c;
  }
  flush();
  return out;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Formats a date with a PrimeNG style pattern such as `dd/mm/yy`. */
function formatPattern(pattern: string, d: Date, locale: string): string {
  const name = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, opts).format(d);
  const doy = Math.round((day0(d).getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000);
  return patternParts(pattern)
    .map((p) => {
      if ('lit' in p) return p.lit;
      switch (p.tok) {
        case 'd': return String(d.getDate());
        case 'dd': return pad2(d.getDate());
        case 'D': return name({ weekday: 'short' });
        case 'DD': return name({ weekday: 'long' });
        case 'm': return String(d.getMonth() + 1);
        case 'mm': return pad2(d.getMonth() + 1);
        case 'M': return name({ month: 'short' });
        case 'MM': return name({ month: 'long' });
        case 'y': return pad2(d.getFullYear() % 100);
        case 'yy': return String(d.getFullYear()).padStart(4, '0');
        case 'o': return String(doy);
        default: return String(doy).padStart(3, '0');
      }
    })
    .join('');
}

/** Reads text written with a PrimeNG style pattern; null when it does not fit or is not a real date. */
function parsePattern(pattern: string, text: string, locale: string): Date | null {
  let pos = 0;
  let y: number | undefined;
  let m: number | undefined;
  let d: number | undefined;
  let doy: number | undefined;
  const names = (month: boolean, long: boolean) =>
    Array.from({ length: month ? 12 : 7 }, (_, i) =>
      new Intl.DateTimeFormat(locale, month ? { month: long ? 'long' : 'short' } : { weekday: long ? 'long' : 'short' }).format(month ? new Date(2001, i, 1) : new Date(2001, 0, 7 + i)).toLowerCase(),
    );
  const num = (min: number, max: number): number | null => {
    const r = new RegExp(`^\\d{${min},${max}}`).exec(text.slice(pos));
    if (!r) return null;
    pos += r[0].length;
    return +r[0];
  };
  const word = (list: string[]): number => {
    const rest = text.slice(pos).toLowerCase();
    let best = -1;
    list.forEach((n, i) => {
      if (rest.startsWith(n) && (best < 0 || n.length > list[best].length)) best = i;
    });
    if (best >= 0) pos += list[best].length;
    return best;
  };
  for (const p of patternParts(pattern)) {
    if ('lit' in p) {
      if (!text.startsWith(p.lit, pos)) return null;
      pos += p.lit.length;
      continue;
    }
    let n: number | null;
    switch (p.tok) {
      case 'd': case 'dd': n = num(1, 2); if (n === null) return null; d = n; break;
      case 'm': case 'mm': n = num(1, 2); if (n === null) return null; m = n; break;
      case 'M': case 'MM': { const i = word(names(true, p.tok === 'MM')); if (i < 0) return null; m = i + 1; break; }
      case 'D': case 'DD': if (word(names(false, p.tok === 'DD')) < 0) return null; break;
      case 'y': n = num(2, 2); if (n === null) return null; y = 2000 + n; break;
      case 'yy': n = num(4, 4); if (n === null) return null; y = n; break;
      default: n = num(1, 3); if (n === null) return null; doy = n;
    }
  }
  if (pos !== text.length || y === undefined) return null;
  if (doy !== undefined && m === undefined && d === undefined) {
    const date = new Date(y, 0, doy);
    return date.getFullYear() === y ? date : null;
  }
  if (m === undefined || d === undefined) return null;
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

/**
 * A calendar for picking a date or a date range, as an input with a popup or inline.
 * Works with `ngModel` and reactive forms (value is a `Date`, or `[start, end]` in range mode).
 * With `showTime` the `Date` carries a time of day picked with spinner columns under the calendar; with `timeOnly` only
 * the spinner is shown. Time applies to single selection only.
 * Keyboard: arrows move by day or week, Home and End by week, PageUp and PageDown by month (Shift: year),
 * Enter or Space picks, Escape closes.
 *
 * @example
 * ```html
 * <tng-datepicker [(ngModel)]="d" [min]="min" [max]="max"
 *   [disabledDays]="[0, 6]" [weekStart]="1" />
 * ```
 */
@Component({
  selector: 'tng-datepicker',
  imports: [NgTemplateOutlet, TngTimeSpinner, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './datepicker.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngDatepicker), multi: true }],
  host: {
    class: 'tng-datepicker-host',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-datepicker-host--sm]': 'size() === "small"',
    '[class.tng-datepicker-host--lg]': 'size() === "large"',
  },
  template: `
    @if (inline()) {
      <ng-container *ngTemplateOutlet="panel" />
    } @else {
      <div #field class="tng-datepicker__field" [class.tng-datepicker__field--open]="isOpen()">
        <input
          class="tng-datepicker__input"
          type="text"
          autocomplete="off"
          role="combobox"
          aria-haspopup="dialog"
          [attr.aria-expanded]="isOpen()"
          [attr.aria-label]="ariaLabel() || null"
          [attr.id]="inputId() || null"
          [placeholder]="placeholder()"
          [value]="display()"
          [readOnly]="selectionMode() === 'range'"
          [disabled]="isDisabled()"
          (click)="open()"
          (keydown)="onInputKey($event)"
          (change)="onTyped($event)"
          (blur)="onTouched()"
        />
        <button
          type="button"
          class="tng-datepicker__toggle"
          tabindex="-1"
          [attr.aria-label]="toggleLabel() | tngText: 'tng.datepicker.toggleLabel' : 'Choose date'"
          [disabled]="isDisabled()"
          (click)="toggleOpen()"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" /></svg>
        </button>
      </div>
    }

    <ng-template #panel>
      <div
        class="tng-datepicker__panel"
        [class.tng-datepicker__panel--inline]="inline()"
        [class.tng-datepicker__panel--time]="timeOnlyOn()"
        [attr.data-tng-dp]="uid"
        role="dialog"
        [attr.aria-label]="ariaLabel() || (undefined | tngText: 'tng.datepicker.calendarLabel' : 'Calendar')"
        (keydown)="onPanelKey($event)"
      >
        @if (!timeOnlyOn()) {
        <div class="tng-datepicker__head">
          <button type="button" class="tng-datepicker__nav" [attr.aria-label]="prevLabel() | tngText: 'tng.datepicker.prevLabel' : 'Previous'" (click)="step(-1)">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </button>
          <div class="tng-datepicker__title" aria-live="polite">
            @switch (view()) {
              @case ('day') {
                <button type="button" class="tng-datepicker__link" (click)="view.set('month')">{{ monthName() }}</button>
                <button type="button" class="tng-datepicker__link" (click)="view.set('year')">{{ viewMonth().getFullYear() }}</button>
              }
              @case ('month') {
                <button type="button" class="tng-datepicker__link" (click)="view.set('year')">{{ viewMonth().getFullYear() }}</button>
              }
              @default {
                <span>{{ decadeStart() }} – {{ decadeStart() + 11 }}</span>
              }
            }
          </div>
          <button type="button" class="tng-datepicker__nav" [attr.aria-label]="nextLabel() | tngText: 'tng.datepicker.nextLabel' : 'Next'" (click)="step(1)">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        </div>

        @switch (view()) {
          @case ('day') {
            <div class="tng-datepicker__grid" role="grid" [attr.aria-label]="monthName() + ' ' + viewMonth().getFullYear()">
              <div class="tng-datepicker__row" role="row">
                @for (w of weekdays(); track w.long) {
                  <span class="tng-datepicker__dow" role="columnheader" [attr.abbr]="w.long">{{ w.short }}</span>
                }
              </div>
              @for (week of weeks(); track $index) {
                <div class="tng-datepicker__row" role="row">
                  @for (c of week; track c.key) {
                    <div role="gridcell" [attr.aria-selected]="c.selected || c.inRange ? 'true' : null">
                      <button
                        type="button"
                        class="tng-datepicker__day"
                        [class.tng-datepicker__day--outside]="c.outside"
                        [class.tng-datepicker__day--today]="c.today"
                        [class.tng-datepicker__day--selected]="c.selected"
                        [class.tng-datepicker__day--range]="c.inRange"
                        [class.tng-datepicker__day--edge]="c.edge"
                        [class.tng-disabled]="c.disabled"
                        [attr.data-date]="c.key"
                        [attr.aria-label]="c.aria"
                        [attr.aria-disabled]="c.disabled || null"
                        [attr.aria-current]="c.today ? 'date' : null"
                        [tabindex]="c.focus ? 0 : -1"
                        (click)="pickDay(c)"
                        (keydown)="onDayKey($event)"
                        (mouseenter)="hover.set(c.date)"
                        (mouseleave)="hover.set(null)"
                      >{{ c.n }}</button>
                    </div>
                  }
                </div>
              }
            </div>
          }
          @case ('month') {
            <div class="tng-datepicker__pick" role="group" (keydown)="onPickKey($event)">
              @for (m of months(); track m.index) {
                <button
                  type="button"
                  class="tng-datepicker__cell"
                  [class.tng-datepicker__cell--selected]="m.selected"
                  [class.tng-disabled]="m.disabled"
                  [attr.aria-disabled]="m.disabled || null"
                  [attr.aria-current]="m.current ? 'date' : null"
                  (click)="pickMonth(m.index, m.disabled)"
                >{{ m.label }}</button>
              }
            </div>
          }
          @default {
            <div class="tng-datepicker__pick" role="group" (keydown)="onPickKey($event)">
              @for (y of years(); track y.year) {
                <button
                  type="button"
                  class="tng-datepicker__cell"
                  [class.tng-datepicker__cell--selected]="y.selected"
                  [class.tng-disabled]="y.disabled"
                  [attr.aria-disabled]="y.disabled || null"
                  [attr.aria-current]="y.current ? 'date' : null"
                  (click)="pickYear(y.year, y.disabled)"
                >{{ y.year }}</button>
              }
            </div>
          }
        }
        }

        @if (timeOn()) {
          <div class="tng-datepicker__time">
            <tng-time-spinner
              [time]="time()"
              (timeChange)="onTime($event)"
              [hourFormat]="hours()"
              [showSeconds]="showSeconds()"
              [stepHour]="stepHour()"
              [stepMinute]="stepMinute()"
              [stepSecond]="stepSecond()"
              [disabled]="isDisabled()"
              [groupLabel]="timeLabel() | tngText: 'tng.datepicker.timeLabel' : 'Time'"
              [hourLabel]="hourLabel() | tngText: 'tng.datepicker.hourLabel' : 'Hours'"
              [minuteLabel]="minuteLabel() | tngText: 'tng.datepicker.minuteLabel' : 'Minutes'"
              [secondLabel]="secondLabel() | tngText: 'tng.datepicker.secondLabel' : 'Seconds'"
              [meridiemLabel]="meridiemLabel() | tngText: 'tng.datepicker.meridiemLabel' : 'AM or PM'"
              [amLabel]="amLabel() | tngText: 'tng.datepicker.amLabel' : 'AM'"
              [pmLabel]="pmLabel() | tngText: 'tng.datepicker.pmLabel' : 'PM'"
            />
          </div>
        }

        @if (showTodayBtn() || showClear() || (timeOn() && !inline())) {
          <div class="tng-datepicker__foot">
            @if (showTodayBtn()) {
              <button type="button" class="tng-datepicker__link" [disabled]="todayDisabled()" (click)="pickToday()">{{ todayLabel() | tngText: 'tng.datepicker.todayLabel' : 'Today' }}</button>
            }
            @if (showClear()) {
              <button type="button" class="tng-datepicker__link" (click)="clear()">{{ clearLabel() | tngText: 'tng.datepicker.clearLabel' : 'Clear' }}</button>
            }
            @if (timeOn() && !inline()) {
              <button type="button" class="tng-datepicker__link" (click)="close(true)">{{ doneLabel() | tngText: 'tng.datepicker.doneLabel' : 'Done' }}</button>
            }
          </div>
        }
      </div>
    </ng-template>
  `,
})
export class TngDatepicker implements ControlValueAccessor, OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly vcr = inject(ViewContainerRef);
  private readonly injector = inject(Injector);
  private readonly defaultLocale = inject(LOCALE_ID);
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panel');
  private readonly field = viewChild<ElementRef<HTMLElement>>('field');

  /** What the user picks: single (default), multiple or range. */
  readonly selectionMode = input<TngDateSelectionMode>('single');
  /** Show the calendar in the page instead of a popup. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Earliest selectable date. */
  readonly min = input<Date | string | null>(null);
  /** Latest selectable date. */
  readonly max = input<Date | string | null>(null);
  /** Specific dates that cannot be picked. */
  readonly disabledDates = input<Date[]>([]);
  /** Weekdays that cannot be picked, 0 = Sunday. */
  readonly disabledDays = input<number[]>([]);
  /** First day of the week, 0 = Sunday. Defaults to the locale's. */
  readonly weekStart = input<number | undefined>(undefined);
  /** Locale used for month and day names and formats. */
  readonly locale = input<string | undefined>(undefined);
  /** How the value is shown in the input. */
  readonly format = input<Intl.DateTimeFormatOptions>({ year: 'numeric', month: '2-digit', day: '2-digit' });
  /**
   * PrimeNG style pattern for the text in the input, for example `yy-mm-dd`, `dd/mm/yy` or `mm/dd/yy`; typed text is read with it too.
   * Tokens: `d` `dd` day, `D` `DD` weekday name, `m` `mm` month number, `M` `MM` month name, `y` two digit year, `yy` four digit year,
   * `o` `oo` day of the year; text in single quotes is kept as is. Unset (default) uses `format` and the locale.
   */
  readonly dateFormat = input<string | null | undefined>();
  /** Visual size of the control: small, large, or medium when unset. */
  readonly size = input<TngControlSize>();
  /** Hint text shown while no date is chosen. */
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
  /** Shows a button that jumps to today. */
  readonly showToday = input(true, { transform: booleanAttribute });
  /** Shows a button that clears the current value. */
  readonly showClear = input(true, { transform: booleanAttribute });
  /** Text of the today button. */
  readonly todayLabel = input('Today');
  /** Accessible text of the clear button. */
  readonly clearLabel = input('Clear');
  /** Accessible text of the previous button. */
  readonly prevLabel = input('Previous');
  /** Accessible text of the next button. */
  readonly nextLabel = input('Next');
  /** Accessible text of the button that opens the calendar. */
  readonly toggleLabel = input('Choose date');

  /** Adds spinner columns for a time of day under the calendar (single selection only). The value is a `Date` with that time. */
  readonly showTime = input(false, { transform: booleanAttribute });
  /** Shows only the time spinner, no calendar (single selection only). The value is a `Date`; its date part is kept or today's. */
  readonly timeOnly = input(false, { transform: booleanAttribute });
  /** 12 or 24 hour clock for the time, or `auto` to follow the locale. */
  readonly hourFormat = input<12 | 24 | 'auto', unknown>(24, { transform: hourFormatAttr });
  protected readonly hours = computed<12 | 24>(() => {
    const h = this.hourFormat();
    return h === 'auto' ? localeHours(this.loc()) : h;
  });
  /** Includes seconds in the time. */
  readonly showSeconds = input(false, { transform: booleanAttribute });
  /** Hour step of the time spinner. */
  readonly stepHour = input(1, { transform: numberAttribute });
  /** Minute step of the time spinner. */
  readonly stepMinute = input(1, { transform: numberAttribute });
  /** Second step of the time spinner. */
  readonly stepSecond = input(1, { transform: numberAttribute });
  /** Accessible name of the time spinner group. */
  readonly timeLabel = input('Time');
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
  /** Text of the button that closes the popup when a time is shown. */
  readonly doneLabel = input('Done');

  /** Emits the new date value when the user picks or clears a date. */
  readonly changed = output<TngDatePickerValue>();
  /** Emits when the calendar popup opens. */
  readonly opened = output<void>();
  /** Emits when the calendar popup closes. */
  readonly closed = output<void>();

  protected readonly uid = tngUid('tng-dp');
  protected readonly view = signal<View>('day');
  protected readonly hover = signal<Date | null>(null);
  protected readonly viewMonth = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  private readonly focusDay = signal(day0(new Date()));
  readonly isOpen = signal(false);

  private readonly single = signal<Date | null>(null);
  private readonly range = signal<TngDateRange>([null, null]);
  protected readonly time = signal<TngTimeParts>({ h: new Date().getHours(), m: new Date().getMinutes(), s: 0 });
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = () => this.disabled() || this.cvaDisabled();

  /**
   * What the value is. `date` (default) writes `Date` objects. `string` writes local ISO text, like a native input:
   * `yyyy-MM-dd`, with `showTime` `yyyy-MM-ddTHH:mm` (`:ss` with `showSeconds`), with `timeOnly` `HH:mm`.
   * Strings are read as local time, never UTC.
   */
  readonly valueType = input<'date' | 'string'>('date');
  /** The value of "nothing chosen" with `valueType="string"`: `''` (default, like a native input) or `null`. Dates always use `null`. */
  readonly emptyValue = input<'' | null>('');
  /**
   * With `showTime`, the time given to a day picked while there is no value yet: `now` (default, the current clock time),
   * or a fixed `HH:mm` such as `00:00`.
   */
  readonly defaultTime = input<'now' | string>('now');
  /**
   * What typing a date past `min` or `max` does: `revert` (default) puts the previous text back; `accept` keeps it as the value,
   * like a native input, so your form validator can flag it. Disabled days and weekdays always revert.
   */
  readonly typedOutOfRange = input<'revert' | 'accept'>('revert');

  private onChange: (v: TngDatePickerValue) => void = () => {};
  protected onTouched: () => void = () => {};
  private panel: TngOverlayPanel | null = null;

  private readonly minDate = computed(() => asDate(this.min()));
  private readonly maxDate = computed(() => asDate(this.max()));
  private readonly loc = computed(() => this.locale() || this.defaultLocale);
  private readonly today = day0(new Date());

  /** Time is picked (single selection with `showTime` or `timeOnly`). */
  protected readonly timeOn = computed(() => (this.showTime() || this.timeOnly()) && this.selectionMode() === 'single');
  /** Only the time is picked, no calendar. */
  protected readonly timeOnlyOn = computed(() => this.timeOnly() && this.selectionMode() === 'single');
  protected readonly showTodayBtn = computed(() => this.showToday() && !this.timeOnlyOn());

  private readonly timeFormat = computed(
    () =>
      new Intl.DateTimeFormat(this.loc(), {
        hour: this.hours() === 12 ? 'numeric' : '2-digit',
        minute: '2-digit',
        second: this.showSeconds() ? '2-digit' : undefined,
        hourCycle: this.hours() === 12 ? 'h12' : 'h23',
      }),
  );

  protected readonly display = computed(() => {
    const intl = new Intl.DateTimeFormat(this.loc(), this.format());
    const pattern = this.dateFormat();
    const f = { format: (d: Date) => (pattern ? formatPattern(pattern, d, this.loc()) : intl.format(d)) };
    if (this.selectionMode() === 'range') {
      const [a, b] = this.range();
      return a ? `${f.format(a)}${b ? ` – ${f.format(b)}` : ' – '}` : '';
    }
    const v = this.single();
    if (!v) return '';
    if (this.timeOnlyOn()) return this.timeFormat().format(this.withTime(v));
    if (this.timeOn()) return `${f.format(v)} ${this.timeFormat().format(this.withTime(v))}`;
    return f.format(v);
  });

  private withTime(d: Date): Date {
    const t = this.time();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), t.h, t.m, this.showSeconds() ? t.s : 0);
  }

  protected readonly monthName = computed(() =>
    new Intl.DateTimeFormat(this.loc(), { month: 'long' }).format(this.viewMonth()),
  );

  private readonly firstDay = computed(() => {
    const ws = this.weekStart();
    if (ws !== undefined && Number.isFinite(+ws)) return ((Math.trunc(+ws) % 7) + 7) % 7;
    try {
      const info = (new Intl.Locale(this.loc()) as unknown as { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } });
      const fd = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay;
      if (fd) return fd % 7;
    } catch {
      /* unsupported locale: fall through */
    }
    return 0;
  });

  protected readonly weekdays = computed(() => {
    const s = new Intl.DateTimeFormat(this.loc(), { weekday: 'short' });
    const l = new Intl.DateTimeFormat(this.loc(), { weekday: 'long' });
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(2023, 0, 1 + ((this.firstDay() + i) % 7)); // 1 Jan 2023 is a Sunday
      return { short: s.format(d), long: l.format(d) };
    });
  });

  protected readonly weeks = computed<Cell[][]>(() => {
    const vm = this.viewMonth();
    const offset = (vm.getDay() - this.firstDay() + 7) % 7;
    const start = addDays(vm, -offset);
    const full = new Intl.DateTimeFormat(this.loc(), { dateStyle: 'full' });
    const single = this.single();
    const [rs, re] = this.range();
    const isRange = this.selectionMode() === 'range';
    const hov = this.hover();
    const end = isRange && rs && !re ? hov : re;
    const lo = rs && end ? (rs <= end ? rs : end) : null;
    const hi = rs && end ? (rs <= end ? end : rs) : null;
    const fd = this.focusDay();
    const rows: Cell[][] = [];
    for (let w = 0; w < 6; w++) {
      const row: Cell[] = [];
      for (let i = 0; i < 7; i++) {
        const date = addDays(start, w * 7 + i);
        const sel = isRange ? same(date, rs) || same(date, re) : same(date, single);
        row.push({
          date,
          key: keyOf(date),
          n: date.getDate(),
          outside: date.getMonth() !== vm.getMonth(),
          disabled: this.isDateDisabled(date),
          today: same(date, this.today),
          selected: sel,
          inRange: !!lo && !!hi && date > lo && date < hi,
          edge: !!lo && !!hi && (same(date, lo) || same(date, hi)),
          focus: same(date, fd),
          aria: full.format(date),
        });
      }
      rows.push(row);
    }
    return rows;
  });

  protected readonly months = computed(() => {
    const y = this.viewMonth().getFullYear();
    const f = new Intl.DateTimeFormat(this.loc(), { month: 'short' });
    const sel = this.single() ?? this.range()[0];
    return Array.from({ length: 12 }, (_, index) => {
      const first = new Date(y, index, 1);
      const last = new Date(y, index + 1, 0);
      const mn = this.minDate();
      const mx = this.maxDate();
      return {
        index,
        label: f.format(first),
        selected: !!sel && sel.getFullYear() === y && sel.getMonth() === index,
        current: this.today.getFullYear() === y && this.today.getMonth() === index,
        disabled: (!!mn && last < day0(mn)) || (!!mx && first > day0(mx)),
      };
    });
  });

  protected readonly decadeStart = computed(() => Math.floor(this.viewMonth().getFullYear() / 12) * 12);

  protected readonly years = computed(() => {
    const sel = this.single() ?? this.range()[0];
    const mn = this.minDate();
    const mx = this.maxDate();
    return Array.from({ length: 12 }, (_, i) => {
      const year = this.decadeStart() + i;
      return {
        year,
        selected: !!sel && sel.getFullYear() === year,
        current: this.today.getFullYear() === year,
        disabled: (!!mn && year < mn.getFullYear()) || (!!mx && year > mx.getFullYear()),
      };
    });
  });

  protected todayDisabled(): boolean {
    return this.isDateDisabled(this.today);
  }

  private isDateDisabled(d: Date): boolean {
    const mn = this.minDate();
    const mx = this.maxDate();
    if (mn && d < day0(mn)) return true;
    if (mx && d > day0(mx)) return true;
    if (this.disabledDays().includes(d.getDay())) return true;
    return this.disabledDates().some((x) => same(day0(x), d));
  }

  // ---- forms ----

  writeValue(v: unknown): void {
    if (Array.isArray(v)) {
      this.range.set([asDate(v[0]), asDate(v[1])]);
      this.single.set(null);
    } else {
      this.single.set(asDate(v));
      this.range.set([null, null]);
      const raw = parseLocal(v);
      const t = raw ? tngTimeFromDate(raw) : null;
      if (t) this.time.set(t);
    }
    const shown = this.single() ?? this.range()[0];
    if (shown) this.goTo(shown);
  }
  registerOnChange(fn: (v: TngDatePickerValue) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }

  private commit(): void {
    const s = this.single();
    const v: TngDateValue = this.selectionMode() === 'range' ? this.range() : s && this.timeOn() ? this.withTime(s) : s;
    const out = this.out(v);
    this.onChange(out);
    this.changed.emit(out);
  }

  /** The value as the consumer sees it: the dates as they are, or local ISO strings. */
  private out(v: TngDateValue): TngDatePickerValue {
    if (this.valueType() !== 'string') return v;
    if (Array.isArray(v)) return (v as readonly (Date | null)[]).map((d) => (d ? this.iso(d, false) : this.emptyValue() ?? '')) as string[];
    if (!v) return this.emptyValue();
    return this.iso(v as Date, this.timeOn());
  }

  private iso(d: Date, withTime: boolean): string {
    const date = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    const time = `${pad2(d.getHours())}:${pad2(d.getMinutes())}${this.showSeconds() ? ':' + pad2(d.getSeconds()) : ''}`;
    if (this.timeOnlyOn()) return time;
    return withTime ? `${date}T${time}` : date;
  }

  private goTo(d: Date): void {
    this.viewMonth.set(new Date(d.getFullYear(), d.getMonth(), 1));
    this.focusDay.set(d);
  }

  // ---- popup ----

  toggleOpen(): void {
    if (this.isOpen()) this.close(true);
    else this.open();
  }

  open(): void {
    if (this.inline() || this.isOpen() || this.isDisabled()) return;
    const tpl = this.panelTpl();
    const field = this.field();
    if (!tpl || !field) return;
    this.view.set('day');
    this.goTo(this.single() ?? this.range()[0] ?? this.today);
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
    this.focusCell(this.timeOnlyOn() ? '[data-tng-spin]' : '.tng-datepicker__day[tabindex="0"]');
  }

  close(focusInput = true): void {
    if (!this.panel) return;
    this.panel.close();
    this.afterClose();
    if (focusInput) this.field()?.nativeElement.querySelector('input')?.focus();
  }

  private afterClose(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.panel = null;
    this.hover.set(null);
    this.onTouched();
    this.closed.emit();
  }

  ngOnDestroy(): void {
    this.panel?.close();
  }

  // ---- selection ----

  protected pickDay(c: Cell): void {
    if (c.disabled) return;
    const d = c.date;
    this.focusDay.set(d);
    if (c.outside) this.viewMonth.set(new Date(d.getFullYear(), d.getMonth(), 1));
    if (this.selectionMode() === 'single') {
      const dt = this.defaultTime();
      if (this.timeOn() && !this.single() && dt !== 'now') {
        const tp = tngParseTime(dt);
        if (tp) this.time.set(tp);
      }
      this.single.set(d);
      this.commit();
      // with a time the popup stays open so the time can be set; Done, Escape or an outside press closes it
      if (!this.timeOn()) this.close(true);
      return;
    }
    const [a, b] = this.range();
    if (!a || b) {
      this.range.set([d, null]);
    } else {
      this.range.set(d < a ? [d, a] : [a, d]);
      this.commit();
      this.close(true);
    }
  }

  protected pickToday(): void {
    if (this.todayDisabled()) return;
    this.goTo(this.today);
    this.view.set('day');
    const cell = this.weeks().flat().find((c) => same(c.date, this.today));
    if (cell) this.pickDay(cell);
  }

  clear(): void {
    this.single.set(null);
    this.range.set([null, null]);
    const empty = this.valueType() === 'string' ? this.emptyValue() : null;
    this.onChange(empty);
    this.changed.emit(empty);
    this.close(true);
  }

  protected pickMonth(index: number, disabled: boolean): void {
    if (disabled) return;
    const y = this.viewMonth().getFullYear();
    const d = new Date(y, index, Math.min(this.focusDay().getDate(), new Date(y, index + 1, 0).getDate()));
    this.goTo(d);
    this.view.set('day');
    this.focusCell('.tng-datepicker__day[tabindex="0"]');
  }

  protected pickYear(year: number, disabled: boolean): void {
    if (disabled) return;
    this.viewMonth.set(new Date(year, this.viewMonth().getMonth(), 1));
    this.view.set('month');
    this.focusCell('.tng-datepicker__cell');
  }

  protected step(dir: 1 | -1): void {
    const v = this.view();
    const vm = this.viewMonth();
    if (v === 'day') {
      this.goTo(addMonths(this.focusDay(), dir));
    } else if (v === 'month') {
      this.viewMonth.set(new Date(vm.getFullYear() + dir, vm.getMonth(), 1));
    } else {
      this.viewMonth.set(new Date(vm.getFullYear() + dir * 12, vm.getMonth(), 1));
    }
  }

  /** The time picked in the spinner: remembered, and written to the value when a time is shown. */
  protected onTime(p: TngTimeParts): void {
    this.time.set(p);
    if (!this.timeOn()) return;
    this.single.set(this.single() ?? (this.timeOnlyOn() ? this.today : this.focusDay()));
    this.commit();
  }

  protected onTyped(e: Event): void {
    const input = e.target as HTMLInputElement;
    const text = input.value.trim();
    let parsed: Date | null | undefined;
    let tp: TngTimeParts | null = null;
    if (this.timeOnlyOn() && text) {
      tp = tngParseTime(text);
      parsed = tp ? (this.single() ?? this.today) : undefined;
    } else if (this.timeOn() && text) {
      const m = TIME_TAIL.exec(text);
      if (m) {
        tp = tngParseTime(m[1]);
        parsed = tp ? this.parse(text.slice(0, m.index)) : undefined;
        if (parsed === null) parsed = this.single() ?? this.today; // a time alone keeps the date
      } else {
        parsed = this.parse(text);
      }
    } else {
      parsed = this.parse(input.value);
    }
    const rangeOnly = !!parsed && this.typedOutOfRange() === 'accept' && !this.disabledDays().includes(parsed.getDay()) && !this.disabledDates().some((x) => same(day0(x), parsed as Date));
    if (parsed === undefined || (parsed && !this.timeOnlyOn() && !rangeOnly && this.isDateDisabled(parsed))) {
      input.value = this.display();
      return;
    }
    this.single.set(parsed);
    if (tp) this.time.set(tp);
    if (parsed) this.goTo(parsed);
    this.commit();
  }

  private parse(text: string): Date | null | undefined {
    const s = text.trim();
    if (!s) return null;
    const pattern = this.dateFormat();
    if (pattern) {
      const p = parsePattern(pattern, s, this.loc());
      if (p) return p;
    }
    const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    let y: number;
    let m: number;
    let d: number;
    if (iso) {
      [y, m, d] = [+iso[1], +iso[2], +iso[3]];
    } else {
      const nums = s.match(/\d+/g);
      if (nums?.length === 3) {
        const order = new Intl.DateTimeFormat(this.loc(), { year: 'numeric', month: '2-digit', day: '2-digit' })
          .formatToParts(new Date(2001, 10, 22))
          .map((p) => p.type)
          .filter((t): t is 'day' | 'month' | 'year' => t === 'day' || t === 'month' || t === 'year');
        const get = (t: 'day' | 'month' | 'year') => +nums[order.indexOf(t)];
        [y, m, d] = [get('year'), get('month'), get('day')];
        if (y < 100) y += 2000;
      } else {
        const t = new Date(s);
        return isNaN(t.getTime()) ? undefined : day0(t);
      }
    }
    const date = new Date(y, m - 1, d);
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : undefined;
  }

  // ---- keyboard ----

  protected onInputKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' || (e.key === 'Enter' && this.selectionMode() === 'range')) {
      e.preventDefault();
      this.open();
    } else if (e.key === 'Escape' && this.isOpen()) {
      e.stopPropagation();
      this.close(false);
    }
  }

  protected onPanelKey(e: KeyboardEvent): void {
    // Enter and Space pick a day or press a button here: they must not reach a search-on-Enter handler around the field
    if ((e.key === 'Enter' || e.key === ' ') && !this.inline()) e.stopPropagation();
    if (e.key === 'Escape' && !this.inline()) {
      e.preventDefault();
      e.stopPropagation();
      this.close(true);
    } else if (e.key === 'Enter' && !this.inline() && (e.target as HTMLElement).hasAttribute('data-tng-spin')) {
      e.preventDefault();
      e.stopPropagation();
      this.close(true);
    } else if (e.key === 'Tab' && !this.inline()) {
      if (!this.timeOn()) {
        this.close(true);
        return;
      }
      // with a time there is more to tab through: close only when leaving the panel at either end
      const panel = e.currentTarget as HTMLElement;
      const stops = Array.from(
        panel.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]), [data-tng-spin], .tng-datepicker__day[tabindex="0"]'),
      );
      if (e.target === (e.shiftKey ? stops[0] : stops[stops.length - 1])) this.close(true);
    }
  }

  protected onDayKey(e: KeyboardEvent): void {
    const f = this.focusDay();
    let next: Date | null = null;
    switch (e.key) {
      case 'ArrowLeft':
        next = addDays(f, -1);
        break;
      case 'ArrowRight':
        next = addDays(f, 1);
        break;
      case 'ArrowUp':
        next = addDays(f, -7);
        break;
      case 'ArrowDown':
        next = addDays(f, 7);
        break;
      case 'Home':
        next = addDays(f, -((f.getDay() - this.firstDay() + 7) % 7));
        break;
      case 'End':
        next = addDays(f, 6 - ((f.getDay() - this.firstDay() + 7) % 7));
        break;
      case 'PageUp':
        next = addMonths(f, e.shiftKey ? -12 : -1);
        break;
      case 'PageDown':
        next = addMonths(f, e.shiftKey ? 12 : 1);
        break;
      default:
        return;
    }
    e.preventDefault();
    this.goTo(next);
    this.focusCell(`.tng-datepicker__day[data-date="${keyOf(next)}"]`);
  }

  /** Arrow keys inside the month and year grids (3 columns). */
  protected onPickKey(e: KeyboardEvent): void {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 };
    const delta = step[e.key];
    if (delta === undefined) return;
    const cells = Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('.tng-datepicker__cell'));
    const i = cells.indexOf(e.target as HTMLElement);
    const n = cells[i + delta];
    if (n) {
      e.preventDefault();
      n.focus();
    }
  }

  private focusCell(selector: string): void {
    afterNextRender(
      () => this.doc.querySelector<HTMLElement>(`[data-tng-dp="${this.uid}"] ${selector}`)?.focus(),
      { injector: this.injector },
    );
  }
}
