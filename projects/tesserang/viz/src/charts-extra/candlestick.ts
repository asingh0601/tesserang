import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, input, numberAttribute, output, signal, untracked, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { tngObserveSize, tngTextWidth, tngVizFormat, TNG_VIZ_PALETTE } from '../viz/viz-utils';
import {
  tngCandleSummary,
  tngChartFormatTime,
  tngClamp,
  tngCompactNumber,
  tngDecimateCandles,
  tngLinear,
  tngMovingAverage,
  tngNiceScale,
  tngNormalizeCandles,
  tngTimeTicks,
  TngCandle,
  TngCandleBar,
} from './chart-math';

/** `candles` draws bodies and wicks; `ohlc` draws a bar with ticks for the open (left) and the close (right). */
export type TngCandlestickType = 'candles' | 'ohlc';
/** When the mouse wheel zooms: `modifier` needs Ctrl or Cmd (also sent by a trackpad pinch), `always` zooms on every wheel turn, `off` never. */
export type TngCandlestickWheelZoom = 'modifier' | 'always' | 'off';

interface Shape {
  b: TngCandleBar;
  idx: number;
  dir: 'up' | 'down' | 'flat';
  x: number;
  wick: [number, number];
  bodyX: number;
  bodyY: number;
  bodyW: number;
  bodyH: number;
  ohlc: string;
  vx: number;
  vy: number;
  vw: number;
  vh: number;
}
interface MaLine {
  d: string;
  color: string;
  period: number;
}

let candleUid = 0;

/**
 * A price chart drawn as SVG: candlesticks or OHLC bars with a volume sub-chart, a crosshair readout, calendar-aware time
 * ticks, optional moving averages, and pan and zoom (drag, pinch, buttons, keyboard; the wheel with Ctrl or Cmd).
 * A rising period is drawn hollow and a falling one filled, so colour is never the only cue. Large data sets are
 * aggregated into at most one bar per few pixels while zoomed out. Focus the chart: Left and Right move the crosshair,
 * Plus and Minus zoom, Page Up and Page Down pan, Home and End jump, 0 resets, Escape clears.
 *
 * @example
 * ```html
 * <tng-candlestick [data]="daily" [movingAverage]="[10, 30]" [format]="usd" label="ACME daily price" (rangeChange)="range.set($event)" />
 * ```
 */
