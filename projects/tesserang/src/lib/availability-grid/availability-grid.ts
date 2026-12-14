import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  LOCALE_ID,
  model,
  numberAttribute,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';
import {
  TngAvailRange,
  tngAvailCellsToRanges,
  tngAvailCopyDay,
  tngAvailEmptyCells,
  tngAvailFormatTime,
  tngAvailMergeRanges,
  tngAvailPaint,
  tngAvailParseTime,
  tngAvailRangesToCells,
  tngAvailSafeStep,
  tngAvailSlotCount,
  tngAvailSummary,
  tngAvailTotalMinutes,
} from './availability-logic';

export * from './availability-logic';

interface Pos {
  c: number;
  s: number;
}

interface Preview {
  c0: number;
  c1: number;
  s0: number;
  s1: number;
  on: boolean;
}

interface Pending {
  pointerId: number;
  pointerType: string;
  x: number;
  y: number;
  cell: Pos;
  timer: ReturnType<typeof setTimeout> | null;
}

let uid = 0;

const DEFAULT_TOGGLE_DAY = (d: string): string => `Toggle ${d}`;
const DEFAULT_TOTAL = (m: number): string => `${+(m / 60).toFixed(2)} h per week`;
const DEFAULT_CHANGE = (d: string, s: string, a: boolean): string => `${d} ${s} ${a ? 'available' : 'not available'}`;

/**
 * A weekly availability editor: a grid of weekdays by time where you paint the hours you are available. Drag to paint or erase
 * (the first cell decides which), click to toggle, Shift+click for a range; on touch, press and hold briefly then drag so a
 * normal swipe still scrolls the page. The value is a list of ranges per weekday.
 * Keyboard: arrows move, Space toggles, Shift+arrows select a range and Space applies it, Escape cancels.
 *
 * @example
 * ```html
 * <tng-availability-grid [(value)]="hours" [step]="30" dayStart="07:00" dayEnd="21:00" [weekStart]="1" />
 * ```
 */
