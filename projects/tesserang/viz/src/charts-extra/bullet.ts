import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, numberAttribute, output, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { tngClampTip, tngFitText, tngObserveSize, tngTextWidth, tngVizFormat } from '../viz/viz-utils';
import { tngBulletBand, tngBulletText, tngClamp, tngLinear, tngNiceScale, TngBulletFacts, TngBulletRange } from './chart-math';

/** One measure shown as a bullet bar. */
export interface TngBulletRow {
  /** Name of the measure. */
  label: string;
  /** Measured value, drawn as the dark bar. */
  actual: number;
  /** Goal, drawn as a line across the bar. */
  target?: number;
  /** Bands behind the bar, from the lowest to the highest; overrides the `ranges` input for this row. */
  ranges?: TngBulletRange[];
  /** Smaller text under the label, for example the unit. */
  sublabel?: string;
}

/** Direction of a bullet chart: `horizontal` rows run left to right, `vertical` bars grow upward side by side. */
export type TngBulletOrientation = 'horizontal' | 'vertical';

interface Band {
  a: number;
  b: number;
  step: number;
  label: string;
}
interface Item {
  row: TngBulletRow;
  index: number;
  bands: Band[];
  tPos: number | null;
  facts: TngBulletFacts;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lx: number;
  ly: number;
  label: string;
  sub: string;
  vlx: number;
  vly: number;
  vText: string;
  bar: { x: number; y: number; w: number; h: number };
  band: { x: number; y: number; w: number; h: number };
  tgt: { x1: number; y1: number; x2: number; y2: number } | null;
}

/**
 * A bullet chart drawn as SVG: a measure as a bar over qualitative bands (poor, satisfactory, good), with a target line.
 * One row or many, horizontal or vertical. The bands differ by lightness, the bar is the darkest element and the target is
 * a line, so nothing depends on colour alone. Every row has a text alternative such as "Revenue: 275 against a target of
 * 250, 110% of target, target met, in the good range", and the focusable chart steps through rows with the arrow keys.
 *
 * @example
 * ```html
 * <tng-bullet [rows]="[kpis[0]]" [ranges]="ranges" [format]="usd0" label="Revenue" />
 * ```
 */
