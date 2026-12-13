import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  input,
  numberAttribute,
  signal,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export interface TngVirtualItemContext<T> {
  $implicit: T;
  index: number;
}

/**
 * A windowed list for very long arrays. Every row has the same height (`itemSize`), so only the rows in view
 * (plus a small buffer) exist in the DOM.
 *
 *     <tng-virtual-scroller [items]="rows" [itemSize]="36" height="20rem">
 *       <ng-template let-row let-i="index">{{ i }}: {{ row }}</ng-template>
 *     </tng-virtual-scroller>
 *
 * @example
 * ```html
 * <tng-virtual-scroller #vs [items]="items" [itemSize]="36" height="16rem">
 *   <ng-template let-row let-i="index">#{{ i + 1 }} {{ row }}</ng-template>
 * </tng-virtual-scroller>
 * ```
 */
@Component({
  selector: 'tng-virtual-scroller',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './virtual-scroller.scss',
  host: { class: 'tng-virtual-scroller' },
  template: `
    <div
      #viewport
      class="tng-virtual-scroller__viewport"
      role="list"
      tabindex="0"
      [attr.aria-label]="ariaLabel()"
      [style.height]="height()"
      (scroll)="onScroll()"
    >
      <div class="tng-virtual-scroller__spacer" [style.height.px]="total()">
        <div class="tng-virtual-scroller__window" [style.transform]="'translateY(' + offset() + 'px)'">
          @for (row of rows(); track row.index) {
            <div
              class="tng-virtual-scroller__item"
              role="listitem"
              [style.height.px]="itemSize()"
              [attr.aria-posinset]="row.index + 1"
              [attr.aria-setsize]="count()"
            >
              @if (template(); as t) {
                <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="row.context" />
              } @else {
                {{ row.context.$implicit }}
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class TngVirtualScroller<T = unknown> {
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  protected readonly template = contentChild(TemplateRef);

  /** The full list of items; only the visible rows are rendered. */
  readonly items = input<readonly T[]>([]);
  /** Height of every row in pixels. */
  readonly itemSize = input(36, { transform: numberAttribute });
  /** CSS height of the scrolling area. */
  readonly height = input('20rem');
  /** Extra rows rendered above and below the visible ones. */
  readonly buffer = input(4, { transform: numberAttribute });
  /** Accessible name of the scrolling list. */
  readonly ariaLabel = input<string>();

  private readonly scrollTop = signal(0);
  private readonly viewHeight = signal(320);

  constructor() {
    afterNextRender(() => this.onScroll());
  }

  /** Number of items; a null list counts as empty. */
  protected readonly count = computed(() => this.items()?.length ?? 0);
  protected readonly total = computed(() => this.count() * this.itemSize());

  private readonly range = computed(() => {
    const size = Math.max(1, this.itemSize());
    const n = this.count();
    const first = Math.max(0, Math.floor(this.scrollTop() / size) - this.buffer());
    const last = Math.min(n, Math.ceil((this.scrollTop() + this.viewHeight()) / size) + this.buffer());
    return { first, last: Math.max(first, last) };
  });

  protected readonly offset = computed(() => this.range().first * this.itemSize());

  protected readonly rows = computed(() => {
    const { first, last } = this.range();
    const items = this.items() ?? [];
    const out: { index: number; context: TngVirtualItemContext<T> }[] = [];
    for (let i = first; i < last; i++) out.push({ index: i, context: { $implicit: items[i], index: i } });
    return out;
  });

  protected onScroll(): void {
    const el = this.viewport().nativeElement;
    this.scrollTop.set(el.scrollTop);
    this.viewHeight.set(el.clientHeight || this.viewHeight());
  }

  /** Scrolls so the row at `index` is at the top (or the nearest edge when `align` is 'nearest'). */
  scrollToIndex(index: number, align: 'start' | 'nearest' = 'start'): void {
    const el = this.viewport().nativeElement;
    const size = this.itemSize();
    const i = Math.min(Math.max(0, index), Math.max(0, this.count() - 1));
    const top = i * size;
    if (align === 'nearest') {
      if (top < el.scrollTop) el.scrollTop = top;
      else if (top + size > el.scrollTop + el.clientHeight) el.scrollTop = top + size - el.clientHeight;
    } else el.scrollTop = top;
    this.onScroll();
  }
}
