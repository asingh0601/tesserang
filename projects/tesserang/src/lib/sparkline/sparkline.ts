import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';

/** One data point with an optional label shown in the tooltip. */
export interface TngSparkPoint {
  /** The value; NaN, null and infinite values leave a gap. */
  value: number;
  /** Text shown before the value in the tooltip, for example a month. */
  label?: string;
}

/** Chart styles of {@link TngSparkline}. */
export type TngSparklineType = 'line' | 'area' | 'bar' | 'winloss';
/** `brand` uses the theme colour; `auto` is green when the last value is above the first, red when below. */
export type TngSparklineTone = 'brand' | 'auto';

/** Facts passed to the `describe` function that builds the assistive text. */
export interface TngSparklineSummary {
  /** Chart style. */
  type: TngSparklineType;
  /** Number of usable values (gaps excluded). */
  count: number;
  /** First usable value. */
  first: number;
  /** Last usable value. */
  last: number;
  /** Smallest value. */
  min: number;
  /** Largest value. */
  max: number;
  /** Change from first to last in percent, or null when the first value is 0. */
  changePercent: number | null;
  /** Values above zero (win/loss charts). */
  wins: number;
  /** Values below zero (win/loss charts). */
  losses: number;
  /** Values equal to zero (win/loss charts). */
  draws: number;
  /** The number formatter in use. */
  format: (value: number) => string;
}

function defaultFormat(v: number): string {
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
}

/** English summary such as `Trend of 12 values, from 4 to 19, up 375%`. */
export function tngDefaultSparklineSummary(s: TngSparklineSummary): string {
  if (s.type === 'winloss') {
    return `${s.count} results: ${s.wins} ${s.wins === 1 ? 'win' : 'wins'}, ${s.losses} ${s.losses === 1 ? 'loss' : 'losses'}${s.draws ? `, ${s.draws} ${s.draws === 1 ? 'draw' : 'draws'}` : ''}`;
  }
  if (s.count === 1) return `Single value: ${s.format(s.first)}`;
  let change = 'unchanged';
  if (s.last > s.first) change = s.changePercent === null ? 'up' : `up ${s.format(Math.abs(s.changePercent))}%`;
  else if (s.last < s.first) change = s.changePercent === null ? 'down' : `down ${s.format(Math.abs(s.changePercent))}%`;
  return `Trend of ${s.count} values, from ${s.format(s.first)} to ${s.format(s.last)}, ${change}`;
}

/** The default summary with every phrase looked up in the translation layer (English when there is none). */
function translatedSummary(i18n: TngI18n, s: TngSparklineSummary): string {
  if (s.type === 'winloss') {
    const wins = i18n.tr(s.wins === 1 ? 'tng.sparkline.win' : 'tng.sparkline.wins', s.wins === 1 ? '{n} win' : '{n} wins', { n: s.wins });
    const losses = i18n.tr(s.losses === 1 ? 'tng.sparkline.loss' : 'tng.sparkline.losses', s.losses === 1 ? '{n} loss' : '{n} losses', { n: s.losses });
    if (!s.draws) return i18n.tr('tng.sparkline.winLoss', '{count} results: {wins}, {losses}', { count: s.count, wins, losses });
    const draws = i18n.tr(s.draws === 1 ? 'tng.sparkline.draw' : 'tng.sparkline.draws', s.draws === 1 ? '{n} draw' : '{n} draws', { n: s.draws });
    return i18n.tr('tng.sparkline.winLossDraws', '{count} results: {wins}, {losses}, {draws}', { count: s.count, wins, losses, draws });
  }
  if (s.count === 1) return i18n.tr('tng.sparkline.single', 'Single value: {value}', { value: s.format(s.first) });
  let change = i18n.tr('tng.sparkline.unchanged', 'unchanged');
  if (s.last > s.first) {
    change =
      s.changePercent === null
        ? i18n.tr('tng.sparkline.up', 'up')
        : i18n.tr('tng.sparkline.upPercent', 'up {percent}%', { percent: s.format(Math.abs(s.changePercent)) });
  } else if (s.last < s.first) {
    change =
      s.changePercent === null
        ? i18n.tr('tng.sparkline.down', 'down')
        : i18n.tr('tng.sparkline.downPercent', 'down {percent}%', { percent: s.format(Math.abs(s.changePercent)) });
  }
  return i18n.tr('tng.sparkline.trend', 'Trend of {count} values, from {first} to {last}, {change}', {
    count: s.count,
    first: s.format(s.first),
    last: s.format(s.last),
    change,
  });
}

