import { NgTemplateOutlet } from '@angular/common';
import { TngI18n, tngText } from 'tesserang';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import {
  createColorScale,
  featureId,
  featureRings,
  nearestInDirection,
  projectRings,
  ringsCentroid,
  ringsToPath,
  simplifyRing,
  TngGeoFeatureCollection,
  TngRing,
} from './geo-utils';
import { boundsOf, clampNumber, createProjection, fitTransform, projectedExtent, TngAlbersOptions, TngProjectionName } from './projections';
import { tileMapSize, TngTile } from './tile-maps';

/** What a region click or the tooltip template receives. */
export interface TngChoroplethRegion {
  /** Region id. */
  id: string;
  /** Region name (the `nameProperty` of a feature, or the tile name). */
  name: string;
  /** The value of the region, or `null` when there is no data. */
  value: number | null;
  /** The value formatted for display (empty without data). */
  formatted: string;
}

/** Payload of the `regionClick` output. */
export interface TngChoroplethClick extends TngChoroplethRegion {
  /** The DOM event that caused it (click or keyboard). */
  originalEvent: Event;
}

interface BaseRegion {
  id: string;
  name: string;
  rings: TngRing[];
  tile: { x: number; y: number; w: number; h: number } | null;
  cx: number;
  cy: number;
}

interface RegionVm extends TngChoroplethRegion {
  idx: number;
  d: string;
  tile: BaseRegion['tile'];
  cx: number;
  cy: number;
  fill: string;
  ink: string | null;
  hasData: boolean;
  aria: string;
}

const VIEW_W = 1000;
const TILE = 100;
const GAP = 8;
let nextUid = 0;

/** Picks a readable label colour for a CSS hex colour; `null` when the colour is not a plain hex value. */
function contrastInk(color: string | null): string | null {
  const m = color ? /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim()) : null;
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#111827' : '#ffffff';
}

/**
 * A region-coloured map. Give it GeoJSON polygons (`features`) or a tile-grid layout (`tiles`, for example `TNG_US_TILE_MAP`)
 * and a `values` map from region id to number. Zoom with the buttons, Ctrl+wheel, a pinch or the + and - keys; drag to pan.
 * Keyboard: Tab to the map, arrows move to the nearest region in that direction, Home and End jump, Enter or Space selects.
 *
 * @example
 * ```html
 * <tng-choropleth />
 * ```
 */
