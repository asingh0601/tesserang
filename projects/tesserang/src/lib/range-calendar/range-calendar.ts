import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  inject,
  Injector,
  input,
  LOCALE_ID,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';

/** The chosen range: `[start, end]`. `[date, null]` means a start was picked and the end is awaited. */
export type TngRangeCalendarValue = [Date | null, Date | null];

/** What a day rule can say about one calendar day (see `dayRules`). */
export interface TngRangeDayRule {
  /** The day cannot be picked and cannot lie inside a range (a booked night). */
  disabled?: boolean;
  /** Why the day is unavailable; shown as its tooltip and in its accessible name. */
  reason?: string;
  /** The day may not start a range, but may end one (a day when guests arrive is not allowed). */
  noStart?: boolean;
  /** The day may not end a range, but may start one. */
  noEnd?: boolean;
  /** Extra CSS class or classes on the day cell (a source colour, a turnover marker). */
  className?: string;
}

/** Context of the `#day` template. */
export interface TngRangeDayContext {
  /** The day. */
  $implicit: Date;
  /** The day of the month as shown. */
  day: number;
  /** `start`, `end` or `inside` when the day is part of the chosen range (or of the hover preview), else null. */
  position: 'start' | 'end' | 'inside' | null;
  /** True when the day cannot be picked. */
  disabled: boolean;
  /** True for today. */
  today: boolean;
  /** The rule for the day, or null. */
  rule: TngRangeDayRule | null;
}

interface DayCell {
  key: string;
  date: Date | null;
  day: number;
  aria: string;
  tip: string;
  disabled: boolean;
  today: boolean;
  start: boolean;
  end: boolean;
  inside: boolean;
  preview: boolean;
  cls: string;
  rule: TngRangeDayRule | null;
  ctx: TngRangeDayContext | null;
}

interface MonthModel {
  key: string;
  title: string;
  cells: DayCell[];
}

const DAY_MS = 86_400_000;
const keyOf = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const atNoon = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
const valid = (d: unknown): d is Date => d instanceof Date && Number.isFinite(d.getTime());
const diffDays = (a: Date, b: Date): number => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY_MS);
const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);

/**
 * A calendar for picking a date range, such as a stay (check-in and check-out), with several months on screen and your own content in every day.
 * Click a start, then an end; a preview follows the pointer. Rules per day (`dayRules`) mark booked days, days that cannot start or end a range, and give
 * each day a class; `minRange` and `maxRange` limit the length in days (nights). Use the `#day` template for a price or a status under the number.
 * Keyboard: arrows move, Enter or Space picks, Page Up and Page Down change month, Escape drops a pending start.
 *
 * @example
 * ```html
 * <tng-range-calendar [(value)]="stay" [months]="2" [minRange]="2" [maxRange]="14" [dayRules]="rules">
 *   <ng-template #day let-d let-ctx="ctx"><span>{{ ctx.day }}</span><small>{{ price(d) }}</small></ng-template>
 * </tng-range-calendar>
 * ```
 */
