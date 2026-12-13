import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  TemplateRef,
  untracked,
  ViewEncapsulation,
} from '@angular/core';

export interface TngCarouselBreakpoint {
  /** Applies while the carousel is at most this wide, in px. The smallest matching one wins. */
  maxWidth: number;
  numVisible: number;
  numScroll?: number;
}

/**
 * A horizontally sliding set of items. Several items per view (optionally responsive to its own width),
 * previous / next buttons, page indicators, looping, autoplay (paused on hover and focus, off with
 * reduced motion) and touch swipe or mouse drag. Supply `<ng-template #item let-item let-index="index">`.
 *
 * @example
 * ```html
 * <tng-carousel [value]="items" [autoplayInterval]="3500" [circular]="true" [showNavigators]="false">
 *   <ng-template #item let-p>...</ng-template>
 * </tng-carousel>
 * ```
 */
@Component({
  selector: 'tng-carousel',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-carousel',
    role: 'region',
    'aria-roledescription': 'carousel',
    '[attr.aria-label]': 'ariaLabel() || null',
    '(mouseenter)': 'hover.set(true)',
    '(mouseleave)': 'hover.set(false)',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'focused.set(false)',
  },
  template: `
    <div class="tng-carousel__row">
      @if (showNavigators()) {
        <button type="button" class="tng-carousel__nav tng-carousel__prev" [disabled]="!canPrev()" [attr.aria-label]="prevLabel()" (click)="prev()">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
      }
      <div
        class="tng-carousel__viewport"
        tabindex="0"
        [attr.aria-live]="autoActive() ? 'off' : 'polite'"
        (keydown)="onKey($event)"
        (pointerdown)="dragStart($event)"
        (pointermove)="dragMove($event)"
        (pointerup)="dragEnd($event)"
        (pointercancel)="dragEnd($event)"
        (click)="onClickCapture($event)"
      >
        <div class="tng-carousel__track" [class.is-dragging]="dragOffset() !== 0" [style.transform]="transform()">
          @for (it of value(); track $index; let i = $index) {
            <div
              class="tng-carousel__item"
              role="group"
              aria-roledescription="slide"
              [attr.aria-label]="i + 1 + ' / ' + value().length"
              [attr.aria-hidden]="isVisible(i) ? null : 'true'"
              [style.flex-basis.%]="100 / visible()"
              [attr.inert]="isVisible(i) ? null : ''"
            >
              @if (itemTpl(); as t) {
                <ng-container *ngTemplateOutlet="t; context: { $implicit: it, index: i }" />
              }
            </div>
          }
        </div>
      </div>
      @if (showNavigators()) {
        <button type="button" class="tng-carousel__nav tng-carousel__next" [disabled]="!canNext()" [attr.aria-label]="nextLabel()" (click)="next()">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      }
    </div>
    @if (showIndicators() && pageCount() > 1) {
      <div class="tng-carousel__dots" role="tablist" [attr.aria-label]="pagesLabel()">
        @for (p of pages(); track p) {
          <button type="button" role="tab" class="tng-carousel__dot" [class.is-active]="p === page()" [attr.aria-selected]="p === page()" [attr.aria-label]="pageLabel() + ' ' + (p + 1)" (click)="goToPage(p)"></button>
        }
      </div>
    }
  `,
  styles: `
    .tng-carousel { display: block; color: var(--tng-text); font-family: var(--tng-font); }
    .tng-carousel__row { display: flex; align-items: center; gap: 0.5rem; }
    .tng-carousel__viewport { flex: 1; min-width: 0; overflow: hidden; border-radius: var(--tng-radius); touch-action: pan-y pinch-zoom; cursor: grab; outline: none; }
    .tng-carousel__viewport:focus-visible { box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .tng-carousel__track { display: flex; transition: transform 320ms ease; will-change: transform; }
    .tng-carousel__track.is-dragging { transition: none; cursor: grabbing; user-select: none; }
    .tng-carousel__item { flex: 0 0 auto; min-width: 0; box-sizing: border-box; padding: 0 0.4rem; }
    .tng-carousel__nav {
      display: inline-flex; flex: none; align-items: center; justify-content: center; width: 2.4rem; height: 2.4rem; padding: 0;
      border: 1px solid var(--tng-border); border-radius: 50%; background: var(--tng-surface); color: var(--tng-text); cursor: pointer;
      transition: background var(--tng-transition), border-color var(--tng-transition);
    }
    .tng-carousel__nav:hover:not(:disabled) { background: var(--tng-surface-raised); border-color: var(--tng-border-strong); }
    .tng-carousel__nav:focus-visible, .tng-carousel__dot:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; box-shadow: 0 0 0 4px var(--tng-focus-ring); }
    .tng-carousel__nav:disabled { opacity: 0.4; cursor: default; }
    .tng-carousel__dots { display: flex; justify-content: center; gap: 0.35rem; padding-top: 0.75rem; }
    .tng-carousel__dot { width: 1.5rem; height: 0.9rem; padding: 0; border: 0; background: transparent; cursor: pointer; position: relative; }
    .tng-carousel__dot::after { content: ''; position: absolute; left: 0; right: 0; top: 50%; height: 4px; margin-top: -2px; border-radius: 2px; background: var(--tng-border-strong); transition: background var(--tng-transition); }
    .tng-carousel__dot.is-active::after { background: var(--tng-primary); }
    @media (max-width: 480px) { .tng-carousel__nav { width: 2rem; height: 2rem; } }
    @media (prefers-reduced-motion: reduce) { .tng-carousel__track, .tng-carousel__nav, .tng-carousel__dot::after { transition: none; } }
  `,
})
export class TngCarousel {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  /** The items to show as slides. */
  readonly value = input<unknown[]>([]);
  /** Number of items visible at once. */
  readonly numVisible = input(1, { transform: numberAttribute });
  /** Number of items to move on each step. */
  readonly numScroll = input(1, { transform: numberAttribute });
  /** Overrides `numVisible` / `numScroll` by the carousel's own width. */
  readonly responsiveOptions = input<TngCarouselBreakpoint[]>([]);
  /** Wrap from the last page back to the first (and the other way round). */
  readonly circular = input(false);
  /** Milliseconds between automatic slides. 0 turns autoplay off. */
  readonly autoplayInterval = input(0, { transform: numberAttribute });
  /** Shows the previous and next buttons. */
  readonly showNavigators = input(true);
  /** Shows the page indicators below the slides. */
  readonly showIndicators = input(true);
  /** The index of the first visible item. */
  readonly index = model(0);
  /** Accessible name of the carousel. */
  readonly ariaLabel = input('');
  /** Accessible text of the previous button. */
  readonly prevLabel = input('Previous');
  /** Accessible text of the next button. */
  readonly nextLabel = input('Next');
  /** Accessible name of the indicator group. */
  readonly pagesLabel = input('Slides');
  /** Accessible text prefix of each indicator button. */
  readonly pageLabel = input('Go to slide');