@Component({
  selector: 'tng-choropleth',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './choropleth.scss',
  imports: [NgTemplateOutlet],
  host: {
    class: 'tng-choropleth',
  },
  template: `
    @if (zoomable() && showControls()) {
      <div class="tng-choropleth__controls" role="group" [attr.aria-label]="txt().zoom">
        <button type="button" class="tng-choropleth__btn" [attr.aria-label]="txt().zoomIn" [disabled]="zoom() >= maxZoom()" (click)="zoomBy(1.6)">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
        </button>
        <button type="button" class="tng-choropleth__btn" [attr.aria-label]="txt().zoomOut" [disabled]="zoom() <= 1" (click)="zoomBy(1 / 1.6)">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
        </button>
        <button type="button" class="tng-choropleth__btn" [attr.aria-label]="txt().reset" [disabled]="zoom() === 1 && panX() === 0 && panY() === 0" (click)="resetView()">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v3h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
        </button>
      </div>
    }

    <div class="tng-choropleth__stage">
      <svg
        #svg
        class="tng-choropleth__svg"
        [class.is-zoomed]="zoom() > 1"
        [class.is-panning]="panning()"
        [attr.viewBox]="'0 0 ' + base().w + ' ' + base().h"
        role="group"
        [attr.aria-label]="txt().aria"
        (pointerdown)="onPointerDown($event)"
        (pointermove)="onPointerMove($event)"
        (pointerup)="onPointerUp($event)"
        (pointercancel)="onPointerUp($event)"
        (wheel)="onWheel($event)"
      >
        <defs>
          <pattern [attr.id]="patternId" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect class="tng-choropleth__nodata-bg" width="10" height="10" />
            <line class="tng-choropleth__nodata-line" x1="0" y1="0" x2="0" y2="10" />
          </pattern>
        </defs>
        <g [attr.transform]="transform()">
          @for (r of regions(); track r.id) {
            <g
              class="tng-choropleth__region"
              [class.is-selected]="isSelected(r.id)"
              [class.is-nodata]="!r.hasData"
              [attr.data-idx]="r.idx"
              [attr.role]="selectable() ? 'button' : 'img'"
              [attr.aria-pressed]="selectable() ? isSelected(r.id) : null"
              [attr.aria-label]="r.aria"
              [attr.tabindex]="r.idx === activeIdx() ? 0 : -1"
              (click)="onRegionClick($event, r)"
              (keydown)="onRegionKey($event, r)"
              (focus)="onRegionFocus(r)"
              (blur)="onRegionBlur(r)"
              (pointerenter)="onRegionEnter($event, r)"
              (pointermove)="onRegionMove($event)"
              (pointerleave)="onRegionLeave(r)"
            >
              @if (r.tile; as t) {
                <rect class="tng-choropleth__shape" [attr.x]="t.x" [attr.y]="t.y" [attr.width]="t.w" [attr.height]="t.h" rx="12" [style.fill]="r.fill" />
                <text
                  class="tng-choropleth__label"
                  [attr.x]="t.x + t.w / 2"
                  [attr.y]="t.y + t.h / 2"
                  text-anchor="middle"
                  dominant-baseline="central"
                  [style.fill]="r.ink"
                >{{ r.id }}</text>
              } @else {
                <path class="tng-choropleth__shape" fill-rule="evenodd" [attr.d]="r.d" [style.fill]="r.fill" />
              }
            </g>
          }
          <g class="tng-choropleth__overlay" aria-hidden="true">
            @for (o of highlighted(); track o.id) {
              @if (o.tile; as t) {
                <rect class="tng-choropleth__outline" [class.is-selected]="o.sel" [attr.x]="t.x" [attr.y]="t.y" [attr.width]="t.w" [attr.height]="t.h" rx="12" />
              } @else {
                <path class="tng-choropleth__outline" [class.is-selected]="o.sel" fill-rule="evenodd" [attr.d]="o.d" />
              }
            }
          </g>
        </g>
      </svg>

      @if (tip(); as t) {
        <div class="tng-choropleth__tip" aria-hidden="true" [style.left.px]="tipX()" [style.top.px]="tipY()">
          @if (tooltipTpl(); as tpl) {
            <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: t }" />
          } @else {
            <strong>{{ t.name }}</strong>
            <span>{{ t.formatted || txt().noData }}</span>
          }
        </div>
      }
    </div>

    @if (legend()) {
      <div class="tng-choropleth__legend" role="list" [attr.aria-label]="txt().legend">
        @if (txt().legend) {
          <span class="tng-choropleth__legend-title">{{ txt().legend }}</span>
        }
        @for (s of scale().legend; track $index) {
          <span class="tng-choropleth__legend-item" role="listitem">
            <i class="tng-choropleth__swatch" [style.background]="s.color"></i>{{ fmt(s.from) }} – {{ fmt(s.to) }}
          </span>
        }
        @if (hasMissing()) {
          <span class="tng-choropleth__legend-item" role="listitem">
            <i class="tng-choropleth__swatch tng-choropleth__swatch--nodata"></i>{{ txt().noData }}
          </span>
        }
      </div>
    }
    <span class="tng-choropleth__sr" role="status" aria-live="polite">{{ announce() }}</span>
  `,
})
export class TngChoropleth {
  /** GeoJSON polygons (a FeatureCollection of Polygon and MultiPolygon features), each with an id. */
  readonly features = input<TngGeoFeatureCollection | null>(null);
  /** A tile-grid layout (for example `TNG_US_TILE_MAP`); used when `features` is not set. */
  readonly tiles = input<ReadonlyArray<TngTile> | null>(null);
  /** Map from region id to value; a `Map` or a plain object. Regions missing from it show the no-data pattern. */
  readonly values = input<Record<string, number> | ReadonlyMap<string, number> | null>(null);
  /** Feature property that holds the region id when a feature has no `id` of its own. */
  readonly idProperty = input('id');
  /** Feature property that holds the region name. */
  readonly nameProperty = input('name');
  /** Projection used for GeoJSON: `equirectangular`, `mercator` (latitude clamped to 85.05) or `albers` (conic, US view). */
  readonly projection = input<TngProjectionName>('equirectangular');
  /** Options of the `albers` projection (central meridian, origin latitude, standard parallels). */
  readonly albers = input<TngAlbersOptions | null>(null);
  /** Fits the map to the shapes given (true) or to the whole projected world (false). */
  readonly fit = input(true, { transform: booleanAttribute });
  /** Colours from lowest to highest value; overrides the default theme-based steps and sets the step count. */
  readonly colors = input<ReadonlyArray<string> | null>(null);
  /** Number of colour steps when `colors` is not set. */
  readonly steps = input(5, { transform: numberAttribute });
  /** Lowest and highest value of the colour scale; defaults to the data range. */
  readonly domain = input<[number, number] | null>(null);
  /** Shows the colour legend below the map. */
  readonly legend = input(true, { transform: booleanAttribute });
  /** Title shown before the legend entries (also its accessible name). */
  readonly legendTitle = input('Legend');
  /** Formats a value for the legend, tooltip and accessible names. */
  readonly formatValue = input<(v: number) => string>((v) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(v));
  /** Enables zoom and pan. */
  readonly zoomable = input(true, { transform: booleanAttribute });
  /** Shows the zoom in, zoom out and reset buttons. */
  readonly showControls = input(true, { transform: booleanAttribute });
  /** Highest zoom factor. */
  readonly maxZoom = input(8, { transform: numberAttribute });
  /** What the mouse wheel does: zoom only with Ctrl or Cmd held (keeps page scrolling), always zoom, or never. */
  readonly wheelZoom = input<'ctrl' | 'always' | 'off'>('ctrl');
  /** Largest allowed gap, in screen units at zoom 1, between a simplified outline and the original (Douglas-Peucker); 0 turns simplification off. */
  readonly simplify = input(0.6, { transform: numberAttribute });
  /** Lets regions be selected by click, Enter or Space. */
  readonly selectable = input(true, { transform: booleanAttribute });
  /** Allows more than one selected region. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** The ids of the selected regions (two-way). */
  readonly selected = model<string[]>([]);
  /** Accessible name of the map. */
  readonly ariaLabel = input('Map');
  /** Text for a region without data. */
  readonly noDataLabel = input('No data');
  /** Accessible name of the zoom button group. */
  readonly zoomLabel = input('Map zoom');
  /** Accessible name of the zoom in button. */
  readonly zoomInLabel = input('Zoom in');
  /** Accessible name of the zoom out button. */
  readonly zoomOutLabel = input('Zoom out');
  /** Accessible name of the reset view button. */
  readonly resetLabel = input('Reset view');
  /** Spoken after a region is selected. */
  readonly selectedLabel = input('selected');
  /** Spoken after a region is deselected. */
  readonly deselectedLabel = input('not selected');