interface Pt {
  i: number;
  x: number;
  y: number;
  v: number;
}
interface Bar {
  i: number;
  x: number;
  y: number;
  w: number;
  h: number;
  cls: string;
  v: number;
}
interface Geo {
  W: number;
  H: number;
  line: string;
  area: string;
  dots: Pt[];
  points: Pt[];
  bars: Bar[];
  last: Pt | null;
  minPt: Pt | null;
  maxPt: Pt | null;
  baseline: number | null;
}

/** Splits points into runs of consecutive indexes (a gap in the data ends a run). */
function runsOf(points: Pt[]): Pt[][] {
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  let prev = -2;
  for (const p of points) {
    if (p.i !== prev + 1 && cur.length) {
      out.push(cur);
      cur = [];
    }
    cur.push(p);
    prev = p.i;
  }
  if (cur.length) out.push(cur);
  return out;
}

const r2 = (n: number): number => Math.round(n * 100) / 100;

function linePath(seg: Pt[], smooth: boolean): string {
  let d = `M${r2(seg[0].x)} ${r2(seg[0].y)}`;
  if (seg.length === 2 || !smooth) {
    for (let k = 1; k < seg.length; k++) d += `L${r2(seg[k].x)} ${r2(seg[k].y)}`;
    return d;
  }
  // monotone cubic interpolation (Fritsch-Carlson): smooth without overshooting the data
  const n = seg.length;
  const dx = (k: number): number => seg[k + 1].x - seg[k].x;
  const slope: number[] = [];
  for (let k = 0; k < n - 1; k++) slope.push((seg[k + 1].y - seg[k].y) / dx(k));
  const m: number[] = new Array<number>(n);
  m[0] = slope[0];
  m[n - 1] = slope[n - 2];
  for (let k = 1; k < n - 1; k++) m[k] = slope[k - 1] * slope[k] <= 0 ? 0 : (2 * slope[k - 1] * slope[k]) / (slope[k - 1] + slope[k]);
  for (let k = 0; k < n - 1; k++) {
    const h = dx(k) / 3;
    d += `C${r2(seg[k].x + h)} ${r2(seg[k].y + m[k] * h)} ${r2(seg[k + 1].x - h)} ${r2(seg[k + 1].y - m[k + 1] * h)} ${r2(seg[k + 1].x)} ${r2(seg[k + 1].y)}`;
  }
  return d;
}

const toNullable = (v: unknown): number | null => (v === null || v === undefined || v === '' ? null : numberAttribute(v));

/**
 * A tiny trend chart drawn as SVG: line, area, bar or win/loss. It is fluid by default (fills its container), reads
 * as one image with an automatic text summary, and shows a tooltip on hover. Set `interactive` to let keyboard users
 * step through the points with the arrow keys.
 *
 * @example
 * ```html
 * <tng-sparkline [data]="visits" type="area" tone="auto" [smooth]="true" [showLast]="true" />
 * ```
 */