@Component({
  selector: 'tng-candlestick',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './candlestick.scss',
  host: { class: 'tng-candlestick' },
  template: `
    @if (bars().length) {
      @if (showControls()) {
        <div class="tng-candlestick__bar" role="toolbar" [attr.aria-label]="txToolbar()">
          <button type="button" class="tng-candlestick__btn" [attr.aria-label]="txPanLeft()" [title]="txPanLeft()" [disabled]="!canPanLeft()" (click)="pan(-0.5)">&#8249;</button>
          <button type="button" class="tng-candlestick__btn" [attr.aria-label]="txPanRight()" [title]="txPanRight()" [disabled]="!canPanRight()" (click)="pan(0.5)">&#8250;</button>
          <button type="button" class="tng-candlestick__btn" [attr.aria-label]="txZoomIn()" [title]="txZoomIn()" [disabled]="!canZoomIn()" (click)="zoom(0.6)">+</button>
          <button type="button" class="tng-candlestick__btn" [attr.aria-label]="txZoomOut()" [title]="txZoomOut()" [disabled]="!canZoomOut()" (click)="zoom(1 / 0.6)">&#8722;</button>
          <button type="button" class="tng-candlestick__btn tng-candlestick__btn--text" [disabled]="!zoomed()" (click)="reset()">{{ txReset() }}</button>
        </div>
      }
      <div class="tng-candlestick__readout" aria-hidden="true">
        <b class="tng-candlestick__when">{{ readout().when }}</b>
        <span class="tng-candlestick__item"><i>{{ txOpen() }}</i> {{ readout().open }}</span>
        <span class="tng-candlestick__item"><i>{{ txHigh() }}</i> {{ readout().high }}</span>
        <span class="tng-candlestick__item"><i>{{ txLow() }}</i> {{ readout().low }}</span>
        <span class="tng-candlestick__item"><i>{{ txClose() }}</i> {{ readout().close }}</span>
        <span class="tng-candlestick__item tng-candlestick__chg" [class.is-up]="readout().dir === 'up'" [class.is-down]="readout().dir === 'down'">{{ readout().mark }} {{ readout().change }}</span>
        @if (hasVolume()) {
          <span class="tng-candlestick__item"><i>{{ txVolume() }}</i> {{ readout().volume }}</span>
        }
      </div>
      <svg
        class="tng-candlestick__svg"
        [class.is-drag]="dragging()"
        role="img"
        tabindex="0"
        [attr.aria-label]="summary()"
        [attr.width]="geo().w"
        [attr.height]="geo().h"
        [attr.viewBox]="'0 0 ' + geo().w + ' ' + geo().h"
        (keydown)="onKey($event)"
        (blur)="onLeave()"
        (pointerdown)="onDown($event)"
        (pointermove)="onMove($event)"
        (pointerup)="onUp($event)"
        (pointercancel)="onCancel($event)"
        (pointerleave)="onPointerLeave($event)"
        (wheel)="onWheel($event)"
      >
        @for (t of geo().ticks; track $index) {
          <line class="tng-candlestick__grid" [attr.x1]="geo().left" [attr.x2]="geo().w - geo().right" [attr.y1]="t.p" [attr.y2]="t.p" />
          <text class="tng-candlestick__axis" aria-hidden="true" [attr.x]="geo().w - geo().right + 6" [attr.y]="t.p + 4">{{ t.t }}</text>
        }
        @for (t of geo().times; track $index) {
          <line class="tng-candlestick__tick" [attr.x1]="t.x" [attr.x2]="t.x" [attr.y1]="geo().axisY" [attr.y2]="geo().axisY + 4" />
          <text class="tng-candlestick__axis" aria-hidden="true" [attr.x]="t.x" [attr.y]="geo().axisY + 17" [attr.text-anchor]="t.anchor">{{ t.t }}</text>
        }
        @if (hasVolume()) {
          <line class="tng-candlestick__grid" [attr.x1]="geo().left" [attr.x2]="geo().w - geo().right" [attr.y1]="geo().volBottom" [attr.y2]="geo().volBottom" />
          <text class="tng-candlestick__axis" aria-hidden="true" [attr.x]="geo().w - geo().right + 6" [attr.y]="geo().volTop + 10">{{ geo().volMax }}</text>
        }
        @for (s of geo().shapes; track s.b.from) {
          <g class="tng-candlestick__c" [class.is-up]="s.dir === 'up'" [class.is-down]="s.dir === 'down'" [class.is-flat]="s.dir === 'flat'" [class.is-active]="s.idx === activeIdx()">
            @if (type() === 'ohlc') {
              <path class="tng-candlestick__ohlc" [attr.d]="s.ohlc" />
            } @else {
              <line class="tng-candlestick__wick" [attr.x1]="s.x" [attr.x2]="s.x" [attr.y1]="s.wick[0]" [attr.y2]="s.wick[1]" />
              <rect class="tng-candlestick__body" [attr.x]="s.bodyX" [attr.y]="s.bodyY" [attr.width]="s.bodyW" [attr.height]="s.bodyH" />
            }
            @if (hasVolume() && s.vh > 0) {
              <rect class="tng-candlestick__vol" [attr.x]="s.vx" [attr.y]="s.vy" [attr.width]="s.vw" [attr.height]="s.vh" />
            }
          </g>
        }
        @for (m of geo().ma; track $index) {
          <path class="tng-candlestick__ma" [attr.d]="m.d" [style.stroke]="m.color" />
        }
        @if (geo().cross; as c) {
          <line class="tng-candlestick__cross" [attr.x1]="c.x" [attr.x2]="c.x" [attr.y1]="geo().top" [attr.y2]="geo().axisY" />
          <line class="tng-candlestick__cross" [attr.x1]="geo().left" [attr.x2]="geo().w - geo().right" [attr.y1]="c.y" [attr.y2]="c.y" />
          <rect class="tng-candlestick__tag" [attr.x]="geo().w - geo().right + 1" [attr.y]="c.y - 9" [attr.width]="c.tw" height="18" rx="3" />
          <text class="tng-candlestick__tag-text" aria-hidden="true" [attr.x]="geo().w - geo().right + 6" [attr.y]="c.y + 4">{{ c.t }}</text>
        }
      </svg>
      @if (showLegend()) {
        <ul class="tng-candlestick__legend" aria-hidden="true">
          <li class="tng-candlestick__legend-item"><span class="tng-candlestick__sw tng-candlestick__sw--up"></span>&#9650; {{ txUp() }}</li>
          <li class="tng-candlestick__legend-item"><span class="tng-candlestick__sw tng-candlestick__sw--down"></span>&#9660; {{ txDown() }}</li>
          @for (m of geo().ma; track $index) {
            <li class="tng-candlestick__legend-item"><span class="tng-candlestick__line" [style.background]="m.color"></span>{{ txMa() }} {{ m.period }}</li>
          }
        </ul>
      }
      <div class="tng-candlestick__sr"><table>
        <caption>{{ summary() }}</caption>
        <thead>
          <tr>
            <th scope="col">{{ txTime() }}</th>
            <th scope="col">{{ txOpen() }}</th>
            <th scope="col">{{ txHigh() }}</th>
            <th scope="col">{{ txLow() }}</th>
            <th scope="col">{{ txClose() }}</th>
            @if (hasVolume()) {
              <th scope="col">{{ txVolume() }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (s of geo().shapes; track s.b.from) {
            <tr>
              <th scope="row">{{ whenText(s.b.t) }}</th>
              <td>{{ format()(s.b.open) }}</td>
              <td>{{ format()(s.b.high) }}</td>
              <td>{{ format()(s.b.low) }}</td>
              <td>{{ format()(s.b.close) }}</td>
              @if (hasVolume()) {
                <td>{{ s.b.volume === null ? '' : volumeFormat()(s.b.volume) }}</td>
              }
            </tr>
          }
        </tbody>
      </table></div>
      <span class="tng-candlestick__live" aria-live="polite">{{ live() }}</span>
    } @else {
      <p class="tng-candlestick__empty">{{ txEmpty() }}</p>
    }
  `,
})
export class TngCandlestick {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly uid = 'tng-cs-' + ++candleUid;

