import { NgTemplateOutlet } from '@angular/common';
import { afterNextRender, booleanAttribute, ChangeDetectionStrategy, Component, computed, contentChild, input, numberAttribute, signal, TemplateRef, ViewEncapsulation } from '@angular/core';

/** A colour band of {@link TngGauge}: the colour applies while the value is at or below `upTo`. */
export interface TngGaugeThreshold {
  /** Upper bound (inclusive) of the band. The last band also covers anything above it. */
  upTo: number;
  /** Any CSS colour, for example `var(--tng-success)` or `#d97706`. */
  color: string;
}

/** What the `#center` template of {@link TngGauge} receives. */
export interface TngGaugeCenterContext {
  /** The value, clamped to the scale (also the default `let-` variable). */
  $implicit: number;
  /** The value, clamped to the scale. */
  value: number;
  /** Position of the value on the scale, 0 to 1. */
  fraction: number;
  /** The value formatted with the `format` input. */
  text: string;
  /** The colour of the fill now (threshold, tone or null for the theme colour). */
  color: string | null;
}

/** Dial styles: `arc` is a semi-circle, `circle` a 270 degree dial, `meter` a horizontal bar. */
export type TngGaugeType = 'arc' | 'circle' | 'meter';

/** Named colour of the fill, from the theme tokens. */
export type TngGaugeTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_COLOR: Record<TngGaugeTone, string> = {
  primary: 'var(--tng-primary)',
  success: 'var(--tng-success, #16a34a)',
  warning: 'var(--tng-warning, #d97706)',
  danger: 'var(--tng-danger, #dc2626)',
  info: 'var(--tng-info, #0284c7)',
  neutral: 'var(--tng-text-muted, #64748b)',
};

function defaultFormat(v: number): string {
  return String(Math.round(v * 10) / 10);
}

const rad = (deg: number): number => (deg * Math.PI) / 180;
const r2 = (n: number): number => Math.round(n * 100) / 100;

/**
 * A dial gauge drawn as SVG: a semi-circle (`arc`), a 270 degree dial (`circle`) or a horizontal `meter`.
 * It exposes `role="meter"` with the current, minimum and maximum values and a text alternative, and the value is
 * always printed, so colour is never the only signal. The fill animates unless reduced motion is requested.
 *
 * Put an `<ng-template #center let-value let-text="text">` inside it to draw your own content in the middle (an icon, two lines, a status word);
 * it replaces the printed value, `centerText` and the unit, while `label` and `subLabel` still print under it.
 *
 * @example
 * ```html
 * <tng-gauge [value]="load()" label="CPU load" unit="%" [thresholds]="bands" />
 * <tng-gauge [value]="72" type="circle"><ng-template #center let-text="text"><b>{{ text }}</b> GB</ng-template></tng-gauge>
 * ```
 */