  /** Template for each slide. Context: `$implicit` is the item, `index` its position. */
  readonly itemTpl = contentChild<TemplateRef<unknown>>('item');

  protected readonly hover = signal(false);
  protected readonly focused = signal(false);
  protected readonly width = signal(0);
  protected readonly dragOffset = signal(0);
  private readonly reduced = signal(false);

  protected readonly responsive = computed(() => {
    const w = this.width();
    const hit = this.responsiveOptions()
      .filter((o) => w > 0 && w <= o.maxWidth)
      .sort((a, b) => a.maxWidth - b.maxWidth)[0];
    const atLeastOne = (n: number) => (Number.isFinite(n) ? Math.max(1, n) : 1);
    return { visible: atLeastOne(hit?.numVisible ?? this.numVisible()), scroll: atLeastOne(hit?.numScroll ?? this.numScroll()) };
  });
  protected readonly visible = computed(() => this.responsive().visible);
  protected readonly maxIndex = computed(() => Math.max(0, this.value().length - this.visible()));
  protected readonly current = computed(() => Math.min(Math.max(0, this.index()), this.maxIndex()));
  protected readonly pageCount = computed(() => Math.ceil(this.maxIndex() / this.responsive().scroll) + 1);
  protected readonly pages = computed(() => Array.from({ length: this.pageCount() }, (_, i) => i));
  protected readonly page = computed(() => Math.min(this.pageCount() - 1, Math.round(this.current() / this.responsive().scroll)));
  protected readonly canPrev = computed(() => this.circular() || this.current() > 0);
  protected readonly canNext = computed(() => this.circular() || this.current() < this.maxIndex());
  protected readonly autoActive = computed(() => this.autoplayInterval() > 0 && !this.reduced() && !this.hover() && !this.focused() && this.pageCount() > 1);
  protected readonly transform = computed(() => {
    const base = -this.current() * (100 / this.visible());
    return this.dragOffset() ? `translateX(calc(${base}% + ${this.dragOffset()}px))` : `translateX(${base}%)`;
  });