  /** Emits when a region is clicked or chosen with Enter or Space. */
  readonly regionClick = output<TngChoroplethClick>();
  /** Template for the tooltip content; receives the region as `$implicit`. */
  readonly tooltipTpl = contentChild<TemplateRef<{ $implicit: TngChoroplethRegion }>>('tooltip');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(TngI18n);
  protected readonly patternId = `tng-cc-nodata-${++nextUid}`;
  protected readonly txt = computed(() => ({
    aria: tngText(this.i18n, 'tng.choropleth.ariaLabel', this.ariaLabel(), 'Map'),
    noData: tngText(this.i18n, 'tng.choropleth.noDataLabel', this.noDataLabel(), 'No data'),
    zoom: tngText(this.i18n, 'tng.choropleth.zoomLabel', this.zoomLabel(), 'Map zoom'),
    zoomIn: tngText(this.i18n, 'tng.choropleth.zoomInLabel', this.zoomInLabel(), 'Zoom in'),
    zoomOut: tngText(this.i18n, 'tng.choropleth.zoomOutLabel', this.zoomOutLabel(), 'Zoom out'),
    reset: tngText(this.i18n, 'tng.choropleth.resetLabel', this.resetLabel(), 'Reset view'),
    legend: tngText(this.i18n, 'tng.choropleth.legendTitle', this.legendTitle(), 'Legend'),
    selected: tngText(this.i18n, 'tng.choropleth.selectedLabel', this.selectedLabel(), 'selected'),
    deselected: tngText(this.i18n, 'tng.choropleth.deselectedLabel', this.deselectedLabel(), 'not selected'),
  }));

