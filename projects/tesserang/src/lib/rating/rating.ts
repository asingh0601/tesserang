import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';

export interface TngRatingChange {
  originalEvent: Event | null;
  value: number;
}

const STAR = 'M12 2.8l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.7l-5.9 3.1 1.2-6.5L2.5 9.7l6.6-.9z';

/**
 * A star rating. The model is a number from 0 to `stars` (halves with `allowHalf`).
 * Keyboard: arrows change the value, Home and End jump, Delete or Backspace clears when `showClear` is set.
 *
 * @example
 * ```html
 * <tng-rating [(ngModel)]="score" [allowHalf]="true" [showClear]="true" />
 * ```
 */
@Component({
  selector: 'tng-rating',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngTextPipe],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngRating), multi: true }],
  host: {
    class: 'tng-rating',
    role: 'slider',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-rating--readonly]': 'readonly()',
    '[attr.tabindex]': 'isDisabled() ? -1 : 0',
    '[attr.aria-valuemin]': '0',
    '[attr.aria-valuemax]': 'stars()',
    '[attr.aria-valuenow]': 'shown()',
    '[attr.aria-valuetext]': 'valueText()',
    '[attr.aria-readonly]': 'readonly() || null',
    '[attr.aria-disabled]': 'isDisabled() || null',
    '[attr.aria-label]': 'nameText()',
    '(keydown)': 'onKey($event)',
    '(blur)': 'onTouched()',
    '(mouseleave)': 'hover.set(null)',
  },
  template: `
    @if (showClear() && !readonly() && !isDisabled() && value() > 0) {
      <button type="button" class="tng-rating__clear" tabindex="-1" [attr.aria-label]="clearLabel() | tngText: 'tng.rating.clearLabel' : 'Clear rating'" (click)="clear($event)">
        <svg viewBox="0 0 16 16" width="14" height="14"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
      </button>
    }
    @for (s of starList(); track s) {
      <span class="tng-rating__star" (mousemove)="onMove($event, s)" (click)="onPick($event, s)">
        <svg viewBox="0 0 24 24" class="tng-rating__base"><path [attr.d]="path" /></svg>
        <span class="tng-rating__fill" [style.width.%]="fillOf(s)">
          <svg viewBox="0 0 24 24" [style.width.em]="1.5" class="tng-rating__on"><path [attr.d]="path" /></svg>
        </span>
      </span>
    }
  `,
  styles: `
    .tng-rating {
      display: inline-flex;
      flex-wrap: wrap;
      max-width: 100%;
      align-items: center;
      gap: 0.15rem;
      font-size: 1.5rem;
      color: var(--tng-warning);
      border-radius: var(--tng-radius-sm);
      outline: none;
      vertical-align: middle;
    }
    .tng-rating:focus-visible {
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .tng-rating__star {
      position: relative;
      display: inline-block;
      width: 1.5em;
      height: 1.5em;
      cursor: pointer;
    }
    .tng-rating--readonly .tng-rating__star,
    .tng-rating.tng-disabled .tng-rating__star {
      cursor: default;
    }
    .tng-rating__base {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      fill: none;
      stroke: color-mix(in srgb, var(--tng-text-muted) 70%, transparent);
      stroke-width: 1.6;
      stroke-linejoin: round;
    }
    .tng-rating__fill {
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      overflow: hidden;
      pointer-events: none;
    }
    .tng-rating__on {
      height: 100%;
      max-width: none;
      fill: currentColor;
      stroke: currentColor;
      stroke-width: 1.6;
      stroke-linejoin: round;
    }
    .tng-rating__clear {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.5rem;
      height: 1.5rem;
      border: 0;
      border-radius: 50%;
      background: none;
      color: var(--tng-text-muted);
      cursor: pointer;
      margin-inline-end: 0.15rem;
    }
    .tng-rating__clear:hover {
      color: var(--tng-danger);
    }
    .tng-rating.tng-disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .tng-rating.tng-invalid:not(:focus-visible) {
      outline: 1px solid var(--tng-danger);
      outline-offset: 2px;
    }
  `,
})
export class TngRating implements ControlValueAccessor {