@Component({
  selector: 'tng-gauge',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './gauge.scss',
  host: {
    class: 'tng-gauge',
    role: 'meter',
    '[class.tng-gauge--arc]': 'type() === "arc"',
    '[class.tng-gauge--circle]': 'type() === "circle"',
    '[class.tng-gauge--meter]': 'type() === "meter"',
    '[class.tng-gauge--animated]': 'animated()',
    '[attr.aria-label]': 'ariaLabel() || label() || "Gauge"',
    '[attr.aria-valuenow]': 'clamped()',
    '[attr.aria-valuemin]': 'min()',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuetext]': 'text()',
    '[style.width]': 'width() || "var(--tng-gauge-size, " + size() + "px)"',
    '[style.--tng-gauge-color]': 'color()',
  },
  template: `
    @let g = geo();
    <svg [attr.viewBox]="'0 0 ' + g.w + ' ' + g.h" [attr.width]="g.w" [attr.height]="g.h" aria-hidden="true" focusable="false">
      @if (type() === 'meter') {
        <rect class="tng-gauge__track" [attr.x]="g.pad" [attr.y]="g.pad" [attr.width]="g.w - g.pad * 2" [attr.height]="thickness()" [attr.rx]="thickness() / 2" />
        <rect class="tng-gauge__fill" [attr.x]="g.pad" [attr.y]="g.pad" [attr.width]="(g.w - g.pad * 2) * shown()" [attr.height]="thickness()" [attr.rx]="thickness() / 2" />
      } @else {
        <path class="tng-gauge__track" [attr.d]="g.path" [attr.stroke-width]="thickness()" pathLength="100" />
        <path class="tng-gauge__fill" [attr.d]="g.path" [attr.stroke-width]="thickness()" pathLength="100" stroke-dasharray="100" [attr.stroke-dashoffset]="100 - shown() * 100" [style.opacity]="shown() > 0.001 ? 1 : 0" />
      }
      @for (t of g.ticks; track $index) {
        <line class="tng-gauge__tick" [attr.x1]="t.x1" [attr.y1]="t.y1" [attr.x2]="t.x2" [attr.y2]="t.y2" />
      }
      @for (t of g.tickLabels; track $index) {
        <text class="tng-gauge__tick-label" [attr.x]="t.x" [attr.y]="t.y" [attr.text-anchor]="t.anchor">{{ t.text }}</text>
      }
    </svg>
    <div class="tng-gauge__readout" style="font-size:20cqw" aria-hidden="true">
      @if (centerTpl(); as tpl) {
        <span class="tng-gauge__value tng-gauge__value--custom"><ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="centerContext()" /></span>
      } @else if (!showValue()) {
        <!-- bare: no value text -->
      } @else if (centerText()) {
        <span class="tng-gauge__value tng-gauge__value--text">{{ centerText() }}</span>
      } @else {
        <span class="tng-gauge__value">{{ format()(clamped()) }}@if (unit()) {<small class="tng-gauge__unit">{{ unit() }}</small>}</span>
      }
      @if (label() && (showValue() || centerTpl())) {
        <span class="tng-gauge__label">{{ label() }}</span>
      }
      @if (subLabel()) {
        <span class="tng-gauge__label tng-gauge__sub-label">{{ subLabel() }}</span>
      }
    </div>
  `,
})
export class TngGauge {
  /** Current value; it is clamped to `min` and `max` for drawing. */
  readonly value = input(0, { transform: numberAttribute });
  /** Accessible name when it should differ from the visible `label`, for example "Storage". */
  readonly ariaLabel = input('');
  /** Spoken value when it should differ from the printed one, for example "73% used, 4.1 GB free". Empty builds it from value, unit and labels. */
  readonly valueText = input('');
  /** Fill colour by name (thresholds, when given, win). */
  readonly tone = input<TngGaugeTone | undefined>(undefined);
  /** Print the value and labels (default). Off draws only the dial or bar; name it with `ariaLabel`. */
  readonly showValue = input(true, { transform: booleanAttribute });
  /** Sweep of the `circle` dial: 270 (default, open at the bottom) or 360 (a full ring starting at the top). */
  readonly arc = input<270 | 360, unknown>(270, { transform: (v: unknown): 270 | 360 => (+(v as number) === 360 ? 360 : 270) });
  /** Value at the start of the scale. */
  readonly min = input(0, { transform: numberAttribute });
  /** Value at the end of the scale. */
  readonly max = input(100, { transform: numberAttribute });
  /** Dial style: `arc` (semi-circle), `circle` (270 degrees) or `meter` (horizontal bar). */
  readonly type = input<TngGaugeType>('arc');
  /** Colour bands: the first band whose `upTo` is at or above the value colours the fill. Without bands the theme colour is used. */
  readonly thresholds = input<readonly TngGaugeThreshold[]>([]);
  /** Caption under the value, also the accessible name. */
  readonly label = input('');
  /** Unit printed after the value, for example `%` or `km/h`. */
  readonly unit = input('');
  /** Text printed in the centre instead of the value and unit, for example "Good"; empty (default) prints the value. */
  readonly centerText = input('');
  /** A second, smaller line under the caption, for example "of 4 GB"; empty (default) shows none. */
  readonly subLabel = input('');
  /** Formats the printed value. */
  readonly format = input<(value: number) => string>(defaultFormat);
  /** Width of the gauge in pixels. */
  readonly size = input(160, { transform: numberAttribute });
  /**
   * Width as any CSS length (`96px`, `6rem`, `100%`); the dial scales with it, so a media query can resize it. Without it the width is `--tng-gauge-size`
   * when that variable is set (for example `.gauge { --tng-gauge-size: 72px }` on a phone), else `size` pixels. `size` still sets the drawing's proportions.
   */
  readonly width = input<string>('');
  /** Stroke width of the dial in pixels. */
  readonly thickness = input(12, { transform: numberAttribute });
  /** Animate the fill when it appears and when the value changes (skipped for reduced motion). */
  readonly animated = input(true, { transform: booleanAttribute });
  /** Draw tick marks with the scale ends labelled. */
  readonly showTicks = input(false, { transform: booleanAttribute });
  /** Number of tick marks along the scale, ends included. */
  readonly tickCount = input(5, { transform: numberAttribute });

  /** Content drawn in the middle of the dial, in place of the printed value; context: `$implicit`/`value`, `fraction`, `text`, `color`. */
  readonly centerTpl = contentChild<TemplateRef<TngGaugeCenterContext>>('center');