  protected readonly zoom = signal(1);
  protected readonly panX = signal(0);
  protected readonly panY = signal(0);
  protected readonly panning = signal(false);
  protected readonly activeIdx = signal(0);
  private readonly hoverId = signal<string | null>(null);
  private readonly focusId = signal<string | null>(null);
  protected readonly tipX = signal(0);
  protected readonly tipY = signal(0);
  protected readonly announce = signal('');

  private readonly pathCache = new WeakMap<object, Map<number, string[]>>();
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private pressStart: { x: number; y: number } | null = null;
  private pinchDist = 0;
  private lastDragEnd = 0;

  constructor() {
    this.destroyRef.onDestroy(() => this.pointers.clear());
  }

  /** Geometry in view-box units: the fitted shapes, or the tile squares. */
  protected readonly base = computed(() => {
    const tiles = this.tiles();
    const fc = this.features();
    if (!fc && tiles?.length) {
      const { cols, rows } = tileMapSize(tiles);
      const regions: BaseRegion[] = tiles.map((tl) => {
        const x = GAP / 2 + tl.col * (TILE + GAP);
        const y = GAP / 2 + tl.row * (TILE + GAP);
        return { id: tl.id, name: tl.name, rings: [], tile: { x, y, w: TILE, h: TILE }, cx: x + TILE / 2, cy: y + TILE / 2 };
      });
      return { w: cols * (TILE + GAP), h: rows * (TILE + GAP), regions };
    }
    const proj = createProjection(this.projection(), this.albers() ?? undefined);
    const idp = this.idProperty();
    const np = this.nameProperty();
    const raw: { id: string; name: string; rings: TngRing[] }[] = [];
    for (const f of fc?.features ?? []) {
      const id = featureId(f, idp);
      const rings = featureRings(f);
      if (!id || !rings.length) continue;
      const nm = f.properties?.[np];
      raw.push({ id, name: nm === undefined || nm === null ? id : String(nm), rings: projectRings(rings, proj) });
    }
    let b = this.fit() ? boundsOf(raw.flatMap((r) => r.rings.flat())) : null;
    if (!b) {
      b = this.projection() === 'albers' ? projectedExtent(proj, -130, 20, -60, 55) : projectedExtent(proj, -180, -85, 180, 85);
    }
    const bw = Math.max(b.maxX - b.minX, 1e-9);
    const bh = Math.max(b.maxY - b.minY, 1e-9);
    const h = Math.round(clampNumber((VIEW_W * bh) / bw, 240, 1200));
    const ft = fitTransform(b, VIEW_W, h, 12);
    const regions: BaseRegion[] = raw.map((r) => {
      const rings = r.rings.map((ring) => ring.map((p) => [p[0] * ft.scale + ft.tx, p[1] * ft.scale + ft.ty] as [number, number]));
      const [cx, cy] = ringsCentroid(rings);
      return { id: r.id, name: r.name, rings, tile: null, cx, cy };
    });
    return { w: VIEW_W, h, regions };
  });

