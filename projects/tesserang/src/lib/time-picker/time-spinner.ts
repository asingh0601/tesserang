import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { tngSecondsToTime, tngTimeToSeconds, TngTimeParts } from './time-utils';

type Kind = 'h' | 'm' | 's' | 'p';

const hourFormatAttr = (v: unknown): 12 | 24 => (+(v as number) === 12 ? 12 : 24);

/** Wraps `v` into `0..mod-1` after moving one step in `dir`, snapping to multiples of `step`. */
function cycle(v: number, dir: 1 | -1, step: number, mod: number, extra = 0): number {
  const s = Math.max(1, step);
  const next = dir > 0 ? (Math.floor(v / s) + 1) * s : (Math.ceil(v / s) - 1) * s;
  const n = next + dir * extra * s;
  return ((n % mod) + mod) % mod;
}

/**
 * The spinner columns of a time picker (hours, minutes, optional seconds, AM/PM) with up and down buttons and
 * keyboard support. Used inside `tng-time-picker` and `tng-datepicker`; it holds a time on a 24 hour clock.
 * Keyboard on a column: ArrowUp and ArrowDown step, PageUp and PageDown take a bigger step, Home and End jump to
 * the limits, digits type a value, A and P set AM and PM, ArrowLeft and ArrowRight move between columns.
 *
 * @example
 * ```html
 * <tng-time-spinner />
 * ```
 */
@Component({
  selector: 'tng-time-spinner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './time-picker.scss',
  host: { class: 'tng-time', role: 'group', '[attr.aria-label]': 'groupText()', '[class.tng-disabled]': 'disabled()' },
  template: `
    @for (k of kinds(); track k) {
      @if (k === 'm' || k === 's') {
        <span class="tng-time__sep" aria-hidden="true">:</span>
      }
      <div class="tng-time__col" [class.tng-time__col--p]="k === 'p'">
        <button
          type="button"
          class="tng-time__btn"
          tabindex="-1"
          [disabled]="disabled()"
          [attr.aria-label]="incrementText() + ' ' + label(k)"
          (click)="bump(k, 1)"
        >
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 10l4.5-4.5L12.5 10" /></svg>
        </button>
        <div
          class="tng-time__val"
          role="spinbutton"
          data-tng-spin
          [attr.data-kind]="k"
          [attr.tabindex]="disabled() ? -1 : 0"
          [attr.aria-label]="label(k)"
          [attr.aria-valuemin]="min(k)"
          [attr.aria-valuemax]="max(k)"
          [attr.aria-valuenow]="now(k)"
          [attr.aria-valuetext]="text(k)"
          [attr.aria-disabled]="disabled() || null"
          (keydown)="onKey($event, k)"
          (blur)="buf = ''"
        >{{ text(k) }}</div>
        <button
          type="button"
          class="tng-time__btn"
          tabindex="-1"
          [disabled]="disabled()"
          [attr.aria-label]="decrementText() + ' ' + label(k)"
          (click)="bump(k, -1)"
        >
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6" /></svg>
        </button>
      </div>
    }
  `,
})
export class TngTimeSpinner {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The time shown and edited, on a 24 hour clock. Two-way bindable. */
  readonly time = model<TngTimeParts>({ h: 0, m: 0, s: 0 });
  /** 12 or 24 hour clock. With 12 an AM/PM column is shown. */
  readonly hourFormat = input<12 | 24, unknown>(24, { transform: hourFormatAttr });
  /** Shows a seconds column. */
  readonly showSeconds = input(false, { transform: booleanAttribute });
  /** Hour step of the up and down buttons. */
  readonly stepHour = input(1, { transform: numberAttribute });
  /** Minute step of the up and down buttons. */
  readonly stepMinute = input(1, { transform: numberAttribute });
  /** Second step of the up and down buttons. */
  readonly stepSecond = input(1, { transform: numberAttribute });
  /** Earliest time, in seconds since midnight. */
  readonly minSeconds = input<number | null>(null);
  /** Latest time, in seconds since midnight. */
  readonly maxSeconds = input<number | null>(null);
  /** Disables the spinner. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Accessible name of the whole group. */
  readonly groupLabel = input('Time');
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
  /** Accessible prefix of the up buttons. */
  readonly incrementLabel = input('Increase');
  /** Accessible prefix of the down buttons. */
  readonly decrementLabel = input('Decrease');

  private readonly i18n = inject(TngI18n);
  protected readonly groupText = computed(() => tngText(this.i18n, 'tng.timeSpinner.groupLabel', this.groupLabel(), 'Time'));
  protected readonly incrementText = computed(() => tngText(this.i18n, 'tng.timeSpinner.incrementLabel', this.incrementLabel(), 'Increase'));
  protected readonly decrementText = computed(() => tngText(this.i18n, 'tng.timeSpinner.decrementLabel', this.decrementLabel(), 'Decrease'));

  protected buf = '';
  private bufKind: Kind | null = null;

  protected readonly kinds = computed<Kind[]>(() => {
    const k: Kind[] = ['h', 'm'];
    if (this.showSeconds()) k.push('s');
    if (this.hourFormat() === 12) k.push('p');
    return k;
  });

