import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  LOCALE_ID,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText } from '../i18n/i18n';
import {
  TngSlot,
  TngSlotGenerator,
  TngSlotItem,
  tngSlotAddDays,
  tngSlotAddMonths,
  tngSlotDayKey,
  tngSlotFormatTime,
  tngSlotGenerate,
  tngSlotGroupByDay,
  tngSlotIsValidZone,
  tngSlotIso,
  tngSlotLocalZone,
  tngSlotMonthGrid,
  tngSlotHour,
  tngSlotNaive,
  tngSlotNaiveToMs,
  tngSlotNormalize,
  tngSlotParseKey,
  tngSlotToMs,
  tngSlotWeekDays,
  tngSlotZoneLabel,
} from './slot-picker-logic';

export * from './slot-picker-logic';

/** A day the picker must not allow, optionally with the reason shown to the user. */
export interface TngSlotDisabledDate {
  /** The day as `yyyy-mm-dd` (in the displayed time zone) or a Date. */
  date: string | Date;
  /** Why the day is unavailable, shown as its tooltip. */
  reason?: string;
}

/** A slot to disable by its start instant. */
export interface TngSlotDisabledSlot {
  /** Start of the slot to disable. */
  start: string | number | Date;
  /** Why the slot is unavailable. */
  reason?: string;
}

/** What `slotSelect` emits. */
export interface TngSlotSelection {
  /** Start of the chosen slot as an ISO string (UTC), or `yyyy-mm-ddTHH:mm` in `naive` mode. */
  start: string;
  /** End of the chosen slot, in the same form as `start`. */
  end: string;
  /** Places left, when the slot had a capacity. */
  capacity?: number;
  /** The time zone the user was looking at; empty in `naive` mode. */
  timeZone: string;
}

/** What `visibleRangeChange` emits: the first and last day on screen. */
export interface TngSlotVisibleRange {
  /** First visible day as `yyyy-mm-dd` (in a month view this can be a day of the previous month). */
  start: string;
  /** Last visible day as `yyyy-mm-dd`. */
  end: string;
  /** The month (`yyyy-mm`) or week the picker is showing: `yyyy-mm` for the month view, the first day for the week view. */
  anchor: string;
  /** The current view. */
  view: 'week' | 'month';
}

/** @internal */
export interface TngSlotDayCell {
  key: string;
  num: number;
  weekday: string;
  aria: string;
  today: boolean;
  selected: boolean;
  outside: boolean;
  count: number;
  disabled: boolean;
  reason: string;
  empty: boolean;
}

/** @internal */
export interface TngSlotCell {
  item: TngSlotItem;
  label: string;
  end: string;
  selected: boolean;
  aria: string;
  /** True for the first slot of the morning or afternoon group. */
  groupStart: 'am' | 'pm' | null;
}

let uid = 0;

const DEFAULT_SPOTS = (n: number): string => `${n} left`;
const DEFAULT_DAY_ANNOUNCE = (d: string, n: number): string => `${d}: ${n} ${n === 1 ? 'time' : 'times'} available`;

/**
 * A booking time picker: choose a day (week strip or month calendar), then a free slot. Slots come from an array or from a
 * generator configuration, are shown in a time zone you choose (Intl only, daylight saving safe) and the choice is an ISO string.
 * Keyboard: arrows move between days or slots (roving tabindex), Enter or Space picks, Page Up and Page Down change week or month.
 *
 * @example
 * ```html
 * <tng-slot-picker [generator]="hours" timeZone="America/New_York" [(value)]="chosen" (slotSelect)="book($event)" />
 * ```
 */
