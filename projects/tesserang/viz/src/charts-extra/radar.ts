import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, numberAttribute, output, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { tngClampTip, tngFitText, tngObserveSize, tngTextWidth, tngVizFormat, TNG_VIZ_PALETTE } from '../viz/viz-utils';
import { tngNiceScale, tngRadarLabels, tngRadarPoint, tngRadarRing, tngRadarSummary, TngRadarSeries } from './chart-math';

interface Pt {
  a: number;
  x: number;
  y: number;
  v: number | null;
}
interface SeriesView {
  i: number;
  name: string;
  color: string;
  hidden: boolean;
  points: string;
  marks: string;
  pts: Pt[];
}

const MARK_NAMES = ['circle', 'square', 'triangle', 'diamond'];

/** Path of a marker of one of four shapes centred on a point, so series differ by shape as well as colour. */
function markPath(shape: number, x: number, y: number, s: number): string {
  const r = (v: number): number => Math.round(v * 10) / 10;
  switch (shape % 4) {
    case 0:
      return `M${r(x - s)} ${r(y)}a${s} ${s} 0 1 0 ${2 * s} 0a${s} ${s} 0 1 0 ${-2 * s} 0Z`;
    case 1:
      return `M${r(x - s)} ${r(y - s)}h${2 * s}v${2 * s}h${-2 * s}Z`;
    case 2:
      return `M${r(x)} ${r(y - s * 1.2)}L${r(x + s * 1.1)} ${r(y + s * 0.9)}L${r(x - s * 1.1)} ${r(y + s * 0.9)}Z`;
    default:
      return `M${r(x)} ${r(y - s * 1.2)}L${r(x + s * 1.2)} ${r(y)}L${r(x)} ${r(y + s * 1.2)}L${r(x - s * 1.2)} ${r(y)}Z`;
  }
}

/**
 * A radar (spider) chart drawn as SVG: three to twenty axes and one or more series as polygons, with rings and ring labels,
 * a fill with adjustable opacity, a legend whose buttons hide and show series, and a highlight that dims the others. Series
 * differ by colour and by marker shape (circle, square, triangle, diamond). Axis labels are kept from overlapping.
 * Hover a polygon or a marker, or focus the chart: Left and Right choose a series, Up and Down walk the axes, Escape clears.
 *
 * @example
 * ```html
 * <tng-radar [axes]="skills" [series]="team" [max]="10" label="Skill profile" (activeChange)="hot.set($event)" />
 * ```
 */
