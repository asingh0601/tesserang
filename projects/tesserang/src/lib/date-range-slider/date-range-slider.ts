import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText } from '../i18n/i18n';
import {
  clamp,
  clampRange,
  formatTimeValue,
  fromDayNumber,
  histogramBars,
  moveHandle,
  parseValue,
  RangeSliderType,
  RangeSliderValue,
  toDayNumber,
  toExternal,
} from './range-slider-math';

/** A `[from, to]` pair in the slider's value type. */
export type TngRangeValue = [RangeSliderValue, RangeSliderValue];

/** Most evenly spaced ticks drawn. */
const MAX_TICKS = 200;

/**
 * A two-handle range slider for numbers, dates or times. The value is `[from, to]`: numbers, `Date`s (`type="date"`,
 * `step` in days) or `HH:mm` strings (`type="time"`, `step` in minutes). Works with ngModel, reactive forms and
 * `[(value)]`. Keyboard on each handle: arrows step, PageUp and PageDown step by ten, Home and End jump to the ends.
 *
 * @example
 * ```html
 * <tng-date-range-slider [(ngModel)]="model" [min]="0" [max]="100" ariaLabel="Score" />
 * ```
 */
@Component({
  selector: 'tng-date-range-slider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './date-range-slider.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngDateRangeSlider), multi: true }],
  host: {
    class: 'tng-drs',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-drs--ticks]': 'tickList().length > 0',
    '[class.tng-drs--hist]': 'bars().length > 0',
  },
  template: `
    @if (bars().length) {
      <div class="tng-drs__hist" aria-hidden="true">
        @for (b of bars(); track $index) {
          <span class="tng-drs__bar" [class.tng-drs__bar--in]="b.inside" [style.height.%]="b.height * 100"></span>
        }
      </div>
    }
    <div #track class="tng-drs__track" (pointerdown)="onTrackDown($event)">
      <div class="tng-drs__fill" [style.inset-inline-start.%]="handles()[0].pct" [style.width.%]="handles()[1].pct - handles()[0].pct"></div>
      @for (t of tickList(); track t.n) {
        <span class="tng-drs__tick" [style.inset-inline-start.%]="t.pct"></span>
      }
      @for (h of handles(); track h.index) {
        <span
          class="tng-drs__handle"
          role="slider"
          [class.tng-drs__handle--active]="active() === h.index || dragging() === h.index"
          [style.inset-inline-start.%]="h.pct"
          [style.z-index]="h.z"
          [attr.tabindex]="isDisabled() ? -1 : 0"
          [attr.aria-valuemin]="h.vmin"
          [attr.aria-valuemax]="h.vmax"
          [attr.aria-valuenow]="h.n"
          [attr.aria-valuetext]="h.text"
          [attr.aria-label]="h.label"
          aria-orientation="horizontal"
          [attr.aria-disabled]="isDisabled() || null"
          [attr.aria-invalid]="invalid() || null"
          (keydown)="onKey($event, h.index)"
          (pointerdown)="onHandleDown($event, h.index)"
          (pointermove)="onMove($event, h.index)"
          (pointerup)="onUp($event, h.index)"
          (pointercancel)="onUp($event, h.index)"
          (focus)="active.set(h.index)"
          (blur)="onBlur()"
        >
          @if (tooltips() && (active() === h.index || dragging() === h.index)) {
            <span class="tng-drs__tip" aria-hidden="true">{{ h.text }}</span>
          }
        </span>
      }
    </div>
    @if (tickList().length && showTickLabels()) {
      <div class="tng-drs__labels" aria-hidden="true">
        @for (t of tickList(); track t.n) {
          <span class="tng-drs__ticklabel" [style.inset-inline-start.%]="t.pct">{{ t.text }}</span>
        }
      </div>
    }
  `,
})
export class TngDateRangeSlider implements ControlValueAccessor {
  private readonly trackRef = viewChild.required<ElementRef<HTMLElement>>('track');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);

  /** What the slider counts: numbers, dates (step in days) or times of day (step in minutes). */
  readonly type = input<RangeSliderType>('number');
  /** Lowest value: a number, a Date or ISO date, or `HH:mm`. Defaults: 0, 30 days ago, 00:00. */
  readonly min = input<RangeSliderValue | null>(null);
  /** Highest value. Defaults: 100, today, 23:59. */
  readonly max = input<RangeSliderValue | null>(null);
  /** Increment: units for numbers, days for dates, minutes for times. */
  readonly step = input(1, { transform: numberAttribute });
  /** Smallest distance between the handles, in the same unit as `step`. */
  readonly minGap = input(0, { transform: numberAttribute });
  /** A handle that meets the other pushes it along instead of stopping. */
  readonly pushable = input(false, { transform: booleanAttribute });
  /** The `[from, to]` pair; two-way with `[(value)]`. Null means the full range. */
  readonly value = model<TngRangeValue | null>(null);
  /** Tick marks: a count of evenly spaced ticks (ends included) or a list of values. */
  readonly ticks = input<number | readonly RangeSliderValue[] | null>(null);
  /** Writes the value under each tick mark. */
  readonly showTickLabels = input(true, { transform: booleanAttribute });
  /** Turns a value into its label, for tooltips, ticks and screen readers. Defaults to locale formatting. */
  readonly format = input<((value: RangeSliderValue) => string) | null>(null);
  /** Locale for default number and date formatting, such as `de`. */
  readonly locale = input<string | undefined>(undefined);
  /** Bar heights drawn above the track (for example how many items fall into each slice of the range). */
  readonly histogram = input<readonly number[] | null>(null);
  /** Shows a tooltip with the value while a handle is dragged or focused. */
  readonly tooltips = input(true, { transform: booleanAttribute });
  /** Disables the control and blocks user interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Accessible name of the slider. */
  readonly ariaLabel = input('Range');
  /** Added to the name of the first handle for screen readers. */
  readonly fromLabel = input('start');
  /** Added to the name of the second handle for screen readers. */
  readonly toLabel = input('end');
  /** How many steps PageUp and PageDown move. */
  readonly pageSteps = input(10, { transform: numberAttribute });

  /** Fires when a change is committed (pointer released or a key pressed) with the new `[from, to]`. */
  readonly changed = output<TngRangeValue>();

  protected readonly active = signal(-1);
  protected readonly dragging = signal(-1);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  private onModelChange: (v: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  private readonly bounds = computed<[number, number]>(() => {
    const t = this.type();
    const today = toDayNumber(new Date());
    const dmin = t === 'date' ? today - 30 : t === 'time' ? 0 : 0;
    const dmax = t === 'date' ? today : t === 'time' ? 1439 : 100;
    let lo = parseValue(t, this.min()) ?? dmin;
    let hi = parseValue(t, this.max()) ?? dmax;
    if (lo > hi) [lo, hi] = [hi, lo];
    return [lo, hi];
  });

  private readonly stepN = computed(() => (this.step() > 0 ? this.step() : 1));

  /** The pair in internal numbers (days since epoch for dates, minutes for times), clamped. */
  protected readonly range = computed<[number, number]>(() => {
    const [mn, mx] = this.bounds();
    const v = this.value();
    const t = this.type();
    return clampRange(v ? parseValue(t, v[0]) : null, v ? parseValue(t, v[1]) : null, mn, mx);
  });

  private opts() {
    const [min, max] = this.bounds();
    return { min, max, step: this.stepN(), minGap: Math.max(0, this.minGap()), pushable: this.pushable() };
  }

  private pct(n: number): number {
    const [mn, mx] = this.bounds();
    return mx > mn ? ((clamp(n, mn, mx) - mn) / (mx - mn)) * 100 : 0;
  }

  /** Label of an internal number. */
  protected label(n: number): string {
    const ext = toExternal(this.type(), n);
    const f = this.format();
    if (f) return f(ext);
    const loc = this.locale() || undefined;
    try {
      switch (this.type()) {
        case 'date':
          return new Intl.DateTimeFormat(loc, { dateStyle: 'medium' }).format(fromDayNumber(n));
        case 'time':
          return formatTimeValue(n);
        default:
          return new Intl.NumberFormat(loc, { maximumFractionDigits: 6 }).format(n);
      }
    } catch {
      // a malformed locale tag or an out-of-range date must not break rendering
      return String(n);
    }
  }

  protected readonly handles = computed(() => {
    const [lo, hi] = this.range();
    const [mn, mx] = this.bounds();
    const gap = Math.max(0, this.minGap());
    const push = this.pushable();
    const names = [
      tngText(this.i18n, 'tng.dateRangeSlider.fromLabel', this.fromLabel(), 'start'),
      tngText(this.i18n, 'tng.dateRangeSlider.toLabel', this.toLabel(), 'end'),
    ];
    const name = tngText(this.i18n, 'tng.dateRangeSlider.ariaLabel', this.ariaLabel(), 'Range');
    return ([lo, hi] as const).map((n, i) => ({
      index: i,
      n,
      pct: this.pct(n),
      text: this.label(n),
      vmin: i === 0 ? mn : push ? mn : Math.min(mx, lo + gap),
      vmax: i === 0 ? (push ? mx : Math.max(mn, hi - gap)) : mx,
      label: `${name} ${names[i]}`.trim(),
      // The handle that can still move should sit on top when both are at an end.
      z: i === 0 ? (this.pct(lo) > 50 ? 2 : 1) : this.pct(lo) > 50 ? 1 : 2,
    }));
  });

  protected readonly tickList = computed(() => {
    const t = this.ticks();
    const [mn, mx] = this.bounds();
    let nums: number[] = [];
    if (typeof t === 'number') {
      const c = Math.min(MAX_TICKS, Math.floor(t));
      if (c >= 2) nums = Array.from({ length: c }, (_, i) => mn + ((mx - mn) * i) / (c - 1));
      if (this.type() !== 'number') nums = nums.map(Math.round);
    } else if (t) {
      nums = t.map((v) => parseValue(this.type(), v)).filter((n): n is number => n !== null && n >= mn && n <= mx);
    }
    return nums.map((n) => ({ n, pct: this.pct(n), text: this.label(n) }));
  });

  protected readonly bars = computed(() => {
    const heights = histogramBars(this.histogram());
    const [lo, hi] = [this.pct(this.range()[0]) / 100, this.pct(this.range()[1]) / 100];
    return heights.map((height, i) => {
      const c = (i + 0.5) / heights.length;
      return { height, inside: c >= lo && c <= hi };
    });
  });

  writeValue(v: unknown): void {
    this.value.set(Array.isArray(v) && v.length === 2 ? (v as TngRangeValue) : null);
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

  protected onBlur(): void {
    this.active.set(-1);
    this.onTouched();
  }

  private commit(index: 0 | 1, target: number, final: boolean): void {
    const prev = this.range();
    const next = moveHandle(prev, index, target, this.opts());
    const t = this.type();
    const ext: TngRangeValue = [toExternal(t, next[0]), toExternal(t, next[1])];
    if (next[0] !== prev[0] || next[1] !== prev[1] || !this.value()) {
      this.value.set(ext);
      this.onModelChange(ext);
    }
    if (final) this.changed.emit(ext);
  }

  private isRtl(): boolean {
    const el = this.trackRef().nativeElement;
    return (el.ownerDocument.defaultView?.getComputedStyle(el).direction ?? 'ltr') === 'rtl';
  }

  private valueAt(e: PointerEvent): number {
    const r = this.trackRef().nativeElement.getBoundingClientRect();
    let frac = (e.clientX - r.left) / (r.width || 1);
    if (this.isRtl()) frac = 1 - frac;
    const [mn, mx] = this.bounds();
    return mn + clamp(frac, 0, 1) * (mx - mn);
  }

  private handleEl(i: number): HTMLElement | undefined {
    return this.host.nativeElement.querySelectorAll<HTMLElement>('.tng-drs__handle')[i];
  }

  private startDrag(e: PointerEvent, i: number): void {
    const el = this.handleEl(i);
    el?.focus({ preventScroll: true });
    try {
      el?.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is gone */
    }
    this.dragging.set(i);
    this.active.set(i);
  }

  protected onTrackDown(e: PointerEvent): void {
    if (this.isDisabled() || e.button > 0 || (e.target as HTMLElement).closest('.tng-drs__handle')) return;
    e.preventDefault();
    const v = this.valueAt(e);
    const [lo, hi] = this.range();
    let i: 0 | 1;
    if (v <= lo) i = 0;
    else if (v >= hi) i = 1;
    else i = v - lo <= hi - v ? 0 : 1;
    this.commit(i, v, false);
    this.startDrag(e, i);
  }

  protected onHandleDown(e: PointerEvent, i: number): void {
    if (this.isDisabled() || e.button > 0) return;
    e.preventDefault();
    this.startDrag(e, i);
  }

  protected onMove(e: PointerEvent, i: number): void {
    if (this.dragging() !== i || this.isDisabled()) return;
    this.commit(i as 0 | 1, this.valueAt(e), false);
  }

  protected onUp(e: PointerEvent, i: number): void {
    if (this.dragging() !== i) return;
    this.dragging.set(-1);
    try {
      this.handleEl(i)?.releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
    const [lo, hi] = this.range();
    const t = this.type();
    this.changed.emit([toExternal(t, lo), toExternal(t, hi)]);
  }

  protected onKey(e: KeyboardEvent, i: number): void {
    if (this.isDisabled() || e.altKey || e.ctrlKey || e.metaKey) return;
    const idx = i as 0 | 1;
    const cur = this.range()[idx];
    const s = this.stepN();
    const rtl = this.isRtl();
    const [mn, mx] = this.bounds();
    let next: number;
    switch (e.key) {
      case 'ArrowRight':
        next = cur + (rtl ? -s : s);
        break;
      case 'ArrowLeft':
        next = cur + (rtl ? s : -s);
        break;
      case 'ArrowUp':
        next = cur + s;
        break;
      case 'ArrowDown':
        next = cur - s;
        break;
      case 'PageUp':
        next = cur + s * this.pageSteps();
        break;
      case 'PageDown':
        next = cur - s * this.pageSteps();
        break;
      case 'Home':
        next = mn;
        break;
      case 'End':
        next = mx;
        break;
      default:
        return;
    }
    e.preventDefault();
    this.commit(idx, next, true);
  }
}