@Component({
  selector: 'tng-slot-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './slot-picker.scss',
  imports: [NgTemplateOutlet],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngSlotPicker), multi: true }],
  host: {
    class: 'tng-slots',
    '[class.tng-slots--disabled]': 'isDisabled()',
    '[class.tng-slots--month]': 'view() === "month"',
    '[class.tng-slots--loading]': 'loading()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
  },
  template: `
    @if (showTimeZone() && !naive()) {
      <div class="tng-slots__zone">
        @if (zoneChoices().length > 1) {
          <label class="tng-slots__zone-label" [for]="id + '-tz'">{{ txt().zoneLabel }}</label>
          <select class="tng-slots__select" [id]="id + '-tz'" [disabled]="isDisabled()" (change)="setZone($any($event.target).value)">
            @for (z of zoneChoices(); track z) {
              <option [value]="z" [selected]="z === tz()">{{ z }}</option>
            }
          </select>
          <span>({{ zoneShort() }})</span>
        } @else {
          <span class="tng-slots__zone-label">{{ txt().zoneLabel }} <strong>{{ tz() }}</strong> ({{ zoneShort() }})</span>
        }
      </div>
    }
    <div class="tng-slots__layout">
      <section class="tng-slots__days" [attr.aria-label]="txt().ariaLabel">
        <div class="tng-slots__nav">
          <button type="button" class="tng-slots__navbtn" [disabled]="isDisabled()" [attr.aria-label]="txt().prevLabel" (click)="shift(-1)">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
          <h3 class="tng-slots__title" aria-live="polite">{{ title() }}</h3>
          <button type="button" class="tng-slots__navbtn" [disabled]="isDisabled()" [attr.aria-label]="txt().nextLabel" (click)="shift(1)">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
        </div>
        @if (view() === 'month') {
          <div class="tng-slots__weekdays" aria-hidden="true">
            @for (w of weekdayNames(); track $index) {
              <span>{{ w }}</span>
            }
          </div>
        }
        <div class="tng-slots__grid" role="group" [attr.aria-label]="txt().daysLabel" (keydown)="onDayKey($event)">
          @for (d of days(); track d.key) {
            <button
              type="button"
              class="tng-slots__day"
              [class.tng-slots__day--selected]="d.selected"
              [class.tng-slots__day--today]="d.today"
              [class.tng-slots__day--outside]="d.outside"
              [class.tng-slots__day--disabled]="d.disabled"
              [class.tng-slots__day--empty]="d.empty && !d.disabled"
              [attr.data-day]="d.key"
              [attr.tabindex]="d.key === rovingDay() ? 0 : -1"
              [attr.aria-pressed]="d.selected"
              [attr.aria-disabled]="d.disabled || isDisabled() ? 'true' : null"
              [attr.aria-current]="d.today ? 'date' : null"
              [attr.aria-label]="d.aria"
              [attr.title]="d.reason || null"
              (click)="pickDay(d)"
              (focus)="focusDay.set(d.key)"
            >
              @if (view() === 'week') {
                <span class="tng-slots__dow">{{ d.weekday }}</span>
              }
              <span class="tng-slots__num">{{ d.num }}</span>
              @if (showDayCount() && d.count > 0) {
                <span class="tng-slots__count" aria-hidden="true">{{ d.count }}</span>
              } @else {
                <span class="tng-slots__dot" [class.tng-slots__dot--on]="d.count > 0" aria-hidden="true"></span>
              }
            </button>
          }
        </div>
      </section>

      <section class="tng-slots__times" [attr.aria-labelledby]="id + '-day'">
        <h4 class="tng-slots__daytitle" [id]="id + '-day'">{{ dayTitle() }}</h4>
        @if (loading()) {
          <p class="tng-slots__empty tng-slots__loading" role="status">{{ txt().loadingText }}</p>
        } @else if (hasError()) {
          <div class="tng-slots__error" role="alert">
            @if (errorTpl(); as et) {
              <ng-container [ngTemplateOutlet]="et" [ngTemplateOutletContext]="{ $implicit: error(), retry: retryFn }" />
            } @else {
              <p class="tng-slots__empty">{{ errorMessage() }}</p>
              <button type="button" class="tng-slots__retry" (click)="retry.emit()">{{ txt().retryLabel }}</button>
            }
          </div>
        } @else if (dayInfo()?.disabled) {
          <p class="tng-slots__empty" role="status">{{ dayInfo()!.reason || txt().dayDisabledText }}</p>
        } @else if (slotCells().length === 0) {
          <p class="tng-slots__empty" role="status">{{ txt().emptyText }}</p>
        } @else {
          <div class="tng-slots__list" role="listbox" [attr.aria-label]="txt().slotsLabel" (keydown)="onSlotKey($event)">
            @for (s of slotCells(); track s.item.startMs) {
              @if (s.groupStart) {
                <span class="tng-slots__group" role="presentation" aria-hidden="true">{{ s.groupStart === 'am' ? txt().amLabel : txt().pmLabel }}</span>
              }
              <button
                type="button"
                role="option"
                class="tng-slots__slot"
                [class.tng-slots__slot--selected]="s.selected"
                [class.tng-slots__slot--unavailable]="!s.item.available"
                [attr.data-slot]="s.item.startMs"
                [attr.tabindex]="s.item.startMs === rovingSlot() ? 0 : -1"
                [attr.aria-selected]="s.selected"
                [attr.aria-disabled]="!s.item.available || isDisabled() ? 'true' : null"
                [attr.aria-label]="s.aria"
                [attr.title]="s.item.reason || null"
                (click)="pickSlot(s)"
                (focus)="focusSlot.set(s.item.startMs)"
              >
                <span class="tng-slots__time">{{ s.label }}@if (showEnd()) {<span class="tng-slots__end"> – {{ s.end }}</span>}</span>
                @if (s.item.capacity != null && s.item.capacity <= 0) {
                  <span class="tng-slots__cap">{{ txt().fullText }}</span>
                } @else if (s.item.available && s.item.capacity != null) {
                  <span class="tng-slots__cap">{{ spots(s.item.capacity) }}</span>
                }
              </button>
            }
          </div>
        }
      </section>
    </div>
    <div class="tng-slots__sr" role="status" aria-live="polite">{{ announcement() }}</div>
  `,
})
export class TngSlotPicker implements ControlValueAccessor {
  protected readonly id = `tng-slots-${++uid}`;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly defaultLocale = inject(LOCALE_ID);