  protected label(k: Kind): string {
    return k === 'h'
      ? tngText(this.i18n, 'tng.timeSpinner.hourLabel', this.hourLabel(), 'Hours')
      : k === 'm'
        ? tngText(this.i18n, 'tng.timeSpinner.minuteLabel', this.minuteLabel(), 'Minutes')
        : k === 's'
          ? tngText(this.i18n, 'tng.timeSpinner.secondLabel', this.secondLabel(), 'Seconds')
          : tngText(this.i18n, 'tng.timeSpinner.meridiemLabel', this.meridiemLabel(), 'AM or PM');
  }

  protected min(k: Kind): number {
    return k === 'h' && this.hourFormat() === 12 ? 1 : 0;
  }
  protected max(k: Kind): number {
    return k === 'h' ? (this.hourFormat() === 12 ? 12 : 23) : k === 'p' ? 1 : 59;
  }
  protected now(k: Kind): number {
    const t = this.time();
    if (k === 'h') return this.hourFormat() === 12 ? t.h % 12 || 12 : t.h;
    return k === 'm' ? t.m : k === 's' ? t.s : t.h >= 12 ? 1 : 0;
  }
  protected text(k: Kind): string {
    if (k === 'p') return this.time().h >= 12 ? tngText(this.i18n, 'tng.timeSpinner.pmLabel', this.pmLabel(), 'PM') : tngText(this.i18n, 'tng.timeSpinner.amLabel', this.amLabel(), 'AM');
    return String(this.now(k)).padStart(2, '0');
  }

  private constrain(p: TngTimeParts): TngTimeParts {
    const mn = this.minSeconds();
    const mx = this.maxSeconds();
    const t = tngTimeToSeconds(p);
    if (mn !== null && t < mn) return tngSecondsToTime(mn);
    if (mx !== null && t > mx) return tngSecondsToTime(mx);
    return p;
  }

  private apply(p: TngTimeParts): void {
    const c = this.constrain(p);
    const t = this.time();
    if (c.h !== t.h || c.m !== t.m || c.s !== t.s) this.time.set(c);
  }

  /** Sets one field to a displayed value (a 12 hour clock hour keeps the current AM or PM). */
  private setField(k: Kind, n: number): void {
    const t = this.time();
    if (k === 'h') {
      this.apply({ ...t, h: this.hourFormat() === 12 ? (n % 12) + (t.h >= 12 ? 12 : 0) : n });
    } else if (k === 'm') this.apply({ ...t, m: n });
    else if (k === 's') this.apply({ ...t, s: n });
    else this.apply({ ...t, h: (t.h % 12) + (n ? 12 : 0) });
  }

  /** Moves a column up (1) or down (-1) by its step; `pages` takes extra steps (PageUp and PageDown). */
  protected bump(k: Kind, dir: 1 | -1, pages = 0): void {
    const t = this.time();
    if (k === 'p') {
      this.apply({ ...t, h: (t.h + 12) % 24 });
    } else if (k === 'h') {
      if (this.hourFormat() === 12) {
        const n = cycle(t.h % 12, dir, this.stepHour(), 12, pages * 2);
        this.apply({ ...t, h: n + (t.h >= 12 ? 12 : 0) });
      } else {
        this.apply({ ...t, h: cycle(t.h, dir, this.stepHour(), 24, pages * 2) });
      }
    } else if (k === 'm') {
      this.apply({ ...t, m: cycle(t.m, dir, this.stepMinute(), 60, pages * 4) });
    } else {
      this.apply({ ...t, s: cycle(t.s, dir, this.stepSecond(), 60, pages * 4) });
    }
  }

  private typeDigit(k: Kind, d: string): void {
    const max = this.max(k);
    const min = this.min(k);
    let nb = (this.bufKind === k ? this.buf : '') + d;
    if (+nb > max) nb = d;
    const n = Math.max(min, Math.min(max, +nb));
    this.setField(k, n);
    this.bufKind = k;
    this.buf = nb.length >= 2 || +nb * 10 > max ? '' : nb;
  }

  protected onKey(e: KeyboardEvent, k: Kind): void {
    if (this.disabled() || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key;
    let handled = true;
    if (key === 'ArrowUp') this.bump(k, 1);
    else if (key === 'ArrowDown') this.bump(k, -1);
    else if (key === 'PageUp') this.bump(k, 1, 1);
    else if (key === 'PageDown') this.bump(k, -1, 1);
    else if (key === 'Home') this.setField(k, k === 'p' ? 0 : this.min(k));
    else if (key === 'End') this.setField(k, this.max(k));
    else if (key >= '0' && key <= '9' && k !== 'p') this.typeDigit(k, key);
    else if (key === 'Backspace' || key === 'Delete') this.buf = '';
    else if (/^[ap]$/i.test(key) && this.hourFormat() === 12) this.setField('p', key.toLowerCase() === 'p' ? 1 : 0);
    else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const cols = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-tng-spin]'));
      const i = cols.indexOf(e.target as HTMLElement);
      cols[i + (key === 'ArrowRight' ? 1 : -1)]?.focus();
    } else handled = false;
    if (handled) e.preventDefault();
    if (key !== 'Backspace' && key !== 'Delete' && !(key >= '0' && key <= '9')) {
      this.buf = '';
      this.bufKind = null;
    }
  }

  /** Moves focus to the first column. */
  focus(): void {
    this.host.nativeElement.querySelector<HTMLElement>('[data-tng-spin]')?.focus();
  }
}