  constructor() {
    afterNextRender(() => {
      const host = this.el.nativeElement;
      this.width.set(host.clientWidth);
      const ro = new ResizeObserver(() => this.width.set(host.clientWidth));
      ro.observe(host);
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reduced.set(mq.matches);
      const onMq = () => this.reduced.set(mq.matches);
      mq.addEventListener('change', onMq);
      this.destroyRef.onDestroy(() => {
        ro.disconnect();
        mq.removeEventListener('change', onMq);
      });
    });

    effect((onCleanup) => {
      if (!this.autoActive()) return;
      const t = setInterval(() => untracked(() => (this.canNext() ? this.next() : this.index.set(0))), this.autoplayInterval());
      onCleanup(() => clearInterval(t));
    });
  }

  protected isVisible(i: number): boolean {
    return i >= this.current() && i < this.current() + this.visible();
  }

  next(): void {
    const c = this.current();
    if (c >= this.maxIndex()) {
      if (this.circular()) this.index.set(0);
      return;
    }
    this.index.set(Math.min(this.maxIndex(), c + this.responsive().scroll));
  }

  prev(): void {
    const c = this.current();
    if (c <= 0) {
      if (this.circular()) this.index.set(this.maxIndex());
      return;
    }
    this.index.set(Math.max(0, c - this.responsive().scroll));
  }

  goToPage(p: number): void {
    this.index.set(Math.min(this.maxIndex(), p * this.responsive().scroll));
  }

  protected onKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowRight') { e.preventDefault(); this.next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); this.prev(); }
    else if (e.key === 'Home') { e.preventDefault(); this.index.set(0); }
    else if (e.key === 'End') { e.preventDefault(); this.index.set(this.maxIndex()); }
  }

  // Swipe and drag
  private startX = 0;
  private dragging = false;
  private dragged = false;

  protected dragStart(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.startX = e.clientX;
    this.dragging = true;
    this.dragged = false;
  }

  protected dragMove(e: PointerEvent): void {
    if (!this.dragging) return;
    const dx = e.clientX - this.startX;
    if (!this.dragged && Math.abs(dx) < 6) return;
    if (!this.dragged) {
      this.dragged = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    const atStart = this.current() === 0 && dx > 0 && !this.circular();
    const atEnd = this.current() === this.maxIndex() && dx < 0 && !this.circular();
    this.dragOffset.set(atStart || atEnd ? dx / 4 : dx);
  }

  protected dragEnd(e: PointerEvent): void {
    if (!this.dragging) return;
    this.dragging = false;
    const dx = this.dragOffset();
    this.dragOffset.set(0);
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    const threshold = Math.min(80, this.el.nativeElement.clientWidth / 6);
    if (dx <= -threshold) this.next();
    else if (dx >= threshold) this.prev();
  }

  /** Swallow the click that ends a drag so a swipe never activates an item. */
  protected onClickCapture(e: MouseEvent): void {
    if (this.dragged) {
      e.preventDefault();
      e.stopPropagation();
      this.dragged = false;
    }
  }
}