  /** The chosen slot start as an ISO string (UTC), or `yyyy-mm-ddTHH:mm` with no offset when `naive` is on; null when none. Two-way bindable. */
  readonly value = model<string | null>(null);
  /**
   * Works in plain local clock time with no time zone (default `false`): slots, `value` and `slotSelect` use `yyyy-mm-ddTHH:mm`
   * with no offset, a Date counts as its local clock time, and the zone line is hidden.
   */
  readonly naive = input(false, { transform: booleanAttribute });
  /** Shows the number of free times on each day button instead of the dot (default `false`). */
  readonly showDayCount = input(false, { transform: booleanAttribute });
  /** Splits the times of a day into a morning and an afternoon group (default `false`). */
  readonly groupByPeriod = input(false, { transform: booleanAttribute });
  /** Heading of the morning group. */
  readonly amLabel = input('Morning');
  /** Heading of the afternoon group. */
  readonly pmLabel = input('Afternoon');
  /** The slots to offer, when you list them yourself (each `start` and `end` as ISO string, Date or milliseconds). */
  readonly slots = input<readonly TngSlot[]>([]);
  /** Generates the slots from working hours, duration, buffer, step, breaks and exclusions instead of `slots`. */
  readonly generator = input<TngSlotGenerator | null>(null);
  /** How days are chosen: a seven day strip or a month calendar. */
  readonly view = input<'week' | 'month'>('week');
  /** First day of the week, 0 = Sunday ... 6 = Saturday. */
  readonly weekStart = input(1, { transform: numberAttribute });
  /** Clock style: 12, 24, or `auto` to follow the locale. */
  readonly hourFormat = input<12 | 24 | 'auto'>('auto');
  /** IANA time zone times are shown in; empty uses the browser's. Two-way bindable so a zone selector can change it. */
  readonly timeZone = model<string>('');
  /** Zones offered in a selector under the picker; with fewer than two the zone is only displayed. */
  readonly timeZoneOptions = input<readonly string[]>([]);
  /** Shows the time zone line. */
  readonly showTimeZone = input(true, { transform: booleanAttribute });
  /** Locale for dates and times; defaults to the application locale. */
  readonly locale = input<string>();
  /** Days that cannot be chosen, as `yyyy-mm-dd`, Dates, or objects with a reason. */
  readonly disabledDates = input<readonly (string | Date | TngSlotDisabledDate)[]>([]);
  /** Slots that cannot be chosen, by start instant, with an optional reason. */
  readonly disabledSlots = input<readonly TngSlotDisabledSlot[]>([]);
  /** Hides slots that already started and disables earlier days. */
  readonly disablePast = input(true, { transform: booleanAttribute });
  /** The current moment; set it in tests or to freeze the picker. Defaults to the clock. */
  readonly now = input<string | number | Date | null>(null);
  /** First selectable day (`yyyy-mm-dd` or Date). */
  readonly minDate = input<string | Date | null>(null);
  /** Last selectable day (`yyyy-mm-dd` or Date). */
  readonly maxDate = input<string | Date | null>(null);
  /** Shows the end time next to each start. */
  readonly showEnd = input(false, { transform: booleanAttribute });
  /** Disables the whole picker. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Accessible name of the day chooser. */
  readonly ariaLabel = input('Choose a day');
  /** Text before the time zone ("Times shown in"). */
  readonly zoneLabel = input('Times shown in');
  /** Accessible name of the previous week or month button. */
  readonly prevLabel = input('Previous');
  /** Accessible name of the next week or month button. */
  readonly nextLabel = input('Next');
  /** Accessible name of the list of times. */
  readonly slotsLabel = input('Available times');
  /** Accessible name of the group of day buttons. */
  readonly daysLabel = input('Days');
  /** Shown when the chosen day has no slots. */
  readonly emptyText = input('No times available on this day.');
  /** Shown when the chosen day is disabled and has no reason of its own. */
  readonly dayDisabledText = input('This day is not available.');
  /** Label of a slot that has no places left. */
  readonly fullText = input('Full');
  /** Describes a slot's remaining places, for example "3 left". */
  readonly spotsText = input<(places: number) => string>(DEFAULT_SPOTS);
  /** Words added to a slot's accessible name when it cannot be chosen. */
  readonly unavailableText = input('unavailable');
  /** Spoken and used as a day button's name when it has slots; receives the date text and the number of times. */
  readonly dayAnnounce = input<(date: string, count: number) => string>(DEFAULT_DAY_ANNOUNCE);

