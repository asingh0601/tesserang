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
  input,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { tngKpiFill } from '../kpi-grid/kpi-grid-logic';
import { TNG_VIZ_PALETTE } from '../viz/viz-utils';
import {
  TngRingGoal,
  TngRingGeometry,
  TngRingProgress,
  tngRingsDash,
  tngRingsGeometry,
  tngRingsOverall,
  tngRingsPercentText,
  tngRingsProgress,
} from './rings-logic';

export * from './rings-logic';

/** Template context of the `#center` slot of {@link TngProgressRings}. */
export interface TngRingsCenterContext {
  /** Average completion of all goals in percent (each goal capped at 100%). */
  $implicit: number;
  /** The same as text, for example `62%`. */
  text: string;
  /** The goals being shown. */
  rings: readonly TngRingGoal[];
}

/** Texts of {@link TngProgressRings}; pass any of them in `texts` to translate. */
export interface TngRingsTexts {
  /** Caption under the overall percentage in the centre. */
  overall: string;
  /** Word for a goal that went past its target. */
  over: string;
  /** Text for a goal whose value or target cannot be used. */
  invalid: string;
  /** Accessible name of the legend. */
  legend: string;
  /** Accessible name of one ring; `{label}`, `{value}`, `{target}`, `{unit}` and `{percent}` are replaced. */
  ring: string;
}

const DEFAULT_TEXTS: TngRingsTexts = {
  overall: 'Overall',
  over: 'over target',
  invalid: 'no valid value or target',
  legend: 'Goals',
  ring: '{label}: {value} of {target} {unit}, {percent}',
};

interface RingView {
  i: number;
  goal: TngRingGoal;
  geo: TngRingGeometry;
  p: TngRingProgress;
  color: string;
  value: string;
  target: string;
  percentText: string;
  label: string;
  tickY1: number;
  tickY2: number;
}

const VB = 240;
const C = VB / 2;
let uid = 0;

/**
 * Concentric progress rings for several goals, like an activity tracker. Each ring fills towards its target with an
 * animation (none when the visitor prefers reduced motion); going past the target draws a darker second lap and a tick
 * at the start. A legend repeats every figure as text, hovering or focusing a ring or a legend row highlights both.
 * Keyboard: Tab into the chart, the arrow keys move between rings, Enter or Space selects a ring.
 *
 * @example
 * ```html
 * <tng-progress-rings [rings]="goals" [size]="240" ariaLabel="Today's goals" />
 * ```
 */
