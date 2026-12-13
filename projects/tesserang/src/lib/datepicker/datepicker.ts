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
import { TngOverlayPanel, tngUid } from '../overlay/overlay';

export type TngDateSelectionMode = 'single' | 'range';
export type TngDateRange = [Date | null, Date | null];
export type TngDateValue = Date | TngDateRange | null;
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
function asDate(v: unknown): Date | null {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : day0(v);
  if (typeof v === 'string' || typeof v === 'number') {
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : day0(d);
  }
  return null;
}

/**
 * A calendar for picking a date or a date range, as an input with a popup or inline.
 * Works with `ngModel` and reactive forms (value is a `Date`, or `[start, end]` in range mode).
 * Keyboard: arrows move by day or week, Home and End by week, PageUp and PageDown by month (Shift: year),
 * Enter or Space picks, Escape closes.
 */
@Component({
  selector: 'tng-datepicker',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './datepicker.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngDatepicker), multi: true }],
  host: {
    class: 'tng-datepicker-host',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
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
          [id]="inputId() || null"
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
          [attr.aria-label]="toggleLabel()"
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
        [attr.data-tng-dp]="uid"
        role="dialog"
        [attr.aria-label]="ariaLabel() || 'Calendar'"
        (keydown)="onPanelKey($event)"
      >
        <div class="tng-datepicker__head">
          <button type="button" class="tng-datepicker__nav" [attr.aria-label]="prevLabel()" (click)="step(-1)">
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
          <button type="button" class="tng-datepicker__nav" [attr.aria-label]="nextLabel()" (click)="step(1)">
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

        @if (showToday() || showClear()) {
          <div class="tng-datepicker__foot">
            @if (showToday()) {
              <button type="button" class="tng-datepicker__link" [disabled]="todayDisabled()" (click)="pickToday()">{{ todayLabel() }}</button>
            }
            @if (showClear()) {
              <button type="button" class="tng-datepicker__link" (click)="clear()">{{ clearLabel() }}</button>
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

  readonly selectionMode = input<TngDateSelectionMode>('single');
  /** Show the calendar in the page instead of a popup. */
  readonly inline = input(false, { transform: booleanAttribute });
  readonly min = input<Date | null>(null);
  readonly max = input<Date | null>(null);
  readonly disabledDates = input<Date[]>([]);
  /** Weekdays that cannot be picked, 0 = Sunday. */
  readonly disabledDays = input<number[]>([]);
  /** First day of the week, 0 = Sunday. Defaults to the locale's. */
  readonly weekStart = input<number | undefined>(undefined);
  readonly locale = input<string | undefined>(undefined);
  /** How the value is shown in the input. */
  readonly format = input<Intl.DateTimeFormatOptions>({ year: 'numeric', month: '2-digit', day: '2-digit' });
  readonly placeholder = input('');
  readonly ariaLabel = input<string>();
  readonly inputId = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly fluid = input(false, { transform: booleanAttribute });
  readonly showToday = input(true, { transform: booleanAttribute });
  readonly showClear = input(true, { transform: booleanAttribute });
  readonly todayLabel = input('Today');
  readonly clearLabel = input('Clear');
  readonly prevLabel = input('Previous');
  readonly nextLabel = input('Next');
  readonly toggleLabel = input('Choose date');

  readonly changed = output<TngDateValue>();
  readonly opened = output<void>();
  readonly closed = output<void>();

  protected readonly uid = tngUid('tng-dp');
  protected readonly view = signal<View>('day');
  protected readonly hover = signal<Date | null>(null);
  protected readonly viewMonth = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  private readonly focusDay = signal(day0(new Date()));
  readonly isOpen = signal(false);

  private readonly single = signal<Date | null>(null);
  private readonly range = signal<TngDateRange>([null, null]);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = () => this.disabled() || this.cvaDisabled();

  private onChange: (v: TngDateValue) => void = () => {};
  protected onTouched: () => void = () => {};
  private panel: TngOverlayPanel | null = null;

  private readonly loc = computed(() => this.locale() || this.defaultLocale);
  private readonly today = day0(new Date());

  protected readonly display = computed(() => {
    const f = new Intl.DateTimeFormat(this.loc(), this.format());
    if (this.selectionMode() === 'range') {
      const [a, b] = this.range();
      return a ? `${f.format(a)}${b ? ` – ${f.format(b)}` : ' – '}` : '';
    }
    const v = this.single();
    return v ? f.format(v) : '';
  });

  protected readonly monthName = computed(() =>
    new Intl.DateTimeFormat(this.loc(), { month: 'long' }).format(this.viewMonth()),
  );

  private readonly firstDay = computed(() => {
    const ws = this.weekStart();
    if (ws !== undefined) return ((ws % 7) + 7) % 7;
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
      const mn = this.min();
      const mx = this.max();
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
    const mn = this.min();
    const mx = this.max();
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
    const mn = this.min();
    const mx = this.max();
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
    }
    const shown = this.single() ?? this.range()[0];
    if (shown) this.goTo(shown);
  }
  registerOnChange(fn: (v: TngDateValue) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }

  private commit(): void {
    const v: TngDateValue = this.selectionMode() === 'range' ? this.range() : this.single();
    this.onChange(v);
    this.changed.emit(v);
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
    this.focusCell('.tng-datepicker__day[tabindex="0"]');
  }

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
      this.single.set(d);
      this.commit();
      this.close(true);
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
    this.onChange(null);
    this.changed.emit(null);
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

  protected onTyped(e: Event): void {
    const input = e.target as HTMLInputElement;
    const parsed = this.parse(input.value);
    if (parsed === undefined || (parsed && this.isDateDisabled(parsed))) {
      input.value = this.display();
      return;
    }
    this.single.set(parsed);
    if (parsed) this.goTo(parsed);
    this.commit();
  }

  private parse(text: string): Date | null | undefined {
    const s = text.trim();
    if (!s) return null;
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
      this.close(false);
    }
  }

  protected onPanelKey(e: KeyboardEvent): void {
    if (e.key === 'Escape' && !this.inline()) {
      e.preventDefault();
      e.stopPropagation();
      this.close(true);
    } else if (e.key === 'Tab' && !this.inline()) {
      this.close(true);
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
