import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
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
  TngDonutRow,
  TngDonutSlice,
  tngDonutLevel,
  tngDonutNav,
  tngDonutPath,
  tngDonutPercent,
  tngDonutPoint,
  tngDonutValidate,
} from './donut-logic';

export * from './donut-logic';

/** Template context of the `#center` slot of {@link TngDonutChart}. */
export interface TngDonutCenterContext {
  /** Sum of the slices that are shown. */
  $implicit: number;
  /** The sum as text. */
  text: string;
  /** Name of the level being shown (the total caption, or the slice drilled into). */
  label: string;
  /** How many levels deep the user is (0 at the top). */
  depth: number;
}

/** Details of the `sliceClick` event of {@link TngDonutChart}. */
export interface TngDonutSliceEvent {
  /** Name of the slice. */
  label: string;
  /** Its value. */
  value: number;
  /** Its share of the shown total, 0 to 100. */
  percent: number;
  /** Names from the top level down to the slice. */
  path: string[];
  /** True when the slice has parts the chart can drill into. */
  hasChildren: boolean;
}

/** Texts of {@link TngDonutChart}; pass any of them in `texts` to translate. `{label}`, `{value}`, `{count}`, `{total}` are replaced. */
export interface TngDonutTexts {
  /** Caption under the total in the centre at the top level. */
  total: string;
  /** Name of the group of small slices. */
  other: string;
  /** Shown when there is nothing to draw. */
  empty: string;
  /** Shown when every slice is switched off. */
  allHidden: string;
  /** Label of the button that goes up one level. */
  back: string;
  /** Name of the top level in the breadcrumb. */
  root: string;
  /** Hint read for a slice that can be opened. */
  drillHint: string;
  /** Hint read for a legend button that shows the parts of a slice; `{label}` is replaced. */
  showParts: string;
  /** Error for a negative value; `{label}` and `{value}` are replaced. */
  negative: string;
  /** Accessible summary of the chart; `{count}` and `{total}` are replaced. */
  summary: string;
  /** Announcement after drilling in; `{label}`, `{count}` and `{total}` are replaced. */
  drilled: string;
  /** Announcement after switching a slice off; `{label}` is replaced. */
  hiddenNote: string;
  /** Announcement after switching a slice on; `{label}` is replaced. */
  shownNote: string;
  /** Word for a switched-off slice in the legend. */
  hiddenWord: string;
  /** Name of the legend list. */
  legend: string;
  /** Column title of the data table: name. */
  colName: string;
  /** Column title of the data table: value. */
  colValue: string;
  /** Column title of the data table: share. */
  colShare: string;
}

const DEFAULT_TEXTS: TngDonutTexts = {
  total: 'Total',
  other: 'Other',
  empty: 'No data to show',
  allHidden: 'All slices are hidden',
  back: 'Back',
  root: 'All',
  drillHint: 'press Enter to open its parts',
  showParts: 'Show the parts of {label}',
  negative: 'The slice "{label}" has a negative value ({value}). Values must be zero or more.',
  summary: '{count} slices, total {total}',
  drilled: 'Showing {label}: {count} slices, total {total}',
  hiddenNote: '{label} hidden',
  shownNote: '{label} shown',
  hiddenWord: 'hidden',
  legend: 'Legend',
  colName: 'Name',
  colValue: 'Value',
  colShare: 'Share',
};

/** Marker shapes of the legend, one per palette slot, so colour is not the only cue. */
const SHAPES = [
  'M6 1a5 5 0 1 0 .001 0Z',
  'M1.5 1.5h9v9h-9Z',
  'M6 1L11 10.5H1Z',
  'M6 .8L11.2 6L6 11.2L.8 6Z',
  'M1 1.5h10L6 11Z',
  'M3.2 1.5h5.6L11.5 6L8.8 10.5H3.2L.5 6Z',
  'M4.2 1h3.6v3.2H11v3.6H7.8V11H4.2V7.8H1V4.2h3.2Z',
  'M6 .8L11 4.5L9.1 10.8H2.9L1 4.5Z',
];

interface Frame {
  label: string;
  slices: TngDonutSlice[];
  noGroup: boolean;
  from: string;
}