  /** The candles: `{ time, open, high, low, close, volume? }`; time is a Date, an ISO string or milliseconds. Unsorted or invalid entries are repaired or dropped. */
  readonly data = input<TngCandle[]>([]);
  /** `candles` (bodies and wicks) or `ohlc` (bars with open and close ticks). */
  readonly type = input<TngCandlestickType>('candles');
  /** Height in pixels of the price panel. */
  readonly height = input(300, { transform: numberAttribute });
  /** Height in pixels of the volume panel. */
  readonly volumeHeight = input(64, { transform: numberAttribute });
  /** Shows the volume sub-chart when the candles carry volumes. */
  readonly showVolume = input(true);
  /** Periods of simple moving averages drawn over the price (for example `[20, 50]`), computed on the closing prices of the full data. */
  readonly movingAverage = input<number[]>([]);
  /** The most bars drawn at once; when more candles are in view, neighbours are aggregated (open of the first, close of the last, highest high, lowest low, summed volume). */
  readonly maxBars = input(300, { transform: numberAttribute });
  /** Formats prices in the axis, the readout and the table. */
  readonly format = input<(value: number) => string>(tngVizFormat);
  /** Formats volumes. */
  readonly volumeFormat = input<(value: number) => string>(tngCompactNumber);
  /** Locale of the dates on the time axis and in the readout. */
  readonly locale = input('en-US');
  /** Shows the buttons for pan, zoom and reset. */
  readonly showControls = input(true);
  /** Shows the legend of rising and falling periods and the moving averages. */
  readonly showLegend = input(true);
  /** Whether the mouse wheel zooms: `modifier` (Ctrl or Cmd held, also a trackpad pinch), `always` or `off`. Pinch on touch screens and the buttons always work. */
  readonly wheelZoom = input<TngCandlestickWheelZoom>('modifier');
  /** Accessible name of the chart; the generated summary is used when empty. */
  readonly label = input('');
  /** Builds the text alternative from the candles; replace it to translate or reword the summary. */
  readonly describe = input<((bars: TngCandleBar[], format: (v: number) => string) => string) | null>(null);
  /** Word for the opening price. */
  readonly openLabel = input('Open');
  /** Word for the highest price. */
  readonly highLabel = input('High');
  /** Word for the lowest price. */
  readonly lowLabel = input('Low');
  /** Word for the closing price. */
  readonly closeLabel = input('Close');
  /** Word for the traded volume. */
  readonly volumeLabel = input('Volume');
  /** Legend text for a rising period (close above open). */
  readonly upLabel = input('Up (hollow)');
  /** Legend text for a falling period (close below open). */
  readonly downLabel = input('Down (filled)');
  /** Legend prefix of a moving average, followed by its period. */
  readonly maLabel = input('MA');
  /** Header of the time column of the hidden table. */
  readonly timeHeader = input('Time');
  /** Accessible name of the toolbar with the pan and zoom buttons. */
  readonly toolbarLabel = input('Chart view');
  /** Accessible name of the button that pans left (back in time). */
  readonly panLeftLabel = input('Earlier');
  /** Accessible name of the button that pans right (forward in time). */
  readonly panRightLabel = input('Later');
  /** Accessible name of the zoom in button. */
  readonly zoomInLabel = input('Zoom in');
  /** Accessible name of the zoom out button. */
  readonly zoomOutLabel = input('Zoom out');
  /** Text of the button that shows all candles again. */
  readonly resetLabel = input('Reset');
  /** Text shown when there is no valid candle. */
  readonly emptyText = input('No data to show.');
  /** Fires when a candle (or an aggregated bar) is clicked or tapped. */
  readonly candleClick = output<TngCandleBar>();
  /** Fires with the bar under the pointer or the keyboard crosshair, or null when it leaves. */
  readonly activeChange = output<TngCandleBar | null>();
  /** Fires after pan or zoom with the index of the first and the index after the last candle in view. */
  readonly rangeChange = output<{ from: number; to: number }>();

