import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, TngTextPipe, tngText } from 'tesserang';
import { tngClampTip, tngFitText, tngObserveSize, tngSquarify, tngVizFormat, TNG_VIZ_PALETTE } from './viz-utils';

/** One node of the treemap data. A node with `children` is the sum of them; a leaf needs `value`. */
export interface TngTreemapNode {
  /** Label of the tile. */
  name: string;
  /** Size of a leaf. Ignored when the node has children with a total above 0. */
  value?: number;
  /** Nested nodes; clicking the tile drills into them. */
  children?: TngTreemapNode[];
  /** CSS colour of the tile; wins over `colorBy`. */
  color?: string;
  /** Any other field can be used with `colorBy`. */
  [field: string]: unknown;
}

/** Payload of the `tileClick` output. */
export interface TngTreemapClick {
  /** The node of the tile. */
  node: TngTreemapNode;
  /** Names from the top to the node. */
  path: string[];
  /** Total value of the node. */
  value: number;
}

interface Tile {
  i: number;
  key: string;
  node: TngTreemapNode;
  value: number;
  pct: number;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  fill: string;
  canDrill: boolean;
  name: string;
  valueText: string;
  tip: string;
  aria: string;
}

function total(n: TngTreemapNode | null | undefined): number {
  if (!n || typeof n !== 'object') return 0; // a null or junk entry in the data counts as nothing
  if (Array.isArray(n.children) && n.children.length) {
    const s = n.children.reduce((a, c) => a + total(c), 0);
    if (s > 0) return s;
  }
  return typeof n.value === 'number' && Number.isFinite(n.value) && n.value > 0 ? n.value : 0;
}