interface Geo {
  row: TngDonutRow;
  d: string;
  slot: number;
  fill: string;
  dx: number;
  dy: number;
  mx: number;
  my: number;
}

const VB = 240;
const C = VB / 2;
const OUTER = 108;
const POP = 7;
let uid = 0;

/**
 * A donut chart with a legend that switches slices on and off, a hover and focus highlight, a total in the centre and
 * drill-down: click (or press Enter on) a slice that has `children` to show its parts, with a breadcrumb and a back
 * button. Small slices are grouped into "Other". Keyboard: Tab into the chart, arrow keys move between slices, Enter or
 * Space opens a slice, Backspace goes up. A hidden data table and a live region carry the same information as text.
 *
 * @example
 * ```html
 * <tng-donut-chart [data]="browsers" [minAngle]="5" [patterns]="true" (sliceClick)="open($event)" />
 * ```
 */
function cleanSlices(list: unknown): TngDonutSlice[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((s): s is TngDonutSlice => !!s && typeof s === 'object')
    .map((s) => (Array.isArray(s.children) ? { ...s, children: cleanSlices(s.children) } : s));
}

@Component({
  selector: 'tng-donut-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet],
  styleUrl: './donut-chart.scss',
  host: {
    class: 'tng-donut',
    '[style.--tng-donut-size.px]': 'size()',
    '[class.tng-donut--active]': 'activeKey() !== null',
  },
  template: `
    @if (error(); as err) {
      <p class="tng-donut__error" role="alert">{{ err }}</p>
    } @else {
      @if (stack().length) {
        <nav class="tng-donut__crumbs" [attr.aria-label]="t().root">
          <button type="button" class="tng-donut__back" (click)="up()" [attr.aria-label]="t().back + ': ' + crumbs()[crumbs().length - 2]">
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M7.5 2L3.5 6l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
            {{ t().back }}
          </button>
          <ol>
            @for (c of crumbs(); track $index; let last = $last) {
              <li>
                @if (last) {
                  <span aria-current="location">{{ c }}</span>
                } @else {
                  <button type="button" class="tng-donut__crumb" (click)="goTo($index)">{{ c }}</button>
                }
              </li>
            }
          </ol>
        </nav>
      }
      <div class="tng-donut__layout">
        <div class="tng-donut__chart" #chart>
          <svg class="tng-donut__svg" [attr.viewBox]="'0 0 ' + vb + ' ' + vb" role="group" [attr.aria-label]="ariaText() + ': ' + summary()" (pointerleave)="tip.set(null)">
            @if (patterns()) {
              <defs>
                @for (p of patternSlots; track p) {
                  <pattern [attr.id]="id + '-p' + p" width="8" height="8" patternUnits="userSpaceOnUse" [attr.patternTransform]="p === 6 ? 'rotate(-45)' : p === 1 ? 'rotate(45)' : null">
                    @switch (p) {
                      @case (2) {
                        <circle cx="4" cy="4" r="1.3" class="tng-donut__pat-fill" />
                      }
                      @case (3) {
                        <path d="M0 2H8M0 6H8" class="tng-donut__pat" />
                      }
                      @case (4) {
                        <path d="M0 0H8M0 0V8" class="tng-donut__pat" />
                      }
                      @case (5) {
                        <path d="M2 0V8M6 0V8" class="tng-donut__pat" />
                      }
                      @case (7) {
                        <circle cx="4" cy="4" r="0.9" class="tng-donut__pat-fill" />
                      }
                      @default {
                        <path d="M0 1H8" class="tng-donut__pat" />
                      }
                    }
                  </pattern>
                }
              </defs>
            }
            @if (!geo().length) {
              <circle class="tng-donut__empty-ring" [attr.cx]="cx" [attr.cy]="cx" [attr.r]="ringMid()" [attr.stroke-width]="outer - inner()" fill="none" />
            }
            @for (g of geo(); track depthKey() + g.row.key) {
              <g class="tng-donut__enter">
                <path
                  class="tng-donut__slice"
                  [class.is-active]="activeKey() === g.row.key"
                  [class.is-open]="canDrill(g.row)"
                  fill-rule="evenodd"
                  [attr.d]="g.d"
                  [style.fill]="g.fill"
                  [style.--tng-donut-dx.px]="g.dx"
                  [style.--tng-donut-dy.px]="g.dy"
                  [attr.data-key]="g.row.key"
                  [attr.tabindex]="g.row.key === rovingKey() ? 0 : -1"
                  [attr.role]="canDrill(g.row) ? 'button' : 'img'"
                  [attr.aria-label]="sliceLabel(g.row)"
                  (pointerenter)="hover.set(g.row.key)"
                  (pointermove)="moveTip($event, g)"
                  (pointerleave)="hover.set(null)"
                  (click)="choose(g.row, false)"
                  (focus)="onFocus(g)"
                  (blur)="onBlur(g.row.key)"
                  (keydown)="onKey($event, g)"
                />
                @if (patterns() && g.slot !== 0) {
                  <path class="tng-donut__over" fill-rule="evenodd" [attr.d]="g.d" [attr.fill]="'url(#' + id + '-p' + (g.slot < 0 ? 5 : g.slot) + ')'" [style.--tng-donut-dx.px]="g.dx" [style.--tng-donut-dy.px]="g.dy" [class.is-active]="activeKey() === g.row.key" />
                }
              </g>
            }
          </svg>
          <div class="tng-donut__center">
            @if (centerTemplate(); as tpl) {
              <ng-container *ngTemplateOutlet="tpl; context: centerContext()" />
            } @else if (geo().length) {
              <strong class="tng-donut__total">{{ totalText() }}</strong>
              <span class="tng-donut__caption">{{ stack().length ? crumbs()[crumbs().length - 1] : t().total }}</span>
            } @else {
              <span class="tng-donut__caption">{{ level().rows.length ? t().allHidden : t().empty }}</span>
            }
          </div>
          @if (tipRow(); as r) {
            <div class="tng-donut__tip" aria-hidden="true" [style.left.%]="tipLeft()" [style.top.%]="tipTop()">
              <strong>{{ r.label }}</strong> {{ format(r.value) }} · {{ pct(r) }}
            </div>
          }
        </div>
        @if (showLegend() && level().rows.length) {
          <ul class="tng-donut__legend" [attr.aria-label]="t().legend">
            @for (r of level().rows; track depthKey() + r.key) {
              <li class="tng-donut__item" [class.is-hidden]="r.hidden" [class.is-active]="activeKey() === r.key" (pointerenter)="hover.set(r.hidden ? null : r.key)" (pointerleave)="hover.set(null)">
                <button type="button" class="tng-donut__toggle" [attr.aria-pressed]="!r.hidden" (click)="toggle(r)">
                  <svg class="tng-donut__marker" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <path [attr.d]="shape(r)" [style.fill]="fillOf(r)" />
                  </svg>
                  <span class="tng-donut__name">{{ r.label }}</span>
                  @if (r.hidden) {
                    <span class="tng-donut__meta">{{ t().hiddenWord }}</span>
                  } @else {
                    <span class="tng-donut__meta">
                      @if (showValues()) {
                        <span>{{ format(r.value) }}</span>
                      }
                      @if (showPercent()) {
                        <span>{{ pct(r) }}</span>
                      }
                    </span>
                  }
                </button>
                @if (canDrill(r)) {
                  <button type="button" class="tng-donut__open" [attr.aria-label]="fill(t().showParts, { label: r.label })" (click)="choose(r, false)">
                    <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M4.5 2l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  </button>
                }
              </li>
            }
          </ul>
        }
      </div>
      <table class="tng-donut__sr">
        <caption>{{ ariaText() }}</caption>
        <thead>
          <tr>
            <th scope="col">{{ t().colName }}</th>
            <th scope="col">{{ t().colValue }}</th>
            <th scope="col">{{ t().colShare }}</th>
          </tr>
        </thead>
        <tbody>
          @for (r of level().rows; track depthKey() + r.key) {
            <tr>
              <th scope="row">{{ r.label }}</th>
              <td>{{ format(r.value) }}</td>
              <td>{{ r.hidden ? t().hiddenWord : pct(r) }}</td>
            </tr>
          }
        </tbody>
      </table>
    }
    <div class="tng-donut__sr" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
  `,
})
export class TngDonutChart {
  /** The slices; a slice with `children` can be drilled into. */
  readonly data = input<TngDonutSlice[]>([]);
  /** Largest width of the chart in pixels (it shrinks to fit its container). */
  readonly size = input(260, { transform: numberAttribute });
  /** Width of the ring as a share of the radius, 0.1 to 0.9. */
  readonly thickness = input(0.38, { transform: numberAttribute });
  /** Slices smaller than this angle in degrees are grouped into "Other"; 0 turns grouping off. */
  readonly minAngle = input(4, { transform: numberAttribute });
  /** Degrees of space between neighbouring slices. */
  readonly gap = input(1.2, { transform: numberAttribute });
  /** Overlays each slice with a pattern so colour is not the only cue. */
  readonly patterns = input(false, { transform: booleanAttribute });
  /** Shows the legend. */
  readonly showLegend = input(true, { transform: booleanAttribute });
  /** Shows the value of each slice in the legend. */
  readonly showValues = input(true, { transform: booleanAttribute });
  /** Shows the percentage of each slice in the legend. */
  readonly showPercent = input(true, { transform: booleanAttribute });
  /** Lets the user drill into slices that have children. */
  readonly drillable = input(true, { transform: booleanAttribute });
  /** Writes values in short form (1.2K, 3.4M). */
  readonly compact = input(false, { transform: booleanAttribute });
  /** BCP 47 locale for numbers; empty uses the browser's. */
  readonly locale = input('');
  /** Formats a value as text; replaces the built-in number format. */
  readonly valueFormat = input<((value: number) => string) | null>(null);
  /** Accessible name of the chart. */
  readonly ariaLabel = input('Donut chart');
  /** Replaces any of the visible or spoken texts (for translation). */
  readonly texts = input<Partial<TngDonutTexts>>({});
  /** Template for the centre; context: `$implicit` (total), `text`, `label`, `depth`. */
  readonly centerTemplate = contentChild<TemplateRef<TngDonutCenterContext>>('center');
  /** Emits when a slice is clicked or chosen with the keyboard. */
  readonly sliceClick = output<TngDonutSliceEvent>();
  /** Emits the names from the top down whenever the drill level changes. */
  readonly levelChange = output<string[]>();
  /** Emits the message when the data has a negative value and the chart refuses to draw. */
  readonly invalid = output<string>();