@Component({
  selector: 'tng-range-calendar',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './range-calendar.scss',
  host: { class: 'tng-rcal', '[class.tng-rcal--disabled]': 'disabled()' },
  template: `
    <div class="tng-rcal__nav">
      <button type="button" class="tng-rcal__navbtn" [attr.aria-label]="tx().prev" [disabled]="disabled()" (click)="shift(-1)">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
      <button type="button" class="tng-rcal__navbtn" [attr.aria-label]="tx().next" [disabled]="disabled()" (click)="shift(1)">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    </div>
    <div class="tng-rcal__months" [style.--tng-rcal-months]="monthCount()" (keydown)="onKey($event)" (mouseleave)="hover.set(null)">
      @for (m of monthModels(); track m.key) {
        <section class="tng-rcal__month" [attr.aria-label]="m.title">
          <h3 class="tng-rcal__title">{{ m.title }}</h3>
          <div class="tng-rcal__dow" aria-hidden="true">
            @for (w of weekdays(); track $index) {
              <span>{{ w }}</span>
            }
          </div>
          <div class="tng-rcal__grid" role="group" [attr.aria-label]="m.title">
            @for (c of m.cells; track c.key) {
              @if (c.date) {
                <button
                  type="button"
                  class="tng-rcal__day"
                  [class]="c.cls"
                  [class.is-start]="c.start"
                  [class.is-end]="c.end"
                  [class.is-inside]="c.inside"
                  [class.is-preview]="c.preview"
                  [class.is-disabled]="c.disabled"
                  [class.is-today]="c.today"
                  [attr.data-key]="c.key"
                  [attr.tabindex]="c.key === rovingKey() ? 0 : -1"
                  [attr.aria-pressed]="c.start || c.end"
                  [attr.aria-disabled]="c.disabled || disabled() ? 'true' : null"
                  [attr.aria-current]="c.today ? 'date' : null"
                  [attr.aria-label]="c.aria"
                  [attr.title]="c.tip || null"
                  (click)="pick(c)"
                  (mouseenter)="hover.set(c.key)"
                  (focus)="focusKey.set(c.key)"
                >
                  @if (dayTpl(); as t) {
                    <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="{ $implicit: c.date, ctx: c.ctx, day: c.day, position: c.ctx?.position, disabled: c.disabled, today: c.today, rule: c.rule }" />
                  } @else {
                    <span class="tng-rcal__num">{{ c.day }}</span>
                  }
                </button>
              } @else {
                <span class="tng-rcal__blank" aria-hidden="true"></span>
              }
            }
          </div>
        </section>
      }
    </div>
    <ng-content />
    <p class="tng-rcal__sr" role="status" aria-live="polite">{{ announcement() }}</p>
  `,
})
export class TngRangeCalendar {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly defaultLocale = inject(LOCALE_ID);
  private readonly i18n = inject(TngI18n);

  /** The chosen range `[start, end]`; `[date, null]` while the end is awaited. Two-way bindable. */
  readonly value = model<TngRangeCalendarValue>([null, null]);
  /** How many months are shown (1 to 12, default 2). They sit side by side when there is room and stack on a phone. */
  readonly months = input(2, { transform: numberAttribute });
  /** The first month shown, as any date in it. Two-way bindable; defaults to the month of the start, else this month. */
  readonly month = model<Date | null>(null);
  /** Fewest days between start and end (nights for a stay). Default 1: the end must be after the start. 0 allows the same day. */
  readonly minRange = input(1, { transform: numberAttribute });
  /** Most days between start and end; 0 (default) means no limit. */
  readonly maxRange = input(0, { transform: numberAttribute });
  /** Earliest day that can be picked. Days before it are disabled. */
  readonly min = input<Date | null>(null);
  /** Latest day that can be picked. */
  readonly max = input<Date | null>(null);
  /** Days that cannot be picked, optionally with a reason. */
  readonly disabledDates = input<readonly (Date | { date: Date; reason?: string })[]>([]);
  /**
   * Decides per day: return a {@link TngRangeDayRule} (booked, cannot start, cannot end, extra class) or null. Runs for every visible day when the calendar renders; keep it cheap
   * and replace the function (a new reference) when the data behind it changes.
   */
  readonly dayRules = input<((date: Date) => TngRangeDayRule | null | undefined) | null>(null);
  /** First day of the week, 0 = Sunday ... 6 = Saturday. Default 0. */
  readonly weekStart = input(0, { transform: numberAttribute });
  /** Locale for month and day names; defaults to the application locale. */
  readonly locale = input<string>();
  /** Disables the whole calendar. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Accessible name of the previous button. */
  readonly prevLabel = input('Previous months');
  /** Accessible name of the next button. */
  readonly nextLabel = input('Next months');
  /** Word added to the accessible name of the first day of the range. */
  readonly startLabel = input('start');
  /** Word added to the accessible name of the last day of the range. */
  readonly endLabel = input('end');
  /** Word added to the accessible name of a day inside the range. */
  readonly insideLabel = input('in range');
  /** Word added to the accessible name of a day that cannot be picked. */
  readonly unavailableLabel = input('unavailable');
  /** Spoken when the end is too close to or too far from the start; `{min}` and `{max}` are replaced. */
  readonly rangeLimitText = input('Choose an end between {min} and {max} days after the start.');
  /** Spoken after a start was picked, asking for the end. */
  readonly pickEndText = input('Start selected. Now choose the end.');
  /** Template (`#day`) drawn inside every day button instead of the plain number, for a price or a status. Context: `$implicit` is the day (Date), `ctx` holds `day`, `position`, `disabled`, `today` and `rule`. */
  private readonly dayRef = contentChild('day', { read: TemplateRef });
  protected readonly dayTpl = computed(() => this.dayRef() ?? null);