  /** Emits the chosen slot (start, end, capacity, time zone) when the user picks one. */
  readonly slotSelect = output<TngSlotSelection>();
  /** Emits the day (`yyyy-mm-dd` in the displayed zone) when the user picks one. */
  readonly daySelect = output<string>();
  /**
   * Emits the first and last visible day when the picker first renders and whenever the visible week or month changes (arrows, keyboard, a picked day in another month,
   * a time zone change). Load the slots of that range in the handler and set `loading` meanwhile.
   */
  readonly visibleRangeChange = output<TngSlotVisibleRange>();
  /** Emits when the Retry button of the default error display is pressed (or `retry()` of the `#error` template is called). */
  readonly retry = output<void>();
  /** Shows a loading message instead of the times of the chosen day and marks the picker busy; set it while you fetch slots. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Text shown while `loading` is set. */
  readonly loadingText = input('Loading times...');
  /** A failure to load slots: `true` or a message. Shows the message with a Retry button instead of the times; falsy hides it. */
  readonly error = input<string | boolean | null>(false);
  /** Text of the default error message when `error` is `true`. */
  readonly errorText = input('Could not load times.');
  /** Label of the Retry button. */
  readonly retryLabel = input('Try again');
  /** Template (`#error`) that replaces the default error display. Context: `$implicit` is the `error` value, `retry()` emits `retry`. */
  private readonly errorRef = contentChild('error', { read: TemplateRef });
  protected readonly errorTpl = computed(() => this.errorRef() ?? null);
  protected readonly retryFn = (): void => this.retry.emit();
  protected readonly hasError = computed(() => !!this.error());
  protected readonly errorMessage = computed(() => {
    const e = this.error();
    return typeof e === 'string' && e ? e : this.txt().errorText;
  });
  private lastRange = '';

  private readonly i18n = inject(TngI18n);