  protected readonly id = `tng-donut-${++uid}`;
  protected readonly vb = VB;
  protected readonly cx = C;
  protected readonly outer = OUTER;
  protected readonly patternSlots = [1, 2, 3, 4, 5, 6, 7];
  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngDonutTexts>(() => {
    const own = this.texts();
    const out = { ...DEFAULT_TEXTS };
    for (const k of Object.keys(DEFAULT_TEXTS) as (keyof TngDonutTexts)[]) {
      out[k] = tngText(this.i18n, 'tng.donutChart.texts.' + k, own[k], DEFAULT_TEXTS[k]);
    }
    return out;
  });
  protected readonly ariaText = computed(() => tngText(this.i18n, 'tng.donutChart.ariaLabel', this.ariaLabel(), 'Donut chart'));
  protected readonly stack = linkedSignal<TngDonutSlice[], Frame[]>({ source: this.data, computation: () => [] });
  /** The data without null or non-object entries, at every depth. */
  protected readonly slices = computed(() => cleanSlices(this.data()));
  protected readonly hidden = linkedSignal<unknown, ReadonlySet<string>>({ source: () => [this.slices(), this.stack()], computation: () => new Set<string>() });
  protected readonly hover = signal<string | null>(null);
  protected readonly focusKey = signal<string | null>(null);
  protected readonly tip = signal<{ x: number; y: number; key: string } | null>(null);
  protected readonly announcement = signal('');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly chartEl = viewChild<ElementRef<HTMLElement>>('chart');

