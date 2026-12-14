import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  numberAttribute,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
  DestroyRef,
  inject,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n } from '../i18n/i18n';

export interface TngSliderChange {
  originalEvent: Event | null;
  value: number | [number, number];
}

/**
 * A slider. A number model for a single handle; with `range` the model is `[low, high]`.
 * Keyboard: arrows step, PageUp/PageDown step by ten, Home and End jump to the ends.
 *
 * @example
 * ```html
 * <tng-slider [(ngModel)]="opacity" [min]="0" [max]="1" [step]="0.1" />
 * ```
 */
@Component({
  selector: 'tng-slider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './slider.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngSlider), multi: true }],
  host: {
    class: 'tng-slider',
    '[class.tng-slider--vertical]': 'vertical()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
  },
  template: `
    <div #track class="tng-slider__track" (pointerdown)="onTrackDown($event)">
      <div class="tng-slider__fill" [style]="fillStyle()"></div>
      @for (h of handles(); track h.index) {
        <span
          class="tng-slider__handle"
          role="slider"
          [class.tng-slider__handle--active]="active() === h.index"
          [style]="h.style"
          [attr.tabindex]="isDisabled() ? -1 : 0"
          [attr.aria-valuemin]="h.min"
          [attr.aria-valuemax]="h.max"
          [attr.aria-valuenow]="h.value"
          [attr.aria-orientation]="vertical() ? 'vertical' : 'horizontal'"
          [attr.aria-disabled]="isDisabled() || null"
          [attr.aria-label]="handleLabel(h.index)"
          (keydown)="onKey($event, h.index)"
          (pointerdown)="onHandleDown($event, h.index)"
          (focus)="active.set(h.index)"
          (blur)="onBlur()"
        ></span>
      }
    </div>
  `,
})
export class TngSlider implements ControlValueAccessor {
  private dragOff: (() => void) | null = null;
  private readonly dragCleanup = inject(DestroyRef).onDestroy(() => this.dragOff?.());
  private readonly trackRef = viewChild.required<ElementRef<HTMLElement>>('track');

  /** Lowest selectable value. */
  readonly min = input(0, { transform: numberAttribute });
  /** Highest selectable value. */
  readonly max = input(100, { transform: numberAttribute });
  /** Increment between selectable values. */
  readonly step = input(1, { transform: numberAttribute });
  /** Two handles; the model is `[low, high]`. */
  readonly range = input(false, { transform: booleanAttribute });
  /** Lays the slider out vertically instead of horizontally. */
  readonly vertical = input(false, { transform: booleanAttribute });
  /** Disables the control and blocks user interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Stretches the control to the full width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** Accessible name announced by screen readers. */
  readonly ariaLabel = input<string>();

  /** Fires while dragging or on key presses. */
  readonly sliding = output<TngSliderChange>();
  /** Fires when a change is committed (pointer released, key pressed). */
  readonly changed = output<TngSliderChange>();

  private readonly i18n = inject(TngI18n);

  /** The accessible name of a handle: the name of the slider, with minimum or maximum added on a range. */
  protected handleLabel(index: number): string | null {
    const name = this.ariaLabel();
    if (!name) return null;
    if (!this.range()) return name;
    return index === 0
      ? this.i18n.tr('tng.slider.minimum', '{label} minimum', { label: name })
      : this.i18n.tr('tng.slider.maximum', '{label} maximum', { label: name });
  }