@Component({
  selector: 'tng-radar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './radar.scss',
  host: {
    class: 'tng-radar',
    '(pointerleave)': 'onLeave()',
  },
  template: `
    @if (axisList().length && seriesList().length) {
      <svg
        class="tng-radar__svg"
        role="img"
        tabindex="0"
        [attr.aria-label]="summary()"
        [attr.width]="geo().w"
        [attr.height]="geo().h"
        [attr.viewBox]="'0 0 ' + geo().w + ' ' + geo().h"
        (keydown)="onKey($event)"
        (blur)="onLeave()"
      >
        @for (r of geo().rings; track $index) {
          <polygon class="tng-radar__ring" [attr.points]="r.points" />
        }
        @for (s of geo().spokes; track $index) {
          <line class="tng-radar__spoke" [attr.x1]="geo().cx" [attr.y1]="geo().cy" [attr.x2]="s.x" [attr.y2]="s.y" />
        }
        @if (showRingLabels()) {
          @for (r of geo().rings; track $index) {
            @if (r.label) {
              <text class="tng-radar__ring-text" aria-hidden="true" [attr.x]="geo().cx + 4" [attr.y]="r.ly">{{ r.label }}</text>
            }
          }
        }
        @for (l of geo().labels; track $index) {
          <text class="tng-radar__axis" [class.is-active]="focusAxis() === $index" aria-hidden="true" [attr.x]="l.x" [attr.y]="l.y" [attr.text-anchor]="l.anchor">{{ l.t }}</text>
        }
        @for (s of views(); track s.i) {
          @if (!s.hidden) {
            <g class="tng-radar__series" [class.is-dim]="highlight() !== null && highlight() !== s.i" [class.is-hot]="highlight() === s.i" [style.--tng-rd-c]="s.color">
              <polygon class="tng-radar__area" [class.is-filled]="filled()" [style.fill-opacity]="highlight() === s.i ? hotOpacity() : fillOpacity()" [attr.points]="s.points" (pointerenter)="highlightSeries(s.i)" (click)="seriesClick.emit(s.i)" />
              <path class="tng-radar__marks" [attr.d]="s.marks" />
              @for (p of s.pts; track p.a) {
                @if (p.v !== null) {
                  <circle class="tng-radar__hit" [attr.cx]="p.x" [attr.cy]="p.y" r="9" (pointerenter)="showPoint(s.i, p.a)" (pointermove)="showPoint(s.i, p.a)" />
                }
              }
            </g>
          }
        }
        @if (focusPoint(); as f) {
          <circle class="tng-radar__focus" [attr.cx]="f.x" [attr.cy]="f.y" r="8" />
        }
      </svg>
      @if (showLegend()) {
        <ul class="tng-radar__legend">
          @for (s of views(); track s.i) {
            <li class="tng-radar__legend-item">
              <button
                type="button"
                class="tng-radar__chip"
                [class.is-off]="s.hidden"
                [attr.aria-pressed]="!s.hidden"
                [style.--tng-rd-c]="s.color"
                (click)="toggle(s.i)"
                (pointerenter)="highlightSeries(s.i)"
                (pointerleave)="highlightSeries(null)"
                (focus)="highlightSeries(s.i)"
                (blur)="highlightSeries(null)"
              >
                <svg class="tng-radar__chip-mark" width="14" height="14" viewBox="-7 -7 14 14" aria-hidden="true"><path [attr.d]="chipMark(s.i)" /></svg>{{ s.name }}
              </button>
            </li>
          }
        </ul>
      }
      <div class="tng-radar__sr"><table>
        <caption>{{ summary() }}</caption>
        <thead>
          <tr>
            <th scope="col">{{ axisHeaderText() }}</th>
            @for (s of seriesList(); track $index) {
              <th scope="col">{{ s.name }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (a of axisList(); track $index; let ai = $index) {
            <tr>
              <th scope="row">{{ a }}</th>
              @for (s of seriesList(); track $index) {
                <td>{{ cell(s, ai) }}</td>
              }
            </tr>
          }
        </tbody>
      </table></div>
      <span class="tng-radar__live" aria-live="polite">{{ live() }}</span>
    } @else {
      <p class="tng-radar__empty">{{ emptyTextText() }}</p>
    }
    @if (tip(); as p) {
      <div class="tng-radar__tip" [class.tng-radar__tip--below]="p.below" [style.left.px]="p.left" [style.top.px]="p.y">
        <b>{{ p.title }}</b><br />{{ p.line1 }}
      </div>
    }
  `,
})
export class TngRadar {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Names of the axes, clockwise from the top; three to twenty are drawn (extra names are ignored). */
  readonly axes = input<string[]>([]);
  /** The series: `{ name, values, color? }` with one value per axis in the order of `axes`. */
  readonly series = input<TngRadarSeries[]>([]);
  /** Value at the centre. */
  readonly min = input(0, { transform: numberAttribute });
  /** Value at the outer ring; defaults to a round number above the highest value. */
  readonly max = input<number | null>(null);
  /** Number of rings when `max` is set; with an automatic `max` the rings follow the round steps of the scale. */
  readonly rings = input(4, { transform: numberAttribute });
  /** Writes the value of each ring along the top axis. */
  readonly showRingLabels = input(true);
  /** Fills the polygons; when false only the outline is drawn. */
  readonly filled = input(true);
  /** Opacity of the fill of a polygon, from 0 to 1. */
  readonly fillOpacity = input(0.18, { transform: numberAttribute });
  /** Shows the legend, whose buttons hide and show a series. */
  readonly showLegend = input(true);
  /** Height in pixels of the chart; it never exceeds what the width needs. */
  readonly height = input(360, { transform: numberAttribute });
  /** Formats values in ring labels, the tooltip and the table. */
  readonly format = input<(value: number) => string>(tngVizFormat);
  /** Accessible name of the chart; the generated summary is used when empty. */
  readonly label = input('');
  /** Builds the text alternative; replace it to translate or reword the summary. */
  readonly describe = input<((axes: string[], series: TngRadarSeries[], format: (v: number) => string) => string) | null>(null);
  /** Header of the axis column of the hidden table. */
  readonly axisHeader = input('Axis');
  /** Text shown when there are no axes or no series. */
  readonly emptyText = input('No data to show.');
  /** Fires when a polygon is clicked, with the index of its series. */
  readonly seriesClick = output<number>();
  /** Fires with the index of the highlighted series (hover, legend or keyboard), or null when none is. */
  readonly activeChange = output<number | null>();
  /** Fires when the legend hides or shows a series, with its index and whether it is now visible. */
  readonly visibilityChange = output<{ index: number; visible: boolean }>();