  protected readonly error = computed(() => tngDonutValidate(this.slices(), this.t().negative).error);
  protected readonly frame = computed<Frame>(() => {
    const s = this.stack();
    return s.length ? s[s.length - 1] : { label: this.t().root, slices: this.slices() ?? [], noGroup: false, from: '' };
  });
  protected readonly depthKey = computed(() => this.stack().map((f) => f.from).join('/') + '|');
  protected readonly crumbs = computed(() => [this.t().root, ...this.stack().map((f) => f.label)]);
  protected readonly inner = computed(() => OUTER * (1 - Math.max(0.1, Math.min(0.9, this.thickness()))));
  protected readonly ringMid = computed(() => (OUTER + this.inner()) / 2);

  protected readonly level = computed(() =>
    this.error()
      ? { rows: [] as TngDonutRow[], drawn: [] as TngDonutRow[], total: 0, shown: 0 }
      : tngDonutLevel(this.frame().slices, {
          minAngle: this.frame().noGroup ? 0 : this.minAngle(),
          otherLabel: this.t().other,
          hidden: this.hidden(),
        }),
  );

  protected readonly geo = computed<Geo[]>(() => {
    const lv = this.level();
    const inner = this.inner();
    const gap = lv.drawn.length > 1 ? this.gap() : 0;
    return lv.drawn.map((r) => {
      const arc = r.arc!;
      const slot = r.other ? -1 : r.source % 8;
      const rad = (arc.mid * Math.PI) / 180;
      const mid = tngDonutPoint(C, C, this.ringMid(), arc.mid);
      return {
        row: r,
        d: tngDonutPath(C, C, OUTER, inner, arc.start, arc.end, gap),
        slot,
        fill: this.fillOf(r),
        dx: lv.drawn.length > 1 ? Math.round(Math.sin(rad) * POP * 100) / 100 : 0,
        dy: lv.drawn.length > 1 ? Math.round(-Math.cos(rad) * POP * 100) / 100 : 0,
        mx: mid.x,
        my: mid.y,
      };
    });
  });