  /** Emits `[start, end]` when a complete range was picked. */
  readonly rangeSelect = output<[Date, Date]>();
  /** Emits the day picked as a start, before the end is chosen. */
  readonly startSelect = output<Date>();
  /** Emits the first visible month (day 1) when the user changes the visible months (arrows, Page Up and Down). Also fires `monthChange` of the two-way `month` model. */
  readonly visibleMonthChange = output<Date>();

  protected readonly hover = signal<string | null>(null);
  protected readonly focusKey = signal<string | null>(null);
  protected readonly announcement = signal('');

  protected readonly loc = computed(() => this.locale() || this.defaultLocale || 'en');
  protected readonly monthCount = computed(() => Math.min(12, Math.max(1, Math.floor(this.months()) || 1)));
  protected readonly tx = computed(() => {
    const i = this.i18n;
    return {
      prev: tngText(i, 'tng.rangeCalendar.prevLabel', this.prevLabel(), 'Previous months'),
      next: tngText(i, 'tng.rangeCalendar.nextLabel', this.nextLabel(), 'Next months'),
      start: tngText(i, 'tng.rangeCalendar.startLabel', this.startLabel(), 'start'),
      end: tngText(i, 'tng.rangeCalendar.endLabel', this.endLabel(), 'end'),
      inside: tngText(i, 'tng.rangeCalendar.insideLabel', this.insideLabel(), 'in range'),
      unavailable: tngText(i, 'tng.rangeCalendar.unavailableLabel', this.unavailableLabel(), 'unavailable'),
      limit: tngText(i, 'tng.rangeCalendar.rangeLimitText', this.rangeLimitText(), 'Choose an end between {min} and {max} days after the start.'),
      pickEnd: tngText(i, 'tng.rangeCalendar.pickEndText', this.pickEndText(), 'Start selected. Now choose the end.'),
    };
  });