  private readonly ready = signal(false);

  protected readonly clamped = computed(() => {
    const lo = Math.min(this.min(), this.max());
    const hi = Math.max(this.min(), this.max());
    const v = this.value();
    return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
  });

  /** Position of the value on the scale, 0 to 1. */
  protected readonly fraction = computed(() => {
    const span = this.max() - this.min();
    return span === 0 ? 0 : (this.clamped() - this.min()) / span;
  });

  /** Fraction drawn: starts empty and grows once the view exists when animation is on. */
  protected readonly shown = computed(() => (this.animated() && !this.ready() ? 0 : this.fraction()));

  protected readonly color = computed(() => {
    const t = [...(this.thresholds() ?? [])].sort((a, b) => a.upTo - b.upTo);
    if (!t.length) return this.tone() ? TONE_COLOR[this.tone()!] : null;
    const v = this.clamped();
    return (t.find((b) => v <= b.upTo) ?? t[t.length - 1]).color;
  });

  protected readonly centerContext = computed<TngGaugeCenterContext>(() => ({ $implicit: this.clamped(), value: this.clamped(), fraction: this.fraction(), text: this.format()(this.clamped()), color: this.color() }));

  protected readonly text = computed(() => this.valueText() || `${this.format()(this.clamped())}${this.unit() ? ' ' + this.unit() : ''}${this.label() ? ', ' + this.label() : ''}${this.subLabel() ? ', ' + this.subLabel() : ''}`);

  protected readonly geo = computed(() => {
    const S = Math.max(40, this.size());
    const T = this.thickness();
    const type = this.type();
    const ticks: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const tickLabels: { x: number; y: number; text: string; anchor: string }[] = [];
    const count = Math.max(2, Math.floor(this.tickCount()));
    const f = this.format();
    const extra = this.showTicks() ? 9 : 0;
    const pad = T / 2 + 2 + extra;
    if (type === 'meter') {
      const h = T + 4 + (this.showTicks() ? 18 : 0);
      if (this.showTicks()) {
        for (let i = 0; i < count; i++) {
          const x = 2 + T / 2 + (i * (S - 4 - T)) / (count - 1);
          const xr = r2(S / 2 + (x - S / 2));
          ticks.push({ x1: xr, x2: xr, y1: 2 + T + 3, y2: 2 + T + 7 });
        }
        tickLabels.push({ x: 2, y: h - 1, text: f(this.min()), anchor: 'start' }, { x: S - 2, y: h - 1, text: f(this.max()), anchor: 'end' });
      }
      return { w: S, h, pad: 2, path: '', ticks, tickLabels };
    }
    const r = S / 2 - pad;
    const cx = S / 2;
    const cy = type === 'arc' ? r + pad : S / 2;
    const full = type === 'circle' && this.arc() === 360;
    const a0 = type === 'arc' ? 180 : full ? -90 : 135;
    const sweep = type === 'arc' ? 180 : full ? 360 : 270;
    const pt = (rr: number, a: number): [number, number] => [r2(cx + rr * Math.cos(rad(a))), r2(cy + rr * Math.sin(rad(a)))];
    const [sx, sy] = pt(r, a0);
    const [ex, ey] = pt(r, a0 + sweep);
    const [mx, my] = pt(r, a0 + 180);
    const path = full ? `M${sx} ${sy}A${r} ${r} 0 1 1 ${mx} ${my}A${r} ${r} 0 1 1 ${sx} ${sy}` : `M${sx} ${sy}A${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${ex} ${ey}`;
    if (this.showTicks()) {
      for (let i = 0; i < count; i++) {
        const a = a0 + (sweep * i) / (count - 1);
        const [x1, y1] = pt(r + T / 2 + 2, a);
        const [x2, y2] = pt(r + T / 2 + 6, a);
        ticks.push({ x1, y1, x2, y2 });
      }
      const [lx, ly] = pt(r, a0);
      const [rx, ry] = pt(r, a0 + sweep);
      const down = type === 'arc' ? 11 : 12;
      tickLabels.push({ x: lx, y: ly + down + T / 2, text: f(this.min()), anchor: type === 'arc' ? 'middle' : 'start' }, { x: rx, y: ry + down + T / 2, text: f(this.max()), anchor: type === 'arc' ? 'middle' : 'end' });
    }
    const h = type === 'arc' ? cy + T / 2 + 2 + (this.showTicks() ? 14 : 0) : S;
    return { w: S, h: r2(h), pad, path, ticks, tickLabels };
  });

  constructor() {
    afterNextRender(() => this.ready.set(true));
  }
}