  private readonly i18n = inject(TngI18n);
  protected readonly txOpen = computed(() => tngText(this.i18n, 'tng.candlestick.openLabel', this.openLabel(), 'Open'));
  protected readonly txHigh = computed(() => tngText(this.i18n, 'tng.candlestick.highLabel', this.highLabel(), 'High'));
  protected readonly txLow = computed(() => tngText(this.i18n, 'tng.candlestick.lowLabel', this.lowLabel(), 'Low'));
  protected readonly txClose = computed(() => tngText(this.i18n, 'tng.candlestick.closeLabel', this.closeLabel(), 'Close'));
  protected readonly txVolume = computed(() => tngText(this.i18n, 'tng.candlestick.volumeLabel', this.volumeLabel(), 'Volume'));
  protected readonly txUp = computed(() => tngText(this.i18n, 'tng.candlestick.upLabel', this.upLabel(), 'Up (hollow)'));
  protected readonly txDown = computed(() => tngText(this.i18n, 'tng.candlestick.downLabel', this.downLabel(), 'Down (filled)'));
  protected readonly txMa = computed(() => tngText(this.i18n, 'tng.candlestick.maLabel', this.maLabel(), 'MA'));
  protected readonly txTime = computed(() => tngText(this.i18n, 'tng.candlestick.timeHeader', this.timeHeader(), 'Time'));
  protected readonly txToolbar = computed(() => tngText(this.i18n, 'tng.candlestick.toolbarLabel', this.toolbarLabel(), 'Chart view'));
  protected readonly txPanLeft = computed(() => tngText(this.i18n, 'tng.candlestick.panLeftLabel', this.panLeftLabel(), 'Earlier'));
  protected readonly txPanRight = computed(() => tngText(this.i18n, 'tng.candlestick.panRightLabel', this.panRightLabel(), 'Later'));
  protected readonly txZoomIn = computed(() => tngText(this.i18n, 'tng.candlestick.zoomInLabel', this.zoomInLabel(), 'Zoom in'));
  protected readonly txZoomOut = computed(() => tngText(this.i18n, 'tng.candlestick.zoomOutLabel', this.zoomOutLabel(), 'Zoom out'));
  protected readonly txReset = computed(() => tngText(this.i18n, 'tng.candlestick.resetLabel', this.resetLabel(), 'Reset'));
  protected readonly txEmpty = computed(() => tngText(this.i18n, 'tng.candlestick.emptyText', this.emptyText(), 'No data to show.'));
  protected readonly width = signal(640);
  /** First source index in view and how many source candles; null shows everything. */
  private readonly view = signal<{ start: number; count: number } | null>(null);
  /** Source index of the bar under the crosshair, or -1. */
  private readonly activeFrom = signal(-1);
  protected readonly dragging = signal(false);
  protected readonly live = signal('');