  protected readonly model = signal<number | [number, number]>(0);
  protected readonly active = signal(-1);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  private onModelChange: (v: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  private readonly pair = computed<[number, number]>(() => {
    const m = this.model();
    const lo = this.clamp(Array.isArray(m) ? m[0] : this.min());
    const hi = this.clamp(Array.isArray(m) ? m[1] : (m ?? this.min()));
    return Array.isArray(m) ? [Math.min(lo, hi), Math.max(lo, hi)] : [this.min(), this.clamp(m)];
  });

  private pct(v: number): number {
    const span = this.max() - this.min();
    return span <= 0 ? 0 : ((v - this.min()) / span) * 100;
  }

  protected readonly handles = computed(() => {
    const [lo, hi] = this.pair();
    const vals = this.range() ? [lo, hi] : [hi];
    const v = this.vertical();
    return vals.map((value, i) => {
      const p = this.pct(value);
      const min = this.range() && i === 1 ? lo : this.min();
      const max = this.range() && i === 0 ? hi : this.max();
      return { index: i, value, min, max, style: v ? `bottom:${p}%` : `left:${p}%` };
    });
  });

  protected readonly fillStyle = computed(() => {
    const [lo, hi] = this.pair();
    const a = this.range() ? this.pct(lo) : 0;
    const b = this.pct(hi);
    return this.vertical() ? `bottom:${a}%;height:${b - a}%` : `left:${a}%;width:${b - a}%`;
  });

  private clamp(v: number): number {
    const n = Number(v);
    return isNaN(n) ? this.min() : Math.min(this.max(), Math.max(this.min(), n));
  }

  private snap(v: number): number {
    const s = this.step() > 0 ? this.step() : 1;
    const snapped = this.min() + Math.round((v - this.min()) / s) * s;
    const decimals = (String(s).split('.')[1] ?? '').length;
    return this.clamp(Number(snapped.toFixed(decimals)));
  }

  writeValue(v: unknown): void {
    if (Array.isArray(v)) this.model.set([Number(v[0]), Number(v[1])]);
    else this.model.set(v === null || v === undefined ? this.min() : Number(v));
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

  private commit(index: number, value: number, e: Event | null, final: boolean): void {
    const [lo, hi] = this.pair();
    let next: number | [number, number];
    if (this.range()) {
      next = index === 0 ? [Math.min(value, hi), hi] : [lo, Math.max(value, lo)];
    } else next = value;
    const prev = this.model();
    const same = Array.isArray(next) && Array.isArray(prev) ? next[0] === prev[0] && next[1] === prev[1] : next === prev;
    if (!same) {
      this.model.set(next);
      this.onModelChange(next);
      this.sliding.emit({ originalEvent: e, value: next });
    }
    if (final) this.changed.emit({ originalEvent: e, value: next });
  }

  private valueAt(e: PointerEvent): number {
    const r = this.trackRef().nativeElement.getBoundingClientRect();
    const frac = this.vertical() ? 1 - (e.clientY - r.top) / (r.height || 1) : (e.clientX - r.left) / (r.width || 1);
    return this.snap(this.min() + Math.min(1, Math.max(0, frac)) * (this.max() - this.min()));
  }

  private nearest(v: number): number {
    if (!this.range()) return 0;
    const [lo, hi] = this.pair();
    if (v <= lo) return 0;
    if (v >= hi) return 1;
    return v - lo <= hi - v ? 0 : 1;
  }

  protected onTrackDown(e: PointerEvent): void {
    if (this.isDisabled() || (e.target as HTMLElement).classList.contains('tng-slider__handle')) return;
    e.preventDefault();
    const v = this.valueAt(e);
    const i = this.nearest(v);
    this.commit(i, v, e, false);
    this.drag(i);
  }

  protected onHandleDown(e: PointerEvent, index: number): void {
    if (this.isDisabled()) return;
    e.preventDefault();
    this.drag(index);
  }

  private drag(index: number): void {
    const el = this.trackRef().nativeElement;
    const handle = el.querySelectorAll<HTMLElement>('.tng-slider__handle')[index];
    handle?.focus();
    this.active.set(index);
    const doc = el.ownerDocument;
    this.dragOff?.();
    const move = (ev: PointerEvent) => {
      const v = this.valueAt(ev);
      this.commit(index, v, ev, false);
    };
    const off = () => {
      doc.removeEventListener('pointermove', move);
      doc.removeEventListener('pointerup', up);
      doc.removeEventListener('pointercancel', up);
      this.dragOff = null;
    };
    const up = (ev: PointerEvent) => {
      off();
      this.changed.emit({ originalEvent: ev, value: this.model() });
    };
    this.dragOff = off;
    doc.addEventListener('pointermove', move);
    doc.addEventListener('pointerup', up);
    doc.addEventListener('pointercancel', up);
  }

  protected onKey(e: KeyboardEvent, index: number): void {
    if (this.isDisabled()) return;
    const [lo, hi] = this.pair();
    const cur = this.range() ? (index === 0 ? lo : hi) : hi;
    const s = this.step() > 0 ? this.step() : 1;
    let next: number;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        next = cur + s;
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        next = cur - s;
        break;
      case 'PageUp':
        next = cur + s * 10;
        break;
      case 'PageDown':
        next = cur - s * 10;
        break;
      case 'Home':
        next = this.min();
        break;
      case 'End':
        next = this.max();
        break;
      default:
        return;
    }
    e.preventDefault();
    this.commit(index, this.snap(next), e, true);
  }
}