@Component({
  selector: 'tng-bullet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './bullet.scss',
  host: {
    class: 'tng-bullet',
    '(pointerleave)': 'onLeave()',
  },
  template: `
    @if (items().length) {
      <svg
        class="tng-bullet__svg"
        role="img"
        tabindex="0"
        [attr.aria-label]="summary()"
        [attr.width]="geo().w"
        [attr.height]="geo().h"
        [attr.viewBox]="'0 0 ' + geo().w + ' ' + geo().h"
        (keydown)="onKey($event)"
        (blur)="onLeave()"
      >
        @for (it of items(); track it.index) {
          <g class="tng-bullet__row" [class.is-active]="active() === it.index" (click)="rowClick.emit(it.row)" (pointerenter)="show(it)" (pointermove)="show(it)">
            <rect class="tng-bullet__hit" [attr.x]="it.x" [attr.y]="it.y" [attr.width]="it.w" [attr.height]="it.h" />
            @for (b of it.bands; track $index) {
              <rect
                [class]="'tng-bullet__band tng-bullet__band--' + b.step"
                [attr.x]="vertical() ? it.band.x : b.a"
                [attr.y]="vertical() ? b.a : it.band.y"
                [attr.width]="vertical() ? it.band.w : b.b - b.a"
                [attr.height]="vertical() ? b.b - b.a : it.band.h"
              />
            }
            <rect class="tng-bullet__actual" [attr.x]="it.bar.x" [attr.y]="it.bar.y" [attr.width]="it.bar.w" [attr.height]="it.bar.h" rx="1.5" />
            @if (it.tgt; as t) {
              <line class="tng-bullet__target" [attr.x1]="t.x1" [attr.y1]="t.y1" [attr.x2]="t.x2" [attr.y2]="t.y2" />
            }
            <text class="tng-bullet__label" aria-hidden="true" [attr.x]="it.lx" [attr.y]="it.ly" [attr.text-anchor]="vertical() ? 'middle' : 'end'">{{ it.label }}</text>
            @if (it.sub) {
              <text class="tng-bullet__sub" aria-hidden="true" [attr.x]="it.lx" [attr.y]="it.ly + 13" [attr.text-anchor]="vertical() ? 'middle' : 'end'">{{ it.sub }}</text>
            }
            @if (showValues()) {
              <text class="tng-bullet__val" aria-hidden="true" [attr.x]="it.vlx" [attr.y]="it.vly" [attr.text-anchor]="vertical() ? 'middle' : 'start'">{{ it.vText }}</text>
            }
          </g>
        }
        @for (t of geo().ticks; track $index) {
          @if (vertical()) {
            <text class="tng-bullet__axis" aria-hidden="true" [attr.x]="geo().axisX" [attr.y]="t.p + 4" text-anchor="end">{{ t.t }}</text>
          } @else {
            <text class="tng-bullet__axis" aria-hidden="true" [attr.x]="t.p" [attr.y]="geo().axisY" text-anchor="middle">{{ t.t }}</text>
          }
        }
      </svg>
      @if (showLegend()) {
        <ul class="tng-bullet__legend" aria-hidden="true">
          <li class="tng-bullet__legend-item"><span class="tng-bullet__sw tng-bullet__sw--actual"></span>{{ tx().actual }}</li>
          <li class="tng-bullet__legend-item"><span class="tng-bullet__sw tng-bullet__sw--target"></span>{{ tx().target }}</li>
          @for (b of legendBands(); track $index) {
            <li class="tng-bullet__legend-item"><span [class]="'tng-bullet__sw tng-bullet__band--' + b.step"></span>{{ b.label }}</li>
          }
        </ul>
      }
      <div class="tng-bullet__sr"><table>
        <caption>{{ summary() }}</caption>
        <thead>
          <tr>
            <th scope="col">{{ tx().measure }}</th>
            <th scope="col">{{ tx().actual }}</th>
            <th scope="col">{{ tx().target }}</th>
            <th scope="col">{{ tx().range }}</th>
          </tr>
        </thead>
        <tbody>
          @for (it of items(); track it.index) {
            <tr>
              <th scope="row">{{ it.row.label }}</th>
              <td>{{ format()(it.facts.actual) }}</td>
              <td>{{ it.facts.target === null ? '' : format()(it.facts.target) }}</td>
              <td>{{ it.facts.band }}</td>
            </tr>
          }
        </tbody>
      </table></div>
      <span class="tng-bullet__live" aria-live="polite">{{ live() }}</span>
    } @else {
      <p class="tng-bullet__empty">{{ tx().empty }}</p>
    }
    @if (tip(); as p) {
      <div class="tng-bullet__tip" [class.tng-bullet__tip--below]="p.below" [style.left.px]="p.left" [style.top.px]="p.y">
        <b>{{ p.title }}</b><br />{{ p.line1 }}@if (p.line2) {<br />{{ p.line2 }}}
      </div>
    }
  `,
})
export class TngBullet {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);

  /** The measures: `{ label, actual, target?, ranges?, sublabel? }`; one entry draws a single bullet, several draw one row (or column) each. */
  readonly rows = input<TngBulletRow[]>([]);
  /** Bands shared by all rows, from the lowest to the highest: `{ to, label? }`; a band starts where the previous one ends (the first at `min`). Three bands give poor, satisfactory and good. */
  readonly ranges = input<TngBulletRange[]>([]);
  /** Names of the bands from poor to good, for bands without their own label (reversed when `higherIsBetter` is false). */
  readonly rangeLabels = input<string[]>(['Poor', 'Satisfactory', 'Good']);
  /** `horizontal` rows run left to right; `vertical` draws upright bars side by side. */
  readonly orientation = input<TngBulletOrientation>('horizontal');
  /** Lowest value of the scale; defaults to 0, or the lowest value in the data when that is negative. */
  readonly min = input<number | null>(null);
  /** Highest value of the scale; defaults to the highest band, target or value. */
  readonly max = input<number | null>(null);
  /** When true (default) a higher value is better and the target is met at or above it; set false for measures like cost or delay. */
  readonly higherIsBetter = input(true);
  /** Formats values in labels, the axis and the tooltip. */
  readonly format = input<(value: number) => string>(tngVizFormat);
  /** Height in pixels of one row of a horizontal chart. */
  readonly rowHeight = input(44, { transform: numberAttribute });
  /** Height in pixels of the plot of a vertical chart. */
  readonly height = input(240, { transform: numberAttribute });
  /** Writes the value next to each bar. */
  readonly showValues = input(true);
  /** Shows the legend of bar, target and bands. */
  readonly showLegend = input(true);
  /** Accessible name of the chart, put before the generated text of the rows. */
  readonly label = input('');
  /** Builds the text alternative of one row; replace it to translate or reword it. */
  readonly describe = input<((facts: TngBulletFacts, format: (v: number) => string) => string) | null>(null);
  /** Legend text of the bar. */
  readonly actualLabel = input('Actual');
  /** Legend text of the target line. */
  readonly targetLabel = input('Target');
  /** Header of the measure column of the hidden table. */
  readonly measureHeader = input('Measure');
  /** Header of the band column of the hidden table. */
  readonly rangeHeader = input('Range');
  /** Text shown when there are no rows. */
  readonly emptyText = input('No data to show.');
  /** Fires when a row is clicked. */
  readonly rowClick = output<TngBulletRow>();
  /** Fires with the index of the row under the pointer or the keyboard focus, or null when it leaves. */
  readonly activeChange = output<number | null>();

  protected readonly tx = computed(() => {
    const i = this.i18n;
    const given = this.rangeLabels();
    const def = ['Poor', 'Satisfactory', 'Good'];
    const isDefault = given.length === def.length && given.every((g, k) => g === def[k]);
    const keys = ['poor', 'satisfactory', 'good'];
    return {
      actual: tngText(i, 'tng.bullet.actualLabel', this.actualLabel(), 'Actual'),
      target: tngText(i, 'tng.bullet.targetLabel', this.targetLabel(), 'Target'),
      measure: tngText(i, 'tng.bullet.measureHeader', this.measureHeader(), 'Measure'),
      range: tngText(i, 'tng.bullet.rangeHeader', this.rangeHeader(), 'Range'),
      empty: tngText(i, 'tng.bullet.emptyText', this.emptyText(), 'No data to show.'),
      rangeNames: isDefault ? def.map((d, k) => tngText(i, 'tng.bullet.rangeLabels.' + keys[k], undefined, d)) : given,
    };
  });
  protected readonly width = signal(560);
  protected readonly active = signal<number | null>(null);
  protected readonly live = signal('');
  protected readonly tip = signal<{ left: number; y: number; below: boolean; title: string; line1: string; line2: string } | null>(null);
  protected readonly vertical = computed(() => this.orientation() === 'vertical');

  /** Rows that are objects; a null entry in the data is skipped. */
  private readonly cleanRows = computed(() => (Array.isArray(this.rows()) ? this.rows() : []).filter((r) => !!r && typeof r === 'object'));

  private bandsOf(r: TngBulletRow): TngBulletRange[] {
    const own = Array.isArray(r.ranges) && r.ranges.length ? r.ranges : this.ranges();
    return (Array.isArray(own) ? own : []).filter((b) => !!b && typeof b === 'object');
  }

  private readonly domain = computed(() => {
    const rows = this.cleanRows();
    let lo = this.min();
    let hi = this.max();
    let dlo = 0;
    let dhi = -Infinity;
    for (const r of rows) {
      dlo = Math.min(dlo, r.actual, r.target ?? 0);
      dhi = Math.max(dhi, r.actual, r.target ?? -Infinity);
      for (const b of this.bandsOf(r)) dhi = Math.max(dhi, b.to);
    }
    if (!Number.isFinite(dhi)) dhi = 1;
    if (lo === null) lo = dlo;
    if (hi === null) hi = dhi;
    return tngNiceScale(lo, hi, 5);
  });

  private bandName(rs: TngBulletRange[], i: number): string {
    const names = this.tx().rangeNames;
    if (rs[i].label !== undefined) return rs[i].label as string;
    if (!names.length) return '';
    const k = rs.length === names.length ? i : Math.min(names.length - 1, Math.round((i / Math.max(1, rs.length - 1)) * (names.length - 1)));
    // names run from poor to good; when lower values are better the first band is the good one
    return names[this.higherIsBetter() ? k : names.length - 1 - k] ?? '';
  }

  private factsOf(r: TngBulletRow): TngBulletFacts {
    const bands = this.bandsOf(r);
    const i = bands.length ? tngBulletBand(bands, r.actual) : -1;
    const target = typeof r.target === 'number' && Number.isFinite(r.target) ? r.target : null;
    return {
      label: r.label,
      actual: r.actual,
      target,
      band: i < 0 ? '' : this.bandName(bands, i),
      percentOfTarget: target === null || target === 0 ? null : (r.actual / target) * 100,
      met: target === null ? null : this.higherIsBetter() ? r.actual >= target : r.actual <= target,
    };
  }

  private textOf(f: TngBulletFacts): string {
    const fn = this.describe();
    return fn ? fn(f, this.format()) : tngBulletText(f, this.format());
  }

  /** Text alternative of the whole chart. */
  protected readonly summary = computed(() => {
    const body = this.items().map((i) => i.text).join('. ');
    const head = this.label();
    return head ? (body ? `${head}. ${body}` : head) : body;
  });

  /** Bands of the first row, for the legend. */
  protected readonly legendBands = computed(() => this.items()[0]?.bands ?? []);

  /** Geometry of the chart. */
  protected readonly geo = computed(() => this.layout().geo);
  protected readonly items = computed(() => this.layout().items);

  private readonly layout = computed(() => {
    const rows = this.cleanRows();
    const f = this.format();
    const sc = this.domain();
    const W = Math.max(200, this.width());
    const vertical = this.vertical();
    const better = this.higherIsBetter();
    const items: Item[] = [];
    const mkBands = (r: TngBulletRow, pos: (v: number) => number): Band[] => {
      const rs = this.bandsOf(r);
      const out: Band[] = [];
      let prev = sc.min;
      rs.forEach((b, i) => {
        const to = tngClamp(b.to, sc.min, sc.max);
        const p0 = pos(prev);
        const p1 = pos(to);
        const lo = Math.min(p0, p1);
        const hi = Math.max(p0, p1);
        // lightness step 0 (darkest) to 2 (lightest): the poorer end is darker
        const k = rs.length > 1 ? i / (rs.length - 1) : 0;
        const step = Math.round((better ? k : 1 - k) * 2);
        if (hi - lo > 0) out.push({ a: lo, b: hi, step, label: this.bandName(rs, i) });
        prev = Math.max(prev, to);
      });
      return out;
    };
    const zeroOf = (pos: (v: number) => number): number => pos(Math.max(sc.min, Math.min(0, sc.max)));
    if (!vertical) {
      const rh = Math.max(28, this.rowHeight());
      const labW = Math.min(W * 0.36, rows.reduce((m, r) => Math.max(m, tngTextWidth(r.label, 12), r.sublabel ? tngTextWidth(r.sublabel, 11) : 0), 0));
      const vTexts = rows.map((r) => f(r.actual));
      const valW = this.showValues() ? vTexts.reduce((m, t) => Math.max(m, tngTextWidth(t, 12)), 0) + 8 : 0;
      const left = Math.round(labW) + 14;
      const right = Math.max(12, Math.round(valW) + 8);
      const top = 4;
      const h = top + rows.length * rh + 22;
      const pos = tngLinear(sc.min, sc.max, left, Math.max(left + 40, W - right));
      const bandH = Math.round(Math.min(26, rh * 0.62));
      const bh = Math.max(4, Math.round(bandH / 3));
      rows.forEach((r, i) => {
        const y0 = top + rh * i;
        const cy = y0 + rh / 2;
        const zero = zeroOf(pos);
        const end = pos(tngClamp(r.actual, sc.min, sc.max));
        const facts = this.factsOf(r);
        const tPos = facts.target === null ? null : pos(tngClamp(facts.target, sc.min, sc.max));
        const half = Math.min(15, rh * 0.36);
        items.push({
          row: r, index: i, bands: mkBands(r, pos), tPos, facts, text: this.textOf(facts),
          x: 0, y: y0, w: W, h: rh,
          lx: left - 10, ly: r.sublabel ? cy - 1 : cy + 4, label: tngFitText(r.label, labW + 4, 12), sub: r.sublabel ? tngFitText(r.sublabel, labW + 4, 11) : '',
          vlx: Math.max(end, tPos ?? end) + 8, vly: cy + 4, vText: vTexts[i],
          bar: { x: Math.min(zero, end), y: cy - bh / 2, w: Math.max(1.5, Math.abs(end - zero)), h: bh },
          band: { x: 0, y: cy - bandH / 2, w: 0, h: bandH },
          tgt: tPos === null ? null : { x1: tPos, y1: cy - half, x2: tPos, y2: cy + half },
        });
      });
      return { items, geo: { w: W, h, ticks: sc.ticks.map((t) => ({ t: f(t), p: pos(t) })), axisX: 0, axisY: h - 6 } };
    }
    const H = Math.max(120, this.height());
    const tickW = sc.ticks.reduce((m, t) => Math.max(m, tngTextWidth(f(t), 11)), 0);
    const left = Math.round(tickW) + 12;
    const top = this.showValues() ? 22 : 8;
    const h = top + H + (rows.some((r) => r.sublabel) ? 42 : 30);
    const pos = tngLinear(sc.min, sc.max, top + H, top);
    const colW = Math.max(24, (W - left - 8) / Math.max(1, rows.length));
    const bw = Math.round(tngClamp(colW * 0.5, 14, 52));
    rows.forEach((r, i) => {
      const cx = left + colW * (i + 0.5);
      const barW = Math.max(4, Math.round(bw / 3));
      const zero = zeroOf(pos);
      const end = pos(tngClamp(r.actual, sc.min, sc.max));
      const facts = this.factsOf(r);
      const tPos = facts.target === null ? null : pos(tngClamp(facts.target, sc.min, sc.max));
      const half = Math.min(bw / 2 + 4, 30);
      items.push({
        row: r, index: i, bands: mkBands(r, pos), tPos, facts, text: this.textOf(facts),
        x: cx - colW / 2, y: 0, w: colW, h,
        lx: cx, ly: top + H + 16, label: tngFitText(r.label, colW - 4, 12), sub: r.sublabel ? tngFitText(r.sublabel, colW - 4, 11) : '',
        vlx: cx, vly: Math.min(end, tPos ?? end) - 7, vText: f(r.actual),
        bar: { x: cx - barW / 2, y: Math.min(zero, end), w: barW, h: Math.max(1.5, Math.abs(end - zero)) },
        band: { x: cx - bw / 2, y: 0, w: bw, h: 0 },
        tgt: tPos === null ? null : { x1: cx - half, y1: tPos, x2: cx + half, y2: tPos },
      });
    });
    return { items, geo: { w: W, h, ticks: sc.ticks.map((t) => ({ t: f(t), p: pos(t) })), axisX: left - 8, axisY: 0 } };
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => tngObserveSize(this.host.nativeElement, destroyRef, (w) => w > 0 && this.width.set(Math.round(w))));
  }

  /** Highlights a row and shows its tooltip. */
  protected show(it: Item): void {
    const f = this.format();
    const hostW = this.host.nativeElement.clientWidth || this.width();
    const v = this.vertical();
    const px = v ? it.x + it.w / 2 : Math.max(60, Math.min(it.bar.x + it.bar.w, it.tPos ?? it.bar.x + it.bar.w));
    const py = v ? Math.min(it.bar.y, it.tgt?.y1 ?? it.bar.y) : it.y;
    const below = py < 60;
    this.tip.set({
      left: tngClampTip(px, 22, hostW),
      y: below ? (v ? py + 22 : it.y + it.h) : py - 4,
      below,
      title: it.row.label,
      line1: `${this.tx().actual}: ${f(it.facts.actual)}`,
      line2: it.facts.target === null ? '' : `${this.tx().target}: ${f(it.facts.target)}${it.facts.percentOfTarget === null ? '' : ` (${Math.round(it.facts.percentOfTarget)}%)`}`,
    });
    if (this.active() !== it.index) {
      this.active.set(it.index);
      this.activeChange.emit(it.index);
    }
  }

  protected onLeave(): void {
    this.tip.set(null);
    this.live.set('');
    if (this.active() !== null) {
      this.active.set(null);
      this.activeChange.emit(null);
    }
  }

  protected onKey(e: KeyboardEvent): void {
    const items = this.items();
    if (!items.length) return;
    const cur = this.active();
    const v = this.vertical();
    let next: number;
    if (e.key === (v ? 'ArrowRight' : 'ArrowDown')) next = cur === null ? 0 : Math.min(items.length - 1, cur + 1);
    else if (e.key === (v ? 'ArrowLeft' : 'ArrowUp')) next = cur === null ? items.length - 1 : Math.max(0, cur - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    else if (e.key === 'Escape') {
      this.onLeave();
      return;
    } else return;
    e.preventDefault();
    this.show(items[next]);
    this.live.set(items[next].text);
  }
}
