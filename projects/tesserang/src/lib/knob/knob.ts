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

export interface TngKnobChange {
  originalEvent: Event | null;
  value: number;
}

const START = 225; // degrees, measured clockwise from 12 o'clock
const SWEEP = 270;

/**
 * A circular value dial. Drag around the ring (or use arrow keys) to change the value; the model is a number.
 *
 * @example
 * ```html
 * <tng-knob [(ngModel)]="temp" [min]="-20" [max]="40" [size]="120" valueTemplate="{value}°C" />
 * ```
 */
@Component({
  selector: 'tng-knob',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngKnob), multi: true }],
  host: {
    class: 'tng-knob',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
  },
  template: `
    <svg
      #svg
      class="tng-knob__svg"
      role="slider"
      [attr.viewBox]="'0 0 ' + size() + ' ' + size()"
      [attr.tabindex]="isDisabled() ? -1 : 0"
      [attr.aria-valuemin]="min()"
      [attr.aria-valuemax]="max()"
      [attr.aria-valuenow]="value()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-readonly]="readonly() || null"
      [attr.aria-disabled]="isDisabled() || null"
      (pointerdown)="onDown($event)"
      (keydown)="onKey($event)"
      (blur)="onTouched()"
    >
      <path class="tng-knob__range" [attr.d]="rangePath()" [attr.stroke-width]="strokeWidth()" fill="none" stroke-linecap="round" />
      @if (frac() > 0) {
        <path class="tng-knob__value" [attr.d]="valuePath()" [attr.stroke-width]="strokeWidth()" fill="none" stroke-linecap="round" [style.stroke]="valueColor()" />
      }
      @if (showValue()) {
        <text class="tng-knob__text" [attr.x]="size() / 2" [attr.y]="size() / 2" text-anchor="middle" dominant-baseline="central" [style.font-size.px]="size() * 0.2">{{ label() }}</text>
      }
    </svg>
  `,
  styles: `
    .tng-knob {
      display: inline-block;
      vertical-align: middle;
      touch-action: none;
      color: var(--tng-text);
    }
    .tng-knob__svg {
      width: 100%;
      height: 100%;
      overflow: visible;
      cursor: pointer;
      border-radius: 50%;
      outline: none;
    }
    .tng-knob__svg:focus-visible {
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .tng-knob__range {
      stroke: color-mix(in srgb, var(--tng-text) 16%, var(--tng-surface));
    }
    .tng-knob__value {
      stroke: var(--tng-primary);
      transition: stroke var(--tng-transition);
    }
    .tng-knob__text {
      fill: currentColor;
      font-family: var(--tng-font);
      font-weight: 600;
      pointer-events: none;
    }
    .tng-knob.tng-disabled {
      opacity: 0.5;
    }
    .tng-knob.tng-disabled .tng-knob__svg {
      cursor: not-allowed;
    }
    .tng-knob.tng-invalid .tng-knob__value {
      stroke: var(--tng-danger);
    }
  `,
})
export class TngKnob implements ControlValueAccessor {
  private dragOff: (() => void) | null = null;
  private readonly dragCleanup = inject(DestroyRef).onDestroy(() => this.dragOff?.());
  private readonly svg = viewChild.required<ElementRef<SVGElement>>('svg');

  /** Smallest value of the knob. */
  readonly min = input(0, { transform: numberAttribute });
  /** Largest value of the knob. */
  readonly max = input(100, { transform: numberAttribute });
  /** Amount the value changes per keyboard step. */
  readonly step = input(1, { transform: numberAttribute });
  /** Diameter in px. */
  readonly size = input(100, { transform: numberAttribute });
  /** Width of the arc in px. */
  readonly strokeWidth = input(12, { transform: numberAttribute });
  /** Shows the value text in the centre. */
  readonly showValue = input(true, { transform: booleanAttribute });
  /** Text for the centre; `{value}` is replaced by the number. */
  readonly valueTemplate = input('{value}');
  /** CSS colour for the value arc; defaults to the primary colour. */
  readonly valueColor = input<string>();
  /** Makes the control read-only: the value shows but cannot be changed. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so it cannot be focused or changed. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Accessible name announced by screen readers. */
  readonly ariaLabel = input<string>();