  /** First day of the first shown month. */
  protected readonly first = computed(() => {
    const d = valid(this.month()) ? this.month()! : (this.value()?.[0] ?? new Date());
    const base = valid(d) ? d : new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1, 12);
  });

  protected readonly weekdays = computed(() => {
    const f = new Intl.DateTimeFormat(this.loc(), { weekday: 'short' });
    const ws = ((Math.floor(this.weekStart()) || 0) % 7 + 7) % 7;
    // 2024-01-07 is a Sunday
    return Array.from({ length: 7 }, (_, i) => f.format(new Date(2024, 0, 7 + ws + i, 12)));
  });

  private readonly disabledMap = computed(() => {
    const m = new Map<string, string>();
    for (const d of this.disabledDates() ?? []) {
      const date = d instanceof Date ? d : d?.date;
      if (valid(date)) m.set(keyOf(date), d instanceof Date ? '' : (d.reason ?? ''));
    }
    return m;
  });

  /** The rule of a day, with the `min`, `max` and `disabledDates` inputs folded in. */
  private ruleOf(d: Date): TngRangeDayRule | null {
    const r = this.dayRules()?.(d) ?? null;
    const dis = this.disabledMap();
    const k = keyOf(d);
    const min = this.min();
    const max = this.max();
    const out = valid(min) && diffDays(min, d) < 0 ? true : valid(max) && diffDays(max, d) > 0;
    if (dis.has(k)) return { ...(r ?? {}), disabled: true, reason: dis.get(k) || r?.reason };
    if (out) return { ...(r ?? {}), disabled: true };
    return r;
  }

  protected readonly monthModels = computed<MonthModel[]>(() => {
    const first = this.first();
    const f = new Intl.DateTimeFormat(this.loc(), { month: 'long', year: 'numeric' });
    const full = new Intl.DateTimeFormat(this.loc(), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const ws = ((Math.floor(this.weekStart()) || 0) % 7 + 7) % 7;
    const [s, e] = this.normalized();
    const sk = s ? keyOf(s) : null;
    const ek = e ? keyOf(e) : null;
    const hoverKey = this.hover();
    const hoverDate = hoverKey && s && !e ? this.dateOfKey(hoverKey) : null;
    const previewing = !!(s && !e && hoverDate && diffDays(s, hoverDate) > 0 && this.canEndAt(s, hoverDate));
    const tx = this.tx();
    const todayKey = keyOf(new Date());
    const out: MonthModel[] = [];
    for (let i = 0; i < this.monthCount(); i++) {
      const m0 = new Date(first.getFullYear(), first.getMonth() + i, 1, 12);
      const lead = (m0.getDay() - ws + 7) % 7;
      const days = new Date(m0.getFullYear(), m0.getMonth() + 1, 0).getDate();
      const cells: DayCell[] = [];
      for (let b = 0; b < lead; b++) cells.push({ key: `b${i}-${b}`, date: null, day: 0, aria: '', tip: '', disabled: true, today: false, start: false, end: false, inside: false, preview: false, cls: '', rule: null, ctx: null });
      for (let n = 1; n <= days; n++) {
        const date = new Date(m0.getFullYear(), m0.getMonth(), n, 12);
        const key = keyOf(date);
        const rule = this.ruleOf(date);
        const disabled = !!rule?.disabled;
        const start = key === sk;
        const end = key === ek;
        const inside = !!(s && e && diffDays(s, date) > 0 && diffDays(date, e) > 0);
        const preview = previewing && !start && diffDays(s!, date) > 0 && diffDays(date, hoverDate!) >= 0;
        const position: TngRangeDayContext['position'] = start ? 'start' : end ? 'end' : inside || preview ? 'inside' : null;
        const state = [full.format(date), start ? tx.start : end ? tx.end : inside ? tx.inside : '', disabled ? [tx.unavailable, rule?.reason].filter(Boolean).join(': ') : ''].filter(Boolean).join(', ');
        cells.push({
          key,
          date,
          day: n,
          aria: state,
          tip: rule?.reason ?? '',
          disabled,
          today: key === todayKey,
          start,
          end,
          inside,
          preview,
          cls: rule?.className ?? '',
          rule,
          ctx: { $implicit: date, day: n, position, disabled, today: key === todayKey, rule },
        });
      }
      out.push({ key: keyOf(m0), title: f.format(m0), cells });
    }
    return out;
  });

  protected readonly rovingKey = computed(() => {
    const f = this.focusKey();
    const all = this.monthModels().flatMap((m) => m.cells).filter((c) => c.date);
    if (f && all.some((c) => c.key === f)) return f;
    const [s] = this.normalized();
    return (all.find((c) => c.start) ?? all.find((c) => c.today) ?? all.find((c) => !c.disabled) ?? all[0])?.key ?? (s ? keyOf(s) : null);
  });

  /** The value with invalid entries removed and the two dates put in order. */
  private normalized(): TngRangeCalendarValue {
    const v = this.value();
    const s = Array.isArray(v) && valid(v[0]) ? atNoon(v[0]) : null;
    const e = Array.isArray(v) && valid(v[1]) ? atNoon(v[1]) : null;
    if (s && e && diffDays(s, e) < 0) return [e, s];
    return [s, e];
  }

  private dateOfKey(k: string): Date | null {
    const [y, m, d] = k.split('-').map(Number);
    return y && m && d ? new Date(y, m - 1, d, 12) : null;
  }

  /** Whether a range from `s` to `d` is allowed: length limits, no booked day inside and `d` may end a range. */
  private canEndAt(s: Date, d: Date): boolean {
    const n = diffDays(s, d);
    const max = Math.floor(this.maxRange()) || 0;
    if (n < Math.max(0, Math.floor(this.minRange())) || (max > 0 && n > max)) return false;
    const rule = this.ruleOf(d);
    if (rule?.disabled || rule?.noEnd) return false;
    for (let i = 1; i < n; i++) if (this.ruleOf(addDays(s, i))?.disabled) return false;
    return true;
  }

  protected pick(c: DayCell): void {
    this.focusKey.set(c.key);
    if (!c.date || c.disabled || this.disabled()) return;
    const date = atNoon(c.date);
    const [s, e] = this.normalized();
    const rule = this.ruleOf(date);
    const begin = (): void => {
      if (rule?.noStart) return;
      this.value.set([date, null]);
      this.startSelect.emit(date);
      this.announcement.set(this.tx().pickEnd);
    };
    if (!s || e) return begin();
    if (diffDays(s, date) <= 0) {
      // the start again clears it; an earlier day becomes the new start
      if (diffDays(s, date) === 0 && Math.floor(this.minRange()) > 0) {
        this.value.set([null, null]);
        this.announcement.set('');
        return;
      }
      if (diffDays(s, date) < 0) return begin();
    }
    const n = diffDays(s, date);
    const min = Math.max(0, Math.floor(this.minRange()));
    const max = Math.floor(this.maxRange()) || 0;
    if (n < min || (max > 0 && n > max)) {
      this.announcement.set(this.tx().limit.replace('{min}', String(min)).replace('{max}', max > 0 ? String(max) : '∞'));
      return;
    }
    if (rule?.noEnd) return begin();
    for (let i = 1; i < n; i++) if (this.ruleOf(addDays(s, i))?.disabled) return begin();
    this.value.set([s, date]);
    this.rangeSelect.emit([s, date]);
    this.announcement.set('');
  }

  /** Shows the previous (-1) or next (1) group of months. */
  shift(dir: number): void {
    const f = this.first();
    const n = new Date(f.getFullYear(), f.getMonth() + dir * this.monthCount(), 1, 12);
    this.month.set(n);
    this.visibleMonthChange.emit(n);
  }

  protected onKey(e: KeyboardEvent): void {
    const cur = this.dateOfKey(this.rovingKey() ?? '');
    if (e.key === 'Escape') {
      const [s, en] = this.normalized();
      if (s && !en) {
        this.value.set([null, null]);
        e.preventDefault();
      }
      return;
    }
    if (!cur) return;
    let next: Date;
    switch (e.key) {
      case 'ArrowLeft': next = addDays(cur, -1); break;
      case 'ArrowRight': next = addDays(cur, 1); break;
      case 'ArrowUp': next = addDays(cur, -7); break;
      case 'ArrowDown': next = addDays(cur, 7); break;
      case 'Home': next = addDays(cur, -((cur.getDay() - (Math.floor(this.weekStart()) || 0) + 7) % 7)); break;
      case 'End': next = addDays(cur, 6 - ((cur.getDay() - (Math.floor(this.weekStart()) || 0) + 7) % 7)); break;
      case 'PageUp': next = new Date(cur.getFullYear(), cur.getMonth() - (e.shiftKey ? 12 : 1), Math.min(cur.getDate(), 28), 12); break;
      case 'PageDown': next = new Date(cur.getFullYear(), cur.getMonth() + (e.shiftKey ? 12 : 1), Math.min(cur.getDate(), 28), 12); break;
      default: return;
    }
    e.preventDefault();
    const first = this.first();
    const lastMonth = new Date(first.getFullYear(), first.getMonth() + this.monthCount() - 1, 1, 12);
    const nm = new Date(next.getFullYear(), next.getMonth(), 1, 12);
    const target = nm < first ? nm : nm > lastMonth ? new Date(nm.getFullYear(), nm.getMonth() - this.monthCount() + 1, 1, 12) : null;
    if (target) {
      this.month.set(target);
      this.visibleMonthChange.emit(target);
    }
    const key = keyOf(next);
    this.focusKey.set(key);
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus(), { injector: this.injector });
  }
}