  protected readonly activeKey = computed(() => this.hover() ?? this.focusKey());
  protected readonly rovingKey = computed(() => {
    const f = this.focusKey();
    const g = this.geo();
    return f && g.some((x) => x.row.key === f) ? f : (g[0]?.row.key ?? null);
  });
  protected readonly tipRow = computed(() => {
    const t = this.tip();
    return t ? (this.level().drawn.find((r) => r.key === t.key) ?? null) : null;
  });
  protected readonly tipLeft = computed(() => Math.max(16, Math.min(84, ((this.tip()?.x ?? 0) / VB) * 100)));
  protected readonly tipTop = computed(() => ((this.tip()?.y ?? 0) / VB) * 100);
  protected readonly totalText = computed(() => this.format(this.level().shown));
  protected readonly summary = computed(() => tngKpiFill(this.t().summary, { count: this.level().rows.length, total: this.format(this.level().total) }));
  protected readonly centerContext = computed<TngDonutCenterContext>(() => ({
    $implicit: this.level().shown,
    text: this.totalText(),
    label: this.stack().length ? this.frame().label : this.t().total,
    depth: this.stack().length,
  }));

  private lastError: string | null = null;

  constructor() {
    effect(() => {
      const e = this.error();
      if (e !== this.lastError) {
        this.lastError = e;
        if (e) this.invalid.emit(e);
      }
    });
  }

  /** Fills `{name}` placeholders (used by the template). */
  protected fill(template: string, vars: Record<string, string | number>): string {
    return tngKpiFill(template, vars);
  }

  /** Formats a value with the custom formatter or `Intl`. */
  protected format(v: number): string {
    const f = this.valueFormat();
    if (f) return f(v);
    try {
      return new Intl.NumberFormat(this.locale() || undefined, { maximumFractionDigits: 2, notation: this.compact() ? 'compact' : 'standard' }).format(v);
    } catch {
      return String(v);
    }
  }

  protected pct(r: TngDonutRow): string {
    return tngDonutPercent(r.percent);
  }

  protected fillOf(r: TngDonutRow): string {
    if (r.color) return r.color;
    if (r.other) return 'color-mix(in srgb, var(--tng-text-muted) 55%, var(--tng-surface))';
    return TNG_VIZ_PALETTE[r.source % TNG_VIZ_PALETTE.length];
  }