  /** Candles cleaned and sorted. */
  protected readonly bars = computed(() => tngNormalizeCandles(this.data() ?? []));
  protected readonly hasVolume = computed(() => this.showVolume() && this.bars().some((b) => b.volume !== null));
  private readonly n = computed(() => this.bars().length);
  private readonly withTime = computed(() => {
    const b = this.bars();
    if (b.length < 2) return false;
    return (b[b.length - 1].t - b[0].t) / (b.length - 1) < 86_400_000 * 0.9;
  });

  protected readonly summary = computed(() => {
    if (this.label()) return this.label();
    const fn = this.describe();
    return fn ? fn(this.bars(), this.format()) : tngCandleSummary(this.bars(), this.format(), this.locale());
  });

  private readonly minCount = computed(() => Math.min(this.n(), 5));
  /** The range in view, clamped. */
  private readonly range = computed(() => {
    const n = this.n();
    const v = this.view();
    if (!v) return { start: 0, count: n };
    const count = tngClamp(Math.round(v.count), this.minCount(), n);
    return { start: tngClamp(Math.round(v.start), 0, n - count), count };
  });
  protected readonly zoomed = computed(() => this.range().count < this.n());
  protected readonly canPanLeft = computed(() => this.range().start > 0);
  protected readonly canPanRight = computed(() => this.range().start + this.range().count < this.n());
  protected readonly canZoomIn = computed(() => this.range().count > this.minCount());
  protected readonly canZoomOut = computed(() => this.range().count < this.n());

  private readonly margins = computed(() => {
    const f = this.format();
    const bars = this.bars();
    let hi = -Infinity;
    let lo = Infinity;
    for (const b of bars) {
      hi = Math.max(hi, b.high);
      lo = Math.min(lo, b.low);
    }
    return Math.max(44, Math.round(Math.max(tngTextWidth(f(hi), 11), tngTextWidth(f(lo), 11))) + 14);
  });

  /** How many source candles fold into one drawn bar. */
  private readonly group = computed(() => {
    const plotW = Math.max(40, this.width() - 8 - this.margins());
    const cap = Math.max(1, Math.min(Math.floor(this.maxBars()), Math.floor(plotW / 3)));
    return Math.max(1, Math.ceil(this.range().count / cap));
  });

  private readonly shown = computed(() => {
    const bars = this.bars();
    const { start, count } = this.range();
    const g = this.group();
    const a0 = Math.floor(start / g) * g;
    const slice = bars.slice(a0, start + count);
    return g > 1 ? tngDecimateCandles(slice, slice.length, g) : slice;
  });

  private readonly maSeries = computed(() => {
    const closes = this.bars().map((b) => b.close);
    return (this.movingAverage() ?? []).filter((p) => Number.isFinite(p) && p >= 2).map((p) => ({ period: Math.floor(p), values: tngMovingAverage(closes, p) }));
  });

  protected readonly activeIdx = computed(() => {
    const a = this.activeFrom();
    if (a < 0) return -1;
    return this.shown().findIndex((b) => b.from <= a && a < b.to);
  });

  protected readonly readout = computed(() => {
    const s = this.shown();
    const f = this.format();
    const i = this.activeIdx();
    const b = i >= 0 ? s[i] : s[s.length - 1];
    if (!b) return { when: '', open: '', high: '', low: '', close: '', change: '', mark: '', dir: 'flat', volume: '' };
    const diff = b.close - b.open;
    const pct = b.open === 0 ? '' : ` (${diff > 0 ? '+' : ''}${Math.round((diff / Math.abs(b.open)) * 1000) / 10}%)`;
    return {
      when: this.whenText(b.t),
      open: f(b.open),
      high: f(b.high),
      low: f(b.low),
      close: f(b.close),
      change: `${diff > 0 ? '+' : diff < 0 ? '-' : ''}${f(Math.abs(diff))}${pct}`,
      mark: diff > 0 ? '▲' : diff < 0 ? '▼' : '=',
      dir: diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat',
      volume: b.volume === null ? '' : this.volumeFormat()(b.volume),
    };
  });

