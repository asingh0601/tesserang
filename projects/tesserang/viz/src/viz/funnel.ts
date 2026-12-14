import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { tngClampTip, tngFitText, tngFunnelStages, tngObserveSize, tngVizFormat, TNG_VIZ_PALETTE, TngFunnelStat } from './viz-utils';

/** One stage of a funnel. */
export interface TngFunnelStage {
  /** Stage name. */
  label: string;
  /** How many reached this stage. */
  value: number;
  /** CSS colour of the stage; defaults to a shade of the theme colour. */
  color?: string;
}

/** `funnel` draws trapezoids that narrow to the next stage; `bars` draws plain bars. */
export type TngFunnelVariant = 'funnel' | 'bars';
/** `vertical` stacks the stages top to bottom; `horizontal` runs them left to right. */
export type TngFunnelOrientation = 'vertical' | 'horizontal';

interface Txt {
  x: number;
  y: number;
  t: string;
  cls: string;
  anchor: 'start' | 'middle' | 'end';
}
interface Shape {
  i: number;
  d: string;
  fill: string;
  stroke: string;
  texts: Txt[];
  cx: number;
  cy: number;
  tip: string;
}
interface Gap {
  x: number;
  y: number;
  t: string;
  anchor: 'start' | 'middle';
}

const defaultPercent = (p: number): string => `${(Math.round(p * 10) / 10).toString()}%`;

/**
 * A conversion funnel drawn as SVG: stages as trapezoids or bars, vertical or horizontal, with the conversion percentage
 * between stages and a tooltip. The picture is hidden from assistive technology; a text list with the same numbers takes
 * its place.
 *
 * @example
 * ```html
 * <tng-funnel [stages]="stages" orientation="horizontal" [height]="260" />
 * ```
 */
@Component({
  selector: 'tng-funnel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './funnel.scss',
  host: {
    class: 'tng-funnel',
    role: 'group',
    '[attr.aria-label]': 'label() || null',
    '(pointerleave)': 'tip.set(null)',
  },
  template: `
    @if (stats().length) {
      <svg class="tng-funnel__svg" aria-hidden="true" focusable="false" [attr.width]="width()" [attr.height]="size().h" [attr.viewBox]="'0 0 ' + width() + ' ' + size().h">
        @for (s of shapes(); track s.i) {
          <g class="tng-funnel__stage" (pointerenter)="onHover($event, s)" (pointermove)="onHover($event, s)">
            <path class="tng-funnel__shape" [attr.d]="s.d" [style.fill]="s.fill" [style.stroke]="s.stroke" />
            @for (t of s.texts; track $index) {
              <text [attr.class]="'tng-funnel__text ' + t.cls" [attr.x]="t.x" [attr.y]="t.y" [attr.text-anchor]="t.anchor">{{ t.t }}</text>
            }
          </g>
        }
        @for (g of gaps(); track $index) {
          <text class="tng-funnel__conv" [attr.x]="g.x" [attr.y]="g.y" [attr.text-anchor]="g.anchor">{{ g.t }}</text>
        }
      </svg>
    }
    <ul class="tng-funnel__sr">
      @for (s of stats(); track $index) {
        <li>{{ describe(s) }}</li>
      }
    </ul>
    @if (tip(); as p) {
      <div class="tng-funnel__tip" [class.tng-funnel__tip--below]="p.below" [style.left.px]="p.left" [style.top.px]="p.y">{{ p.text }}</div>
    }
  `,
})
export class TngFunnel {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The stages, from the widest to the narrowest. */
  readonly stages = input<TngFunnelStage[]>([]);
  /** Trapezoids or plain bars. */
  readonly variant = input<TngFunnelVariant>('funnel');
  /** Stack the stages top to bottom or run them left to right. */
  readonly orientation = input<TngFunnelOrientation>('vertical');
  /** Height of one stage in pixels when the orientation is vertical. */
  readonly stageHeight = input(54);
  /** Height of the drawing in pixels when the orientation is horizontal. */
  readonly height = input(300);
  /** Smallest width of a stage as a share of the widest, so that labels stay inside narrow stages. */
  readonly minRatio = input(0.22);
  /** Shows the percentage of the previous stage between stages. */
  readonly showConversion = input(true);
  /** Formats values. */
  readonly format = input<(value: number) => string>(tngVizFormat);
  /** Formats a percentage; the default gives one decimal, such as `42.5%`. */
  readonly percentFormat = input<(percent: number) => string>(defaultPercent);
  /** Accessible name of the funnel. */
  readonly label = input('');
  /** Words used in the text list and the tooltip, with `{p}` for the percentage. */
  readonly ofFirstText = input('{p} of the first stage');
  /** Words for the conversion, with `{p}` for the percentage. */
  readonly ofPreviousText = input('{p} of the previous stage');
  private readonly i18n = inject(TngI18n);