@Component({
  selector: 'tng-sparkline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './sparkline.scss',
  host: {
    class: 'tng-sparkline',
    '[class.tng-sparkline--fluid]': 'width() === null',
    '[class.tng-sparkline--up]': 'trend() === "up"',
    '[class.tng-sparkline--down]': 'trend() === "down"',
    '[class.tng-sparkline--flat]': 'trend() === "flat"',
    '[class.tng-sparkline--interactive]': 'interactive()',
    '[attr.role]': 'interactive() ? "group" : "img"',
    '[attr.aria-label]': 'assistiveText()',
    '[attr.tabindex]': 'interactive() ? 0 : null',
    '[style.width.px]': 'width()',
    '[style.height.px]': 'heightPx()',
    '[style.--tng-spark-color]': 'stroke() || null',
    '[style.--tng-spark-fill]': 'fill() || null',
    '(pointermove)': 'onPointer($event)',
    '(pointerdown)': 'onPointer($event)',
    '(pointerleave)': 'clearActive()',
    '(focus)': 'onFocus()',
    '(blur)': 'clearActive()',
    '(keydown)': 'onKey($event)',
  },
  template: `
    @if (geo(); as g) {
      <svg
        class="tng-sparkline__svg"
        [attr.viewBox]="'0 0 ' + g.W + ' ' + g.H"
        [attr.width]="width() === null ? null : g.W"
        [attr.height]="g.H"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        @if (g.baseline !== null) {
          <line class="tng-sparkline__base" x1="0" [attr.x2]="g.W" [attr.y1]="g.baseline" [attr.y2]="g.baseline" />
        }
        @if (type() === 'area' && g.area) {
          <path class="tng-sparkline__area" [attr.d]="g.area" />
        }
        @if (g.line) {
          <path class="tng-sparkline__line" [attr.d]="g.line" [attr.stroke-width]="strokeWidth()" />
        }
        @for (d of g.dots; track d.i) {
          <circle class="tng-sparkline__pt" [attr.cx]="d.x" [attr.cy]="d.y" [attr.r]="Math.max(1.5, strokeWidth())" />
        }
        @for (b of g.bars; track b.i) {
          <rect [attr.class]="b.cls + (b.i === active() ? ' is-active' : '')" [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" rx="1" />
        }
        @if (showMinMax() && g.minPt && g.maxPt && g.minPt.i !== g.maxPt.i && (type() === 'line' || type() === 'area')) {
          <circle class="tng-sparkline__mark tng-sparkline__mark--max" [attr.cx]="g.maxPt.x" [attr.cy]="g.maxPt.y" r="3" />
          <circle class="tng-sparkline__mark tng-sparkline__mark--min" [attr.cx]="g.minPt.x" [attr.cy]="g.minPt.y" r="3" />
        }
        @if (showLast() && g.last) {
          <circle class="tng-sparkline__last" [attr.cx]="g.last.x" [attr.cy]="g.last.y" [attr.r]="Math.max(2.5, strokeWidth() * 1.6)" />
        }
        @if (activePoint(); as a) {
          @if (type() === 'line' || type() === 'area') {
            <line class="tng-sparkline__guide" [attr.x1]="a.x" [attr.x2]="a.x" y1="0" [attr.y2]="g.H" />
            <circle class="tng-sparkline__active" [attr.cx]="a.x" [attr.cy]="a.y" r="3.5" />
          }
        }
      </svg>
      @if (tooltip() && activePoint(); as a) {
        <span
          class="tng-sparkline__tip"
          [class.tng-sparkline__tip--start]="a.x < 36"
          [class.tng-sparkline__tip--end]="a.x > g.W - 36"
          [style.left.%]="(a.x / g.W) * 100"
          aria-hidden="true"
          >{{ tipText() }}</span
        >
      }
      <span class="tng-sparkline__live" aria-live="polite">{{ interactive() ? tipText() : '' }}</span>
    }
  `,
})
export class TngSparkline {
  /** Numbers, or objects with `value` and an optional `label` shown in the tooltip. NaN and null leave a gap. */
  readonly data = input<readonly (number | TngSparkPoint | null | undefined)[]>([]);
  /** Chart style: `line`, `area`, `bar` or `winloss` (up bar for values above 0, down bar below 0). */
  readonly type = input<TngSparklineType>('line');
  /** Fixed width in pixels. Leave unset for a fluid chart that fills its container. */
  readonly width = input<number | null, unknown>(null, { transform: toNullable });
  /** Height in pixels. */
  readonly height = input(32, { transform: numberAttribute });
  /** Line and bar colour (any CSS colour); overrides `tone`. */
  readonly stroke = input<string | null>(null);
  /** Area fill colour; by default the stroke colour at low opacity. */
  readonly fill = input<string | null>(null);
  /** Line width in pixels. */
  readonly strokeWidth = input(1.5, { transform: numberAttribute });
  /** Mark the last value with a dot (bars: the other bars are dimmed). */
  readonly showLast = input(false, { transform: booleanAttribute });
  /** Mark the highest (green) and lowest (red) values. */
  readonly showMinMax = input(false, { transform: booleanAttribute });
  /** `brand` uses the theme colour; `auto` is green when the series ends above where it started and red when below. */
  readonly tone = input<TngSparklineTone>('brand');
  /** Draw the line as a smooth curve that never overshoots the data. */
  readonly smooth = input(false, { transform: booleanAttribute });
  /** Lowest value of the scale; by default the lowest value (bars start at 0). */
  readonly min = input<number | null, unknown>(null, { transform: toNullable });
  /** Highest value of the scale; by default the highest value. */
  readonly max = input<number | null, unknown>(null, { transform: toNullable });
  /** Assistive text. Leave empty for an automatic summary built by `describe`. */
  readonly label = input('');
  /** Builds the automatic assistive text; replace it to translate. */
  readonly describe = input<(summary: TngSparklineSummary) => string>(tngDefaultSparklineSummary);
  /** Assistive text when there is no usable value. */
  readonly emptyLabel = input('No data');
  /** Formats values in the tooltip and the summary. */
  readonly format = input<(value: number) => string>(defaultFormat);
  /** Show the value in a tooltip on hover and while a point is active. */
  readonly tooltip = input(true, { transform: booleanAttribute });
  /** Make the chart focusable so the arrow keys, Home and End step through the points and announce each value. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** Emits the index of the active point while hovering or stepping with the keyboard, and null when it ends. */
  readonly activeChange = output<number | null>();