  /** Geometry of the chart. */
  protected readonly geo = computed(() => {
    const f = this.format();
    const shown = this.shown();
    const W = Math.max(200, this.width());
    const left = 8;
    const right = this.margins();
    const top = 10;
    const H = Math.max(120, this.height());
    const hasVol = this.hasVolume();
    const VH = hasVol ? Math.max(30, this.volumeHeight()) : 0;
    const volTop = top + H + (hasVol ? 16 : 0);
    const volBottom = volTop + VH;
    const axisY = hasVol ? volBottom : top + H;
    const totalH = axisY + 24;
    const plotW = Math.max(40, W - left - right);
    const maSeries = this.maSeries();
    const m = shown.length;
    let lo = Infinity;
    let hi = -Infinity;
    for (const b of shown) {
      lo = Math.min(lo, b.low);
      hi = Math.max(hi, b.high);
    }
    for (const s of maSeries)
      for (const b of shown) {
        const v = s.values[b.to - 1];
        if (v !== null && v !== undefined) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      }
    if (!Number.isFinite(lo)) {
      lo = 0;
      hi = 1;
    }
    const pad = (hi - lo) * 0.05;
    const scale = tngNiceScale(lo >= 0 ? Math.max(0, lo - pad) : lo - pad, hi + pad, Math.max(3, Math.round(H / 50)));
    const y = tngLinear(scale.min, scale.max, top + H, top);
    const band = plotW / Math.max(1, m);
    const bw = tngClamp(band * 0.7, 1, 18);
    let maxVol = 0;
    for (const b of shown) if (b.volume !== null) maxVol = Math.max(maxVol, b.volume);
    const vy = tngLinear(0, maxVol || 1, volBottom, volTop);
    const ohlc = this.type() === 'ohlc';
    const tick = Math.max(2, Math.min(7, bw / 2));
    const shapes: Shape[] = shown.map((b, idx) => {
      const x = left + band * (idx + 0.5);
      const dir: Shape['dir'] = b.close > b.open ? 'up' : b.close < b.open ? 'down' : 'flat';
      const yo = y(b.open);
      const yc = y(b.close);
      const bodyH = Math.max(1.5, Math.abs(yc - yo));
      const volH = b.volume === null ? 0 : Math.max(b.volume > 0 ? 1 : 0, volBottom - vy(b.volume));
      return {
        b, idx, dir, x,
        wick: [y(b.high), y(b.low)],
        bodyX: x - bw / 2, bodyY: Math.min(yo, yc) - (bodyH - Math.abs(yc - yo)) / 2, bodyW: bw, bodyH,
        ohlc: `M${x} ${y(b.high)}V${y(b.low)}M${x - tick} ${yo}H${x}M${x} ${yc}H${x + tick}`,
        vx: x - Math.max(0.5, bw / 2), vy: volBottom - volH, vw: Math.max(1, bw), vh: volH,
      };
    });
    const palette = [TNG_VIZ_PALETTE[2], TNG_VIZ_PALETTE[3], TNG_VIZ_PALETTE[1], TNG_VIZ_PALETTE[4]];
    const ma: MaLine[] = maSeries.map((s, k) => {
      let d = '';
      let pen = false;
      for (const sh of shapes) {
        const v = s.values[sh.b.to - 1];
        if (v === null || v === undefined) {
          pen = false;
          continue;
        }
        d += `${pen ? 'L' : 'M'}${Math.round(sh.x * 10) / 10} ${Math.round(y(v) * 10) / 10}`;
        pen = true;
      }
      return { d, color: palette[k % palette.length], period: s.period };
    });
    const tk = tngTimeTicks(shown.map((b) => b.t), Math.max(2, Math.floor(plotW / 72)), this.locale());
    const times = tk.map((t) => {
      const x = left + band * (t.index + 0.5);
      const half = tngTextWidth(t.label, 11) / 2;
      return { x, t: t.label, anchor: (x - half < 0 ? 'start' : x + half > W ? 'end' : 'middle') as 'start' | 'middle' | 'end' };
    });
    const ai = this.activeIdx();
    let cross: { x: number; y: number; t: string; tw: number } | null = null;
    if (ai >= 0 && shapes[ai]) {
      const t = f(shapes[ai].b.close);
      cross = { x: shapes[ai].x, y: y(shapes[ai].b.close), t, tw: right - 2 };
    }
    return {
      w: W, h: totalH, left, right, top, axisY, volTop, volBottom, band, shapes, ma, times, cross,
      ticks: scale.ticks.map((t) => ({ t: f(t), p: y(t) })),
      volMax: maxVol ? this.volumeFormat()(maxVol) : '',
    };
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => tngObserveSize(this.host.nativeElement, destroyRef, (w) => w > 0 && this.width.set(Math.round(w))));
    effect(() => {
      this.bars();
      untracked(() => {
        this.view.set(null);
        this.activeFrom.set(-1);
      });
    });
  }

