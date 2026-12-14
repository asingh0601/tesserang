import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, numberAttribute, output, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { tngCalendarGrid, tngClampTip, tngDateKey, tngObserveSize, tngParseDate, tngVizFormat } from './viz-utils';

/** One value of a calendar heatmap. */
export interface TngHeatmapDay {
  /** The day: a `YYYY-MM-DD` string, an ISO string, a Date or a timestamp. */
  date: string | Date | number;
  /** Value of the day, such as a count. */
  value: number;
}

/** `matrix` draws rows by columns; `calendar` draws days as week columns, like a contribution graph. */
export type TngHeatmapType = 'matrix' | 'calendar';

/** Payload of the `cellClick` output. */
export interface TngHeatmapCell {
  /** Row index (the weekday row in calendar mode). */
  row: number;
  /** Column index (the week column in calendar mode). */
  col: number;
  /** Value of the cell, or null when there is none. */
  value: number | null;
  /** Row label, or an empty string. */
  rowLabel: string;
  /** Column label, or an empty string. */
  columnLabel: string;
  /** The day, in calendar mode. */
  date: Date | null;
}

interface Cell {
  k: string;
  r: number;
  c: number;
  x: number;
  y: number;
  w: number;
  h: number;
  v: number | null;
  fill: string | null;
  light: boolean;
  aria: string;
  tip: string;
  text: string;
  rowLabel: string;
  colLabel: string;
  date: Date | null;
}
interface Row {
  r: number;
  cells: Cell[];
}
interface Axis {
  x: number;
  y: number;
  t: string;
  anchor: 'start' | 'end' | 'middle';
}

const stepColor = (i: number, n: number): string => {
  const pct = n <= 1 ? 100 : Math.round(16 + (i / (n - 1)) * 84);
  return `color-mix(in srgb, var(--tng-primary) ${pct}%, var(--tng-surface-raised))`;
};

/**
 * A heatmap drawn as SVG, either a matrix of rows by columns or a calendar of weeks (like a contribution graph). The
 * colour of a cell comes from a stepped scale built on the theme colour, or from `colors`. Cells show a tooltip and can
 * be moved between with the arrow keys; Enter or Space (or a click) emits `cellClick`.
 *
 * @example
 * ```html
 * <tng-heatmap type="calendar" [data]="activity" end="2026-12-12" label="Commits per day in the last year" />
 * ```
 */
