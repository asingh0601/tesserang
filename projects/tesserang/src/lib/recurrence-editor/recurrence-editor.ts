import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText } from '../i18n/i18n';
import {
  tngRruleDefault,
  tngRruleDescribe,
  tngRruleNext,
  tngRruleParse,
  tngRruleToday,
  tngRruleWrite,
  TngRrule,
  TngRruleDay,
  TngRruleFreq,
  TngRruleTexts,
  TNG_RRULE_DAYS,
} from './rrule-logic';

export * from './rrule-logic';

/** Texts of the recurrence editor. Pass a partial object to `texts` to translate or reword. */
export interface TngRecurrenceEditorTexts {
  repeatEvery: string;
  daily: string;
  weekly: string;
  monthly: string;
  yearly: string;
  on: string;
  dayShort: Record<TngRruleDay, string>;
  onDay: string;
  lastDay: string;
  onThe: string;
  first: string;
  second: string;
  third: string;
  fourth: string;
  last: string;
  inMonth: string;
  ends: string;
  never: string;
  after: string;
  occurrences: string;
  onDate: string;
  summary: string;
  nextDates: string;
  noDates: string;
  unsupported: string;
  startsOn: string;
}

/** English defaults of {@link TngRecurrenceEditorTexts}. */
export const TNG_RECURRENCE_EDITOR_TEXTS: TngRecurrenceEditorTexts = {
  repeatEvery: 'Repeat every',
  daily: 'day(s)',
  weekly: 'week(s)',
  monthly: 'month(s)',
  yearly: 'year(s)',
  on: 'On',
  dayShort: { MO: 'Mon', TU: 'Tue', WE: 'Wed', TH: 'Thu', FR: 'Fri', SA: 'Sat', SU: 'Sun' },
  onDay: 'On day',
  lastDay: 'Last day',
  onThe: 'On the',
  first: 'first',
  second: 'second',
  third: 'third',
  fourth: 'fourth',
  last: 'last',
  inMonth: 'In',
  ends: 'Ends',
  never: 'Never',
  after: 'After',
  occurrences: 'occurrences',
  onDate: 'On',
  summary: 'Summary',
  nextDates: 'Next dates',
  noDates: 'No dates',
  unsupported: 'This rule cannot be edited here',
  startsOn: 'Starting',
};

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
let uid = 0;

/**
 * Edits a repeating rule (daily, weekly, monthly, yearly with interval, weekdays, day of month or n-th weekday and an end) and keeps it as an RFC 5545 RRULE string.
 * It shows a readable summary and the next dates from a start date. A rule it cannot represent is reported, not guessed.
 *
 * @example
 * ```html
 * <tng-recurrence-editor [(value)]="rule" start="2026-03-02" />
 * ```
 */
