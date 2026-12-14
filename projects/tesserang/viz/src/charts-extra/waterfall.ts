import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, numberAttribute, output, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { tngClampTip, tngFitText, tngObserveSize, tngTextWidth, tngVizFormat } from '../viz/viz-utils';
import { tngLinear, tngNiceScale, tngWaterfallExtent, tngWaterfallRows, tngWaterfallSummary, TngWaterfallRow, TngWaterfallStep } from './chart-math';

/** Direction of the bars of a waterfall: `vertical` has steps along the bottom, `horizontal` stacks them down the side. */
export type TngWaterfallOrientation = 'vertical' | 'horizontal';

interface Bar {
  row: TngWaterfallRow;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  tx: number;
  ty: number;
  tAnchor: 'start' | 'middle' | 'end';
  cat: string;
  cx: number;
  cy: number;
  cAnchor: 'start' | 'middle' | 'end';
  rot?: boolean;
  px: number;
  py: number;
}
interface Line {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}
interface Tick {
  t: string;
  p: number;
}

let waterfallUid = 0;

/**
 * A waterfall (bridge) chart drawn as SVG: a running total built from steps. Increases, decreases and totals differ by
 * colour, by fill pattern (solid, hatched) and by a marker in the label, so colour is never the only signal. Totals and
 * subtotals start at zero, negative totals hang below the zero line, and thin connectors join each bar to the next.
 * Focus the chart and use the arrow keys to move between steps; the data is also available as a hidden table.
 *
 * @example
 * ```html
 * <tng-waterfall [steps]="bridge" [format]="money" label="Profit bridge, 2026" (stepClick)="step.set($event)" />
 * ```
 */