  /** Number of stars shown (default 5). */
  readonly stars = input(5, { transform: numberAttribute });
  /** Lets a click on the left half of a star give a half value. */
  readonly allowHalf = input(false, { transform: booleanAttribute });
  /** Shows the rating without allowing changes when true. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control when true. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid when true. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Shows a button that resets the value to 0. */
  readonly showClear = input(false, { transform: booleanAttribute });
  /** Accessible label of the button that clears the rating. */
  readonly clearLabel = input('Clear rating');
  /** Accessible name of the rating. */
  readonly ariaLabel = input<string>();

  /** Emits the new rating when the user changes it. */
  readonly changed = output<TngRatingChange>();

  private readonly i18n = inject(TngI18n);
  protected readonly nameText = computed(() => this.ariaLabel() || tngText(this.i18n, 'tng.rating.ariaLabel', undefined, 'Rating'));
  protected readonly valueText = computed(() => tngText(this.i18n, 'tng.rating.valueText', undefined, '{value} of {max}', { value: this.shown(), max: this.stars() }));
  protected readonly path = STAR;
  protected readonly value = signal(0);
  protected readonly hover = signal<number | null>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  /** The value kept inside 0..stars for ARIA (a model written from outside can be out of range). */
  protected readonly shown = computed(() => Math.min(Math.max(this.value(), 0), Math.max(this.stars(), 0)));
  /** At most 100 stars are drawn, so an absurd or infinite `stars` cannot freeze the page. */
  protected readonly starList = computed(() => Array.from({ length: Math.min(100, Math.max(0, this.stars())) || 0 }, (_, i) => i + 1));

  private onModelChange: (v: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

  protected fillOf(star: number): number {
    const v = this.hover() ?? this.value();
    return Math.max(0, Math.min(1, v - (star - 1))) * 100;
  }

  private interactive(): boolean {
    return !this.readonly() && !this.isDisabled();
  }

  private valueFrom(e: MouseEvent, star: number): number {
    if (!this.allowHalf()) return star;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const rtl = getComputedStyle(e.currentTarget as HTMLElement).direction === 'rtl';
    const left = rtl ? e.clientX > r.left + r.width / 2 : e.clientX < r.left + r.width / 2;
    return left ? star - 0.5 : star;
  }

  protected onMove(e: MouseEvent, star: number): void {
    if (this.interactive()) this.hover.set(this.valueFrom(e, star));
  }

  protected onPick(e: MouseEvent, star: number): void {
    if (!this.interactive()) return;
    const v = this.valueFrom(e, star);
    this.set(v === this.value() ? 0 : v, e);
  }

  protected clear(e: Event): void {
    e.stopPropagation();
    this.set(0, e);
  }

  private set(v: number, e: Event | null): void {
    const next = Math.max(0, Math.min(this.stars(), v));
    this.value.set(next);
    this.onModelChange(next);
    this.changed.emit({ originalEvent: e, value: next });
  }

  protected onKey(e: KeyboardEvent): void {
    if (!this.interactive()) return;
    const step = this.allowHalf() ? 0.5 : 1;
    const cur = this.value();
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        e.preventDefault();
        this.set(cur + step, e);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        e.preventDefault();
        this.set(cur - step, e);
        break;
      case 'Home':
        e.preventDefault();
        this.set(0, e);
        break;
      case 'End':
        e.preventDefault();
        this.set(this.stars(), e);
        break;
      case 'Delete':
      case 'Backspace':
        if (this.showClear()) {
          e.preventDefault();
          this.set(0, e);
        }
        break;
    }
  }

  writeValue(v: unknown): void {
    const n = Number(v);
    this.value.set(isNaN(n) ? 0 : n);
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
}