@Component({
  selector: 'tng-progress-rings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet],
  styleUrl: './progress-rings.scss',
  host: {
    class: 'tng-rings',
    '[style.--tng-rings-size.px]': 'size()',
    '[class.tng-rings--ready]': 'ready()',
    '[class.tng-rings--active]': 'activeIndex() !== null',
  },
  template: `
    <div class="tng-rings__layout">
      <div class="tng-rings__chart" #chart>
        <svg class="tng-rings__svg" [attr.viewBox]="'0 0 ' + vb + ' ' + vb" role="group" [attr.aria-label]="ariaLabelText()" (pointerleave)="tip.set(null)">
          @for (r of views(); track r.i) {
            <g
              class="tng-rings__ring"
              [class.is-active]="activeIndex() === r.i"
              [class.is-over]="r.p.over"
              [attr.tabindex]="r.i === rovingIndex() ? 0 : -1"
              role="img"
              [attr.aria-label]="r.label"
              [attr.data-i]="r.i"
              [style.--tng-ring-color]="r.color"
              (pointerenter)="hover.set(r.i)"
              (pointermove)="moveTip($event, r.i)"
              (pointerleave)="hover.set(null)"
              (click)="ringSelect.emit(r.goal)"
              (focus)="onFocus(r)"
              (blur)="onBlur(r.i)"
              (keydown)="onKey($event, r.i)"
            >
              <circle class="tng-rings__focus" [attr.cx]="cx" [attr.cy]="cx" [attr.r]="r.geo.radius" [attr.stroke-width]="r.geo.stroke + 5" fill="none" />
              <g [attr.transform]="'rotate(-90 ' + cx + ' ' + cx + ')'">
                <circle class="tng-rings__track" [attr.cx]="cx" [attr.cy]="cx" [attr.r]="r.geo.radius" [attr.stroke-width]="r.geo.stroke" fill="none" />
                <circle
                  class="tng-rings__lap"
                  [attr.cx]="cx"
                  [attr.cy]="cx"
                  [attr.r]="r.geo.radius"
                  [attr.stroke-width]="r.geo.stroke"
                  fill="none"
                  [attr.stroke-dasharray]="dash(r.p.first, r.geo)"
                  [style.transition-delay.ms]="r.i * 90"
                  [style.opacity]="ready() && r.p.first > 0 ? 1 : 0"
                />
                @if (r.p.second > 0) {
                  <circle
                    class="tng-rings__lap tng-rings__lap--two"
                    [attr.cx]="cx"
                    [attr.cy]="cx"
                    [attr.r]="r.geo.radius"
                    [attr.stroke-width]="r.geo.stroke"
                    fill="none"
                    [attr.stroke-dasharray]="dash(r.p.second, r.geo)"
                    [style.transition-delay.ms]="r.i * 90 + 240"
                  />
                }
              </g>
              @if (r.p.over) {
                <line class="tng-rings__tick" [attr.x1]="cx" [attr.x2]="cx" [attr.y1]="r.tickY1" [attr.y2]="r.tickY2" />
              }
            </g>
          }
        </svg>
        <div class="tng-rings__center">
          @if (centerTemplate(); as tpl) {
            <ng-container *ngTemplateOutlet="tpl; context: centerContext()" />
          } @else {
            <strong class="tng-rings__total">{{ overall() }}%</strong>
            <span class="tng-rings__caption">{{ t().overall }}</span>
          }
        </div>
        @if (tipView(); as r) {
          <div class="tng-rings__tip" aria-hidden="true" [style.left.%]="tipLeft()" [style.top.%]="tipTop()">
            <strong>{{ r.goal.label }}</strong> {{ r.value }} / {{ r.target }}{{ r.goal.unit ? ' ' + r.goal.unit : '' }} · {{ r.percentText }}
          </div>
        }
      </div>
      <ul class="tng-rings__legend" [class.tng-rings__sr]="!showLegend()" [attr.aria-label]="t().legend">
        @for (r of views(); track r.i) {
          <li class="tng-rings__item" [class.is-active]="activeIndex() === r.i" [style.--tng-ring-color]="r.color" (pointerenter)="hover.set(r.i)" (pointerleave)="hover.set(null)">
            <span class="tng-rings__badge" aria-hidden="true">{{ r.i + 1 }}</span>
            <span class="tng-rings__name">{{ r.goal.label }}</span>
            <span class="tng-rings__figures">
              @if (r.p.valid) {
                {{ r.value }} / {{ r.target }}@if (r.goal.unit) {<span class="tng-rings__unit"> {{ r.goal.unit }}</span>}
              } @else {
                {{ t().invalid }}
              }
            </span>
            <span class="tng-rings__pct" [class.is-over]="r.p.over">
              {{ r.percentText }}
              @if (r.p.over) {
                <span class="tng-rings__sr">{{ t().over }}</span>
              }
            </span>
          </li>
        }
      </ul>
    </div>
  `,
})
export class TngProgressRings {
  /** The goals, outermost ring first. */
  readonly rings = input<readonly TngRingGoal[]>([]);
  /** Largest width of the chart in pixels (it shrinks to fit its container). */
  readonly size = input(240, { transform: numberAttribute });
  /** Widest a ring may be, in chart units out of 240 (rings get thinner as more are added). */
  readonly maxStroke = input(16, { transform: numberAttribute });
  /** Space between rings in chart units out of 240. */
  readonly gap = input(4, { transform: numberAttribute });
  /** Fills the rings with an animation when they appear and when values change. */
  readonly animate = input(true, { transform: booleanAttribute });
  /** Shows the legend with every figure as text; when off it stays available to screen readers. */
  readonly showLegend = input(true, { transform: booleanAttribute });
  /** Writes figures in short form (1.2K, 3.4M). */
  readonly compact = input(false, { transform: booleanAttribute });
  /** BCP 47 locale for numbers; empty uses the browser's. */
  readonly locale = input('');
  /** Formats a figure as text; replaces the built-in number format. */
  readonly valueFormat = input<((value: number) => string) | null>(null);
  /** Accessible name of the chart. */
  readonly ariaLabel = input('Goal progress');
  /** Replaces any of the visible or spoken texts (for translation). */
  readonly texts = input<Partial<TngRingsTexts>>({});
  /** Template for the centre; context: `$implicit` (overall percent), `text`, `rings`. */
  readonly centerTemplate = contentChild<TemplateRef<TngRingsCenterContext>>('center');
  /** Emits the goal when a ring is clicked or chosen with the keyboard. */
  readonly ringSelect = output<TngRingGoal>();