  /** Text of a date, with the time when candles are shorter than a day. */
  protected whenText(t: number): string {
    return tngChartFormatTime(t, this.locale(), this.withTime());
  }

  private setView(start: number, count: number): void {
    const n = this.n();
    const c = tngClamp(Math.round(count), this.minCount(), n);
    const s = tngClamp(Math.round(start), 0, n - c);
    const cur = this.range();
    if (s === cur.start && c === cur.count) return;
    this.view.set({ start: s, count: c });
    this.rangeChange.emit({ from: s, to: s + c });
  }

  /** Moves the view by a fraction of what is visible (negative goes back in time). */
  pan(fraction: number): void {
    const r = this.range();
    this.setView(r.start + Math.round(r.count * fraction), r.count);
  }

  /** Scales the visible span by `factor` (below 1 zooms in) around `anchor`, a position from 0 (left) to 1 (right) in the plot. */
  zoom(factor: number, anchor = 0.5): void {
    const r = this.range();
    const count = tngClamp(Math.round(r.count * factor), this.minCount(), this.n());
    this.setView(r.start + anchor * r.count - anchor * count, count);
  }

  /** Shows all candles again. */
  reset(): void {
    if (!this.view()) return;
    this.view.set(null);
    this.rangeChange.emit({ from: 0, to: this.n() });
  }

  private setActive(from: number): void {
    if (from === this.activeFrom()) return;
    this.activeFrom.set(from);
    const i = this.activeIdx();
    this.activeChange.emit(i >= 0 ? this.shown()[i] : null);
  }

  protected onLeave(): void {
    this.live.set('');
    this.setActive(-1);
  }

  // ----- pointer: hover, drag to pan, pinch to zoom -----
  private readonly pointers = new Map<number, number>();
  private dragFrom: { x: number; start: number } | null = null;
  private pinch = 0;
  private moved = false;

  private plotX(e: PointerEvent | WheelEvent): number {
    const svg = e.currentTarget as SVGElement;
    const r = svg.getBoundingClientRect();
    return (e.clientX - r.left) * (this.geo().w / (r.width || 1));
  }

  private indexAt(x: number): number {
    const g = this.geo();
    return tngClamp(Math.floor((x - g.left) / g.band), 0, Math.max(0, this.shown().length - 1));
  }