@Component({
  selector: 'tng-recurrence-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './recurrence-editor.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngRecurrenceEditor), multi: true }],
  host: { class: 'tng-rec', '[class.tng-disabled]': 'isDisabled()' },
  template: `
    @if (error(); as e) {
      <p class="tng-rec__error" role="alert">{{ t().unsupported }}: {{ e }}</p>
    }

    <div class="tng-rec__line">
      <label class="tng-rec__label" [for]="id + '-int'">{{ t().repeatEvery }}</label>
      <input class="tng-rec__num" type="number" min="1" max="999" inputmode="numeric" [id]="id + '-int'" [value]="rule().interval" [disabled]="isDisabled()" (input)="setInterval($any($event.target).value)" />
      <select class="tng-rec__select" [attr.aria-label]="t().repeatEvery" [disabled]="isDisabled()" (change)="setFreq($any($event.target).value)">
        @for (f of freqs; track f) {
          <option [value]="f" [selected]="rule().freq === f">{{ freqLabel(f) }}</option>
        }
      </select>
    </div>

    @if (rule().freq === 'WEEKLY') {
      <div class="tng-rec__block" role="group" [attr.aria-label]="t().on">
        <span class="tng-rec__label">{{ t().on }}</span>
        <div class="tng-rec__days">
          @for (d of days; track d) {
            <button type="button" class="tng-rec__day" [attr.aria-pressed]="weekdaySet().includes(d)" [attr.aria-label]="dayName(d)" [disabled]="isDisabled()" (click)="toggleDay(d)">{{ t().dayShort[d] }}</button>
          }
        </div>
      </div>
    }

    @if (rule().freq === 'YEARLY') {
      <div class="tng-rec__line">
        <label class="tng-rec__label" [for]="id + '-month'">{{ t().inMonth }}</label>
        <select class="tng-rec__select" [id]="id + '-month'" [disabled]="isDisabled()" (change)="setMonth($any($event.target).value)">
          @for (m of monthNames(); track $index) {
            <option [value]="$index + 1" [selected]="effectiveMonth() === $index + 1">{{ m }}</option>
          }
        </select>
      </div>
    }

    @if (rule().freq === 'MONTHLY' || rule().freq === 'YEARLY') {
      <div class="tng-rec__block" role="radiogroup" [attr.aria-label]="t().on">
        <div class="tng-rec__line">
          <label class="tng-rec__radio">
            <input type="radio" [name]="id + '-mode'" [checked]="!rule().nth" [disabled]="isDisabled()" (change)="setMode('day')" />
            <span>{{ t().onDay }}</span>
          </label>
          <select class="tng-rec__select tng-rec__select--sm" [attr.aria-label]="t().onDay" [disabled]="isDisabled() || !!rule().nth" (change)="setMonthDay($any($event.target).value)">
            @for (n of dayNumbers; track n) {
              <option [value]="n" [selected]="effectiveMonthDay() === n">{{ n }}</option>
            }
            <option value="-1" [selected]="effectiveMonthDay() === -1">{{ t().lastDay }}</option>
          </select>
        </div>
        <div class="tng-rec__line">
          <label class="tng-rec__radio">
            <input type="radio" [name]="id + '-mode'" [checked]="!!rule().nth" [disabled]="isDisabled()" (change)="setMode('nth')" />
            <span>{{ t().onThe }}</span>
          </label>
          <select class="tng-rec__select tng-rec__select--sm" [attr.aria-label]="t().onThe" [disabled]="isDisabled() || !rule().nth" (change)="setNth($any($event.target).value)">
            @for (o of nthOptions(); track o.n) {
              <option [value]="o.n" [selected]="rule().nth?.n === o.n">{{ o.label }}</option>
            }
          </select>
          <select class="tng-rec__select tng-rec__select--sm" [attr.aria-label]="t().on" [disabled]="isDisabled() || !rule().nth" (change)="setNthDay($any($event.target).value)">
            @for (d of days; track d) {
              <option [value]="d" [selected]="rule().nth?.day === d">{{ dayName(d) }}</option>
            }
          </select>
        </div>
      </div>
    }

    <div class="tng-rec__block" role="radiogroup" [attr.aria-label]="t().ends">
      <span class="tng-rec__label">{{ t().ends }}</span>
      <label class="tng-rec__radio">
        <input type="radio" [name]="id + '-end'" [checked]="rule().end.type === 'never'" [disabled]="isDisabled()" (change)="setEnd('never')" />
        <span>{{ t().never }}</span>
      </label>
      <div class="tng-rec__line">
        <label class="tng-rec__radio">
          <input type="radio" [name]="id + '-end'" [checked]="rule().end.type === 'count'" [disabled]="isDisabled()" (change)="setEnd('count')" />
          <span>{{ t().after }}</span>
        </label>
        <input class="tng-rec__num" type="number" min="1" max="9999" inputmode="numeric" [attr.aria-label]="t().occurrences" [value]="endCount()" [disabled]="isDisabled() || rule().end.type !== 'count'" (input)="setCount($any($event.target).value)" />
        <span>{{ t().occurrences }}</span>
      </div>
      <div class="tng-rec__line">
        <label class="tng-rec__radio">
          <input type="radio" [name]="id + '-end'" [checked]="rule().end.type === 'until'" [disabled]="isDisabled()" (change)="setEnd('until')" />
          <span>{{ t().onDate }}</span>
        </label>
        <input class="tng-rec__date" type="date" [attr.aria-label]="t().onDate" [value]="endUntil()" [disabled]="isDisabled() || rule().end.type !== 'until'" (input)="setUntil($any($event.target).value)" />
      </div>
    </div>

    <p class="tng-rec__summary" aria-live="polite"><span class="tng-rec__tag">{{ t().summary }}</span> {{ summary() }}</p>

    @if (showPreview()) {
      <section class="tng-rec__preview" [attr.aria-label]="t().nextDates">
        <h4 class="tng-rec__title">{{ t().nextDates }} <small>({{ t().startsOn }} {{ formatDate(startDate()) }})</small></h4>
        @if (dates().length) {
          <ol class="tng-rec__dates">
            @for (d of dates(); track d) {
              <li class="tng-rec__date-item"><time [attr.datetime]="d">{{ formatDate(d, true) }}</time></li>
            }
          </ol>
        } @else {
          <p class="tng-rec__none">{{ t().noDates }}</p>
        }
      </section>
    }
  `,
})
export class TngRecurrenceEditor implements ControlValueAccessor {
  protected readonly id = `tng-rec-${++uid}`;
  protected readonly freqs: TngRruleFreq[] = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'];
  protected readonly days = TNG_RRULE_DAYS;
  protected readonly dayNumbers = Array.from({ length: 31 }, (_, i) => i + 1);