  protected readonly width = signal(560);
  protected readonly tip = signal<{ left: number; y: number; text: string; below: boolean } | null>(null);

  protected readonly stats = computed<TngFunnelStat[]>(() => tngFunnelStages(this.stages()));

  protected readonly size = computed(() => {
    const n = this.stats().length;
    if (this.orientation() === 'horizontal') return { h: this.height() };
    const gap = this.showConversion() ? 26 : 8;
    const band = this.variant() === 'bars' ? 44 : this.stageHeight();
    return { h: n * band + Math.max(0, n - 1) * gap };
  });

  private colorOf(i: number, n: number): { fill: string; stroke: string } {
    const own = this.stages()[i]?.color;
    if (own) return { fill: `color-mix(in srgb, ${own} 30%, var(--tng-surface))`, stroke: own };
    const c = TNG_VIZ_PALETTE[0];
    const pct = n > 1 ? 36 - (i / (n - 1)) * 16 : 30;
    return { fill: `color-mix(in srgb, ${c} ${pct}%, var(--tng-surface))`, stroke: c };
  }

  private geometry = computed(() => {
    const stats = this.stats();
    const n = stats.length;
    const W = this.width();
    const fmt = this.format();
    const pf = this.percentFormat();
    const max = Math.max(...stats.map((s) => s.value), 0);
    const ratio = (v: number): number => (max > 0 ? Math.max(this.minRatio(), v / max) : this.minRatio());
    const shapes: Shape[] = [];
    const gaps: Gap[] = [];
    const conv = this.showConversion();
    const bars = this.variant() === 'bars';
    const tipOf = (s: TngFunnelStat): string => this.describe(s);
    const r = (v: number): number => Math.round(v * 100) / 100;

    if (this.orientation() === 'vertical') {
      const gap = conv ? 26 : 8;
      const band = bars ? 44 : this.stageHeight();
      const cx = W / 2;
      stats.forEach((s, i) => {
        const y = i * (band + gap);
        const col = this.colorOf(i, n);
        const texts: Txt[] = [];
        let d: string;
        if (bars) {
          const bw = W * ratio(s.value);
          const by = y + 18;
          d = `M0 ${r(by)}H${r(bw)}V${r(by + 20)}H0Z`;
          texts.push({ x: 0, y: y + 12, t: tngFitText(s.label, W * 0.55), cls: 'is-label', anchor: 'start' });
          texts.push({ x: W, y: y + 12, t: `${fmt(s.value)}${s.ofFirst !== null && i > 0 ? ' · ' + pf(s.ofFirst) : ''}`, cls: 'is-value', anchor: 'end' });
        } else {
          const tw = W * ratio(s.value);
          const next = i < n - 1 ? W * ratio(stats[i + 1].value) : tw * 0.72;
          d = `M${r(cx - tw / 2)} ${r(y)}H${r(cx + tw / 2)}L${r(cx + next / 2)} ${r(y + band)}H${r(cx - next / 2)}Z`;
          const room = Math.min(tw, next) - 16;
          const two = band >= 46;
          texts.push({ x: cx, y: y + band / 2 + (two ? -2 : 4), t: tngFitText(s.label, room), cls: 'is-label', anchor: 'middle' });
          if (two) {
            const meta = `${fmt(s.value)}${s.ofFirst !== null && i > 0 ? ' · ' + pf(s.ofFirst) : ''}`;
            texts.push({ x: cx, y: y + band / 2 + 14, t: tngFitText(meta, room, 11), cls: 'is-value', anchor: 'middle' });
          }
        }
        shapes.push({ i, d, fill: bars ? col.stroke : col.fill, stroke: col.stroke, texts, cx: bars ? W / 2 : cx, cy: y, tip: tipOf(s) });
        if (conv && i > 0 && s.ofPrevious !== null) {
          gaps.push({ x: bars ? 0 : cx, y: y - gap / 2 + 4, t: `↓ ${pf(s.ofPrevious)}`, anchor: bars ? 'start' : 'middle' });
        }
      });
    } else {
      const H = this.height();
      const labelArea = 50;
      const area = Math.max(40, H - labelArea);
      const gap = conv ? 44 : 8;
      const sw = Math.max(20, (W - (n - 1) * gap) / Math.max(n, 1));
      const cy = area / 2;
      stats.forEach((s, i) => {
        const x = i * (sw + gap);
        const col = this.colorOf(i, n);
        const lh = area * ratio(s.value);
        let d: string;
        if (bars) d = `M${r(x)} ${r(area - lh)}H${r(x + sw)}V${r(area)}H${r(x)}Z`;
        else {
          const nh = i < n - 1 ? area * ratio(stats[i + 1].value) : lh * 0.72;
          d = `M${r(x)} ${r(cy - lh / 2)}L${r(x + sw)} ${r(cy - nh / 2)}V${r(cy + nh / 2)}L${r(x)} ${r(cy + lh / 2)}Z`;
        }
        const texts: Txt[] = [
          { x: x + sw / 2, y: area + 16, t: tngFitText(s.label, sw + gap - 4), cls: 'is-label', anchor: 'middle' },
          { x: x + sw / 2, y: area + 31, t: tngFitText(fmt(s.value), sw + gap - 4, 11), cls: 'is-value', anchor: 'middle' },
        ];
        if (i > 0 && s.ofFirst !== null) texts.push({ x: x + sw / 2, y: area + 45, t: tngFitText(pf(s.ofFirst), sw + gap - 4, 11), cls: 'is-value', anchor: 'middle' });
        shapes.push({ i, d, fill: bars ? col.stroke : col.fill, stroke: col.stroke, texts, cx: x + sw / 2, cy: bars ? area - lh : cy - lh / 2, tip: tipOf(s) });
        if (conv && i > 0 && s.ofPrevious !== null) gaps.push({ x: x - gap / 2, y: (bars ? area - 8 : cy) + 4, t: pf(s.ofPrevious), anchor: 'middle' });
      });
    }
    return { shapes, gaps };
  });