  protected onDown(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const x = this.plotX(e);
    this.pointers.set(e.pointerId, x);
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      /* not capturable */
    }
    this.moved = false;
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinch = Math.abs(a - b);
      this.dragFrom = null;
    } else this.dragFrom = { x, start: this.range().start };
  }

  protected onMove(e: PointerEvent): void {
    const x = this.plotX(e);
    if (this.pointers.has(e.pointerId)) {
      this.pointers.set(e.pointerId, x);
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const dist = Math.abs(a - b);
        if (this.pinch > 8 && dist > 8) {
          const g = this.geo();
          const mid = ((a + b) / 2 - g.left) / (g.w - g.left - g.right);
          const r = this.range();
          const count = tngClamp(Math.round((r.count * this.pinch) / dist), this.minCount(), this.n());
          if (count !== r.count) this.setView(r.start + tngClamp(mid, 0, 1) * (r.count - count), count);
        }
        this.pinch = dist;
        this.moved = true;
        return;
      }
      if (this.dragFrom) {
        if (Math.abs(x - this.dragFrom.x) > 4) {
          this.moved = true;
          this.dragging.set(true);
        }
        if (this.moved) {
          const g = this.geo();
          const perBar = (g.w - g.left - g.right) / this.range().count;
          this.setView(this.dragFrom.start - (x - this.dragFrom.x) / perBar, this.range().count);
          return;
        }
      }
    }
    if (e.pointerType === 'mouse' && !this.dragging()) this.hover(x);
  }

  private hover(x: number): void {
    const s = this.shown();
    if (!s.length) return;
    this.setActive(s[this.indexAt(x)].from);
  }

  protected onUp(e: PointerEvent): void {
    const x = this.plotX(e);
    const wasDrag = this.dragging() || (this.moved && this.pointers.size > 1);
    this.pointers.delete(e.pointerId);
    try {
      (e.currentTarget as Element).releasePointerCapture(e.pointerId);
    } catch {
      /* not captured */
    }
    this.pinch = 0;
    if (this.pointers.size === 0) {
      this.dragFrom = null;
      this.dragging.set(false);
    } else if (this.pointers.size === 1) {
      this.dragFrom = { x: [...this.pointers.values()][0], start: this.range().start };
    }
    if (!wasDrag && !this.moved) {
      const s = this.shown();
      if (!s.length) return;
      const b = s[this.indexAt(x)];
      this.setActive(b.from);
      this.candleClick.emit(b);
    }
  }

  protected onCancel(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    this.pinch = 0;
    this.dragFrom = null;
    this.dragging.set(false);
  }

  protected onPointerLeave(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && !this.pointers.size) this.onLeave();
  }

  protected onWheel(e: WheelEvent): void {
    const mode = this.wheelZoom();
    if (mode === 'off' || (mode === 'modifier' && !e.ctrlKey && !e.metaKey)) return;
    e.preventDefault();
    const g = this.geo();
    const anchor = tngClamp((this.plotX(e) - g.left) / (g.w - g.left - g.right), 0, 1);
    this.zoom(e.deltaY < 0 ? 0.85 : 1 / 0.85, anchor);
  }

  // ----- keyboard -----
  private ensureVisible(from: number): void {
    const r = this.range();
    if (from < r.start) this.setView(from, r.count);
    else if (from >= r.start + r.count) this.setView(from - r.count + 1, r.count);
  }

  private announce(): void {
    const i = this.activeIdx();
    const b = this.shown()[i];
    if (!b) return;
    const f = this.format();
    this.live.set(`${this.whenText(b.t)}: ${this.txOpen()} ${f(b.open)}, ${this.txHigh()} ${f(b.high)}, ${this.txLow()} ${f(b.low)}, ${this.txClose()} ${f(b.close)}`);
  }

  protected onKey(e: KeyboardEvent): void {
    const n = this.n();
    if (!n || e.ctrlKey || e.metaKey || e.altKey) return;
    const g = this.group();
    const cur = this.activeFrom();
    let next: number | null = null;
    switch (e.key) {
      case 'ArrowRight':
        next = cur < 0 ? this.shown()[this.shown().length - 1].from : Math.min(n - 1, Math.floor(cur / g) * g + g);
        break;
      case 'ArrowLeft':
        next = cur < 0 ? this.shown()[this.shown().length - 1].from : Math.max(0, Math.floor(cur / g) * g - g);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = Math.floor((n - 1) / g) * g;
        break;
      case 'PageUp':
        this.pan(-0.5);
        break;
      case 'PageDown':
        this.pan(0.5);
        break;
      case '+':
      case '=':
        this.zoom(0.6);
        break;
      case '-':
      case '_':
        this.zoom(1 / 0.6);
        break;
      case '0':
        this.reset();
        break;
      case 'Escape':
        this.onLeave();
        return;
      default:
        return;
    }
    e.preventDefault();
    if (next !== null) {
      this.ensureVisible(next);
      this.setActive(next);
    } else if (cur >= 0 && this.activeIdx() < 0) {
      const r = this.range();
      this.setActive(tngClamp(cur, r.start, r.start + r.count - 1));
    }
    this.announce();
  }
}