  /** The texts shown, each from its input or the translation layer. */
  protected readonly txt = computed(() => {
    const i = this.i18n;
    return {
      ariaLabel: tngText(i, 'tng.slotPicker.ariaLabel', this.ariaLabel(), 'Choose a day'),
      zoneLabel: tngText(i, 'tng.slotPicker.zoneLabel', this.zoneLabel(), 'Times shown in'),
      prevLabel: tngText(i, 'tng.slotPicker.prevLabel', this.prevLabel(), 'Previous'),
      nextLabel: tngText(i, 'tng.slotPicker.nextLabel', this.nextLabel(), 'Next'),
      slotsLabel: tngText(i, 'tng.slotPicker.slotsLabel', this.slotsLabel(), 'Available times'),
      daysLabel: tngText(i, 'tng.slotPicker.daysLabel', this.daysLabel(), 'Days'),
      emptyText: tngText(i, 'tng.slotPicker.emptyText', this.emptyText(), 'No times available on this day.'),
      dayDisabledText: tngText(i, 'tng.slotPicker.dayDisabledText', this.dayDisabledText(), 'This day is not available.'),
      amLabel: tngText(i, 'tng.slotPicker.amLabel', this.amLabel(), 'Morning'),
      pmLabel: tngText(i, 'tng.slotPicker.pmLabel', this.pmLabel(), 'Afternoon'),
      fullText: tngText(i, 'tng.slotPicker.fullText', this.fullText(), 'Full'),
      unavailableText: tngText(i, 'tng.slotPicker.unavailableText', this.unavailableText(), 'unavailable'),
      loadingText: tngText(i, 'tng.slotPicker.loadingText', this.loadingText(), 'Loading times...'),
      errorText: tngText(i, 'tng.slotPicker.errorText', this.errorText(), 'Could not load times.'),
      retryLabel: tngText(i, 'tng.slotPicker.retryLabel', this.retryLabel(), 'Try again'),
    };
  });

  /** Remaining places of a slot: the app's own function, else the built-in text. */
  protected spots(n: number): string {
    const fn = this.spotsText();
    return fn !== DEFAULT_SPOTS ? fn(n) : this.i18n.tr('tng.slotPicker.spotsText', '{n} left', { n });
  }

  /** Name of a day with slots: the app's own function, else the built-in text. */
  protected announceDay(date: string, count: number): string {
    const fn = this.dayAnnounce();
    if (fn !== DEFAULT_DAY_ANNOUNCE) return fn(date, count);
    return count === 1
      ? this.i18n.tr('tng.slotPicker.dayAnnounceOne', '{date}: {n} time available', { date, n: count })
      : this.i18n.tr('tng.slotPicker.dayAnnounceMany', '{date}: {n} times available', { date, n: count });
  }