@Component({
  selector: 'tng-availability-grid',
  imports: [TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './availability-grid.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngAvailabilityGrid), multi: true }],
  host: {
    class: 'tng-avail',
    '[class.tng-avail--disabled]': 'isDisabled()',
    '[class.tng-avail--readonly]': 'readonly()',
    '[style.--tng-avail-row-h]': 'rowHeight()',
    '(touchmove)': 'onTouchMove($event)',
    '(contextmenu)': 'onContextMenu($event)',
  },
  template: `
    @if (showToolbar() && !readonly()) {
      <div class="tng-avail__toolbar" role="group" [attr.aria-label]="toolbarLabel() | tngText: 'tng.availabilityGrid.toolbarLabel' : 'Availability tools'">
        <label [for]="id + '-from'">{{ copyFromLabel() | tngText: 'tng.availabilityGrid.copyFromLabel' : 'Copy' }}</label>
        <select class="tng-avail__select" [id]="id + '-from'" [disabled]="isDisabled()" (change)="copySource.set(+$any($event.target).value)">
          @for (d of order(); track d) {
            <option [value]="d" [selected]="d === copySource()">{{ longNames()[d] }}</option>
          }
        </select>
        <label [for]="id + '-to'">{{ copyToLabel() | tngText: 'tng.availabilityGrid.copyToLabel' : 'to' }}</label>
        <select class="tng-avail__select" [id]="id + '-to'" [disabled]="isDisabled()" (change)="copyTarget.set($any($event.target).value)">
          <option value="weekdays" [selected]="copyTarget() === 'weekdays'">{{ weekdaysText() | tngText: 'tng.availabilityGrid.weekdaysText' : 'Weekdays' }}</option>
          <option value="weekend" [selected]="copyTarget() === 'weekend'">{{ weekendText() | tngText: 'tng.availabilityGrid.weekendText' : 'Weekend' }}</option>
          <option value="all" [selected]="copyTarget() === 'all'">{{ allOtherText() | tngText: 'tng.availabilityGrid.allOtherText' : 'All other days' }}</option>
          @for (d of order(); track d) {
            <option [value]="'d' + d" [selected]="copyTarget() === 'd' + d">{{ longNames()[d] }}</option>
          }
        </select>
        <button type="button" class="tng-avail__btn" [disabled]="isDisabled()" (click)="runCopy()">{{ copyLabel() | tngText: 'tng.availabilityGrid.copyLabel' : 'Copy day' }}</button>
        <button type="button" class="tng-avail__btn" [disabled]="isDisabled() || !ranges().length" (click)="clearAll()">{{ clearLabel() | tngText: 'tng.availabilityGrid.clearLabel' : 'Clear all' }}</button>
      </div>
    }

    <div
      class="tng-avail__grid"
      role="grid"
      aria-multiselectable="true"
      [attr.aria-readonly]="readonly() ? 'true' : null"
      [attr.aria-label]="ariaLabel() | tngText: 'tng.availabilityGrid.ariaLabel' : 'Weekly availability'"
      [attr.aria-describedby]="id + '-sum'"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="onPointerUp($event)"
      (pointercancel)="cancelDrag()"
      (lostpointercapture)="cancelDrag()"
      (keydown)="onKey($event)"
      (focusin)="onFocusIn($event)"
    >
      <div class="tng-avail__head" role="row">
        <div role="columnheader" class="tng-avail__hcell"><span class="tng-avail__sr">{{ timeHeading() | tngText: 'tng.availabilityGrid.timeHeading' : 'Time' }}</span></div>
        @for (d of order(); track d) {
          <div role="columnheader" class="tng-avail__hcell" [attr.aria-label]="longNames()[d]">
            <button type="button" class="tng-avail__dayhead" tabindex="-1" [disabled]="isDisabled() || readonly()" [attr.aria-label]="toggleDayText(longNames()[d])" (click)="toggleDay(d)">
              {{ shortNames()[d] }}
            </button>
          </div>
        }
      </div>
      @for (s of rows(); track s) {
        <div class="tng-avail__row" role="row" [class.tng-avail__row--hour]="(s * step()) % 60 === 0" [attr.aria-rowindex]="s + 2">
          <div class="tng-avail__time" role="rowheader">
            @if ((s * step()) % 60 === 0) {
              <span aria-hidden="true">{{ hourLabel(s) }}</span>
              <span class="tng-avail__sr">{{ timeLabel(s) }}</span>
            } @else {
              <span class="tng-avail__sr">{{ timeLabel(s) }}</span>
            }
          </div>
          @for (d of order(); track d; let c = $index) {
            <div
              role="gridcell"
              class="tng-avail__cell"
              [class.tng-avail__cell--on]="cells()[d][s]"
              [class.tng-avail__cell--pon]="isPreview(c, s) && preview()!.on"
              [class.tng-avail__cell--poff]="isPreview(c, s) && !preview()!.on"
              [class.tng-avail__cell--locked]="lockedCells()[d][s]"
              [attr.data-c]="c"
              [attr.data-s]="s"
              [attr.tabindex]="c === roving().c && s === roving().s ? 0 : -1"
              [attr.aria-selected]="cells()[d][s]"
              [attr.aria-disabled]="lockedCells()[d][s] ? 'true' : null"
              [attr.aria-label]="longNames()[d] + ', ' + timeLabel(s) + ' – ' + timeLabel(s + 1) + (lockedCells()[d][s] ? ', ' + lockedWord() : '')"
            ></div>
          }
        </div>
      }
    </div>

    <p class="tng-avail__summary" [id]="id + '-sum'" aria-live="polite" aria-atomic="true">
      @if (ranges().length) {
        <strong>{{ summaryText() }}</strong>
        <span class="tng-avail__total"> · {{ totalString(totalMinutes()) }}</span>
      } @else {
        <span class="tng-avail__total">{{ emptySummary() | tngText: 'tng.availabilityGrid.emptySummary' : 'No availability set' }}</span>
      }
    </p>
    <div class="tng-avail__sr" role="status" aria-live="polite">{{ announcement() }}</div>
  `,
})
export class TngAvailabilityGrid implements ControlValueAccessor {
  protected readonly id = `tng-avail-${++uid}`;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly defaultLocale = inject(LOCALE_ID);
  private readonly i18n = inject(TngI18n);

  /** The available hours as ranges per weekday (`day` 0 = Sunday, `from` and `to` as `HH:mm`). Two-way bindable. */
  readonly value = model<TngAvailRange[]>([]);
  /** Minutes per cell: 15, 30 or 60 (any step that divides a day evenly works). */
  readonly step = input(30, { transform: (v: unknown) => tngAvailSafeStep(numberAttribute(v, 30)) });
  /** First day column, 0 = Sunday ... 6 = Saturday. */
  readonly weekStart = input(1, { transform: numberAttribute });
  /** First time shown, as `HH:mm`. Ranges outside the shown window are kept untouched. */
  readonly dayStart = input('00:00');
  /** Last time shown, as `HH:mm` (`24:00` for the end of the day). */
  readonly dayEnd = input('24:00');
  /** Ranges that cannot be changed (locked cells are hatched and skipped by painting). */
  readonly locked = input<readonly TngAvailRange[]>([]);
  /** Clock style of the labels: 12, 24, or `auto` to follow the locale. */
  readonly hourFormat = input<12 | 24 | 'auto'>('auto');
  /** Locale for the weekday and time names; defaults to the application locale. */
  readonly locale = input<string>();
  /** Seven weekday names starting with Sunday, to replace the generated ones. */
  readonly dayNames = input<readonly string[] | null>(null);
  /** Shows the copy and clear toolbar. */
  readonly showToolbar = input(true, { transform: booleanAttribute });
  /** Disables the grid. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows the hours without allowing changes. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Accessible name of the grid. */
  readonly ariaLabel = input('Weekly availability');
  /** Accessible name of the toolbar. */
  readonly toolbarLabel = input('Availability tools');
  /** Label before the day to copy from. */
  readonly copyFromLabel = input('Copy');
  /** Label between the source and the target days. */
  readonly copyToLabel = input('to');
  /** Text of the copy button. */
  readonly copyLabel = input('Copy day');
  /** Text of the button that clears every day. */
  readonly clearLabel = input('Clear all');
  /** Name of the target option that selects Monday to Friday. */
  readonly weekdaysText = input('Weekdays');
  /** Name of the target option that selects Saturday and Sunday. */
  readonly weekendText = input('Weekend');
  /** Name of the target option that selects every other day. */
  readonly allOtherText = input('All other days');
  /** Text of the summary when nothing is available. */
  readonly emptySummary = input('No availability set');
  /** Words added to a locked cell's name. */
  readonly lockedText = input('locked');
  /** Accessible name of the empty corner of the grid. */
  readonly timeHeading = input('Time');
  /** Accessible name of a day header button; receives the day name. */
  readonly toggleDayLabel = input<(day: string) => string>(DEFAULT_TOGGLE_DAY);
  /** Describes the weekly total in the summary; receives minutes. */
  readonly totalText = input<(minutes: number) => string>(DEFAULT_TOTAL);
  /** Spoken after a change; receives the day name, the time span and whether it is now available. */
  readonly changeText = input<(day: string, span: string, available: boolean) => string>(DEFAULT_CHANGE);

  /** Emits the ranges after the user changes them (paint, toggle, copy, clear). */
  readonly changed = output<TngAvailRange[]>();

  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  private onChange: (v: TngAvailRange[]) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly lockedWord = computed(() => tngText(this.i18n, 'tng.availabilityGrid.lockedText', this.lockedText(), 'locked'));

  protected toggleDayText(day: string): string {
    const fn = this.toggleDayLabel();
    return fn === DEFAULT_TOGGLE_DAY ? this.i18n.tr('tng.availabilityGrid.toggleDayLabel', 'Toggle {day}', { day }) : fn(day);
  }

  protected totalString(minutes: number): string {
    const fn = this.totalText();
    return fn === DEFAULT_TOTAL ? this.i18n.tr('tng.availabilityGrid.totalText', '{hours} h per week', { hours: +(minutes / 60).toFixed(2) }) : fn(minutes);
  }

  private changeString(day: string, span: string, available: boolean): string {
    const fn = this.changeText();
    if (fn !== DEFAULT_CHANGE) return fn(day, span, available);
    return available
      ? this.i18n.tr('tng.availabilityGrid.changeAvailable', '{day} {span} available', { day, span })
      : this.i18n.tr('tng.availabilityGrid.changeUnavailable', '{day} {span} not available', { day, span });
  }

  protected readonly loc = computed(() => this.locale() || this.defaultLocale || 'en');
  protected readonly order = computed(() => {
    const ws = ((Math.trunc(this.weekStart()) % 7) + 7) % 7;
    return Array.from({ length: 7 }, (_, i) => (ws + i) % 7);
  });
  private readonly slotCount = computed(() => tngAvailSlotCount(this.step()));
  protected readonly rows = computed(() => {
    const step = this.step();
    const from = Math.max(0, Math.floor((tngAvailParseTime(this.dayStart()) ?? 0) / step));
    let to = Math.ceil((tngAvailParseTime(this.dayEnd()) ?? 1440) / step);
    to = Math.min(this.slotCount(), to);
    return to > from ? Array.from({ length: to - from }, (_, i) => from + i) : Array.from({ length: this.slotCount() }, (_, i) => i);
  });
  protected readonly rowHeight = computed(() => (this.step() >= 60 ? '1.9rem' : this.step() >= 30 ? '1.4rem' : this.step() >= 15 ? '1.1rem' : '0.9rem'));

  /** One boolean per weekday and time slot: the editable state. */
  protected readonly cells = linkedSignal<{ ranges: TngAvailRange[]; step: number }, boolean[][]>({
    source: () => ({ ranges: this.value(), step: this.step() }),
    computation: (src) => tngAvailRangesToCells(src.ranges, src.step),
  });
  protected readonly lockedCells = computed(() => (this.locked().length ? tngAvailRangesToCells(this.locked(), this.step()) : tngAvailEmptyCells(this.step())));
  protected readonly ranges = computed(() => tngAvailMergeRanges(this.value()));
  protected readonly totalMinutes = computed(() => tngAvailTotalMinutes(this.ranges()));

  protected readonly shortNames = computed(() => this.names('short'));
  protected readonly longNames = computed(() => this.names('long'));
  protected readonly summaryText = computed(() => tngAvailSummary(this.ranges(), this.shortNames(), this.order(), (m) => this.clock(m, true)));

  private names(width: 'short' | 'long'): string[] {
    const own = this.dayNames();
    if (own && own.length >= 7) return own.slice(0, 7).map(String);
    let f: Intl.DateTimeFormat;
    try {
      f = new Intl.DateTimeFormat(this.loc(), { weekday: width, timeZone: 'UTC' });
    } catch {
      f = new Intl.DateTimeFormat('en', { weekday: width, timeZone: 'UTC' });
    }
    // 2023-01-01 was a Sunday.
    return Array.from({ length: 7 }, (_, i) => f.format(new Date(Date.UTC(2023, 0, 1 + i, 12))));
  }

  private clock(minutes: number, minutesAlways: boolean): string {
    const h = this.hourFormat();
    const o: Intl.DateTimeFormatOptions = { timeZone: 'UTC', hour: h === 24 ? '2-digit' : 'numeric' };
    if (minutesAlways || minutes % 60) o.minute = '2-digit';
    if (h !== 'auto') o.hour12 = h === 12;
    try {
      return new Intl.DateTimeFormat(this.loc(), o).format(new Date(Date.UTC(2023, 0, 1, 0, Math.min(minutes, 1439))));
    } catch {
      return tngAvailFormatTime(minutes);
    }
  }

  protected timeLabel(slot: number): string {
    const m = slot * this.step();
    return m >= 1440 && this.hourFormat() === 24 ? '24:00' : this.clock(m % 1440, true);
  }

  protected hourLabel(slot: number): string {
    return this.clock(slot * this.step(), false);
  }

  // ----- selection state ---------------------------------------------------------------------------------------------

  protected readonly copySource = signal(1);
  protected readonly copyTarget = signal('weekdays');
  protected readonly announcement = signal('');
  private readonly focusPos = signal<Pos>({ c: 0, s: -1 });
  private readonly drag = signal<Preview | null>(null);
  private readonly kbAnchor = signal<Pos | null>(null);
  private anchor: Pos | null = null;
  private pending: Pending | null = null;
  private touchDragging = false;

  protected readonly roving = computed<Pos>(() => {
    const rows = this.rows();
    const f = this.focusPos();
    const s = f.s >= rows[0] && f.s <= rows[rows.length - 1] ? f.s : rows[0];
    return { c: Math.max(0, Math.min(6, f.c)), s };
  });

  /** The rectangle being painted or selected with the keyboard, with the value it would set. */
  protected readonly preview = computed<Preview | null>(() => {
    const d = this.drag();
    if (d) return d;
    const a = this.kbAnchor();
    if (!a) return null;
    const f = this.roving();
    return { c0: Math.min(a.c, f.c), c1: Math.max(a.c, f.c), s0: Math.min(a.s, f.s), s1: Math.max(a.s, f.s), on: !this.cells()[this.order()[a.c]][a.s] };
  });

  protected isPreview(c: number, s: number): boolean {
    const p = this.preview();
    return !!p && c >= p.c0 && c <= p.c1 && s >= p.s0 && s <= p.s1;
  }

  // ----- changes -----------------------------------------------------------------------------------------------------

  private commit(next: boolean[][], note?: string): void {
    const ranges = tngAvailCellsToRanges(next, this.step());
    const same = JSON.stringify(ranges) === JSON.stringify(tngAvailCellsToRanges(this.cells(), this.step()));
    if (same) return;
    this.cells.set(next);
    this.value.set(ranges);
    this.onChange(ranges);
    this.changed.emit(ranges);
    if (note) this.announcement.set(note);
  }

  private paint(p: { c0: number; c1: number; s0: number; s1: number }, on: boolean): void {
    const order = this.order();
    const days = order.slice(Math.min(p.c0, p.c1), Math.max(p.c0, p.c1) + 1);
    const next = tngAvailPaint(this.cells(), { days, from: Math.min(p.s0, p.s1), to: Math.max(p.s0, p.s1) }, on, this.lockedCells());
    const first = days[0];
    const span = `${this.timeLabel(Math.min(p.s0, p.s1))} – ${this.timeLabel(Math.max(p.s0, p.s1) + 1)}`;
    const dayText = days.length > 1 ? `${this.longNames()[first]} – ${this.longNames()[days[days.length - 1]]}` : this.longNames()[first];
    this.commit(next, this.changeString(dayText, span, on));
  }

  /** Copies every hour of one weekday (0 = Sunday) onto the given weekdays; locked cells are skipped. */
  copyDay(from: number, to: readonly number[]): void {
    if (this.isDisabled() || this.readonly()) return;
    this.commit(tngAvailCopyDay(this.cells(), from, to, this.lockedCells()), `${this.longNames()[from]} → ${to.filter((d) => d !== from).map((d) => this.longNames()[d]).join(', ')}`);
  }

  /** Makes every weekday unavailable (locked cells keep their state). */
  clearAll(): void {
    if (this.isDisabled() || this.readonly()) return;
    this.paint({ c0: 0, c1: 6, s0: 0, s1: this.slotCount() - 1 }, false);
  }

  /** Makes one weekday (0 = Sunday) unavailable. */
  clearDay(day: number): void {
    if (this.isDisabled() || this.readonly()) return;
    const c = this.order().indexOf(day);
    if (c >= 0) this.paint({ c0: c, c1: c, s0: 0, s1: this.slotCount() - 1 }, false);
  }

  protected toggleDay(day: number): void {
    if (this.isDisabled() || this.readonly()) return;
    const c = this.order().indexOf(day);
    const rows = this.rows();
    const all = rows.every((s) => this.cells()[day][s] || this.lockedCells()[day][s]);
    this.paint({ c0: c, c1: c, s0: rows[0], s1: rows[rows.length - 1] }, !all);
  }

  protected runCopy(): void {
    const src = this.copySource();
    const t = this.copyTarget();
    const all = [0, 1, 2, 3, 4, 5, 6];
    const to = t === 'weekdays' ? [1, 2, 3, 4, 5] : t === 'weekend' ? [0, 6] : t === 'all' ? all : [Number(t.slice(1))];
    this.copyDay(src, to.filter((d) => d !== src));
  }

  // ----- pointer -----------------------------------------------------------------------------------------------------

  private cellAt(el: EventTarget | Element | null): Pos | null {
    const cell = (el as Element | null)?.closest?.('[data-c][data-s]') as HTMLElement | null;
    return cell && this.host.nativeElement.contains(cell) ? { c: +cell.dataset['c']!, s: +cell.dataset['s']! } : null;
  }

  private cellFromPoint(x: number, y: number): Pos | null {
    return this.cellAt(this.host.nativeElement.ownerDocument.elementFromPoint(x, y));
  }

  private isLocked(p: Pos): boolean {
    return !!this.lockedCells()[this.order()[p.c]]?.[p.s];
  }

  private focusCell(p: Pos): void {
    this.focusPos.set(p);
    this.host.nativeElement.querySelector<HTMLElement>(`[data-c="${p.c}"][data-s="${p.s}"]`)?.focus({ preventScroll: true });
  }

  protected onPointerDown(e: PointerEvent): void {
    if (this.isDisabled() || this.readonly() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const cell = this.cellAt(e.target);
    if (!cell) return;
    this.onTouched();
    this.kbAnchor.set(null);
    if (e.shiftKey && this.anchor) {
      // Shift+click paints the rectangle from the last clicked cell with that cell's current state.
      e.preventDefault();
      const a = this.anchor;
      const on = this.cells()[this.order()[a.c]][a.s];
      this.paint({ c0: a.c, c1: cell.c, s0: a.s, s1: cell.s }, on);
      this.anchor = cell;
      this.focusCell(cell);
      return;
    }
    if (e.pointerType === 'touch') {
      this.cancelPending();
      this.pending = {
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        x: e.clientX,
        y: e.clientY,
        cell,
        timer: setTimeout(() => this.startDrag(cell, e.pointerId, true), 260),
      };
      return;
    }
    e.preventDefault();
    this.startDrag(cell, e.pointerId, false);
  }

  private startDrag(cell: Pos, pointerId: number, touch: boolean): void {
    this.cancelPending();
    if (this.isLocked(cell)) return;
    const on = !this.cells()[this.order()[cell.c]][cell.s];
    this.drag.set({ c0: cell.c, c1: cell.c, s0: cell.s, s1: cell.s, on });
    this.touchDragging = touch;
    this.focusCell(cell);
    try {
      this.host.nativeElement.querySelector<HTMLElement>('.tng-avail__grid')?.setPointerCapture(pointerId);
    } catch {
      /* the pointer may already be gone */
    }
  }

  protected onPointerMove(e: PointerEvent): void {
    const p = this.pending;
    if (p && p.pointerId === e.pointerId) {
      // A finger that moves before the hold completes is scrolling: leave it alone.
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) this.cancelPending();
      return;
    }
    const d = this.drag();
    if (!d) return;
    const cell = this.cellFromPoint(e.clientX, e.clientY);
    if (cell && (cell.c !== d.c1 || cell.s !== d.s1)) this.drag.set({ ...d, c1: cell.c, s1: cell.s });
  }

  protected onPointerUp(e: PointerEvent): void {
    const p = this.pending;
    if (p && p.pointerId === e.pointerId) {
      // A quick tap on touch toggles the one cell.
      this.cancelPending();
      if (!this.isLocked(p.cell)) {
        this.paint({ c0: p.cell.c, c1: p.cell.c, s0: p.cell.s, s1: p.cell.s }, !this.cells()[this.order()[p.cell.c]][p.cell.s]);
        this.anchor = p.cell;
        this.focusCell(p.cell);
      }
      return;
    }
    const d = this.drag();
    if (!d) return;
    this.drag.set(null);
    this.touchDragging = false;
    this.releaseCapture(e.pointerId);
    this.paint(d, d.on);
    this.anchor = { c: d.c1, s: d.s1 };
    this.focusCell(this.anchor);
  }

  protected cancelDrag(): void {
    this.cancelPending();
    if (this.drag()) this.drag.set(null);
    this.touchDragging = false;
  }

  private releaseCapture(id: number): void {
    try {
      const g = this.host.nativeElement.querySelector<HTMLElement>('.tng-avail__grid');
      if (g?.hasPointerCapture?.(id)) g.releasePointerCapture(id);
    } catch {
      /* already released */
    }
  }

  private cancelPending(): void {
    if (this.pending?.timer) clearTimeout(this.pending.timer);
    this.pending = null;
  }

  protected onTouchMove(e: TouchEvent): void {
    if (this.touchDragging && e.cancelable) e.preventDefault();
  }

  protected onContextMenu(e: Event): void {
    if (this.pending || this.touchDragging) e.preventDefault();
  }

  protected onFocusIn(e: FocusEvent): void {
    const p = this.cellAt(e.target);
    if (p && (p.c !== this.focusPos().c || p.s !== this.focusPos().s)) this.focusPos.set(p);
  }

  // ----- keyboard ----------------------------------------------------------------------------------------------------

  protected onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      if (this.drag() || this.kbAnchor()) {
        e.preventDefault();
        this.cancelDrag();
        this.kbAnchor.set(null);
      }
      return;
    }
    const cur = this.roving();
    const rows = this.rows();
    const first = rows[0];
    const last = rows[rows.length - 1];
    const perHour = Math.max(1, Math.round(60 / this.step()));
    let next: Pos | null = null;
    switch (e.key) {
      case 'ArrowLeft': next = { c: Math.max(0, cur.c - 1), s: cur.s }; break;
      case 'ArrowRight': next = { c: Math.min(6, cur.c + 1), s: cur.s }; break;
      case 'ArrowUp': next = { c: cur.c, s: Math.max(first, cur.s - 1) }; break;
      case 'ArrowDown': next = { c: cur.c, s: Math.min(last, cur.s + 1) }; break;
      case 'PageUp': next = { c: cur.c, s: Math.max(first, cur.s - perHour) }; break;
      case 'PageDown': next = { c: cur.c, s: Math.min(last, cur.s + perHour) }; break;
      case 'Home': next = { c: cur.c, s: first }; break;
      case 'End': next = { c: cur.c, s: last }; break;
      case ' ':
      case 'Enter':
        if (this.isDisabled() || this.readonly()) return;
        e.preventDefault();
        this.activate(cur);
        return;
      default:
        return;
    }
    e.preventDefault();
    if (e.shiftKey && !this.isDisabled() && !this.readonly()) {
      if (!this.kbAnchor()) this.kbAnchor.set(cur);
    } else {
      this.kbAnchor.set(null);
    }
    this.focusCell(next);
  }

  private activate(cur: Pos): void {
    const a = this.kbAnchor();
    if (a) {
      const p = this.preview()!;
      this.kbAnchor.set(null);
      this.paint(p, p.on);
    } else if (!this.isLocked(cur)) {
      this.paint({ c0: cur.c, c1: cur.c, s0: cur.s, s1: cur.s }, !this.cells()[this.order()[cur.c]][cur.s]);
    }
    this.anchor = cur;
  }

  constructor() {
    this.destroyRef.onDestroy(() => this.cancelPending());
  }

  writeValue(v: unknown): void {
    this.value.set(Array.isArray(v) ? (v as TngAvailRange[]) : []);
  }
  registerOnChange(fn: (v: TngAvailRange[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
}