const COLOR_LIKE = /^(#|rgb|hsl|var\(|color-mix|oklch|oklab|lab|lch)/i;

/**
 * A squarified treemap drawn as SVG. Tiles are sized by value; click (or Enter) drills into a tile with children, a
 * breadcrumb and a Back button lead out again. Labels are shown only where they fit; every tile has a full text name for
 * assistive technology and a tooltip. Arrow keys move between tiles, Escape or Backspace goes back.
 *
 * @example
 * ```html
 * <tng-treemap [data]="files" colorBy="kind" [format]="size" />
 * ```
 */
@Component({
  selector: 'tng-treemap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './treemap.scss',
  imports: [TngTextPipe],
  host: {
    class: 'tng-treemap',
    '(pointerleave)': 'tip.set(null)',
  },
  template: `
    <nav class="tng-treemap__nav" [attr.aria-label]="pathLabel() | tngText: 'tng.treemap.pathLabel' : 'Treemap path'">
      <button type="button" class="tng-treemap__btn" [disabled]="!canBack()" (click)="back()">
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
        <span>{{ backLabel() | tngText: 'tng.treemap.backLabel' : 'Back' }}</span>
      </button>
      <ol class="tng-treemap__crumbs">
        @for (c of crumbs(); track $index; let last = $last) {
          <li>
            @if (last) {
              <span class="tng-treemap__crumb tng-treemap__crumb--current" aria-current="location">{{ c }}</span>
            } @else {
              <button type="button" class="tng-treemap__crumb" (click)="drillTo($index)">{{ c }}</button>
              <span class="tng-treemap__sep" aria-hidden="true">/</span>
            }
          </li>
        }
      </ol>
    </nav>
    @if (tiles().length) {
      <svg
        class="tng-treemap__svg"
        role="group"
        [attr.width]="width()"
        [attr.height]="height()"
        [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
        [attr.aria-label]="label() || crumbs().join(' / ')"
        (keydown)="onKey($event)"
      >
        @for (t of tiles(); track t.key) {
          <g
            class="tng-treemap__tile"
            role="button"
            [attr.data-i]="t.i"
            [attr.tabindex]="t.i === active() ? 0 : -1"
            [attr.aria-label]="t.aria"
            [class.is-drill]="t.canDrill"
            (click)="activate(t)"
            (focus)="onFocusTile(t)"
            (blur)="tip.set(null)"
            (pointerenter)="onHover($event, t)"
            (pointermove)="onHover($event, t)"
          >
            <rect class="tng-treemap__rect" [attr.x]="t.x" [attr.y]="t.y" [attr.width]="t.w" [attr.height]="t.h" rx="4" [style.fill]="t.fill" [style.stroke]="t.color" />
            @if (t.name) {
              <text class="tng-treemap__name" [attr.x]="t.x + 8" [attr.y]="t.y + 18">{{ t.name }}</text>
            }
            @if (t.name && showValues() && t.h >= 40 && t.w >= 44) {
              <text class="tng-treemap__val" [attr.x]="t.x + 8" [attr.y]="t.y + 34">{{ t.valueText }}</text>
            }
            @if (t.canDrill && t.w >= 30 && t.h >= 26) {
              <path class="tng-treemap__chev" [attr.d]="'M' + (t.x + t.w - 16) + ' ' + (t.y + t.h - 14) + 'l4 4 4-4'" />
            }
          </g>
        }
      </svg>
    } @else {
      <p class="tng-treemap__empty">{{ emptyText() | tngText: 'tng.treemap.emptyText' : 'No data to show.' }}</p>
    }
    @if (tip(); as p) {
      <div class="tng-treemap__tip" [class.tng-treemap__tip--below]="p.below" [style.left.px]="p.left" [style.top.px]="p.y">{{ p.text }}</div>
    }
    <div class="tng-treemap__sr" aria-live="polite">{{ live() }}</div>
  `,
})
export class TngTreemap {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly i18n = inject(TngI18n);

  /** The data: one root node, or an array of top-level nodes that is wrapped in a root named `rootLabel`. */
  readonly data = input<TngTreemapNode | TngTreemapNode[]>([]);
  /** Name of the root crumb when `data` is an array. */
  readonly rootLabel = input('All');
  /** Chart height in pixels. */
  readonly height = input(360);
  /** Colouring: `branch` (one colour per top-level branch), `depth` (darker the deeper) or the name of a field on the nodes. */
  readonly colorBy = input<string>('branch');
  /** Formats values for labels and tooltips. */
  readonly format = input<(value: number) => string>(tngVizFormat);
  /** Shows the value under the name when the tile is tall enough. */
  readonly showValues = input(true);
  /** Accessible name of the chart; defaults to the current path. */
  readonly label = input('');
  /** Text of the Back button. */
  readonly backLabel = input('Back');
  /** Accessible name of the breadcrumb. */
  readonly pathLabel = input('Treemap path');
  /** Text shown when there is nothing to draw. */
  readonly emptyText = input('No data to show.');
  /** Text added to the name of a tile that can be opened. */
  readonly drillHint = input('press Enter to open');
  /** Fires when a tile is clicked or activated by keyboard. */
  readonly tileClick = output<TngTreemapClick>();
  /** Fires with the names from the root to the current level after drilling or going back. */
  readonly pathChange = output<string[]>();

  protected readonly width = signal(640);
  private readonly path = signal<number[]>([]);
  protected readonly active = signal(0);
  protected readonly tip = signal<{ left: number; y: number; text: string; below: boolean } | null>(null);
  protected readonly live = signal('');

  private readonly root = computed<TngTreemapNode>(() => {
    const d = this.data();
    return Array.isArray(d) ? { name: tngText(this.i18n, 'tng.treemap.rootLabel', this.rootLabel(), 'All'), children: d } : d;
  });

  /** Nodes from the root to the one being shown, following the path as far as it still exists. */
  private readonly trail = computed<TngTreemapNode[]>(() => {
    const out = [this.root()];
    for (const i of this.path()) {
      const next = out[out.length - 1].children?.[i];
      if (!next?.children?.length) break;
      out.push(next);
    }
    return out;
  });

  protected readonly crumbs = computed(() => this.trail().map((n) => n.name));
  protected readonly canBack = computed(() => this.trail().length > 1);

  protected readonly tiles = computed<Tile[]>(() => {
    const trail = this.trail();
    const cur = trail[trail.length - 1];
    const kids = (cur.children ?? []).filter((c) => total(c) > 0);
    if (!kids.length) return [];
    const W = this.width();
    const H = this.height();
    const values = kids.map(total);
    const sum = values.reduce((a, b) => a + b, 0);
    const rects = tngSquarify(values, 0, 0, W, H);
    const fmt = this.format();
    const mode = this.colorBy();
    const cats = new Map<string, number>();
    const names = trail.map((n) => n.name);
    const depth = trail.length - 1;
    const hint = tngText(this.i18n, 'tng.treemap.drillHint', this.drillHint(), 'press Enter to open');
    return kids.map((n, i) => {
      const r = rects[i];
      const gap = 1.5;
      const w = Math.max(0, r.w - gap * 2);
      const h = Math.max(0, r.h - gap * 2);
      const canDrill = !!n.children?.some((c) => total(c) > 0);
      let color: string;
      let pct = 26;
      if (n.color) color = n.color;
      else if (mode === 'depth') {
        color = TNG_VIZ_PALETTE[0];
        pct = Math.min(58, 18 + (depth + 1) * 12);
      } else if (mode === 'branch') {
        const branch = this.path().length ? (this.path()[0] ?? 0) : cur.children!.indexOf(n);
        color = TNG_VIZ_PALETTE[branch % TNG_VIZ_PALETTE.length];
      } else {
        const raw = n[mode];
        const s = raw === undefined || raw === null ? '' : String(raw);
        if (COLOR_LIKE.test(s)) color = s;
        else {
          if (!cats.has(s)) cats.set(s, cats.size);
          color = TNG_VIZ_PALETTE[cats.get(s)! % TNG_VIZ_PALETTE.length];
        }
      }
      const share = Math.round((values[i] / sum) * 1000) / 10;
      const valueText = fmt(values[i]);
      const nameFit = h >= 24 ? tngFitText(n.name, w - 16) : '';
      return {
        i,
        key: [...names, n.name, i].join('/'),
        node: n,
        value: values[i],
        pct: share,
        x: r.x + gap,
        y: r.y + gap,
        w,
        h,
        color,
        fill: `color-mix(in srgb, ${color} ${pct}%, var(--tng-surface))`,
        canDrill,
        name: nameFit,
        valueText,
        tip: `${n.name}: ${valueText} (${share}%)`,
        aria:
          this.i18n.tr('tng.treemap.tileLabel', '{name}: {value}, {pct}% of {parent}', { name: n.name, value: valueText, pct: share, parent: cur.name }) +
          (canDrill ? ', ' + hint : ''),
      };
    });
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => tngObserveSize(this.host.nativeElement, destroyRef, (w) => w > 0 && this.width.set(Math.round(w))));
  }

  private fullPath(t: Tile): string[] {
    return [...this.trail().map((n) => n.name), t.node.name];
  }

  /** Opens the tile if it has children, and always emits `tileClick`. */
  protected activate(t: Tile): void {
    this.tileClick.emit({ node: t.node, path: this.fullPath(t), value: t.value });
    if (!t.canDrill) return;
    const trail = this.trail();
    const cur = trail[trail.length - 1];
    const idx = cur.children!.indexOf(t.node);
    this.path.set([...this.path().slice(0, trail.length - 1), idx]);
    this.afterNav();
  }

  /** Goes up one level. */
  back(): void {
    if (!this.canBack()) return;
    this.path.set(this.path().slice(0, this.trail().length - 2));
    this.afterNav();
  }

  /** Goes to a level of the breadcrumb; 0 is the root. */
  drillTo(level: number): void {
    this.path.set(this.path().slice(0, Math.max(0, Math.min(level, this.trail().length - 1))));
    this.afterNav();
  }

  /** Returns to the root level. */
  reset(): void {
    this.drillTo(0);
  }

  private afterNav(): void {
    this.active.set(0);
    this.tip.set(null);
    const names = this.crumbs();
    this.pathChange.emit(names);
    this.live.set(names.join(' / '));
    afterNextRender(() => this.focusTile(0), { injector: this.injector });
  }

  private focusTile(i: number): void {
    const el = this.host.nativeElement.querySelector<SVGGElement>(`.tng-treemap__tile[data-i="${i}"]`);
    el?.focus();
  }

  protected onKey(e: KeyboardEvent): void {
    const tiles = this.tiles();
    if (!tiles.length) return;
    const cur = this.active();
    let next = cur;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = Math.min(tiles.length - 1, cur + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = Math.max(0, cur - 1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = tiles.length - 1;
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        this.activate(tiles[cur]);
        return;
      case 'Escape':
      case 'Backspace':
        if (this.canBack()) {
          e.preventDefault();
          this.back();
        }
        return;
      default:
        return;
    }
    e.preventDefault();
    this.active.set(next);
    this.focusTile(next);
  }

  protected onFocusTile(t: Tile): void {
    this.active.set(t.i);
    this.showTip(t.x + t.w / 2, t.y, t);
  }

  protected onHover(e: PointerEvent, t: Tile): void {
    const box = this.host.nativeElement.querySelector('svg')?.getBoundingClientRect();
    if (!box) return;
    this.showTip(e.clientX - box.left, e.clientY - box.top - 4, t);
  }

  private showTip(x: number, y: number, t: Tile): void {
    const nav = this.host.nativeElement.querySelector<HTMLElement>('.tng-treemap__nav');
    const top = (nav?.offsetHeight ?? 0) + (nav ? 8 : 0);
    const below = y + top < 34;
    this.tip.set({ left: tngClampTip(x, t.tip.length, this.width()), y: y + top + (below ? 24 : -6), text: t.tip, below });
  }
}