  /** The rule as an RRULE string, for example `FREQ=WEEKLY;BYDAY=MO,WE`. Two-way. */
  readonly value = model('FREQ=WEEKLY');
  /** First date the rule applies from, as `YYYY-MM-DD`. Defaults to today. */
  readonly start = input<string>();
  /** How many upcoming dates to preview. */
  readonly count = input(5, { transform: numberAttribute });
  /** Shows the list of upcoming dates. */
  readonly showPreview = input(true, { transform: booleanAttribute });
  /** Locale used to format dates and month names. */
  readonly locale = input<string>();
  /** Disables the control. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Overrides texts of the editor (labels and messages). */
  readonly texts = input<Partial<TngRecurrenceEditorTexts>>({});
  /** Overrides the wording of the summary sentence (for translation). */
  readonly summaryTexts = input<Partial<TngRruleTexts>>({});

  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngRecurrenceEditorTexts>(() => {
    const user = this.texts() as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, en] of Object.entries(TNG_RECURRENCE_EDITOR_TEXTS)) {
      if (k === 'dayShort') continue;
      out[k] = tngText(this.i18n, 'tng.recurrenceEditor.texts.' + k, user[k] as string | undefined, en as string);
    }
    const userDays = (user['dayShort'] ?? {}) as Partial<Record<TngRruleDay, string>>;
    const dayShort = {} as Record<TngRruleDay, string>;
    for (const d of TNG_RRULE_DAYS) {
      dayShort[d] = tngText(this.i18n, 'tng.recurrenceEditor.texts.dayShort.' + d, userDays[d], TNG_RECURRENCE_EDITOR_TEXTS.dayShort[d]);
    }
    return { ...TNG_RECURRENCE_EDITOR_TEXTS, ...this.texts(), ...out, dayShort } as TngRecurrenceEditorTexts;
  });
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};
  private fallback: TngRrule = tngRruleDefault();

  /** The bound value as a string: a null, undefined or non-string binding reads as empty instead of throwing. */
  private readonly text = computed(() => (typeof this.value() === 'string' ? this.value() : ''));
  private readonly parsed = computed(() => (this.text().trim() === '' ? { ok: true as const, rule: tngRruleDefault() } : tngRruleParse(this.text())));
  protected readonly error = computed(() => {
    const p = this.parsed();
    return p.ok ? '' : p.error;
  });
  /** The rule the controls show: the parsed value, or the last good one while the value is unsupported. */
  protected readonly rule = computed<TngRrule>(() => {
    const p = this.parsed();
    if (p.ok) {
      this.fallback = p.rule;
      return p.rule;
    }
    return this.fallback;
  });
  protected readonly startDate = computed(() => this.start() || tngRruleToday());
  private readonly startParts = computed(() => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(this.startDate());
    const d = m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : new Date();
    return { month: d.getUTCMonth() + 1, day: d.getUTCDate(), weekday: TNG_RRULE_DAYS[(d.getUTCDay() + 6) % 7] };
  });
  protected readonly weekdaySet = computed<TngRruleDay[]>(() => (this.rule().byDay.length ? this.rule().byDay : [this.startParts().weekday]));
  protected readonly effectiveMonth = computed(() => this.rule().month ?? this.startParts().month);
  protected readonly effectiveMonthDay = computed(() => this.rule().monthDay ?? this.startParts().day);
  protected readonly endCount = computed(() => {
    const e = this.rule().end;
    return e.type === 'count' ? e.count : 10;
  });
  protected readonly endUntil = computed(() => {
    const e = this.rule().end;
    return e.type === 'until' ? e.until : '';
  });
  protected readonly monthNames = computed(() => {
    const loc = this.locale();
    const translated = MONTHS_EN.map((m, i) => tngText(this.i18n, 'tng.recurrenceEditor.month.' + (i + 1), undefined, m));
    if (!loc) return translated;
    try {
      const f = new Intl.DateTimeFormat(loc, { month: 'long', timeZone: 'UTC' });
      return MONTHS_EN.map((_, i) => f.format(new Date(Date.UTC(2026, i, 1))));
    } catch {
      return translated;
    }
  });
  protected readonly nthOptions = computed(() => {
    const t = this.t();
    return [
      { n: 1, label: t.first },
      { n: 2, label: t.second },
      { n: 3, label: t.third },
      { n: 4, label: t.fourth },
      { n: -1, label: t.last },
    ];
  });
  protected readonly summary = computed(() =>
    tngRruleDescribe(this.rule(), {
      texts: { monthNames: this.monthNames(), ...this.summaryTexts() },
      formatDate: (iso) => this.formatDate(iso),
    }),
  );
  protected readonly dates = computed(() => tngRruleNext(this.rule(), this.startDate(), this.count()));

  protected freqLabel(f: TngRruleFreq): string {
    const t = this.t();
    return { DAILY: t.daily, WEEKLY: t.weekly, MONTHLY: t.monthly, YEARLY: t.yearly }[f];
  }

  protected dayName(d: TngRruleDay): string {
    return { ...this.summaryTexts().dayNames }[d] ?? this.fullDay(d);
  }

  private fullDay(d: TngRruleDay): string {
    const en = { MO: 'Monday', TU: 'Tuesday', WE: 'Wednesday', TH: 'Thursday', FR: 'Friday', SA: 'Saturday', SU: 'Sunday' }[d];
    return tngText(this.i18n, 'tng.recurrenceEditor.dayName.' + d, undefined, en);
  }

  protected formatDate(iso: string, long = false): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return iso;
    try {
      return new Intl.DateTimeFormat(this.locale() || undefined, { timeZone: 'UTC', weekday: long ? 'short' : undefined, year: 'numeric', month: 'short', day: 'numeric' }).format(
        new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))),
      );
    } catch {
      return iso;
    }
  }

  private commit(rule: TngRrule): void {
    const next = tngRruleWrite(rule);
    this.value.set(next);
    this.onChange(next);
    this.onTouched();
  }

  protected setInterval(raw: string): void {
    const n = Math.max(1, Math.min(999, Math.floor(Number(raw)) || 1));
    this.commit({ ...this.rule(), interval: n });
  }

  protected setFreq(f: string): void {
    if (!this.freqs.includes(f as TngRruleFreq)) return;
    this.commit({ ...this.rule(), freq: f as TngRruleFreq, byDay: [], monthDay: null, nth: null, month: null });
  }

  protected toggleDay(d: TngRruleDay): void {
    const cur = this.weekdaySet();
    const next = cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d];
    if (next.length === 0) return;
    this.commit({ ...this.rule(), byDay: TNG_RRULE_DAYS.filter((x) => next.includes(x)) });
  }

  protected setMonth(v: string): void {
    const n = Number(v);
    if (n >= 1 && n <= 12) this.commit({ ...this.rule(), month: n });
  }

  protected setMode(mode: 'day' | 'nth'): void {
    const r = this.rule();
    if (mode === 'day') this.commit({ ...r, nth: null, monthDay: r.monthDay ?? this.startParts().day });
    else this.commit({ ...r, monthDay: null, nth: r.nth ?? { n: Math.min(4, Math.ceil(this.startParts().day / 7)), day: this.startParts().weekday } });
  }

  protected setMonthDay(v: string): void {
    const n = Number(v);
    if ((n >= 1 && n <= 31) || n === -1) this.commit({ ...this.rule(), nth: null, monthDay: n });
  }

  protected setNth(v: string): void {
    const n = Number(v);
    const r = this.rule();
    if ((n >= 1 && n <= 4) || n === -1) this.commit({ ...r, monthDay: null, nth: { n, day: r.nth?.day ?? this.startParts().weekday } });
  }

  protected setNthDay(v: string): void {
    const r = this.rule();
    if (TNG_RRULE_DAYS.includes(v as TngRruleDay)) this.commit({ ...r, monthDay: null, nth: { n: r.nth?.n ?? 1, day: v as TngRruleDay } });
  }

  protected setEnd(type: 'never' | 'count' | 'until'): void {
    const r = this.rule();
    if (type === 'never') this.commit({ ...r, end: { type: 'never' } });
    else if (type === 'count') this.commit({ ...r, end: { type: 'count', count: this.endCount() } });
    else this.commit({ ...r, end: { type: 'until', until: this.endUntil() || this.defaultUntil() } });
  }

  private defaultUntil(): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(this.startDate());
    if (!m) return tngRruleToday();
    const d = new Date(Date.UTC(Number(m[1]) + 1, Number(m[2]) - 1, Number(m[3])));
    return d.toISOString().slice(0, 10);
  }

  protected setCount(raw: string): void {
    const n = Math.max(1, Math.min(9999, Math.floor(Number(raw)) || 1));
    this.commit({ ...this.rule(), end: { type: 'count', count: n } });
  }

  protected setUntil(iso: string): void {
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) this.commit({ ...this.rule(), end: { type: 'until', until: iso } });
  }

  writeValue(v: unknown): void {
    this.value.set(typeof v === 'string' ? v : '');
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
}