  /** Emits the new value when the user changes it. */
  readonly changed = output<TngKnobChange>();

  protected readonly value = signal(0);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  private onModelChange: (v: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

  protected readonly frac = computed(() => {
    const span = this.max() - this.min();
    return span <= 0 ? 0 : Math.max(0, Math.min(1, (this.value() - this.min()) / span));
  });
  protected readonly label = computed(() => this.valueTemplate().replace('{value}', String(this.value())));

  private point(deg: number): { x: number; y: number } {
    const c = this.size() / 2;
    const r = (this.size() - this.strokeWidth()) / 2;
    const a = (deg * Math.PI) / 180;
    return { x: c + r * Math.sin(a), y: c - r * Math.cos(a) };
  }
  private arc(from: number, to: number): string {
    const r = (this.size() - this.strokeWidth()) / 2;
    const a = this.point(from);
    const b = this.point(to);
    const large = to - from > 180 ? 1 : 0;
    return `M ${a.x} ${a.y} A ${r} ${r} 0 ${large} 1 ${b.x} ${b.y}`;
  }
  protected readonly rangePath = computed(() => this.arc(START, START + SWEEP - 0.01));
  protected readonly valuePath = computed(() => this.arc(START, START + Math.max(0.01, this.frac() * SWEEP)));

  private snap(v: number): number {
    const s = this.step() > 0 ? this.step() : 1;
    const n = this.min() + Math.round((v - this.min()) / s) * s;
    const decimals = (String(s).split('.')[1] ?? '').length;
    return Math.max(this.min(), Math.min(this.max(), Number(n.toFixed(decimals))));
  }

  private set(v: number, e: Event | null): void {
    const next = this.snap(v);
    if (next === this.value()) return;
    this.value.set(next);
    this.onModelChange(next);
    this.changed.emit({ originalEvent: e, value: next });
  }

  private fromPointer(e: PointerEvent): number {
    const r = this.svg().nativeElement.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    let deg = (Math.atan2(dx, -dy) * 180) / Math.PI; // 0 at 12 o'clock, clockwise
    if (deg < 0) deg += 360;
    let rel = deg - START;
    if (rel < 0) rel += 360;
    // The dead zone at the bottom snaps to the nearer end.
    if (rel > SWEEP) rel = rel - SWEEP < (360 - SWEEP) / 2 ? SWEEP : 0;
    return this.min() + (rel / SWEEP) * (this.max() - this.min());
  }

  protected onDown(e: PointerEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    e.preventDefault();
    this.svg().nativeElement.focus();
    this.set(this.fromPointer(e), e);
    const doc = this.svg().nativeElement.ownerDocument;
    this.dragOff?.();
    const move = (ev: PointerEvent) => this.set(this.fromPointer(ev), ev);
    const up = () => {
      doc.removeEventListener('pointermove', move);
      doc.removeEventListener('pointerup', up);
      doc.removeEventListener('pointercancel', up);
      this.dragOff = null;
    };
    this.dragOff = up;
    doc.addEventListener('pointermove', move);
    doc.addEventListener('pointerup', up);
    doc.addEventListener('pointercancel', up);
  }

  protected onKey(e: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    const s = this.step() > 0 ? this.step() : 1;
    const cur = this.value();
    const map: Record<string, number> = {
      ArrowRight: cur + s,
      ArrowUp: cur + s,
      ArrowLeft: cur - s,
      ArrowDown: cur - s,
      PageUp: cur + s * 10,
      PageDown: cur - s * 10,
      Home: this.min(),
      End: this.max(),
    };
    if (e.key in map) {
      e.preventDefault();
      this.set(map[e.key], e);
    }
  }

  writeValue(v: unknown): void {
    const n = Number(v);
    this.value.set(v === null || v === undefined || isNaN(n) ? this.min() : n);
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