  private readonly centroids = computed(() => this.base().regions.map((r) => [r.cx, r.cy] as [number, number]));

  /** Zoom quantised to half octaves: the simplification and its cache change only when this does. */
  private readonly level = computed(() => Math.round(Math.log2(this.zoom()) * 2));

  private paths(): string[] {
    const base = this.base();
    let byLevel = this.pathCache.get(base);
    if (!byLevel) {
      byLevel = new Map();
      this.pathCache.set(base, byLevel);
    }
    const tol = this.simplify() > 0 ? this.simplify() / 2 ** (this.level() / 2) : 0;
    const key = Math.round(tol * 1000);
    let list = byLevel.get(key);
    if (!list) {
      list = base.regions.map((r) => (r.tile ? '' : ringsToPath(r.rings.map((ring) => simplifyRing(ring, tol)))));
      byLevel.set(key, list);
      if (byLevel.size > 12) byLevel.delete(byLevel.keys().next().value as number);
    }
    return list;
  }

  private readonly valueOf = computed<(id: string) => number | null>(() => {
    const v = this.values();
    if (!v) return () => null;
    if (v instanceof Map) {
      return (id) => {
        const n = v.get(id);
        return typeof n === 'number' && Number.isFinite(n) ? n : null;
      };
    }
    const rec = v as Record<string, number>;
    return (id) => (Object.prototype.hasOwnProperty.call(rec, id) && typeof rec[id] === 'number' && Number.isFinite(rec[id]) ? rec[id] : null);
  });

  /** The colour scale built from the values of the regions on show. */
  protected readonly scale = computed(() => {
    const get = this.valueOf();
    return createColorScale(
      this.base().regions.map((r) => get(r.id)),
      { domain: this.domain(), steps: this.steps(), colors: this.colors() },
    );
  });

  protected fmt(v: number): string {
    return this.formatValue()(v);
  }

  protected readonly regions = computed<RegionVm[]>(() => {
    const base = this.base();
    const get = this.valueOf();
    const sc = this.scale();
    const paths = this.paths();
    const fmt = this.formatValue();
    const none = this.txt().noData;
    const n = sc.colors.length;
    return base.regions.map((r, idx) => {
      const value = get(r.id);
      const color = sc.colorOf(value);
      const hasData = color !== null;
      const step = sc.indexOf(value);
      const ink = hasData ? (contrastInk(color) ?? (step >= Math.ceil(n * 0.6) ? 'var(--tng-on-primary)' : 'var(--tng-text)')) : 'var(--tng-text-muted)';
      const formatted = value === null ? '' : fmt(value);
      return {
        id: r.id,
        name: r.name,
        value,
        formatted,
        idx,
        d: paths[idx],
        tile: r.tile,
        cx: r.cx,
        cy: r.cy,
        fill: hasData ? (color as string) : `url(#${this.patternId})`,
        ink,
        hasData,
        aria: `${r.name}: ${hasData ? formatted : none}`,
      };
    });
  });

  protected readonly hasMissing = computed(() => this.regions().some((r) => !r.hasData));

  protected readonly highlighted = computed(() => {
    const ids = new Set<string>();
    const sel = new Set(this.selected());
    for (const s of sel) ids.add(s);
    const h = this.hoverId();
    const f = this.focusId();
    if (h) ids.add(h);
    if (f) ids.add(f);
    return this.regions()
      .filter((r) => ids.has(r.id))
      .map((r) => ({ id: r.id, d: r.d, tile: r.tile, sel: sel.has(r.id) }));
  });

  protected readonly tip = computed<TngChoroplethRegion | null>(() => {
    const id = this.hoverId() ?? this.focusId();
    const r = id ? this.regions().find((x) => x.id === id) : null;
    return r ? { id: r.id, name: r.name, value: r.value, formatted: r.formatted } : null;
  });

