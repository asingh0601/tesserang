import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  numberAttribute,
  ViewEncapsulation,
} from '@angular/core';

/** A fixed number of columns, or a map of minimum container width in px to column count: `{ 0: 1, 640: 2, 1024: 3 }`. */
export type TngMasonryColumns = number | Record<number, number>;

/** Where one item goes. */
export interface TngMasonryPlacement {
  /** Zero based column. */
  column: number;
  /** Left edge in px. */
  x: number;
  /** Top edge in px. */
  y: number;
}

/** The result of {@link tngMasonryLayout}. */
export interface TngMasonryResult {
  /** One placement per item, in the order of the heights. */
  items: TngMasonryPlacement[];
  /** Width of every column in px. */
  columnWidth: number;
  /** Height of the tallest column in px. */
  height: number;
}

/** How many columns a container of `width` px gets: a number is used as it is; a map picks the largest key that fits. */
export function tngMasonryColumnCount(spec: TngMasonryColumns, width: number): number {
  if (typeof spec === 'number') return Math.max(1, Math.floor(spec) || 1);
  const keys = Object.keys(spec)
    .map(Number)
    .filter((k) => !Number.isNaN(k))
    .sort((a, b) => a - b);
  if (!keys.length) return 1;
  let chosen = keys[0];
  for (const k of keys) if (k <= width) chosen = k;
  return Math.max(1, Math.floor(spec[chosen]) || 1);
}

/**
 * Places items in DOM order, each into the column that is currently the shortest (the leftmost one on a tie).
 * Pure: it only does arithmetic, so it can be tested without a browser.
 */
export function tngMasonryLayout(heights: readonly number[], columns: number, gap: number, width: number): TngMasonryResult {
  const cols = Math.max(1, Math.floor(columns));
  const columnWidth = Math.max(0, (width - gap * (cols - 1)) / cols);
  const tops = new Array<number>(cols).fill(0);
  const items: TngMasonryPlacement[] = [];
  for (const h of heights) {
    let c = 0;
    for (let i = 1; i < cols; i++) if (tops[i] < tops[c]) c = i;
    items.push({ column: c, x: c * (columnWidth + gap), y: tops[c] });
    tops[c] += h + gap;
  }
  const tallest = Math.max(...tops);
  return { items, columnWidth, height: heights.length ? Math.max(0, tallest - gap) : 0 };
}

/**
 * A column layout for items of different heights. Each direct child is placed into the shortest column, in DOM order,
 * so the order of the DOM and of the tab key is not the same as the visual reading order (see the docs).
 * On the server and before the script runs the items stack in one column. Items should not have their own margins; use `gap`.
 *
 * @example
 * ```html
 * <tng-masonry />
 * ```
 */
@Component({
  selector: 'tng-masonry',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-masonry',
    '[style.--tng-masonry-gap]': 'gap() + "px"',
  },
  template: '<ng-content />',
  styles: `
    .tng-masonry {
      display: flex;
      flex-direction: column;
      gap: var(--tng-masonry-gap, 16px);
      min-width: 0;
    }
    .tng-masonry--ready {
      display: block;
      position: relative;
    }
    .tng-masonry--ready > * {
      position: absolute;
      top: 0;
      left: 0;
      box-sizing: border-box;
      margin: 0;
    }
  `,
})
export class TngMasonry {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroy = inject(DestroyRef);

  /** Number of columns, or a map of minimum container width in px to columns, for example `{ 0: 1, 640: 2, 1024: 3 }`. */
  readonly columns = input<TngMasonryColumns, TngMasonryColumns | string>(3, {
    transform: (v) => (typeof v === 'object' ? v : numberAttribute(v, 1)),
  });
  /** Space between items and columns in px. */
  readonly gap = input(16, { transform: (v: unknown) => numberAttribute(v, 16) });

  private ready = false;
  private frame = 0;
  private observed = new Set<Element>();
  private ro: ResizeObserver | null = null;

  constructor() {
    effect(() => {
      this.columns();
      this.gap();
      if (this.ready) this.schedule();
    });
    afterNextRender(() => this.start());
  }

  private start(): void {
    const view = this.host.ownerDocument.defaultView;
    if (!view || typeof view.ResizeObserver === 'undefined') return;
    this.ready = true;
    const host = this.host;
    // Laying out writes the host height, which the observer watches: do it next frame to avoid "ResizeObserver loop" errors.
    const ro = new view.ResizeObserver(() => this.schedule());
    this.ro = ro;
    ro.observe(host);
    const mo = new view.MutationObserver(() => {
      this.sync();
      this.schedule();
    });
    mo.observe(host, { childList: true });
    const onLoad = () => this.schedule();
    host.addEventListener('load', onLoad, true);
    host.addEventListener('error', onLoad, true);
    this.sync();
    this.layout();
    this.destroy.onDestroy(() => {
      ro.disconnect();
      mo.disconnect();
      host.removeEventListener('load', onLoad, true);
      host.removeEventListener('error', onLoad, true);
      if (this.frame) view.cancelAnimationFrame(this.frame);
      this.ready = false;
    });
  }

  /** Watches the size of every direct child, so a growing image or text moves the items below it. */
  private sync(): void {
    const ro = this.ro;
    if (!ro) return;
    const now = new Set<Element>(Array.from(this.host.children));
    for (const el of this.observed) {
      if (!now.has(el)) ro.unobserve(el);
    }
    for (const el of now) {
      if (!this.observed.has(el)) ro.observe(el);
    }
    this.observed = now;
  }

  /** Several changes in one frame cost one layout pass. */
  private schedule(): void {
    if (!this.ready || this.frame) return;
    const view = this.host.ownerDocument.defaultView;
    if (!view) return;
    this.frame = view.requestAnimationFrame(() => {
      this.frame = 0;
      this.layout();
    });
  }

  /** One pass: write the widths, read every height at once, then write every position. */
  private layout(): void {
    if (!this.ready) return;
    const host = this.host;
    const width = host.clientWidth;
    if (!width) return;
    const kids = Array.from(host.children) as HTMLElement[];
    const gap = this.gap();
    const cols = tngMasonryColumnCount(this.columns(), width);
    const colWidth = Math.max(0, (width - gap * (cols - 1)) / cols);

    host.classList.add('tng-masonry--ready');
    const wpx = `${colWidth}px`;
    for (const k of kids) if (k.style.width !== wpx) k.style.width = wpx;

    const heights = kids.map((k) => k.getBoundingClientRect().height);
    const { items, height } = tngMasonryLayout(heights, cols, gap, width);

    kids.forEach((k, i) => {
      const t = `translate3d(${items[i].x}px, ${items[i].y}px, 0)`;
      if (k.style.transform !== t) k.style.transform = t;
    });
    const hpx = `${height}px`;
    if (host.style.height !== hpx) host.style.height = hpx;
  }
}