  protected readonly id = `tng-rings-${++uid}`;
  protected readonly vb = VB;
  protected readonly cx = C;
  protected readonly hover = signal<number | null>(null);
  protected readonly focusIndex = signal<number | null>(null);
  protected readonly tip = signal<{ x: number; y: number; i: number } | null>(null);
  protected readonly ready = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly chartEl = viewChild<ElementRef<HTMLElement>>('chart');

  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngRingsTexts>(() => {
    const user = this.texts();
    const out = { ...DEFAULT_TEXTS };
    for (const k of Object.keys(DEFAULT_TEXTS) as (keyof TngRingsTexts)[]) out[k] = tngText(this.i18n, 'tng.progressRings.texts.' + k, user[k], DEFAULT_TEXTS[k]);
    return out;
  });
  protected readonly ariaLabelText = computed(() => tngText(this.i18n, 'tng.progressRings.ariaLabel', this.ariaLabel(), 'Goal progress'));
  /** The goals without null or non-object entries. */
  protected readonly goals = computed(() => (Array.isArray(this.rings()) ? this.rings() : []).filter((g) => !!g && typeof g === 'object'));
  protected readonly geometry = computed(() => tngRingsGeometry(this.goals().length, VB, { maxStroke: this.maxStroke(), gap: this.gap() }));
  protected readonly overall = computed(() => tngRingsOverall(this.goals()));

  protected readonly views = computed<RingView[]>(() => {
    const geo = this.geometry();
    return this.goals().map((goal, i) => {
      const p = tngRingsProgress(goal.value, goal.target);
      const g = geo[i];
      const value = p.valid ? this.format(goal.value) : '—';
      const target = p.valid ? this.format(goal.target) : '—';
      const percentText = tngRingsPercentText(p);
      const t = this.t();
      const unit = goal.unit ?? '';
      const label = p.valid
        ? tngKpiFill(t.ring, { label: goal.label, value, target, unit, percent: percentText }).replace(/\s+,/g, ',').replace(/\s+/g, ' ') + (p.over ? `, ${t.over}` : '')
        : `${goal.label}: ${t.invalid}`;
      return {
        i,
        goal,
        geo: g,
        p,
        color: goal.color ?? TNG_VIZ_PALETTE[i % TNG_VIZ_PALETTE.length],
        value,
        target,
        percentText,
        label,
        tickY1: C - g.radius - g.stroke / 2 - 1,
        tickY2: C - g.radius + g.stroke / 2 + 1,
      };
    });
  });

  protected readonly activeIndex = computed(() => this.hover() ?? this.focusIndex());
  protected readonly rovingIndex = computed(() => {
    const f = this.focusIndex();
    return f !== null && f < this.goals().length ? f : 0;
  });
  protected readonly tipView = computed(() => {
    const t = this.tip();
    return t ? (this.views()[t.i] ?? null) : null;
  });
  protected readonly tipLeft = computed(() => Math.max(18, Math.min(82, ((this.tip()?.x ?? 0) / VB) * 100)));
  protected readonly tipTop = computed(() => ((this.tip()?.y ?? 0) / VB) * 100);
  protected readonly centerContext = computed<TngRingsCenterContext>(() => ({ $implicit: this.overall(), text: `${this.overall()}%`, rings: this.goals() }));

  constructor() {
    afterNextRender(() => {
      if (this.animate()) requestAnimationFrame(() => this.ready.set(true));
      else this.ready.set(true);
    });
  }

  /** Dash pattern of a lap; empty until the first render when animating. */
  protected dash(share: number, g: TngRingGeometry): string {
    return tngRingsDash(this.ready() ? share : 0, g.circumference);
  }

  /** Formats a figure with the custom formatter or `Intl`. */
  protected format(v: number): string {
    const f = this.valueFormat();
    if (f) return f(v);
    try {
      return new Intl.NumberFormat(this.locale() || undefined, { maximumFractionDigits: 2, notation: this.compact() ? 'compact' : 'standard' }).format(v);
    } catch {
      return String(v);
    }
  }

  protected moveTip(e: PointerEvent, i: number): void {
    const el = this.chartEl()?.nativeElement;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    this.tip.set({ x: ((e.clientX - r.left) / r.width) * VB, y: ((e.clientY - r.top) / r.height) * VB - 8, i });
  }

  protected onFocus(r: RingView): void {
    this.focusIndex.set(r.i);
    this.tip.set({ x: C, y: C - r.geo.radius - r.geo.stroke / 2 - 10, i: r.i });
  }

  protected onBlur(i: number): void {
    if (this.focusIndex() === i) this.focusIndex.set(null);
    this.tip.set(null);
  }

  protected onKey(e: KeyboardEvent, i: number): void {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const n = this.goals().length;
    let to: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') to = Math.min(n - 1, i + 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') to = Math.max(0, i - 1);
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = n - 1;
    if (to !== null) {
      e.preventDefault();
      this.focusRing(to);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.ringSelect.emit(this.goals()[i]);
    }
  }

  /** Moves keyboard focus to a ring. */
  private focusRing(i: number): void {
    this.host.nativeElement.querySelector<SVGElement>(`.tng-rings__ring[data-i="${i}"]`)?.focus();
  }
}