  protected readonly transform = computed(() => `translate(${this.panX()} ${this.panY()}) scale(${this.zoom()})`);

  protected isSelected(id: string): boolean {
    return this.selected().includes(id);
  }

  /* ------------------------------------------------------------ zoom and pan */

  /** Zooms by a factor around the centre of the map. */
  zoomBy(factor: number): void {
    const b = this.base();
    this.zoomAt(factor, b.w / 2, b.h / 2);
  }

  /** Returns to the full view (zoom 1, no pan). */
  resetView(): void {
    this.zoom.set(1);
    this.panX.set(0);
    this.panY.set(0);
  }

  private zoomAt(factor: number, px: number, py: number): void {
    if (!this.zoomable()) return;
    const k = this.zoom();
    const nk = clampNumber(k * factor, 1, Math.max(1, this.maxZoom()));
    if (nk === k) return;
    const r = nk / k;
    this.zoom.set(nk);
    this.setPan(px - (px - this.panX()) * r, py - (py - this.panY()) * r, nk);
  }

  private setPan(x: number, y: number, k = this.zoom()): void {
    const b = this.base();
    this.panX.set(clampNumber(x, b.w * (1 - k), 0));
    this.panY.set(clampNumber(y, b.h * (1 - k), 0));
  }

  /** Converts client pixels to view-box units (`sx`, `sy` are the units per pixel). */
  private toView(clientX: number, clientY: number): { x: number; y: number; sx: number; sy: number } {
    const r = this.svg().nativeElement.getBoundingClientRect();
    const b = this.base();
    const sx = r.width ? b.w / r.width : 1;
    const sy = r.height ? b.h / r.height : 1;
    return { x: (clientX - r.left) * sx, y: (clientY - r.top) * sy, sx, sy };
  }