  private readonly i18n = inject(TngI18n);
  protected readonly axisHeaderText = computed(() => tngText(this.i18n, 'tng.radar.axisHeader', this.axisHeader(), 'Axis'));
  protected readonly emptyTextText = computed(() => tngText(this.i18n, 'tng.radar.emptyText', this.emptyText(), 'No data to show.'));
  protected readonly width = signal(520);
  protected readonly highlight = signal<number | null>(null);
  private readonly off = signal<ReadonlySet<number>>(new Set());
  protected readonly focusAxis = signal<number | null>(null);
  protected readonly live = signal('');
  protected readonly tip = signal<{ left: number; y: number; below: boolean; title: string; line1: string } | null>(null);

  /** Series without null or junk entries; `values` is always an array. */
  protected readonly seriesList = computed(() => (Array.isArray(this.series()) ? this.series() : []).filter((s) => !!s && typeof s === 'object').map((s) => (Array.isArray(s.values) ? s : { ...s, values: [] as number[] })));
  protected readonly axisList = computed(() => (Array.isArray(this.axes()) ? this.axes() : []).slice(0, 20));
  protected readonly hotOpacity = computed(() => Math.min(0.6, this.fillOpacity() + 0.18));

  private readonly bounds = computed((): { lo: number; hi: number; ticks: number[] } => {
    const lo = Number.isFinite(this.min()) ? this.min() : 0;
    let dataMax = lo;
    for (const s of this.seriesList() ?? []) for (const v of s.values ?? []) if (typeof v === 'number' && Number.isFinite(v)) dataMax = Math.max(dataMax, v);
    const m = this.max();
    if (m !== null && Number.isFinite(m) && m > lo) {
      const n = Math.max(1, Math.min(10, Math.floor(this.rings())));
      return { lo, hi: m, ticks: Array.from({ length: n + 1 }, (_, k) => lo + ((m - lo) * k) / n) };
    }
    const sc = tngNiceScale(lo, dataMax === lo ? lo + 1 : dataMax, Math.max(3, Math.floor(this.rings()) + 1));
    return { lo: sc.min, hi: sc.max, ticks: sc.ticks };
  });

  protected readonly summary = computed(() => {
    if (this.label()) return this.label();
    const fn = this.describe();
    return fn ? fn(this.axisList(), this.seriesList(), this.format()) : tngRadarSummary(this.axisList(), this.seriesList(), this.format());
  });

  /** Drawing of every series. */
  protected readonly views = computed((): SeriesView[] => {
    const g = this.geo();
    const n = this.axisList().length;
    const { lo, hi } = this.bounds();
    const off = this.off();
    return this.seriesList().map((s, i) => {
      const pts: Pt[] = [];
      let marks = '';
      for (let a = 0; a < n; a++) {
        const raw = s.values?.[a];
        const ok = typeof raw === 'number' && Number.isFinite(raw);
        const p = tngRadarPoint(a, n, ok ? raw : lo, lo, hi, g.r, g.cx, g.cy);
        pts.push({ a, x: p.x, y: p.y, v: ok ? raw : null });
        if (ok) marks += markPath(i, p.x, p.y, 4);
      }
      const points = pts.map((p) => `${Math.round(p.x * 10) / 10},${Math.round(p.y * 10) / 10}`).join(' ');
      return { i, name: s.name, color: s.color ?? TNG_VIZ_PALETTE[i % TNG_VIZ_PALETTE.length], hidden: off.has(i), points, marks, pts };
    });
  });

  protected readonly focusPoint = computed(() => {
    const h = this.highlight();
    const a = this.focusAxis();
    if (h === null || a === null) return null;
    const p = this.views()[h]?.pts[a];
    return p && p.v !== null ? p : null;
  });

  /** Geometry of the chart. */
  protected readonly geo = computed(() => {
    const axes = this.axisList();
    const n = axes.length;
    const W = Math.max(220, this.width());
    const labMax = Math.max(48, Math.min(150, W * 0.27));
    const texts = axes.map((a) => tngFitText(a, labMax, 12));
    const widths = texts.map((t) => tngTextWidth(t, 12));
    const maxLab = widths.reduce((m, w) => Math.max(m, w), 0);
    const H = Math.max(220, Math.min(this.height(), W * 1.05));
    const cx = W / 2;
    const cy = H / 2;
    const r = Math.max(40, Math.min(W / 2 - maxLab - 16, H / 2 - 26));
    const { lo, hi, ticks } = this.bounds();
    const f = this.format();
    const rings = ticks.slice(1).map((t) => {
      const frac = hi === lo ? 0 : (t - lo) / (hi - lo);
      return { points: tngRadarRing(n, frac, r, cx, cy), label: f(t), ly: cy - r * frac + 11 };
    });
    const spokes = Array.from({ length: n }, (_, i) => tngRadarPoint(i, n, hi, lo, hi, r, cx, cy));
    const pos = tngRadarLabels(widths, cx, cy, r);
    const labels = pos.map((p, i) => ({ ...p, t: texts[i] }));
    return { w: W, h: H, cx, cy, r, rings, spokes, labels };
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => tngObserveSize(this.host.nativeElement, destroyRef, (w) => w > 0 && this.width.set(Math.round(w))));
  }