  protected readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  private onChange: (v: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  private readonly pickedDay = signal<string | null>(null);
  private readonly navKey = signal<string | null>(null);
  protected readonly focusDay = signal<string | null>(null);
  protected readonly focusSlot = signal<number | null>(null);
  protected readonly announcement = signal('');

  protected readonly loc = computed(() => this.locale() || this.defaultLocale || 'en');
  protected readonly tz = computed(() => (this.naive() ? 'UTC' : tngSlotIsValidZone(this.timeZone()) ? this.timeZone() : tngSlotLocalZone()));
  private readonly hour12 = computed(() => (this.hourFormat() === 12 ? true : this.hourFormat() === 24 ? false : null));
  protected readonly zoneChoices = computed(() => {
    const list = this.timeZoneOptions().filter((z) => tngSlotIsValidZone(z));
    return list.includes(this.tz()) || list.length < 2 ? list : [this.tz(), ...list];
  });
  private readonly nowMs = computed(() => {
    const n = this.ms(this.now());
    if (Number.isFinite(n)) return n;
    return this.naive() ? Date.now() - new Date().getTimezoneOffset() * 60_000 : Date.now();
  });
  private readonly todayKey = computed(() => tngSlotDayKey(this.nowMs(), this.tz()));
  private readonly valueMs = computed(() => this.ms(this.value()));

  /** An input time as milliseconds: an instant normally, a clock time read as UTC in `naive` mode. */
  private ms(v: string | number | Date | null | undefined): number {
    return this.naive() ? tngSlotNaiveToMs(v) : tngSlotToMs(v);
  }

  /** A time written for the model: an ISO string (UTC) normally, `yyyy-mm-ddTHH:mm` in `naive` mode. */
  private out(ms: number): string {
    return this.naive() ? tngSlotNaive(ms) : new Date(ms).toISOString();
  }

  private toKey(v: string | Date | null): string | null {
    if (v == null) return null;
    if (v instanceof Date) {
      if (!Number.isFinite(v.getTime())) return null;
      return this.naive() ? tngSlotDayKey(tngSlotNaiveToMs(v), 'UTC') : tngSlotDayKey(v.getTime(), this.tz());
    }
    return tngSlotParseKey(v) ? v : null;
  }

  private readonly disabledDayMap = computed(() => {
    const map = new Map<string, string>();
    for (const d of this.disabledDates()) {
      const plain = typeof d === 'string' || d instanceof Date;
      const key = this.toKey(plain ? d : d.date);
      if (key) map.set(key, plain ? '' : (d.reason ?? ''));
    }
    return map;
  });

  /** All slots after generation, disabling and the past filter. */
  private readonly items = computed<TngSlotItem[]>(() => {
    const gen = this.generator();
    const naive = this.naive();
    let list = gen
      ? tngSlotGenerate(
          naive ? { ...gen, timeZone: undefined, exclusions: gen.exclusions?.map((e) => ({ ...e, start: this.ms(e.start), end: this.ms(e.end) })) } : gen,
          this.tz(),
        )
      : tngSlotNormalize(naive ? this.slots().map((s) => ({ ...s, start: this.ms(s.start), end: this.ms(s.end) })) : this.slots());
    const off = new Map<number, string>();
    for (const d of this.disabledSlots()) {
      const ms = this.ms(d.start);
      if (Number.isFinite(ms)) off.set(ms, d.reason ?? '');
    }
    if (this.disablePast()) {
      const now = this.nowMs();
      list = list.filter((s) => s.startMs >= now);
    }
    return list.map((s) => (off.has(s.startMs) ? { ...s, available: false, reason: off.get(s.startMs) || s.reason } : s));
  });

  private readonly byDay = computed(() => tngSlotGroupByDay(this.items(), this.tz()));

  /** Null when the day can be chosen, otherwise the reason text (possibly empty). */
  private dayDisabled(key: string): string | null {
    const dd = this.disabledDayMap();
    if (dd.has(key)) return dd.get(key) ?? '';
    const min = this.toKey(this.minDate());
    const max = this.toKey(this.maxDate());
    if ((min && key < min) || (max && key > max)) return '';
    if (this.disablePast() && key < this.todayKey()) return '';
    return null;
  }

  /** The chosen day: the user's pick, else the day of the value, else the first day with a free slot, else today. */
  protected readonly day = computed(() => {
    const picked = this.pickedDay();
    if (picked) return picked;
    const v = this.valueMs();
    if (Number.isFinite(v)) return tngSlotDayKey(v, this.tz());
    const keys = [...this.byDay().keys()].sort();
    const free = keys.find((k) => this.dayDisabled(k) === null && this.byDay().get(k)!.some((s) => s.available));
    return free ?? this.todayKey();
  });

  private readonly shown = computed(() => this.navKey() ?? this.day());

  protected readonly days = computed<TngSlotDayCell[]>(() => {
    const month = this.view() === 'month';
    const keys = month ? tngSlotMonthGrid(this.shown(), this.weekStart()) : tngSlotWeekDays(this.shown(), this.weekStart());
    const shownMonth = this.shown().slice(0, 7);
    const today = this.todayKey();
    const sel = this.day();
    const map = this.byDay();
    return keys.map((key) => {
      const reason = this.dayDisabled(key);
      const count = (map.get(key) ?? []).filter((s) => s.available).length;
      const disabled = reason !== null;
      const text = this.fmtKey(key, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      const aria = disabled ? `${text}, ${reason || this.txt().dayDisabledText}` : count ? this.announceDay(text, count) : `${text}, ${this.txt().emptyText}`;
      return {
        key,
        num: tngSlotParseKey(key)!.d,
        weekday: this.fmtKey(key, { weekday: 'short' }),
        aria,
        today: key === today,
        selected: key === sel,
        outside: month && key.slice(0, 7) !== shownMonth,
        count,
        disabled,
        reason: reason ?? '',
        empty: count === 0,
      };
    });
  });

  protected readonly dayInfo = computed(() => {
    const key = this.day();
    const found = this.days().find((d) => d.key === key);
    if (found) return found;
    const reason = this.dayDisabled(key);
    return reason === null ? undefined : ({ key, disabled: true, reason } as TngSlotDayCell);
  });

  protected readonly rovingDay = computed(() => {
    const f = this.focusDay();
    const days = this.days();
    return f && days.some((d) => d.key === f) ? f : (days.find((d) => d.selected) ?? days.find((d) => !d.disabled) ?? days[0]).key;
  });

  private readonly rangeEffect = effect(() => {
    const d = this.days();
    if (!d.length) return;
    const start = d[0].key;
    const end = d[d.length - 1].key;
    const view = this.view();
    const key = `${view}|${start}|${end}`;
    if (key === this.lastRange) return;
    this.lastRange = key;
    this.visibleRangeChange.emit({ start, end, view, anchor: view === 'month' ? this.shown().slice(0, 7) : start });
  });

  protected readonly weekdayNames = computed(() => tngSlotWeekDays(this.shown(), this.weekStart()).map((k) => this.fmtKey(k, { weekday: 'short' })));

  protected readonly title = computed(() => {
    if (this.view() === 'month') return this.fmtKey(this.shown().slice(0, 8) + '01', { month: 'long', year: 'numeric' });
    const w = tngSlotWeekDays(this.shown(), this.weekStart());
    return `${this.fmtKey(w[0], { month: 'short', day: 'numeric' })} – ${this.fmtKey(w[6], { month: 'short', day: 'numeric', year: 'numeric' })}`;
  });

  protected readonly dayTitle = computed(() => this.fmtKey(this.day(), { weekday: 'long', month: 'long', day: 'numeric' }));

  protected readonly zoneShort = computed(() => {
    const day = tngSlotParseKey(this.day());
    const ms = day ? Date.UTC(day.y, day.m - 1, day.d, 12) : this.nowMs();
    return tngSlotZoneLabel(ms, this.tz(), this.loc());
  });

  protected readonly slotCells = computed<TngSlotCell[]>(() => {
    const list = this.byDay().get(this.day()) ?? [];
    const hour12 = this.hour12();
    const labels = list.map((s) => tngSlotFormatTime(s.startMs, this.tz(), this.loc(), hour12));
    const seen = new Map<string, number>();
    labels.forEach((l) => seen.set(l, (seen.get(l) ?? 0) + 1));
    const v = this.valueMs();
    const group = this.groupByPeriod();
    let last: 'am' | 'pm' | null = null;
    return list.map((item, i) => {
      const period: 'am' | 'pm' = tngSlotHour(item.startMs, this.tz()) < 12 ? 'am' : 'pm';
      const groupStart = group && period !== last ? period : null;
      last = period;
      // The hour that repeats when clocks go back would give two identical labels: add the zone to tell them apart.
      const ambiguous = (seen.get(labels[i]) ?? 0) > 1;
      const label = ambiguous ? tngSlotFormatTime(item.startMs, this.tz(), this.loc(), hour12, true) : labels[i];
      const end = tngSlotFormatTime(item.endMs, this.tz(), this.loc(), hour12);
      const full = item.capacity != null && item.capacity <= 0 ? this.txt().fullText : '';
      const note = !item.available ? [this.txt().unavailableText, item.reason || full].filter(Boolean).join(': ') : '';
      return { item, label, end, selected: item.startMs === v, aria: note ? `${label}, ${note}` : label, groupStart };
    });
  });

  protected readonly rovingSlot = computed(() => {
    const cells = this.slotCells();
    const f = this.focusSlot();
    if (f != null && cells.some((c) => c.item.startMs === f)) return f;
    return (cells.find((c) => c.selected) ?? cells.find((c) => c.item.available) ?? cells[0])?.item.startMs ?? null;
  });

  private fmtKey(key: string, opts: Intl.DateTimeFormatOptions): string {
    const p = tngSlotParseKey(key);
    if (!p) return key;
    try {
      return new Intl.DateTimeFormat(this.loc(), { ...opts, timeZone: 'UTC' }).format(new Date(Date.UTC(p.y, p.m - 1, p.d, 12)));
    } catch {
      return key;
    }
  }

  /** Moves the visible week or month by `dir` (-1 or 1) without changing the chosen day. */
  shift(dir: number): void {
    const cur = this.shown();
    this.navKey.set(this.view() === 'month' ? tngSlotAddMonths(cur, dir) : tngSlotAddDays(cur, dir * 7));
    this.focusDay.set(null);
  }

  /** Sets the displayed time zone (ignored when it is not a valid IANA name). */
  setZone(zone: string): void {
    if (tngSlotIsValidZone(zone)) {
      this.pickedDay.set(null);
      this.navKey.set(null);
      this.timeZone.set(zone);
    }
  }

  protected pickDay(d: TngSlotDayCell): void {
    this.focusDay.set(d.key);
    if (d.disabled || this.isDisabled()) return;
    this.pickedDay.set(d.key);
    this.navKey.set(null);
    this.focusSlot.set(null);
    this.daySelect.emit(d.key);
    const text = this.fmtKey(d.key, { weekday: 'long', month: 'long', day: 'numeric' });
    this.announcement.set(d.count ? this.announceDay(text, d.count) : `${text}: ${this.txt().emptyText}`);
  }

  protected pickSlot(s: TngSlotCell): void {
    this.onTouched();
    if (!s.item.available || this.isDisabled()) return;
    const iso = this.out(s.item.startMs);
    this.value.set(iso);
    this.onChange(iso);
    this.slotSelect.emit({ start: iso, end: this.out(s.item.endMs), capacity: s.item.capacity, timeZone: this.naive() ? '' : this.tz() });
  }

  protected onDayKey(e: KeyboardEvent): void {
    const cur = this.rovingDay();
    const month = this.view() === 'month';
    const ws = this.weekStart();
    let next: string;
    switch (e.key) {
      case 'ArrowLeft': next = tngSlotAddDays(cur, -1); break;
      case 'ArrowRight': next = tngSlotAddDays(cur, 1); break;
      case 'ArrowUp': next = tngSlotAddDays(cur, month ? -7 : -1); break;
      case 'ArrowDown': next = tngSlotAddDays(cur, month ? 7 : 1); break;
      case 'Home': next = tngSlotWeekDays(cur, ws)[0]; break;
      case 'End': next = tngSlotWeekDays(cur, ws)[6]; break;
      case 'PageUp': next = month ? tngSlotAddMonths(cur, -1) : tngSlotAddDays(cur, -7); break;
      case 'PageDown': next = month ? tngSlotAddMonths(cur, 1) : tngSlotAddDays(cur, 7); break;
      default: return;
    }
    e.preventDefault();
    this.focusDay.set(next);
    if (!this.days().some((d) => d.key === next)) this.navKey.set(next);
    // The new week or month renders after the signals settle: focus once the button exists.
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus());
  }

  protected onSlotKey(e: KeyboardEvent): void {
    const els = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-slot]'));
    if (!els.length) return;
    const i = Math.max(0, els.indexOf(this.host.nativeElement.ownerDocument.activeElement as HTMLElement));
    const top = els[0].offsetTop;
    const cols = Math.max(1, els.filter((el) => el.offsetTop === top).length);
    let n: number;
    switch (e.key) {
      case 'ArrowRight': n = i + 1; break;
      case 'ArrowLeft': n = i - 1; break;
      case 'ArrowDown': n = i + cols; break;
      case 'ArrowUp': n = i - cols; break;
      case 'Home': n = 0; break;
      case 'End': n = els.length - 1; break;
      default: return;
    }
    e.preventDefault();
    els[Math.max(0, Math.min(els.length - 1, n))].focus();
  }

  writeValue(v: unknown): void {
    const ok = typeof v === 'string' || typeof v === 'number' || v instanceof Date;
    const ms = ok ? this.ms(v as string | number | Date) : NaN;
    this.value.set(!Number.isFinite(ms) ? null : this.naive() ? tngSlotNaive(ms) : tngSlotIso(v as string | number | Date));
    this.pickedDay.set(null);
  }
  registerOnChange(fn: (v: string | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
}