@Component({
  selector: 'tng-waterfall',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './waterfall.scss',
  host: {
    class: 'tng-waterfall',
    '(pointerleave)': 'onLeave()',
  },
  template: `
    @if (bars().length) {
      <svg
        class="tng-waterfall__svg"
        role="img"
        tabindex="0"
        [attr.aria-label]="summary()"
        [attr.width]="geo().w"
        [attr.height]="geo().h"
        [attr.viewBox]="'0 0 ' + geo().w + ' ' + geo().h"
        (keydown)="onKey($event)"
        (blur)="onLeave()"
      >
        <defs>
          <pattern [attr.id]="uid + '-hatch'" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect class="tng-waterfall__hatch-bg" width="6" height="6" />
            <line class="tng-waterfall__hatch-line" x1="0" y1="0" x2="0" y2="6" />
          </pattern>
        </defs>
        @for (t of geo().ticks; track $index) {
          @if (vertical()) {
            <line class="tng-waterfall__grid" [attr.x1]="geo().left" [attr.x2]="geo().w - geo().right" [attr.y1]="t.p" [attr.y2]="t.p" />
            <text class="tng-waterfall__axis" aria-hidden="true" [attr.x]="geo().left - 8" [attr.y]="t.p + 4" text-anchor="end">{{ t.t }}</text>
          } @else {
            <line class="tng-waterfall__grid" [attr.y1]="geo().top" [attr.y2]="geo().h - geo().bottom" [attr.x1]="t.p" [attr.x2]="t.p" />
            <text class="tng-waterfall__axis" aria-hidden="true" [attr.x]="t.p" [attr.y]="geo().h - geo().bottom + 16" text-anchor="middle">{{ t.t }}</text>
          }
        }
        @if (vertical()) {
          <line class="tng-waterfall__zero" [attr.x1]="geo().left" [attr.x2]="geo().w - geo().right" [attr.y1]="geo().zero" [attr.y2]="geo().zero" />
        } @else {
          <line class="tng-waterfall__zero" [attr.y1]="geo().top" [attr.y2]="geo().h - geo().bottom" [attr.x1]="geo().zero" [attr.x2]="geo().zero" />
        }
        @if (showConnectors()) {
          @for (c of geo().conns; track $index) {
            <line class="tng-waterfall__conn" [attr.x1]="c.x1" [attr.y1]="c.y1" [attr.x2]="c.x2" [attr.y2]="c.y2" />
          }
        }
        @for (b of bars(); track b.row.index) {
          <g class="tng-waterfall__step" [class.is-active]="active() === b.row.index" (click)="stepClick.emit(b.row)" (pointerenter)="show(b)" (pointermove)="show(b)">
            <rect
              class="tng-waterfall__bar"
              [class.tng-waterfall__bar--increase]="b.row.kind === 'increase'"
              [class.tng-waterfall__bar--decrease]="b.row.kind === 'decrease'"
              [class.tng-waterfall__bar--total]="b.row.kind === 'total'"
              [attr.x]="b.x"
              [attr.y]="b.y"
              [attr.width]="b.w"
              [attr.height]="b.h"
              rx="2"
              [attr.fill]="b.row.kind === 'decrease' ? 'url(#' + uid + '-hatch)' : null"
            />
            @if (showLabels()) {
              <text class="tng-waterfall__val" aria-hidden="true" [attr.x]="b.tx" [attr.y]="b.ty" [attr.text-anchor]="b.tAnchor">{{ b.text }}</text>
            }
            <text class="tng-waterfall__cat" aria-hidden="true" [attr.x]="b.cx" [attr.y]="b.cy" [attr.text-anchor]="b.cAnchor" [attr.transform]="b.rot ? 'rotate(-40 ' + b.cx + ' ' + b.cy + ')' : null">{{ b.cat }}</text>
          </g>
        }
      </svg>
      @if (showLegend()) {
        <ul class="tng-waterfall__legend" aria-hidden="true">
          <li class="tng-waterfall__legend-item"><span class="tng-waterfall__sw tng-waterfall__sw--increase"></span>&#9650; {{ txt().increase }}</li>
          <li class="tng-waterfall__legend-item"><span class="tng-waterfall__sw tng-waterfall__sw--decrease"></span>&#9660; {{ txt().decrease }}</li>
          <li class="tng-waterfall__legend-item"><span class="tng-waterfall__sw tng-waterfall__sw--total"></span>= {{ txt().total }}</li>
        </ul>
      }
      <div class="tng-waterfall__sr"><table>
        <caption>{{ summary() }}</caption>
        <thead>
          <tr>
            <th scope="col">{{ txt().step }}</th>
            <th scope="col">{{ txt().type }}</th>
            <th scope="col">{{ txt().amount }}</th>
            <th scope="col">{{ txt().totalHeader }}</th>
          </tr>
        </thead>
        <tbody>
          @for (b of bars(); track b.row.index) {
            <tr>
              <th scope="row">{{ b.row.label }}</th>
              <td>{{ kindText(b.row) }}</td>
              <td>{{ format()(b.row.value) }}</td>
              <td>{{ format()(b.row.running) }}</td>
            </tr>
          }
        </tbody>
      </table></div>
      <span class="tng-waterfall__live" aria-live="polite">{{ tip()?.aria ?? '' }}</span>
    } @else {
      <p class="tng-waterfall__empty">{{ txt().empty }}</p>
    }
    @if (tip(); as p) {
      <div class="tng-waterfall__tip" [class.tng-waterfall__tip--below]="p.below" [style.left.px]="p.left" [style.top.px]="p.y">
        <b>{{ p.title }}</b><br />{{ p.line1 }}<br />{{ p.line2 }}
      </div>
    }
  `,
})
export class TngWaterfall {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);
  protected readonly uid = 'tng-wf-' + ++waterfallUid;

  /** The steps: `{ label, value, type }` where `type` is `delta` (default), `total` or `subtotal`. */
  readonly steps = input<TngWaterfallStep[]>([]);
  /** `vertical` puts the steps along the bottom; `horizontal` stacks them down the side. */
  readonly orientation = input<TngWaterfallOrientation>('vertical');
  /** Formats values in labels, the axis and the tooltip. */
  readonly format = input<(value: number) => string>(tngVizFormat);
  /** Height in pixels of a vertical waterfall (a horizontal one grows with the number of steps). */
  readonly height = input(300, { transform: numberAttribute });
  /** Height in pixels of one row of a horizontal waterfall. */
  readonly rowHeight = input(34, { transform: numberAttribute });
  /** Writes the value on each bar. */
  readonly showLabels = input(true);
  /** Draws the thin lines that join the end of a bar to the start of the next. */
  readonly showConnectors = input(true);
  /** Shows the legend of increase, decrease and total. */
  readonly showLegend = input(true);
  /** Accessible name of the chart; the generated summary is used when empty. */
  readonly label = input('');
  /** Builds the text alternative from the computed steps; replace it to translate or reword the summary. */
  readonly describe = input<((rows: TngWaterfallRow[], format: (v: number) => string) => string) | null>(null);
  /** Legend text and word for an increase. */
  readonly increaseLabel = input('Increase');
  /** Legend text and word for a decrease. */
  readonly decreaseLabel = input('Decrease');
  /** Legend text and word for a total. */
  readonly totalLabel = input('Total');
  /** Word for a subtotal in the text alternative. */
  readonly subtotalLabel = input('Subtotal');
  /** Header of the step column of the hidden table. */
  readonly stepHeader = input('Step');
  /** Header of the type column of the hidden table. */
  readonly typeHeader = input('Type');
  /** Header of the amount column of the hidden table. */
  readonly amountHeader = input('Amount');
  /** Header of the running total column of the hidden table. */
  readonly totalHeader = input('Running total');
  /** Text of the tooltip line that gives the running total. */
  readonly runningLabel = input('Running total');
  /** Text shown when there are no steps. */
  readonly emptyText = input('No data to show.');
  /** Fires when a step is clicked. */
  readonly stepClick = output<TngWaterfallRow>();
  /** Fires with the index of the step under the pointer or the keyboard focus, or null when it leaves. */
  readonly activeChange = output<number | null>();

  protected readonly txt = computed(() => ({
    increase: tngText(this.i18n, 'tng.waterfall.increaseLabel', this.increaseLabel(), 'Increase'),
    decrease: tngText(this.i18n, 'tng.waterfall.decreaseLabel', this.decreaseLabel(), 'Decrease'),
    total: tngText(this.i18n, 'tng.waterfall.totalLabel', this.totalLabel(), 'Total'),
    subtotal: tngText(this.i18n, 'tng.waterfall.subtotalLabel', this.subtotalLabel(), 'Subtotal'),
    step: tngText(this.i18n, 'tng.waterfall.stepHeader', this.stepHeader(), 'Step'),
    type: tngText(this.i18n, 'tng.waterfall.typeHeader', this.typeHeader(), 'Type'),
    amount: tngText(this.i18n, 'tng.waterfall.amountHeader', this.amountHeader(), 'Amount'),
    totalHeader: tngText(this.i18n, 'tng.waterfall.totalHeader', this.totalHeader(), 'Running total'),
    running: tngText(this.i18n, 'tng.waterfall.runningLabel', this.runningLabel(), 'Running total'),
    empty: tngText(this.i18n, 'tng.waterfall.emptyText', this.emptyText(), 'No data to show.'),
  }));
  protected readonly width = signal(560);
  protected readonly active = signal<number | null>(null);
  protected readonly tip = signal<{ left: number; y: number; below: boolean; title: string; line1: string; line2: string; aria: string } | null>(null);
  protected readonly vertical = computed(() => this.orientation() !== 'horizontal');

  private readonly rows = computed(() => tngWaterfallRows(this.steps() ?? []));

  /** Text alternative of the whole chart. */
  protected readonly summary = computed(() => {
    if (this.label()) return this.label();
    const fn = this.describe();
    return fn ? fn(this.rows(), this.format()) : tngWaterfallSummary(this.rows(), this.format());
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => tngObserveSize(this.host.nativeElement, destroyRef, (w) => w > 0 && this.width.set(Math.round(w))));
  }

  protected kindText(r: TngWaterfallRow): string {
    const t = this.txt();
    return r.type === 'subtotal' ? t.subtotal : r.type === 'total' ? t.total : r.kind === 'increase' ? t.increase : t.decrease;
  }

  private labelText(r: TngWaterfallRow): string {
    const f = this.format();
    return r.kind === 'total' ? f(r.value) : (r.kind === 'increase' ? '▲ ' : '▼ ') + f(r.value);
  }

  /** Geometry of the chart. */
  protected readonly geo = computed(() => {
    const rows = this.rows();
    const f = this.format();
    const W = Math.max(160, this.width());
    const n = rows.length;
    const [lo, hi] = tngWaterfallExtent(rows);
    const vertical = this.vertical();
    const scale = tngNiceScale(lo, hi, 6);
    const labels = rows.map((r) => this.labelText(r));
    const labelW = labels.reduce((m, t) => Math.max(m, tngTextWidth(t, 11)), 0);
    const bars: Bar[] = [];
    const conns: Line[] = [];
    let ticks: Tick[];
    let left: number;
    let right: number;
    let top: number;
    let bottom: number;
    let H: number;
    let zero: number;
    if (vertical) {
      H = Math.max(120, this.height());
      const tickW = scale.ticks.reduce((m, t) => Math.max(m, tngTextWidth(f(t), 11)), 0);
      left = Math.max(36, Math.round(tickW) + 14);
      right = 12;
      top = 24;
      const plotW = Math.max(40, W - left - right);
      const band = plotW / Math.max(1, n);
      // labels that do not fit under their bar are tilted (and the values that do not fit above a bar are left to the tooltip)
      const rot = rows.some((r) => tngTextWidth(r.label, 11) > band - 4);
      const rotW = rot ? Math.min(110, rows.reduce((m, r) => Math.max(m, tngTextWidth(r.label, 11)), 0)) : 0;
      bottom = rot ? Math.round(rotW * 0.66) + 22 : 32;
      const val = tngLinear(scale.min, scale.max, H - bottom, top);
      const bw = Math.max(4, Math.min(72, band * 0.64));
      zero = val(0);
      ticks = scale.ticks.map((t) => ({ t: f(t), p: val(t) }));
      rows.forEach((r, i) => {
        const x = left + band * i + (band - bw) / 2;
        const y0 = val(r.start);
        const y1 = val(r.end);
        const y = Math.min(y0, y1);
        const h = Math.max(1.5, Math.abs(y1 - y0));
        bars.push({
          row: r, x, y, w: bw, h,
          text: tngTextWidth(labels[i], 11) <= band + 4 ? labels[i] : '', tx: x + bw / 2, ty: y - 5, tAnchor: 'middle',
          cat: rot ? tngFitText(r.label, rotW + 4, 11) : tngFitText(r.label, band - 4, 11), cx: rot ? x + bw / 2 + 4 : x + bw / 2, cy: H - bottom + (rot ? 12 : 16), cAnchor: rot ? 'end' : 'middle', rot,
          px: x + bw / 2, py: y,
        });
        if (i < n - 1) {
          const nx = left + band * (i + 1) + (band - bw) / 2;
          const yy = val(r.running);
          conns.push({ x1: x + bw, y1: yy, x2: nx, y2: yy });
        }
      });
    } else {
      const rh = Math.max(20, this.rowHeight());
      const catW = Math.min(W * 0.34, rows.reduce((m, r) => Math.max(m, tngTextWidth(r.label, 11)), 0));
      left = Math.round(catW) + 14;
      right = Math.max(12, Math.round(labelW) + 12);
      top = 8;
      bottom = 28;
      H = top + n * rh + bottom;
      const val = tngLinear(scale.min, scale.max, left, Math.max(left + 40, W - right));
      zero = val(0);
      ticks = scale.ticks.map((t) => ({ t: f(t), p: val(t) }));
      const bh = Math.max(6, Math.min(40, rh * 0.62));
      rows.forEach((r, i) => {
        const x0 = val(r.start);
        const x1 = val(r.end);
        const x = Math.min(x0, x1);
        const w = Math.max(1.5, Math.abs(x1 - x0));
        const y = top + rh * i + (rh - bh) / 2;
        bars.push({
          row: r, x, y, w, h: bh,
          text: labels[i], tx: x + w + 6, ty: y + bh / 2 + 4, tAnchor: 'start',
          cat: tngFitText(r.label, catW + 4, 11), cx: left - 10, cy: y + bh / 2 + 4, cAnchor: 'end',
          px: x + w / 2, py: y,
        });
        if (i < n - 1) {
          const ny = top + rh * (i + 1) + (rh - bh) / 2;
          const xx = val(r.running);
          conns.push({ x1: xx, y1: y + bh, x2: xx, y2: ny });
        }
      });
    }
    return { w: W, h: H, left, right, top, bottom, zero, ticks, conns, bars };
  });

  protected readonly bars = computed(() => (this.rows().length ? this.geo().bars : []));

  /** Highlights a step and shows its tooltip. */
  protected show(b: Bar): void {
    const f = this.format();
    const r = b.row;
    const hostW = this.host.nativeElement.clientWidth || this.width();
    const below = b.py < 56;
    this.tip.set({
      left: tngClampTip(b.px, 22, hostW),
      y: below ? b.py + b.h + 8 : b.py - 8,
      below,
      title: r.label,
      line1: `${this.kindText(r)}: ${f(r.value)}`,
      line2: `${this.txt().running}: ${f(r.running)}`,
      aria: `${r.label}: ${this.kindText(r)} ${f(r.value)}; ${this.txt().running.toLowerCase()} ${f(r.running)}`,
    });
    if (this.active() !== r.index) {
      this.active.set(r.index);
      this.activeChange.emit(r.index);
    }
  }

  protected onLeave(): void {
    this.tip.set(null);
    if (this.active() !== null) {
      this.active.set(null);
      this.activeChange.emit(null);
    }
  }

  protected onKey(e: KeyboardEvent): void {
    const bars = this.bars();
    if (!bars.length) return;
    const cur = this.active();
    const v = this.vertical();
    let next: number;
    if (e.key === (v ? 'ArrowRight' : 'ArrowDown')) next = cur === null ? 0 : Math.min(bars.length - 1, cur + 1);
    else if (e.key === (v ? 'ArrowLeft' : 'ArrowUp')) next = cur === null ? bars.length - 1 : Math.max(0, cur - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = bars.length - 1;
    else if (e.key === 'Escape') {
      this.onLeave();
      return;
    } else return;
    e.preventDefault();
    this.show(bars[next]);
  }
}