  private readonly i18n = inject(TngI18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly measured = signal(0);
  protected readonly active = signal<number | null>(null);
  protected readonly Math = Math;

  protected readonly heightPx = computed(() => Math.max(8, this.height()));

  private readonly items = computed(() => {
    const out: { value: number | null; label: string | undefined }[] = [];
    for (const d of this.data() ?? []) {
      const raw = d !== null && typeof d === 'object' ? d.value : d;
      const label = d !== null && typeof d === 'object' ? d.label : undefined;
      const n = typeof raw === 'number' ? raw : raw === null || raw === undefined ? NaN : Number(raw);
      out.push({ value: Number.isFinite(n) ? n : null, label });
    }
    return out;
  });

  private readonly valid = computed(() => this.items().flatMap((it, i) => (it.value === null ? [] : [{ i, v: it.value }])));

  /** `up`, `down` or `flat` comparing the last usable value with the first, used by `tone="auto"`. */
  protected readonly trend = computed(() => {
    if (this.tone() !== 'auto' || this.stroke()) return null;
    const v = this.valid();
    if (v.length < 2) return 'flat';
    const d = v[v.length - 1].v - v[0].v;
    return d > 0 ? 'up' : d < 0 ? 'down' : 'flat';
  });

  protected readonly assistiveText = computed(() => {
    if (this.label()) return this.label();
    const v = this.valid();
    if (!v.length) return tngText(this.i18n, 'tng.sparkline.emptyLabel', this.emptyLabel(), 'No data');
    const values = v.map((p) => p.v);
    const first = values[0];
    const last = values[values.length - 1];
    const describe = this.describe();
    return (describe === tngDefaultSparklineSummary ? (s: TngSparklineSummary) => translatedSummary(this.i18n, s) : describe)({
      type: this.type(),
      count: v.length,
      first,
      last,
      min: Math.min(...values),
      max: Math.max(...values),
      changePercent: first === 0 ? null : ((last - first) / Math.abs(first)) * 100,
      wins: values.filter((x) => x > 0).length,
      losses: values.filter((x) => x < 0).length,
      draws: values.filter((x) => x === 0).length,
      format: this.format(),
    });
  });

  protected readonly geo = computed<Geo>(() => {
    const W = Math.max(8, this.width() ?? (this.measured() || 120));
    const H = this.heightPx();
    const type = this.type();
    const valid = this.valid();
    const n = this.items().length;
    const empty: Geo = { W, H, line: '', area: '', dots: [], points: [], bars: [], last: null, minPt: null, maxPt: null, baseline: H - 0.5 };
    if (!valid.length) return empty;
    const values = valid.map((p) => p.v);
    const dataMin = Math.min(...values);
    const dataMax = Math.max(...values);
    const sw = this.strokeWidth();

    if (type === 'bar' || type === 'winloss') {
      const slot = W / n;
      const gap = slot > 4 ? Math.min(2, slot * 0.2) : slot > 2 ? 0.75 : 0;
      const bw = Math.max(1, slot - gap);
      const bars: Bar[] = [];
      const points: Pt[] = [];
      if (type === 'winloss') {
        const mid = H / 2;
        for (const p of valid) {
          const x = r2(p.i * slot + gap / 2);
          const up = p.v > 0;
          const down = p.v < 0;
          const h = up || down ? mid - 1.5 : 1.5;
          bars.push({
            i: p.i,
            x,
            y: r2(up ? mid - 1 - h : down ? mid + 1 : mid - 0.75),
            w: r2(bw),
            h: r2(h),
            cls: `tng-sparkline__bar ${up ? 'tng-sparkline__bar--win' : down ? 'tng-sparkline__bar--loss' : 'tng-sparkline__bar--draw'}`,
            v: p.v,
          });
          points.push({ i: p.i, x: r2(x + bw / 2), y: mid, v: p.v });
        }
        return { ...empty, bars, points, baseline: mid };
      }
      const dmin = this.min() ?? Math.min(0, dataMin);
      let dmax = this.max() ?? Math.max(0, dataMax);
      if (dmax <= dmin) dmax = dmin + 1;
      const pad = 1;
      const y = (v: number): number => H - pad - ((Math.min(dmax, Math.max(dmin, v)) - dmin) / (dmax - dmin)) * (H - pad * 2);
      const base = y(Math.min(dmax, Math.max(dmin, 0)));
      const lastIdx = valid[valid.length - 1].i;
      let minPt: Pt | null = null;
      let maxPt: Pt | null = null;
      for (const p of valid) {
        const yv = y(p.v);
        const h = Math.max(1, Math.abs(yv - base));
        let cls = 'tng-sparkline__bar';
        if (this.showMinMax()) {
          if (p.v === dataMax) cls += ' tng-sparkline__bar--max';
          else if (p.v === dataMin) cls += ' tng-sparkline__bar--min';
        }
        if (this.showLast() && p.i !== lastIdx) cls += ' tng-sparkline__bar--dim';
        const x = r2(p.i * slot + gap / 2);
        bars.push({ i: p.i, x, y: r2(Math.min(yv, base)), w: r2(bw), h: r2(h), cls, v: p.v });
        const pt = { i: p.i, x: r2(x + bw / 2), y: r2(yv), v: p.v };
        points.push(pt);
        if (!minPt || p.v < minPt.v) minPt = pt;
        if (!maxPt || p.v > maxPt.v) maxPt = pt;
      }
      return { ...empty, bars, points, minPt, maxPt, baseline: dmin < 0 && dmax > 0 ? r2(base) : null };
    }

    const pad = this.showLast() || this.showMinMax() ? Math.max(sw / 2, 3.5) + 1 : sw / 2 + 1;
    const dmin = this.min() ?? dataMin;
    const dmax = this.max() ?? dataMax;
    const span = dmax - dmin;
    const y = (v: number): number => (span <= 0 ? H / 2 : H - pad - ((Math.min(dmax, Math.max(dmin, v)) - dmin) / span) * (H - pad * 2));
    const x = (i: number): number => (n === 1 ? W / 2 : pad + (i * (W - pad * 2)) / (n - 1));
    const points: Pt[] = valid.map((p) => ({ i: p.i, x: r2(x(p.i)), y: r2(y(p.v)), v: p.v }));
    let line = '';
    let area = '';
    const dots: Pt[] = [];
    for (const seg of runsOf(points)) {
      if (seg.length === 1) {
        dots.push(seg[0]);
        continue;
      }
      const d = linePath(seg, this.smooth());
      line += d;
      area += `${d}L${seg[seg.length - 1].x} ${H}L${seg[0].x} ${H}Z`;
    }
    let minPt = points[0];
    let maxPt = points[0];
    for (const p of points) {
      if (p.v < minPt.v) minPt = p;
      if (p.v > maxPt.v) maxPt = p;
    }
    return { ...empty, line, area, dots, points, last: points[points.length - 1], minPt, maxPt, baseline: null };
  });

  protected readonly activePoint = computed(() => {
    const a = this.active();
    return a === null ? null : (this.geo().points.find((p) => p.i === a) ?? null);
  });

  protected readonly tipText = computed(() => {
    const a = this.active();
    if (a === null) return '';
    const it = this.items()[a];
    if (!it || it.value === null) return '';
    const text = this.format()(it.value);
    return it.label ? `${it.label}: ${text}` : text;
  });

  constructor() {
    afterNextRender(() => {
      const el = this.host.nativeElement;
      if (typeof ResizeObserver === 'undefined') {
        this.measured.set(el.clientWidth);
        return;
      }
      const ro = new ResizeObserver((entries) => {
        const w = Math.round(entries[0].contentRect.width);
        if (w > 0 && w !== this.measured()) this.measured.set(w);
      });
      ro.observe(el);
      this.destroyRef.onDestroy(() => ro.disconnect());
    });
  }

  private setActive(i: number | null): void {
    if (this.active() === i) return;
    this.active.set(i);
    this.activeChange.emit(i);
  }

  protected clearActive(): void {
    this.setActive(null);
  }

  protected onPointer(e: PointerEvent): void {
    const g = this.geo();
    if (!g.points.length) return;
    const rect = this.host.nativeElement.getBoundingClientRect();
    if (!rect.width) return;
    const x = ((e.clientX - rect.left) / rect.width) * g.W;
    let best = g.points[0];
    for (const p of g.points) if (Math.abs(p.x - x) < Math.abs(best.x - x)) best = p;
    this.setActive(best.i);
  }

  protected onFocus(): void {
    if (!this.interactive()) return;
    const pts = this.geo().points;
    if (pts.length && this.active() === null) this.setActive(pts[pts.length - 1].i);
  }

  protected onKey(e: KeyboardEvent): void {
    if (!this.interactive()) return;
    const pts = this.geo().points;
    if (!pts.length) return;
    const cur = pts.findIndex((p) => p.i === this.active());
    let next = cur;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        next = Math.min(pts.length - 1, cur + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        next = Math.max(0, cur < 0 ? pts.length - 1 : cur - 1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = pts.length - 1;
        break;
      case 'Escape':
        this.setActive(null);
        return;
      default:
        return;
    }
    e.preventDefault();
    this.setActive(pts[next].i);
  }
}