  protected cell(s: TngRadarSeries, i: number): string {
    const v = s.values?.[i];
    return typeof v === 'number' && Number.isFinite(v) ? this.format()(v) : '';
  }

  protected chipMark(i: number): string {
    return markPath(i, 0, 0, 4.5);
  }

  /** Name of the marker shape of series `i`, for documentation and tests. */
  markShape(i: number): string {
    return MARK_NAMES[i % 4];
  }

  /** Highlights a series (others dim), or clears the highlight with null. */
  highlightSeries(i: number | null): void {
    if (i !== null && this.off().has(i)) return;
    if (this.highlight() === i) return;
    this.highlight.set(i);
    if (i === null) {
      this.focusAxis.set(null);
      this.tip.set(null);
    }
    this.activeChange.emit(i);
  }

  /** Hides a series, or shows it again. */
  toggle(i: number): void {
    const next = new Set(this.off());
    const visible = next.has(i);
    if (visible) next.delete(i);
    else next.add(i);
    this.off.set(next);
    if (!visible && this.highlight() === i) this.highlightSeries(null);
    this.visibilityChange.emit({ index: i, visible });
    this.live.set(`${this.seriesList()[i]?.name ?? ''}: ${visible ? 'shown' : 'hidden'}`);
  }

  protected showPoint(si: number, ai: number): void {
    const v = this.views()[si];
    const p = v?.pts[ai];
    if (!v || !p || p.v === null) return;
    this.highlightSeries(si);
    this.focusAxis.set(ai);
    const hostW = this.host.nativeElement.clientWidth || this.width();
    const below = p.y < 56;
    this.tip.set({ left: tngClampTip(p.x, 20, hostW), y: below ? p.y + 14 : p.y - 12, below, title: v.name, line1: `${this.axisList()[ai]}: ${this.format()(p.v)}` });
  }

  protected onLeave(): void {
    this.tip.set(null);
    this.live.set('');
    this.focusAxis.set(null);
    if (this.highlight() !== null) {
      this.highlight.set(null);
      this.activeChange.emit(null);
    }
  }

  protected onKey(e: KeyboardEvent): void {
    const vis = this.views().filter((s) => !s.hidden);
    const n = this.axisList().length;
    if (!vis.length || !n) return;
    const cur = this.highlight();
    const at = cur === null ? -1 : vis.findIndex((s) => s.i === cur);
    let si = at < 0 ? 0 : at;
    let ai = this.focusAxis();
    switch (e.key) {
      case 'ArrowRight':
        si = at < 0 ? 0 : (at + 1) % vis.length;
        break;
      case 'ArrowLeft':
        si = at < 0 ? vis.length - 1 : (at - 1 + vis.length) % vis.length;
        break;
      case 'ArrowDown':
        ai = ai === null ? 0 : (ai + 1) % n;
        break;
      case 'ArrowUp':
        ai = ai === null ? n - 1 : (ai - 1 + n) % n;
        break;
      case 'Home':
        ai = 0;
        break;
      case 'End':
        ai = n - 1;
        break;
      case 'Escape':
        this.onLeave();
        return;
      default:
        return;
    }
    e.preventDefault();
    const s = vis[si];
    if (ai === null) {
      this.highlightSeries(s.i);
      this.tip.set(null);
      this.live.set(tngRadarSummary(this.axisList(), [this.seriesList()[s.i]], this.format()).replace(/^Radar chart of 1 series over \d+ axes\. /, ''));
      return;
    }
    if (s.pts[ai]?.v === null) {
      this.highlightSeries(s.i);
      this.focusAxis.set(ai);
      this.tip.set(null);
      this.live.set(`${s.name}: ${this.axisList()[ai]}, no value`);
      return;
    }
    this.showPoint(s.i, ai);
    this.live.set(`${s.name}: ${this.axisList()[ai]} ${this.format()(s.pts[ai].v as number)}`);
  }
}