  protected onWheel(e: WheelEvent): void {
    const mode = this.wheelZoom();
    if (!this.zoomable() || mode === 'off' || (mode === 'ctrl' && !e.ctrlKey && !e.metaKey)) return;
    e.preventDefault();
    const p = this.toView(e.clientX, e.clientY);
    this.zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), p.x, p.y);
  }

  protected onPointerDown(e: PointerEvent): void {
    if (!this.zoomable()) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 1) {
      this.pressStart = { x: e.clientX, y: e.clientY };
    } else if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      this.pressStart = null;
    }
  }

  protected onPointerMove(e: PointerEvent): void {
    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    this.pointers.set(e.pointerId, cur);
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.pinchDist > 0 && dist > 0) {
        const mid = this.toView((a.x + b.x) / 2, (a.y + b.y) / 2);
        this.zoomAt(dist / this.pinchDist, mid.x, mid.y);
      }
      this.pinchDist = dist;
      this.lastDragEnd = Date.now();
      return;
    }
    if (!this.pressStart) return;
    if (!this.panning()) {
      if (Math.hypot(cur.x - this.pressStart.x, cur.y - this.pressStart.y) < 4) return;
      this.panning.set(true);
      this.hoverId.set(null);
      try {
        this.svg().nativeElement.setPointerCapture(e.pointerId);
      } catch {
        /* the pointer may already be gone */
      }
    }
    const s = this.toView(0, 0);
    this.setPan(this.panX() + (cur.x - prev.x) * s.sx, this.panY() + (cur.y - prev.y) * s.sy);
  }

  protected onPointerUp(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    if (this.panning()) this.lastDragEnd = Date.now();
    if (this.pointers.size < 2) this.pinchDist = 0;
    if (!this.pointers.size) {
      this.panning.set(false);
      this.pressStart = null;
    }
  }

  /* ------------------------------------------------------------ regions */

  protected onRegionClick(e: MouseEvent, r: RegionVm): void {
    if (Date.now() - this.lastDragEnd < 60) return;
    this.choose(e, r);
  }

  private choose(e: Event, r: RegionVm): void {
    this.activeIdx.set(r.idx);
    if (this.selectable()) {
      const cur = this.selected();
      const on = cur.includes(r.id);
      this.selected.set(on ? cur.filter((x) => x !== r.id) : this.multiple() ? [...cur, r.id] : [r.id]);
      this.announce.set(`${r.name} ${on ? this.txt().deselected : this.txt().selected}`);
    }
    this.regionClick.emit({ id: r.id, name: r.name, value: r.value, formatted: r.formatted, originalEvent: e });
  }

  protected onRegionKey(e: KeyboardEvent, r: RegionVm): void {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const pts = this.centroids();
    let to = -1;
    switch (e.key) {
      case 'ArrowLeft':
        to = nearestInDirection(pts, r.idx, -1, 0);
        break;
      case 'ArrowRight':
        to = nearestInDirection(pts, r.idx, 1, 0);
        break;
      case 'ArrowUp':
        to = nearestInDirection(pts, r.idx, 0, -1);
        break;
      case 'ArrowDown':
        to = nearestInDirection(pts, r.idx, 0, 1);
        break;
      case 'Home':
        to = 0;
        break;
      case 'End':
        to = pts.length - 1;
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        this.choose(e, r);
        return;
      case '+':
      case '=':
        e.preventDefault();
        this.zoomBy(1.6);
        return;
      case '-':
        e.preventDefault();
        this.zoomBy(1 / 1.6);
        return;
      case '0':
        e.preventDefault();
        this.resetView();
        return;
      default:
        return;
    }
    e.preventDefault();
    if (to >= 0 && to !== r.idx) this.focusRegion(to);
  }

  private focusRegion(idx: number): void {
    this.activeIdx.set(idx);
    // The tabindex binding updates on the next change detection pass; focus() works on a tabindex of -1 already.
    this.svg().nativeElement.querySelector<SVGGElement>(`[data-idx="${idx}"]`)?.focus();
  }

  protected onRegionFocus(r: RegionVm): void {
    this.activeIdx.set(r.idx);
    this.focusId.set(r.id);
    this.hoverId.set(null);
    this.ensureVisible(r);
    const rect = this.svg().nativeElement.getBoundingClientRect();
    const b = this.base();
    this.placeTip(((r.cx * this.zoom() + this.panX()) / b.w) * rect.width, ((r.cy * this.zoom() + this.panY()) / b.h) * rect.height);
  }

  protected onRegionBlur(r: RegionVm): void {
    if (this.focusId() === r.id) this.focusId.set(null);
  }

  private ensureVisible(r: RegionVm): void {
    const k = this.zoom();
    if (k <= 1) return;
    const b = this.base();
    const sx = r.cx * k + this.panX();
    const sy = r.cy * k + this.panY();
    const m = 40;
    if (sx < m || sx > b.w - m || sy < m || sy > b.h - m) this.setPan(b.w / 2 - r.cx * k, b.h / 2 - r.cy * k);
  }

  protected onRegionEnter(e: PointerEvent, r: RegionVm): void {
    if (this.panning() || e.pointerType === 'touch') return;
    this.hoverId.set(r.id);
    this.onRegionMove(e);
  }

  protected onRegionMove(e: PointerEvent): void {
    if (this.panning()) return;
    const box = this.host.nativeElement.querySelector('.tng-choropleth__stage')?.getBoundingClientRect();
    if (box) this.placeTip(e.clientX - box.left, e.clientY - box.top);
  }

  protected onRegionLeave(r: RegionVm): void {
    if (this.hoverId() === r.id) this.hoverId.set(null);
  }

  private placeTip(x: number, y: number): void {
    const w = this.host.nativeElement.getBoundingClientRect().width;
    this.tipX.set(clampNumber(x, 70, Math.max(70, w - 70)));
    this.tipY.set(Math.max(34, y));
  }
}