  protected shape(r: TngDonutRow): string {
    return SHAPES[r.other ? 6 : r.source % SHAPES.length];
  }

  protected canDrill(r: TngDonutRow): boolean {
    return this.drillable() && !!r.children?.length;
  }

  protected sliceLabel(r: TngDonutRow): string {
    return `${r.label}: ${this.format(r.value)}, ${this.pct(r)}${this.canDrill(r) ? ', ' + this.t().drillHint : ''}`;
  }

  // ---- interaction ----

  protected moveTip(e: PointerEvent, g: Geo): void {
    const el = this.chartEl()?.nativeElement;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    this.tip.set({ x: ((e.clientX - r.left) / r.width) * VB, y: ((e.clientY - r.top) / r.height) * VB - 8, key: g.row.key });
  }

  protected onFocus(g: Geo): void {
    this.focusKey.set(g.row.key);
    this.tip.set({ x: g.mx + g.dx, y: g.my + g.dy - 14, key: g.row.key });
  }

  protected onBlur(key: string): void {
    if (this.focusKey() === key) this.focusKey.set(null);
    this.tip.set(null);
  }

  protected onKey(e: KeyboardEvent, g: Geo): void {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const list = this.geo();
    const to = tngDonutNav(list.indexOf(g), e.key, list.length);
    if (to !== null) {
      e.preventDefault();
      this.focusSlice(list[to].row.key);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.choose(g.row, true);
    } else if (e.key === 'Backspace' && this.stack().length) {
      e.preventDefault();
      this.up(true);
    }
  }

  /** Reports a click on a slice and drills into it when it has parts. */
  protected choose(r: TngDonutRow, byKey: boolean): void {
    this.sliceClick.emit({
      label: r.label,
      value: r.value,
      percent: r.percent,
      path: [...this.stack().map((f) => f.label), r.label],
      hasChildren: !!r.children?.length,
    });
    if (!this.canDrill(r)) return;
    const children = r.children as TngDonutSlice[];
    this.stack.update((s) => [...s, { label: r.label, slices: children, noGroup: r.other, from: r.key }]);
    this.afterLevelChange(byKey ? 'first' : null);
    const lv = this.level();
    this.announcement.set(tngKpiFill(this.t().drilled, { label: r.label, count: lv.rows.length, total: this.format(lv.total) }));
  }

  /** Goes up one level. */
  protected up(byKey = false): void {
    const s = this.stack();
    if (!s.length) return;
    const from = s[s.length - 1].from;
    this.stack.set(s.slice(0, -1));
    this.afterLevelChange(byKey ? from : null);
    this.announcement.set(this.crumbs()[this.crumbs().length - 1] ?? '');
  }

  /** Goes to a breadcrumb level (0 is the top). */
  protected goTo(depth: number): void {
    const s = this.stack();
    if (depth < 0 || depth >= s.length) return;
    this.stack.set(s.slice(0, depth));
    this.afterLevelChange(null);
    this.announcement.set(this.crumbs()[this.crumbs().length - 1] ?? '');
  }

  protected toggle(r: TngDonutRow): void {
    const next = new Set(this.hidden());
    if (next.has(r.key)) next.delete(r.key);
    else next.add(r.key);
    this.hover.set(null);
    this.hidden.set(next);
    this.announcement.set(tngKpiFill(next.has(r.key) ? this.t().hiddenNote : this.t().shownNote, { label: r.label }));
  }

  private afterLevelChange(focus: 'first' | string | null): void {
    this.hover.set(null);
    this.tip.set(null);
    this.focusKey.set(null);
    this.levelChange.emit(this.stack().map((f) => f.label));
    if (focus) afterNextRender(() => this.focusSlice(focus === 'first' ? (this.geo()[0]?.row.key ?? '') : focus), { injector: this.injector });
  }

  private focusSlice(key: string): void {
    for (const el of Array.from(this.host.nativeElement.querySelectorAll<SVGElement>('.tng-donut__slice'))) {
      if (el.getAttribute('data-key') === key) {
        el.focus();
        return;
      }
    }
  }
}
