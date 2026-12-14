import { afterNextRender, booleanAttribute, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, model, numberAttribute, output, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { tngLinear } from '../charts-extra/chart-math';
import { tngClampTip, tngFitText, tngObserveSize, tngTextWidth, tngVizFormat, TNG_VIZ_PALETTE } from '../viz/viz-utils';
import {
  tngAreaPath,
  tngBarSlots,
  tngCartesianScale,
  tngCartesianStack,
  tngCartesianSummary,
  tngLinePath,
  tngStepIndex,
  TngCartesianSeries,
  TngCartesianTone,
  TngCartesianType,
  TngXY,
} from './cartesian-logic';

/** A value of the chart that was clicked or activated with the keyboard. */
export interface TngCartesianPoint {
  /** `key` of the series. */
  key: string;
  /** Label of the series. */
  label: string;
  /** Position of the series in the `series` input. */
  seriesIndex: number;
  /** Position of the category. */
  index: number;
  /** Text of the category. */
  category: string;
  /** The value, or null for a gap. */
  value: number | null;
}

/** Identifies the selected value when `selectable` is on. */
export interface TngCartesianSelection {
  /** `key` of the series. */
  key: string;
  /** Position of the category. */
  index: number;
}

const TONES: Record<TngCartesianTone, string> = {
  primary: 'var(--tng-primary)',
  success: 'var(--tng-success, #16a34a)',
  warning: 'var(--tng-warning, #d97706)',
  danger: 'var(--tng-danger, #dc2626)',
  info: 'var(--tng-info, #0284c7)',
  neutral: 'var(--tng-text-muted, #64748b)',
};

interface Vis {
  s: TngCartesianSeries;
  idx: number;
  type: TngCartesianType;
  stack: string | null;
  color: string;
}
interface BarShape {
  v: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rx: number;
}
interface PointShape {
  v: number;
  x: number;
  y: number;
  area: boolean;
}
interface CatShape {
  i: number;
  bx: number;
  by: number;
  bw: number;
  bh: number;
  ax: number;
  ay: number;
  bars: (BarShape | null)[];
  points: (PointShape | null)[];
}
interface Tick {
  t: string;
  p: number;
}
interface CatLabel {
  t: string;
  x: number;
  y: number;
  anchor: 'start' | 'middle' | 'end';
}
interface PathShape {
  v: number;
  line: string;
  area: string;
}
interface TipRow {
  label: string;
  color: string;
  text: string;
  on: boolean;
}

/**
 * A cartesian chart drawn as SVG with no chart library: bars, stacked bars, horizontal bars, lines, areas and any mix of them on one value axis.
 * Series with the same `stack` name stack, and signed values grow in both directions. The chart has gridlines, formatted tick labels, a legend that can
 * hide series, a tooltip, click and hover outputs, an empty and a loading state, and it follows the width of its container. Colours come from the theme tokens
 * and switch in dark mode. It is keyboard operable (arrow keys move between categories, up and down between series, Enter selects) and the data is
 * available to screen readers as a hidden table.
 *
 * @example
 * ```html
 * <tng-cartesian-chart [categories]="months" [series]="series" [stacked]="true" [format]="money" label="Revenue by month" (pointClick)="open($event)" />
 * ```
 */
@Component({
  selector: 'tng-cartesian-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './cartesian-chart.scss',
  host: {
    class: 'tng-cartesian-chart',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    '(pointerleave)': 'leave()',
  },
  template: `
    @if (loading()) {
      <div class="tng-cartesian-chart__loading" role="status" [style.height.px]="height()">
        <div class="tng-cartesian-chart__skeleton" aria-hidden="true">
          @for (h of skeleton; track $index) {
            <span [style.height.%]="h"></span>
          }
        </div>
        <span class="tng-cartesian-chart__loading-text">{{ txt().loading }}</span>
      </div>
    } @else if (!hasData()) {
      <p class="tng-cartesian-chart__empty" [style.min-height.px]="emptyHeight()">{{ txt().empty }}</p>
    } @else {
      @let g = geo();
      <svg
        class="tng-cartesian-chart__svg"
        role="img"
        tabindex="0"
        [attr.aria-label]="summary()"
        [attr.width]="g.w"
        [attr.height]="g.h"
        [attr.viewBox]="'0 0 ' + g.w + ' ' + g.h"
        (keydown)="onKey($event)"
        (blur)="leave()"
      >
        @for (t of g.ticks; track $index) {
          @if (horizontal()) {
            <line class="tng-cartesian-chart__grid" [attr.x1]="t.p" [attr.x2]="t.p" [attr.y1]="g.top" [attr.y2]="g.h - g.bottom" />
            <text class="tng-cartesian-chart__axis" aria-hidden="true" [attr.x]="t.p" [attr.y]="g.h - g.bottom + 16" text-anchor="middle">{{ t.t }}</text>
          } @else {
            <line class="tng-cartesian-chart__grid" [attr.x1]="g.left" [attr.x2]="g.w - g.right" [attr.y1]="t.p" [attr.y2]="t.p" />
            <text class="tng-cartesian-chart__axis" aria-hidden="true" [attr.x]="g.left - 8" [attr.y]="t.p + 4" text-anchor="end">{{ t.t }}</text>
          }
        }
        @if (g.zero !== null) {
          @if (horizontal()) {
            <line class="tng-cartesian-chart__zero" [attr.x1]="g.zero" [attr.x2]="g.zero" [attr.y1]="g.top" [attr.y2]="g.h - g.bottom" />
          } @else {
            <line class="tng-cartesian-chart__zero" [attr.x1]="g.left" [attr.x2]="g.w - g.right" [attr.y1]="g.zero" [attr.y2]="g.zero" />
          }
        }
        @for (l of g.labels; track $index) {
          <text class="tng-cartesian-chart__cat-label" aria-hidden="true" [attr.x]="l.x" [attr.y]="l.y" [attr.text-anchor]="l.anchor">{{ l.t }}</text>
        }
        @for (p of g.paths; track $index) {
          @if (p.area) {
            <path class="tng-cartesian-chart__area" [attr.d]="p.area" [style.fill]="visible()[p.v].color" [attr.fill-opacity]="fillOpacity()" />
          }
          <path class="tng-cartesian-chart__line" [attr.d]="p.line" [style.stroke]="visible()[p.v].color" [attr.stroke-width]="lineWidth()" [class.tng-cartesian-chart__line--soft]="visible()[p.v].type === 'area'" />
        }
        @for (c of g.cats; track c.i) {
          <g class="tng-cartesian-chart__cat" [class.is-active]="activeCat() === c.i" (pointerenter)="show(c.i, null)" (pointermove)="show(c.i, null)">
            <rect class="tng-cartesian-chart__band" [attr.x]="c.bx" [attr.y]="c.by" [attr.width]="c.bw" [attr.height]="c.bh" />
            @for (b of c.bars; track $index) {
              @if (b) {
                <rect
                  class="tng-cartesian-chart__bar"
                  [class.is-selected]="isSelected($index, c.i)"
                  [style.fill]="visible()[$index].color"
                  [attr.x]="b.x"
                  [attr.y]="b.y"
                  [attr.width]="b.w"
                  [attr.height]="b.h"
                  [attr.rx]="b.rx"
                  (click)="pick($index, c.i)"
                />
              }
            }
            @for (p of c.points; track $index) {
              @if (p) {
                <circle
                  class="tng-cartesian-chart__pt"
                  [class.tng-cartesian-chart__pt--area]="p.area"
                  [class.is-selected]="isSelected($index, c.i)"
                  [style.stroke]="visible()[$index].color"
                  [attr.cx]="p.x"
                  [attr.cy]="p.y"
                  [attr.r]="pointRadius()"
                />
                <circle class="tng-cartesian-chart__hit" [attr.cx]="p.x" [attr.cy]="p.y" r="10" (click)="pick($index, c.i)" />
              }
            }
          </g>
        }
      </svg>
      @if (legend()) {
        <ul class="tng-cartesian-chart__legend" role="group" [attr.aria-label]="txt().legend">
          @for (v of allSeries(); track v.s.key) {
            <li>
              <button
                type="button"
                class="tng-cartesian-chart__legend-item"
                [class.is-off]="isHidden(v.s.key)"
                [disabled]="!legendToggle()"
                [attr.aria-pressed]="legendToggle() ? !isHidden(v.s.key) : null"
                (click)="toggle(v.s.key)"
              >
                <span class="tng-cartesian-chart__swatch" [class.tng-cartesian-chart__swatch--line]="v.type === 'line'" [style.background]="v.color"></span>{{ v.s.label }}
              </button>
            </li>
          }
        </ul>
      }
      <div class="tng-cartesian-chart__sr">
        <table>
          <caption>{{ summary() }}</caption>
          <thead>
            <tr>
              <th scope="col">{{ txt().category }}</th>
              @for (v of visible(); track v.s.key) {
                <th scope="col">{{ v.s.label }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (c of categories(); track $index; let ci = $index) {
              <tr>
                <th scope="row">{{ c }}</th>
                @for (v of visible(); track v.s.key) {
                  <td>{{ cell(v.s, ci) }}</td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
      <span class="tng-cartesian-chart__live" aria-live="polite">{{ tip()?.aria ?? '' }}</span>
      @if (tip(); as p) {
        <div class="tng-cartesian-chart__tip" [class.tng-cartesian-chart__tip--below]="p.below" [style.left.px]="p.left" [style.top.px]="p.y">
          <b>{{ p.title }}</b>
          @for (r of p.rows; track $index) {
            <span class="tng-cartesian-chart__tip-row" [class.is-on]="r.on"><i class="tng-cartesian-chart__tip-sw" [style.background]="r.color"></i>{{ r.label }}<em>{{ r.text }}</em></span>
          }
          @if (p.total) {
            <span class="tng-cartesian-chart__tip-row tng-cartesian-chart__tip-total">{{ txt().total }}<em>{{ p.total }}</em></span>
          }
        </div>
      }
    }
  `,
})
export class TngCartesianChart {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);
  protected readonly skeleton = [42, 66, 54, 82, 48, 72, 60];

  /** Category labels along the category axis, one per position. */
  readonly categories = input<readonly string[]>([]);
  /** The series: `{ key, label, data, type?, stack?, color? }`. `data` has one value per category (null leaves a gap). */
  readonly series = input<readonly TngCartesianSeries[]>([]);
  /** Default drawing style of a series (a series can set its own `type` to mix bars, lines and areas). */
  readonly type = input<TngCartesianType>('bar');
  /** Stack every bar (and every area) series on one shared stack; a series can also name its own `stack`. */
  readonly stacked = input(false, { transform: booleanAttribute });
  /** Lay the categories along the vertical axis. All series are then drawn as bars. */
  readonly horizontal = input(false, { transform: booleanAttribute });
  /** Formats values in the tooltip and the data table. */
  readonly format = input<(value: number) => string>(tngVizFormat);
  /** Formats the ticks of the value axis; the `format` input is used when not set. */
  readonly axisFormat = input<((value: number) => string) | null>(null);
  /** Formats the category labels; receives the text and the position. */
  readonly categoryFormat = input<((category: string, index: number) => string) | null>(null);
  /** Fixed distance between value ticks; empty chooses a nice step. */
  readonly axisStep = input<number | null, unknown>(null, { transform: (v: unknown): number | null => (v === null || v === undefined || v === '' || !Number.isFinite(+(v as number)) ? null : +(v as number)) });
  /** Fixed lowest value of the value axis; empty follows the data. */
  readonly axisMin = input<number | null, unknown>(null, { transform: (v: unknown): number | null => (v === null || v === undefined || v === '' || !Number.isFinite(+(v as number)) ? null : +(v as number)) });
  /** Fixed highest value of the value axis; empty follows the data. */
  readonly axisMax = input<number | null, unknown>(null, { transform: (v: unknown): number | null => (v === null || v === undefined || v === '' || !Number.isFinite(+(v as number)) ? null : +(v as number)) });
  /** Keep zero on the value axis (default). Turn off for a line chart that should zoom in on its range. */
  readonly beginAtZero = input(true, { transform: booleanAttribute });
  /** Height in pixels of a vertical chart (a horizontal one grows with the number of categories). */
  readonly height = input(300, { transform: numberAttribute });
  /** Height in pixels of one category of a horizontal chart. */
  readonly rowHeight = input(36, { transform: numberAttribute });
  /** Show the legend under the chart. */
  readonly legend = input(true, { transform: booleanAttribute });
  /** Let the legend entries hide and show their series. */
  readonly legendToggle = input(true, { transform: booleanAttribute });
  /** Keys of the series that are hidden (two-way); the legend entries edit it. */
  readonly hidden = model<readonly string[]>([]);
  /** Show a tooltip with the values of the category under the pointer or the keyboard focus. */
  readonly tooltips = input(true, { transform: booleanAttribute });
  /** Keep the clicked value highlighted (two-way) and emit it as `selection`. */
  readonly selectable = input(false, { transform: booleanAttribute });
  /** The selected value when `selectable` is on (two-way). */
  readonly selection = model<TngCartesianSelection | null>(null);
  /** Corner radius of bars in pixels (not used when stacked). */
  readonly barRadius = input(3, { transform: numberAttribute });
  /** Largest width of one bar in pixels; 0 lets the bar fill its share of the category. */
  readonly barThickness = input(0, { transform: numberAttribute });
  /** Opacity of the fill under an area series, 0 to 1. */
  readonly fillOpacity = input(0.25, { transform: numberAttribute });
  /** Radius of the dots on line and area series; 0 hides them. */
  readonly pointRadius = input(3, { transform: numberAttribute });
  /** Width of line and area strokes in pixels. */
  readonly lineWidth = input(2, { transform: numberAttribute });
  /** Curve of lines and areas: 0 is straight, 1 is fully smoothed. */
  readonly tension = input(0.25, { transform: numberAttribute });
  /** Shows a loading placeholder instead of the chart. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Accessible name of the chart; a generated summary of the data is used when empty. */
  readonly label = input('');
  /** Text shown while loading. */
  readonly loadingText = input('Loading chart...');
  /** Text shown when there is no data. */
  readonly emptyText = input('No data to show.');
  /** Header of the category column of the hidden data table. */
  readonly categoryHeader = input('Category');
  /** Label of the total line of a stacked tooltip. */
  readonly totalLabel = input('Total');
  /** Accessible name of the legend. */
  readonly legendLabel = input('Series');
  /** Fires when a bar or a point is clicked, or Enter is pressed on the focused chart. */
  readonly pointClick = output<TngCartesianPoint>();
  /** Fires with the position of the category under the pointer or the keyboard focus, or null when it leaves. */
  readonly activeChange = output<number | null>();

  protected readonly txt = computed(() => ({
    loading: tngText(this.i18n, 'tng.cartesianChart.loadingText', this.loadingText(), 'Loading chart...'),
    empty: tngText(this.i18n, 'tng.cartesianChart.emptyText', this.emptyText(), 'No data to show.'),
    category: tngText(this.i18n, 'tng.cartesianChart.categoryHeader', this.categoryHeader(), 'Category'),
    total: tngText(this.i18n, 'tng.cartesianChart.totalLabel', this.totalLabel(), 'Total'),
    legend: tngText(this.i18n, 'tng.cartesianChart.legendLabel', this.legendLabel(), 'Series'),
  }));

  protected readonly width = signal(560);
  protected readonly active = signal<{ i: number; s: number | null } | null>(null);
  protected readonly activeCat = computed(() => this.active()?.i ?? null);

  /** All series, with their drawing style and colour, hidden ones included. */
  protected readonly allSeries = computed<Vis[]>(() => {
    const horiz = this.horizontal();
    return (this.series() ?? []).map((s, idx) => ({
      s,
      idx,
      type: horiz ? 'bar' : (s.type ?? this.type()),
      stack: s.stack ?? (this.stacked() ? 'default' : null),
      color: s.color ? (TONES[s.color as TngCartesianTone] ?? s.color) : TNG_VIZ_PALETTE[idx % TNG_VIZ_PALETTE.length],
    }));
  });
  protected readonly visible = computed(() => {
    const off = new Set(this.hidden());
    return this.allSeries().filter((v) => !off.has(v.s.key));
  });
  protected readonly hasData = computed(() => this.categories().length > 0 && this.allSeries().some((v) => v.s.data.some((d) => typeof d === 'number' && Number.isFinite(d))));
  protected readonly emptyHeight = computed(() => Math.min(160, this.height()));

  protected readonly summary = computed(() => this.label() || tngCartesianSummary(this.categories(), this.visible().map((v) => v.s), this.format(), this.i18n));

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => tngObserveSize(this.host.nativeElement, destroyRef, (w) => w > 0 && this.width.set(Math.round(w))));
  }

  /** Geometry of the whole chart. */
  protected readonly geo = computed(() => {
    const vis = this.visible();
    const cats = this.categories();
    const n = cats.length;
    const horiz = this.horizontal();
    const W = Math.max(160, this.width());
    const f = this.axisFormat() ?? this.format();
    const cf = this.categoryFormat();
    const labelsText = cats.map((c, i) => (cf ? cf(c, i) : c));
    const st = tngCartesianStack(vis.map((v) => ({ type: v.type, stack: v.stack, data: v.s.data })), n);
    const slots = tngBarSlots(vis);
    const nSlots = slots.reduce((m, s) => Math.max(m, s?.slots ?? 0), 0);
    const stackedBars = vis.some((v) => v.type === 'bar' && v.stack !== null);
    const top = 12;
    const right = 14;
    const bottom = horiz ? 28 : 30;
    const H = horiz ? top + n * Math.max(22, this.rowHeight()) + bottom : Math.max(120, this.height());
    const sc = tngCartesianScale(st.extent[0], st.extent[1], { beginAtZero: this.beginAtZero(), step: this.axisStep(), min: this.axisMin(), max: this.axisMax(), count: horiz ? Math.max(3, Math.min(8, Math.round(W / 90))) : Math.max(3, Math.min(8, Math.round((H - top - bottom) / 46) + 1)) });
    const maxLab = labelsText.reduce((m, t) => Math.max(m, tngTextWidth(t, 11)), 0);
    let left: number;
    if (horiz) left = Math.round(Math.min(W * 0.34, maxLab)) + 16;
    else left = Math.max(32, Math.round(sc.ticks.reduce((m, t) => Math.max(m, tngTextWidth(f(t), 11)), 0)) + 14);
    const plotW = Math.max(40, W - left - right);
    const plotH = Math.max(40, H - top - bottom);
    const band = (horiz ? plotH : plotW) / Math.max(1, n);
    const val = horiz ? tngLinear(sc.min, sc.max, left, left + plotW) : tngLinear(sc.min, sc.max, top + plotH, top);
    const clamp = (v: number): number => val(Math.min(sc.max, Math.max(sc.min, v)));
    const mid = (i: number): number => (horiz ? top : left) + band * (i + 0.5);
    const labels: CatLabel[] = [];
    const skip = horiz ? 1 : Math.max(1, Math.ceil((maxLab + 10) / band));
    labelsText.forEach((t, i) => {
      if (i % skip) return;
      labels.push(
        horiz
          ? { t: tngFitText(t, left - 20, 11), x: left - 10, y: mid(i) + 4, anchor: 'end' }
          : { t: tngFitText(t, band * skip - 6, 11), x: mid(i), y: H - bottom + 18, anchor: 'middle' },
      );
    });
    const thick = this.barThickness();
    const group = band * 0.74;
    const per = nSlots ? Math.min(thick > 0 ? thick : 64, group / nSlots - (nSlots > 1 ? 2 : 0)) : 0;
    const total = per * nSlots + 2 * Math.max(0, nSlots - 1);
    const rxBase = stackedBars ? 0 : this.barRadius();
    const shapes: CatShape[] = cats.map((_, i) => {
      const c = mid(i);
      let ax = horiz ? left : c;
      let ay = horiz ? c : top + plotH;
      const bars: (BarShape | null)[] = [];
      const points: (PointShape | null)[] = [];
      vis.forEach((v, k) => {
        const p = st.points[k][i];
        if (!p) {
          bars.push(null);
          points.push(null);
          return;
        }
        if (v.type === 'bar') {
          const slot = slots[k]!.slot;
          const o = c - total / 2 + slot * (per + 2);
          const a = clamp(p.y0);
          const b = clamp(p.y1);
          const lo = Math.min(a, b);
          const len = Math.max(1, Math.abs(b - a));
          const rx = Math.min(rxBase, per / 2, len / 2);
          const bar: BarShape = horiz ? { v: p.value, x: lo, y: o, w: len, h: per, rx } : { v: p.value, x: o, y: lo, w: per, h: len, rx };
          bars.push(bar);
          points.push(null);
          if (horiz) ax = Math.max(ax, lo + len);
          else ay = Math.min(ay, lo);
        } else {
          const y = clamp(p.y1);
          bars.push(null);
          points.push({ v: p.value, x: c, y, area: v.type === 'area' });
          ay = Math.min(ay, y);
        }
      });
      return {
        i,
        bx: horiz ? left : left + band * i,
        by: horiz ? top + band * i : top,
        bw: horiz ? plotW : band,
        bh: horiz ? band : plotH,
        ax,
        ay,
        bars,
        points,
      };
    });
    const paths: PathShape[] = [];
    vis.forEach((v, k) => {
      if (v.type === 'bar') return;
      const topPts: TngXY[] = [];
      const basePts: TngXY[] = [];
      cats.forEach((_, i) => {
        const p = st.points[k][i];
        topPts.push(p ? { x: mid(i), y: clamp(p.y1) } : null);
        basePts.push(p ? { x: mid(i), y: clamp(p.y0) } : null);
      });
      paths.push({ v: k, line: tngLinePath(topPts, this.tension()), area: v.type === 'area' ? tngAreaPath(topPts, basePts, this.tension()) : '' });
    });
    const ticks: Tick[] = sc.ticks.map((t) => ({ t: f(t), p: val(t) }));
    const zero = sc.min < 0 && sc.max > 0 ? val(0) : null;
    return { w: W, h: H, left, right, top, bottom, ticks, zero, labels, cats: shapes, paths, hasStack: vis.length > 1 && vis.every((v) => v.stack !== null && v.type !== 'line') };
  });

  /** Tooltip of the active category. */
  protected readonly tip = computed(() => {
    const a = this.active();
    if (!a || !this.tooltips()) return null;
    const g = this.geo();
    const c = g.cats[a.i];
    const vis = this.visible();
    if (!c) return null;
    const f = this.format();
    const rows: TipRow[] = [];
    let sum = 0;
    let any = false;
    vis.forEach((v, k) => {
      const d = v.s.data[a.i];
      const ok = typeof d === 'number' && Number.isFinite(d);
      if (ok) {
        sum += d;
        any = true;
      }
      rows.push({ label: v.s.label, color: v.color, text: ok ? f(d) : '-', on: a.s === k });
    });
    const title = this.categories()[a.i];
    const hostW = this.host.nativeElement.clientWidth || this.width();
    const horiz = this.horizontal();
    const x = c.ax;
    const below = c.ay < 24 + rows.length * 16;
    const total = g.hasStack && any ? f(sum) : '';
    return {
      left: tngClampTip(horiz ? Math.min(x + 16, g.w - 20) : x, 24, hostW),
      y: below ? (horiz ? c.by + c.bh : c.ay + 12) : horiz ? c.by : c.ay - 8,
      below,
      title,
      rows,
      total,
      aria: `${title}: ${rows.map((r) => `${r.label} ${r.text}`).join(', ')}${total ? `, ${this.txt().total} ${total}` : ''}`,
    };
  });

  protected isHidden(key: string): boolean {
    return this.hidden().includes(key);
  }

  protected toggle(key: string): void {
    if (!this.legendToggle()) return;
    this.hidden.update((h) => (h.includes(key) ? h.filter((k) => k !== key) : [...h, key]));
    this.leave();
  }

  protected isSelected(k: number, i: number): boolean {
    const sel = this.selection();
    return !!sel && sel.index === i && this.visible()[k]?.s.key === sel.key;
  }

  protected cell(s: TngCartesianSeries, i: number): string {
    const d = s.data[i];
    return typeof d === 'number' && Number.isFinite(d) ? this.format()(d) : '';
  }

  /** Highlights a category and shows its tooltip. */
  protected show(i: number, s: number | null): void {
    const cur = this.active();
    if (cur && cur.i === i && cur.s === s) return;
    this.active.set({ i, s });
    if (!cur || cur.i !== i) this.activeChange.emit(i);
  }

  protected leave(): void {
    if (this.active() === null) return;
    this.active.set(null);
    this.activeChange.emit(null);
  }

  /** Emits the value of visible series `k` in category `i` and keeps it selected when `selectable`. */
  protected pick(k: number, i: number): void {
    const v = this.visible()[k];
    if (!v) return;
    const d = v.s.data[i];
    this.pointClick.emit({ key: v.s.key, label: v.s.label, seriesIndex: v.idx, index: i, category: this.categories()[i], value: typeof d === 'number' && Number.isFinite(d) ? d : null });
    if (this.selectable()) this.selection.set({ key: v.s.key, index: i });
  }

  protected onKey(e: KeyboardEvent): void {
    const n = this.categories().length;
    if (!n) return;
    const horiz = this.horizontal();
    const cur = this.active();
    if (e.key === 'Escape') {
      this.leave();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      if (!cur) return;
      e.preventDefault();
      const vis = this.visible();
      const k = cur.s ?? vis.findIndex((v) => typeof v.s.data[cur.i] === 'number');
      if (k >= 0) this.pick(k, cur.i);
      return;
    }
    const alongCat = horiz ? e.key === 'ArrowUp' || e.key === 'ArrowDown' : e.key === 'ArrowLeft' || e.key === 'ArrowRight';
    const alongSeries = horiz ? e.key === 'ArrowLeft' || e.key === 'ArrowRight' : e.key === 'ArrowUp' || e.key === 'ArrowDown';
    if (alongCat || e.key === 'Home' || e.key === 'End') {
      const key = horiz ? (e.key === 'ArrowDown' ? 'ArrowRight' : e.key === 'ArrowUp' ? 'ArrowLeft' : e.key) : e.key;
      const next = tngStepIndex(cur?.i ?? null, key, n);
      if (next === null) return;
      e.preventDefault();
      this.show(next, cur?.s ?? null);
    } else if (alongSeries && cur) {
      const count = this.visible().length;
      if (!count) return;
      e.preventDefault();
      const fwd = e.key === 'ArrowDown' || e.key === 'ArrowRight';
      const s = cur.s === null ? (fwd ? 0 : count - 1) : (cur.s + (fwd ? 1 : -1) + count + 1) % (count + 1);
      this.show(cur.i, s >= count ? null : s);
    }
  }
}