  protected readonly shapes = computed(() => this.geometry().shapes);
  protected readonly gaps = computed(() => this.geometry().gaps);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => tngObserveSize(this.host.nativeElement, destroyRef, (w) => w > 0 && this.width.set(Math.round(w))));
  }

  /** One line of text describing a stage; used for the hidden list and the tooltip. */
  protected describe(s: TngFunnelStat): string {
    const pf = this.percentFormat();
    let t = `${s.label}: ${this.format()(s.value)}`;
    if (s.ofFirst !== null && s !== this.stats()[0]) t += `, ${tngText(this.i18n, 'tng.funnel.ofFirstText', this.ofFirstText(), '{p} of the first stage').replace('{p}', pf(s.ofFirst))}`;
    if (s.ofPrevious !== null) t += `, ${tngText(this.i18n, 'tng.funnel.ofPreviousText', this.ofPreviousText(), '{p} of the previous stage').replace('{p}', pf(s.ofPrevious))}`;
    return t;
  }

  protected onHover(e: PointerEvent, s: Shape): void {
    const box = this.host.nativeElement.querySelector('svg')?.getBoundingClientRect();
    if (!box) return;
    const y = e.clientY - box.top - 8;
    const below = y < 30;
    this.tip.set({ left: tngClampTip(e.clientX - box.left, s.tip.length * 0.9, this.width()), y: below ? y + 28 : y, text: s.tip, below });
  }
}