@Component({
  selector: 'tng-heatmap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './heatmap.scss',
  host: {
    class: 'tng-heatmap',
    '(pointerleave)': 'tip.set(null)',
  },
  template: `
    @if (cells().length) {
      <div class="tng-heatmap__scroll">
        <svg
          class="tng-heatmap__svg"
          role="grid"
          [attr.aria-label]="label() || null"
          [attr.aria-rowcount]="rows().length"
          [attr.width]="geo().w"
          [attr.height]="geo().h"
          [attr.viewBox]="'0 0 ' + geo().w + ' ' + geo().h"
          (keydown)="onKey($event)"
        >
          @for (a of axisX(); track $index) {
            <text class="tng-heatmap__axis" aria-hidden="true" [attr.x]="a.x" [attr.y]="a.y" [attr.text-anchor]="a.anchor">{{ a.t }}</text>
          }
          @for (a of axisY(); track $index) {
            <text class="tng-heatmap__axis" aria-hidden="true" [attr.x]="a.x" [attr.y]="a.y" [attr.text-anchor]="a.anchor">{{ a.t }}</text>
          }
          @for (row of rows(); track row.r) {
            <g role="row">
              @for (c of row.cells; track c.k) {
                <g
                  role="gridcell"
                  class="tng-heatmap__cell"
                  [attr.data-k]="c.k"
                  [attr.tabindex]="c.k === tabKey() ? 0 : -1"
                  [attr.aria-label]="c.aria"
                  (click)="activate(c)"
                  (focus)="onFocusCell(c)"
                  (blur)="tip.set(null)"
                  (pointerenter)="onHover(c)"
                >
                  <rect
                    class="tng-heatmap__rect"
                    [class.is-empty]="c.fill === null"
                    [attr.x]="c.x"
                    [attr.y]="c.y"
                    [attr.width]="c.w"
                    [attr.height]="c.h"
                    [attr.rx]="type() === 'calendar' ? 2.5 : 4"
                    [style.fill]="c.fill"
                  />
                  @if (c.text) {
                    <text class="tng-heatmap__val" [class.is-light]="c.light" aria-hidden="true" [attr.x]="c.x + c.w / 2" [attr.y]="c.y + c.h / 2 + 4" text-anchor="middle">{{ c.text }}</text>
                  }
                </g>
              }
            </g>
          }
        </svg>
      </div>
      @if (showLegend()) {
        <div class="tng-heatmap__legend" aria-hidden="true">
          <span>{{ format()(scale().lo) }}</span>
          <span class="tng-heatmap__bar" [style.background]="gradient()"></span>
          <span>{{ format()(scale().hi) }}</span>
        </div>
      }
    } @else {
      <p class="tng-heatmap__empty">{{ emptyMsg() }}</p>
    }
    @if (tip(); as p) {
      <div class="tng-heatmap__tip" [class.tng-heatmap__tip--below]="p.below" [style.left.px]="p.left" [style.top.px]="p.y">{{ p.text }}</div>
    }
  `,
})
export class TngHeatmap {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);

  /** The values: rows of numbers (null or NaN leaves a cell empty) for `matrix`, or `{ date, value }` items for `calendar`. */
  readonly data = input<(number | null)[][] | TngHeatmapDay[]>([]);
  /** Matrix of rows by columns, or a calendar of weeks. */
  readonly type = input<TngHeatmapType>('matrix');
  /** Labels down the left side of a matrix. */
  readonly rowLabels = input<string[]>([]);
  /** Labels along the top of a matrix. */
  readonly columnLabels = input<string[]>([]);
  /** Colours of the scale from lowest to highest; replaces the theme-based steps. */
  readonly colors = input<string[] | null>(null);
  /** Number of colour steps when `colors` is not set. */
  readonly steps = input(5, { transform: numberAttribute });
  /** Value of the lowest colour; defaults to the smallest value in the data. */
  readonly min = input<number | null>(null);
  /** Value of the highest colour; defaults to the largest value in the data. */
  readonly max = input<number | null>(null);
  /** Formats values in the tooltip, legend and cells. */
  readonly format = input<(value: number) => string>(tngVizFormat);
  /** Writes the value in each matrix cell that is large enough. */
  readonly showValues = input(false);
  /** Shows the gradient legend. */
  readonly showLegend = input(true);
  /** Height of a matrix cell in pixels. */
  readonly cellHeight = input(30);
  /** Smallest width of a matrix cell; below it the heatmap scrolls sideways. */
  readonly minCellWidth = input(26);
  /** Space between cells in pixels. */
  readonly gap = input(3);
  /** First day of a calendar; defaults to 52 weeks before `end`. */
  readonly start = input<string | Date | null>(null);
  /** Last day of a calendar; defaults to the latest date in the data, or today. */
  readonly end = input<string | Date | null>(null);
  /** First day of the week in calendar mode: 0 for Sunday, 1 for Monday. */
  readonly weekStart = input<0 | 1>(0);
  /** Locale for month and weekday names in calendar mode. */
  readonly locale = input('en-US');
  /** Accessible name of the heatmap. */
  readonly label = input('');
  /** Text shown when there is nothing to draw. */
  readonly emptyText = input('No data to show.');
  /** Tooltip text of a cell without a value. */
  readonly noDataText = input('no data');
  /** Fires when a cell is clicked or activated with Enter or Space. */
  readonly cellClick = output<TngHeatmapCell>();

  protected readonly emptyMsg = computed(() => tngText(this.i18n, 'tng.heatmap.emptyText', this.emptyText(), 'No data to show.'));
  protected readonly width = signal(640);
  protected readonly tip = signal<{ left: number; y: number; text: string; below: boolean } | null>(null);
  private readonly activeKey = signal<string | null>(null);

  private readonly parsed = computed(() => {
    const d = (Array.isArray(this.data()) ? this.data() : []) as unknown[];
    if (this.type() === 'calendar') {
      const map = new Map<string, number>();
      let latest: Date | null = null;
      for (const it of d as TngHeatmapDay[]) {
        const dt = tngParseDate(it?.date);
        if (!dt || typeof it?.value !== 'number' || !Number.isFinite(it.value)) continue;
        const key = tngDateKey(dt);
        map.set(key, (map.get(key) ?? 0) + it.value);
        if (!latest || dt > latest) latest = dt;
      }
      return { map, latest, matrix: [] as (number | null)[][] };
    }
    const matrix = (d as (number | null)[][]).map((r) => (Array.isArray(r) ? r : []));
    return { map: new Map<string, number>(), latest: null as Date | null, matrix };
  });

  /** The range of values the colours cover. */
  protected readonly scale = computed(() => {
    const p = this.parsed();
    const vals: number[] = this.type() === 'calendar' ? [...p.map.values()] : p.matrix.flat().filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    // reduce, not Math.min(...list): a spread of a very long list overflows the stack
    let lo = this.min() ?? (vals.length ? vals.reduce((a, b) => (b < a ? b : a)) : 0);
    let hi = this.max() ?? (vals.length ? vals.reduce((a, b) => (b > a ? b : a)) : 0);
    if (hi < lo) [lo, hi] = [hi, lo];
    return { lo, hi };
  });

  protected readonly palette = computed<string[]>(() => {
    const c = this.colors();
    if (c && c.length) return c;
    const n = Math.max(2, Math.min(12, Math.round(this.steps()) || 5));
    return Array.from({ length: n }, (_, i) => stepColor(i, n));
  });

  protected readonly gradient = computed(() => `linear-gradient(to right, ${this.palette().join(', ')})`);

  private stepOf(v: number): number {
    const { lo, hi } = this.scale();
    const n = this.palette().length;
    const t = hi > lo ? Math.max(0, Math.min(1, (v - lo) / (hi - lo))) : 1;
    return Math.min(n - 1, Math.floor(t * n));
  }

  private readonly model = computed(() => {
    const type = this.type();
    const W = this.width();
    const gap = this.gap();
    const pal = this.palette();
    const fmt = this.format();
    const none = tngText(this.i18n, 'tng.heatmap.noDataText', this.noDataText(), 'no data');
    const cells: Cell[] = [];
    const axisX: Axis[] = [];
    const axisY: Axis[] = [];
    const p = this.parsed();
    const make = (r: number, c: number, x: number, y: number, w: number, h: number, v: number | null, rowLabel: string, colLabel: string, date: Date | null, name: string, showText: boolean): void => {
      const step = v === null ? -1 : this.stepOf(v);
      cells.push({
        k: `${r}-${c}`,
        r,
        c,
        x,
        y,
        w,
        h,
        v,
        fill: v === null ? null : pal[step],
        light: step >= Math.ceil(pal.length * 0.6),
        aria: `${name}: ${v === null ? none : fmt(v)}`,
        tip: `${name}: ${v === null ? none : fmt(v)}`,
        text: showText && v !== null ? fmt(v) : '',
        rowLabel,
        colLabel,
        date,
      });
    };

    if (type === 'calendar') {
      const end = tngParseDate(this.end()) ?? p.latest ?? tngParseDate(new Date())!;
      const start = tngParseDate(this.start()) ?? new Date(end.getFullYear(), end.getMonth(), end.getDate() - 7 * 52 - ((end.getDay() - this.weekStart() + 7) % 7));
      const grid = tngCalendarGrid(start, end, this.weekStart());
      const labelW = 32;
      const topH = 20;
      const s = Math.max(9, Math.min(18, Math.floor((W - labelW) / Math.max(grid.weeks, 1)) - gap));
      const loc = this.locale();
      const dayFmt = new Intl.DateTimeFormat(loc, { dateStyle: 'medium' });
      const wd = new Intl.DateTimeFormat(loc, { weekday: 'short' });
      const mo = new Intl.DateTimeFormat(loc, { month: 'short' });
      for (const g of grid.cells) {
        const v = p.map.has(g.key) ? p.map.get(g.key)! : null;
        make(g.row, g.col, labelW + g.col * (s + gap), topH + g.row * (s + gap), s, s, v, wd.format(g.date), mo.format(g.date), g.date, dayFmt.format(g.date), false);
      }
      for (const m of grid.months) axisX.push({ x: labelW + m.col * (s + gap), y: 12, t: mo.format(new Date(m.year, m.month, 1)), anchor: 'start' });
      const weekday = (dow: number): Date => new Date(2024, 0, 7 + dow); // 2024-01-07 is a Sunday
      const ws = this.weekStart();
      for (const row of ws === 0 ? [1, 3, 5] : [0, 2, 4]) {
        axisY.push({ x: labelW - 6, y: topH + row * (s + gap) + s - 3, t: wd.format(weekday(row + ws)), anchor: 'end' });
      }
      return { cells, axisX, axisY, w: labelW + grid.weeks * (s + gap), h: topH + 7 * (s + gap) };
    }

    const m = p.matrix;
    const rowsN = m.length;
    const colsN = m.reduce((a, r) => Math.max(a, r.length), 0);
    const rl = this.rowLabels();
    const cl = this.columnLabels();
    const labelW = rl.length ? Math.min(140, Math.max(...rl.map((t) => t.length)) * 6.6 + 14) : 0;
    const topH = cl.length ? 22 : 0;
    const cw = Math.max(this.minCellWidth(), (W - labelW) / Math.max(colsN, 1) - gap);
    const ch = this.cellHeight();
    for (let r = 0; r < rowsN; r++) {
      for (let c = 0; c < colsN; c++) {
        const raw = m[r][c];
        const v = typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
        const name = [rl[r] || tngText(this.i18n, 'tng.heatmap.rowName', undefined, 'Row {n}', { n: r + 1 }), cl[c] || tngText(this.i18n, 'tng.heatmap.columnName', undefined, 'column {n}', { n: c + 1 })].join(', ');
        make(r, c, labelW + c * (cw + gap), topH + r * (ch + gap), cw, ch, v, rl[r] ?? '', cl[c] ?? '', null, name, this.showValues() && cw >= 28 && ch >= 18);
      }
    }
    rl.slice(0, rowsN).forEach((t, r) => axisY.push({ x: labelW - 8, y: topH + r * (ch + gap) + ch / 2 + 4, t, anchor: 'end' }));
    const every = cl.length ? Math.max(1, Math.ceil((Math.max(...cl.map((t) => t.length)) * 6.4 + 4) / (cw + gap))) : 1;
    cl.slice(0, colsN).forEach((t, c) => {
      if (c % every === 0) axisX.push({ x: labelW + c * (cw + gap) + cw / 2, y: 14, t, anchor: 'middle' });
    });
    return { cells, axisX, axisY, w: labelW + colsN * (cw + gap) - gap, h: topH + rowsN * (ch + gap) - gap };
  });

  protected readonly cells = computed(() => this.model().cells);
  protected readonly axisX = computed(() => this.model().axisX);
  protected readonly axisY = computed(() => this.model().axisY);
  protected readonly geo = computed(() => ({ w: Math.ceil(this.model().w), h: Math.ceil(this.model().h) }));

  protected readonly rows = computed<Row[]>(() => {
    const byRow = new Map<number, Cell[]>();
    for (const c of this.cells()) {
      if (!byRow.has(c.r)) byRow.set(c.r, []);
      byRow.get(c.r)!.push(c);
    }
    return [...byRow.entries()].sort((a, b) => a[0] - b[0]).map(([r, cells]) => ({ r, cells }));
  });

  /** Cells in reading order: by row for a matrix, by week then weekday for a calendar. */
  private readonly ordered = computed(() => {
    const cal = this.type() === 'calendar';
    return [...this.cells()].sort((a, b) => (cal ? a.c - b.c || a.r - b.r : a.r - b.r || a.c - b.c));
  });

  /** The cell that is in the tab order: the last active one, else the first. */
  protected readonly tabKey = computed(() => {
    const k = this.activeKey();
    const ord = this.ordered();
    if (k && ord.some((c) => c.k === k)) return k;
    return ord.length ? ord[0].k : null;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => tngObserveSize(this.host.nativeElement, destroyRef, (w) => w > 0 && this.width.set(Math.round(w))));
  }

  protected activate(c: Cell): void {
    this.activeKey.set(c.k);
    this.cellClick.emit({ row: c.r, col: c.c, value: c.v, rowLabel: c.rowLabel, columnLabel: c.colLabel, date: c.date });
  }

  protected onFocusCell(c: Cell): void {
    this.activeKey.set(c.k);
    this.showTip(c);
  }

  protected onHover(c: Cell): void {
    this.showTip(c);
  }

  private showTip(c: Cell): void {
    const scroller = this.host.nativeElement.querySelector<HTMLElement>('.tng-heatmap__scroll');
    const x = c.x + c.w / 2 - (scroller?.scrollLeft ?? 0);
    const below = c.y < 30;
    this.tip.set({ left: tngClampTip(x, c.tip.length, this.host.nativeElement.clientWidth || this.width()), y: below ? c.y + c.h + 6 : c.y - 6, text: c.tip, below });
  }

  private focusCell(c: Cell): void {
    this.activeKey.set(c.k);
    this.host.nativeElement.querySelector<SVGGElement>(`[data-k="${c.k}"]`)?.focus();
  }

  protected onKey(e: KeyboardEvent): void {
    const key = (e.target as Element).closest?.('[data-k]')?.getAttribute('data-k');
    const list = this.ordered();
    const cur = list.find((c) => c.k === key);
    if (!cur) return;
    const cal = this.type() === 'calendar';
    const at = (r: number, c: number): Cell | undefined => list.find((x) => x.r === r && x.c === c);
    const sameRow = list.filter((x) => x.r === cur.r);
    let next: Cell | undefined;
    switch (e.key) {
      case 'ArrowRight':
        next = at(cur.r, cur.c + 1);
        break;
      case 'ArrowLeft':
        next = at(cur.r, cur.c - 1);
        break;
      case 'ArrowDown':
        next = cal ? list[list.indexOf(cur) + 1] : at(cur.r + 1, cur.c);
        break;
      case 'ArrowUp':
        next = cal ? list[list.indexOf(cur) - 1] : at(cur.r - 1, cur.c);
        break;
      case 'Home':
        next = e.ctrlKey || e.metaKey ? list[0] : sameRow.reduce((a, b) => (b.c < a.c ? b : a));
        break;
      case 'End':
        next = e.ctrlKey || e.metaKey ? list[list.length - 1] : sameRow.reduce((a, b) => (b.c > a.c ? b : a));
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        this.activate(cur);
        return;
      case 'Escape':
        this.tip.set(null);
        return;
      default:
        return;
    }
    e.preventDefault();
    if (next) this.focusCell(next);
  }
}
