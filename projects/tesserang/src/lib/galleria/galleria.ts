import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';

export interface TngGalleriaImage {
  src: string;
  /** A smaller image for the thumbnail strip. Defaults to `src`. */
  thumb?: string;
  alt?: string;
  title?: string;
  description?: string;
}

/**
 * An image gallery: a large stage, a thumbnail strip (bottom, top, left or right), previous / next,
 * indicators, captions, autoplay and a full-screen mode. Arrow keys, Home, End and F work on the stage;
 * swipe on touch. Templates: `#item` (the stage content) and `#thumbnail`.
 *
 * @example
 * ```html
 * <tng-galleria [value]="images" [showIndicators]="true" [circular]="true" />
 * ```
 */
@Component({
  selector: 'tng-galleria',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': '"tng-galleria tng-galleria--thumbs-" + thumbnailsPosition()',
    '[class.tng-galleria--full]': 'fullscreen()',
    '[class.tng-galleria--no-thumbs]': '!showThumbnails()',
    '[attr.role]': 'fullscreen() ? "dialog" : null',
    '[attr.aria-modal]': 'fullscreen() ? "true" : null',
    '[attr.aria-label]': 'fullscreen() ? ariaLabelText() : null',
    '(keydown.escape)': 'onEscape($event)',
    '(mouseenter)': 'hover.set(true)',
    '(mouseleave)': 'hover.set(false)',
  },
  template: `
    <div class="tng-galleria__main">
      <div
        class="tng-galleria__stage"
        #stage
        tabindex="0"
        role="group"
        aria-roledescription="gallery"
        [attr.aria-label]="ariaLabelText() || null"
        (keydown)="onKey($event)"
        (pointerdown)="dragStart($event)"
        (pointermove)="dragMove($event)"
        (pointerup)="dragEnd($event)"
        (pointercancel)="dragEnd($event)"
        (focusin)="focused.set(true)"
        (focusout)="focused.set(false)"
      >
        @if (current(); as img) {
          @if (itemTpl(); as t) {
            <ng-container *ngTemplateOutlet="t; context: { $implicit: img, index: activeIndex() }" />
          } @else {
            <img class="tng-galleria__img" [src]="img.src" [alt]="img.alt ?? ''" draggable="false" />
          }
        }
        @if (showNavigators() && value().length > 1) {
          <button type="button" class="tng-galleria__nav tng-galleria__prev" [disabled]="!canPrev()" [attr.aria-label]="prevLabelText()" (click)="prev()">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </button>
          <button type="button" class="tng-galleria__nav tng-galleria__next" [disabled]="!canNext()" [attr.aria-label]="nextLabelText()" (click)="next()">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        }
        <div class="tng-galleria__tools">
          <span class="tng-galleria__count" aria-live="polite">{{ shownIndex() + 1 }} / {{ value().length }}</span>
          @if (showFullscreenButton()) {
            <button type="button" class="tng-galleria__tool" [attr.aria-label]="fullscreen() ? exitFullscreenLabelText() : fullscreenLabelText()" [attr.aria-pressed]="fullscreen()" (click)="toggleFullscreen()">
              @if (fullscreen()) {
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></svg>
              } @else {
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
              }
            </button>
          }
        </div>
        @if (showCaption() && (current()?.title || current()?.description)) {
          <div class="tng-galleria__caption">
            @if (current()?.title) {
              <strong>{{ current()?.title }}</strong>
            }
            @if (current()?.description) {
              <span>{{ current()?.description }}</span>
            }
          </div>
        }
      </div>
      @if (showIndicators() && value().length > 1) {
        <div class="tng-galleria__dots" role="tablist" [attr.aria-label]="slidesLabelText()">
          @for (img of value(); track $index; let i = $index) {
            <button type="button" role="tab" class="tng-galleria__dot" [class.is-active]="i === activeIndex()" [attr.aria-selected]="i === activeIndex()" [attr.aria-label]="slideLabelText() + ' ' + (i + 1)" (click)="activeIndex.set(i)"></button>
          }
        </div>
      }
    </div>
    @if (showThumbnails()) {
      <div class="tng-galleria__thumbs" #thumbs role="group" [attr.aria-label]="thumbnailsLabelText()">
        @for (img of value(); track $index; let i = $index) {
          <button
            type="button"
            class="tng-galleria__thumb"
            [class.is-active]="i === activeIndex()"
            [attr.aria-current]="i === activeIndex() ? 'true' : null"
            [attr.aria-label]="img.alt || img.title || slideLabelText() + ' ' + (i + 1)"
            (click)="activeIndex.set(i)"
          >
            @if (thumbTpl(); as t) {
              <ng-container *ngTemplateOutlet="t; context: { $implicit: img, index: i }" />
            } @else {
              <img [src]="img.thumb || img.src" alt="" draggable="false" loading="lazy" />
            }
          </button>
        }
      </div>
    }
  `,
  styles: `
    .tng-galleria { display: flex; min-width: 0; max-width: 100%; flex-direction: column; gap: 0.6rem; color: var(--tng-text); font-family: var(--tng-font); }
    .tng-galleria--thumbs-top { flex-direction: column-reverse; }
    .tng-galleria--thumbs-left { flex-direction: row-reverse; }
    .tng-galleria--thumbs-right { flex-direction: row; }
    .tng-galleria__main { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 0.5rem; }
    .tng-galleria__stage {
      position: relative; flex: 1; display: flex; align-items: center; justify-content: center; min-height: 12rem; overflow: hidden;
      border-radius: var(--tng-radius); background: color-mix(in srgb, var(--tng-text) 6%, var(--tng-surface)); outline: none; touch-action: pan-y pinch-zoom;
    }
    .tng-galleria__stage:focus-visible { box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .tng-galleria__img { display: block; max-width: 100%; max-height: 100%; width: 100%; height: 100%; object-fit: contain; user-select: none; }
    .tng-galleria__nav {
      position: absolute; top: 50%; display: inline-flex; align-items: center; justify-content: center; width: 2.6rem; height: 2.6rem; margin-top: -1.3rem; padding: 0;
      border: 0; border-radius: 50%; background: rgba(10, 18, 32, 0.55); color: #fff; cursor: pointer; transition: background var(--tng-transition);
    }
    .tng-galleria__nav:hover:not(:disabled) { background: rgba(10, 18, 32, 0.8); }
    .tng-galleria__nav:disabled { opacity: 0.35; cursor: default; }
    .tng-galleria__nav:focus-visible, .tng-galleria__tool:focus-visible, .tng-galleria__thumb:focus-visible, .tng-galleria__dot:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; box-shadow: 0 0 0 4px var(--tng-focus-ring); }
    .tng-galleria__prev { left: 0.6rem; }
    .tng-galleria__next { right: 0.6rem; }
    .tng-galleria__tools { position: absolute; top: 0.6rem; right: 0.6rem; display: flex; align-items: center; gap: 0.4rem; }
    .tng-galleria__count { padding: 0.15rem 0.55rem; border-radius: 999px; background: rgba(10, 18, 32, 0.55); color: #fff; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
    .tng-galleria__tool { display: inline-flex; align-items: center; justify-content: center; width: 2rem; height: 2rem; padding: 0; border: 0; border-radius: 50%; background: rgba(10, 18, 32, 0.55); color: #fff; cursor: pointer; }
    .tng-galleria__caption { position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; gap: 0.1rem; padding: 1.5rem 1rem 0.7rem; background: linear-gradient(transparent, rgba(0, 0, 0, 0.7)); color: #fff; font-size: 0.85rem; }
    .tng-galleria__dots { display: flex; justify-content: center; gap: 0.35rem; }
    .tng-galleria__dot { width: 1.4rem; height: 0.9rem; padding: 0; border: 0; background: transparent; cursor: pointer; position: relative; }
    .tng-galleria__dot::after { content: ''; position: absolute; left: 0; right: 0; top: 50%; height: 4px; margin-top: -2px; border-radius: 2px; background: var(--tng-border-strong); }
    .tng-galleria__dot.is-active::after { background: var(--tng-primary); }
    .tng-galleria__thumbs { display: flex; gap: 0.5rem; overflow: auto; scrollbar-width: thin; padding: 2px; }
    .tng-galleria--thumbs-left .tng-galleria__thumbs, .tng-galleria--thumbs-right .tng-galleria__thumbs { flex-direction: column; width: 5.5rem; flex: none; max-height: 100%; }
    .tng-galleria__thumb { flex: none; width: 5rem; height: 3.6rem; padding: 0; border: 2px solid transparent; border-radius: var(--tng-radius-sm); overflow: hidden; background: var(--tng-surface-raised); cursor: pointer; opacity: 0.65; transition: opacity var(--tng-transition), border-color var(--tng-transition); }
    .tng-galleria__thumb:hover { opacity: 1; }
    .tng-galleria__thumb.is-active { opacity: 1; border-color: var(--tng-primary); }
    .tng-galleria__thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .tng-galleria--no-thumbs .tng-galleria__thumbs { display: none; }

    .tng-galleria--full { position: fixed; inset: 0; z-index: 1400; padding: 1rem; background: rgba(5, 10, 20, 0.96); color: #fff; }
    .tng-galleria--full .tng-galleria__stage { background: transparent; min-height: 0; }
    .tng-galleria--full .tng-galleria__dot::after { background: rgba(255, 255, 255, 0.35); }
    .tng-galleria--full .tng-galleria__dot.is-active::after { background: #fff; }

    @media (max-width: 560px) {
      .tng-galleria--thumbs-left, .tng-galleria--thumbs-right { flex-direction: column; }
      .tng-galleria--thumbs-left .tng-galleria__thumbs, .tng-galleria--thumbs-right .tng-galleria__thumbs { flex-direction: row; width: auto; }
      .tng-galleria__thumb { width: 4rem; height: 3rem; }
    }
    @media (prefers-reduced-motion: reduce) { .tng-galleria__nav, .tng-galleria__thumb { transition: none; } }
  `,
})
export class TngGalleria {
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly thumbs = viewChild<ElementRef<HTMLElement>>('thumbs');

  /** Images to display. */
  readonly value = input<TngGalleriaImage[], TngGalleriaImage[] | null | undefined>([], { transform: (v) => v ?? [] });
  /** Two-way index of the image currently shown. */
  readonly activeIndex = model(0);
  /** Two-way flag that is true while the gallery is shown full screen. */
  readonly fullscreen = model(false);
  /** Shows the thumbnail strip. */
  readonly showThumbnails = input(true, { transform: booleanAttribute });
  /** Side of the main image where the thumbnails sit: bottom (default), top, left or right. */
  readonly thumbnailsPosition = input<'bottom' | 'top' | 'left' | 'right'>('bottom');
  /** Shows dot indicators below the image. */
  readonly showIndicators = input(false, { transform: booleanAttribute });
  /** Shows the previous and next buttons. */
  readonly showNavigators = input(true, { transform: booleanAttribute });
  /** Shows the caption of the current image. */
  readonly showCaption = input(true, { transform: booleanAttribute });
  /** Shows the button that toggles full screen. */
  readonly showFullscreenButton = input(true, { transform: booleanAttribute });
  /** Wraps from the last image to the first and back. */
  readonly circular = input(false, { transform: booleanAttribute });
  /** Milliseconds between automatic slides. 0 turns autoplay off. */
  readonly autoplayInterval = input(0, { transform: numberAttribute });
  /** Accessible name announced by screen readers. */
  readonly ariaLabel = input('Image gallery');
  /** Accessible label of the previous button. */
  readonly prevLabel = input('Previous image');
  /** Accessible label of the next button. */
  readonly nextLabel = input('Next image');
  /** Accessible label of the enter full screen button. */
  readonly fullscreenLabel = input('Full screen');
  /** Accessible label of the exit full screen button. */
  readonly exitFullscreenLabel = input('Exit full screen');
  /** Accessible label of the thumbnail strip. */
  readonly thumbnailsLabel = input('Thumbnails');
  /** Accessible label of the group of images. */
  readonly slidesLabel = input('Images');
  /** Accessible label prefix of each image. */
  readonly slideLabel = input('Image');

  private readonly i18n = inject(TngI18n);
  protected readonly ariaLabelText = computed(() => tngText(this.i18n, 'tng.galleria.ariaLabel', this.ariaLabel(), 'Image gallery'));
  protected readonly prevLabelText = computed(() => tngText(this.i18n, 'tng.galleria.prevLabel', this.prevLabel(), 'Previous image'));
  protected readonly nextLabelText = computed(() => tngText(this.i18n, 'tng.galleria.nextLabel', this.nextLabel(), 'Next image'));
  protected readonly fullscreenLabelText = computed(() => tngText(this.i18n, 'tng.galleria.fullscreenLabel', this.fullscreenLabel(), 'Full screen'));
  protected readonly exitFullscreenLabelText = computed(() => tngText(this.i18n, 'tng.galleria.exitFullscreenLabel', this.exitFullscreenLabel(), 'Exit full screen'));
  protected readonly thumbnailsLabelText = computed(() => tngText(this.i18n, 'tng.galleria.thumbnailsLabel', this.thumbnailsLabel(), 'Thumbnails'));
  protected readonly slidesLabelText = computed(() => tngText(this.i18n, 'tng.galleria.slidesLabel', this.slidesLabel(), 'Images'));
  protected readonly slideLabelText = computed(() => tngText(this.i18n, 'tng.galleria.slideLabel', this.slideLabel(), 'Image'));

  /** Template for the large picture. Context: `$implicit` is the image, `index` the active position. */
  readonly itemTpl = contentChild<TemplateRef<unknown>>('item');
  /** Template for each thumbnail. Context: `$implicit` is the image, `index` its position. */
  readonly thumbTpl = contentChild<TemplateRef<unknown>>('thumbnail');

  protected readonly hover = signal(false);
  protected readonly focused = signal(false);
  protected readonly current = computed(() => this.value()[Math.min(this.activeIndex(), this.value().length - 1)] ?? null);
  protected readonly shownIndex = computed(() => Math.max(0, Math.min(this.activeIndex(), this.value().length - 1)));
  protected readonly canPrev = computed(() => this.circular() || this.activeIndex() > 0);
  protected readonly canNext = computed(() => this.circular() || this.activeIndex() < this.value().length - 1);

  constructor() {
    effect((onCleanup) => {
      const ms = this.autoplayInterval();
      if (!(ms > 0) || ms > 2147483647 || this.hover() || this.focused() || this.value().length < 2) return;
      if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const t = setInterval(() => untracked(() => this.activeIndex.update((i) => (i + 1) % this.value().length)), ms);
      onCleanup(() => clearInterval(t));
    });

    // Keep the active thumbnail in view.
    effect(() => {
      const i = this.activeIndex();
      const strip = this.thumbs()?.nativeElement;
      const btn = strip?.children[i] as HTMLElement | undefined;
      // a server-side DOM has no layout, so there is nothing to scroll
      if (!strip || !btn || typeof strip.getBoundingClientRect !== 'function') return;
      // Scroll only the strip itself; scrollIntoView would also scroll the page.
      const s = strip.getBoundingClientRect();
      const b = btn.getBoundingClientRect();
      if (b.left < s.left) strip.scrollLeft += b.left - s.left;
      else if (b.right > s.right) strip.scrollLeft += b.right - s.right;
      if (b.top < s.top) strip.scrollTop += b.top - s.top;
      else if (b.bottom > s.bottom) strip.scrollTop += b.bottom - s.bottom;
    });

    effect(() => {
      if (this.fullscreen()) setTimeout(() => this.stage()?.nativeElement.focus());
    });
  }

  next(): void {
    const n = this.value().length;
    if (!n) return;
    if (this.activeIndex() < n - 1) this.activeIndex.update((i) => i + 1);
    else if (this.circular()) this.activeIndex.set(0);
  }

  prev(): void {
    const n = this.value().length;
    if (!n) return;
    if (this.activeIndex() > 0) this.activeIndex.update((i) => i - 1);
    else if (this.circular()) this.activeIndex.set(n - 1);
  }

  toggleFullscreen(): void {
    this.fullscreen.update((f) => !f);
    setTimeout(() => this.stage()?.nativeElement.focus());
  }

  protected onEscape(e: Event): void {
    if (!this.fullscreen()) return;
    e.preventDefault();
    this.fullscreen.set(false);
    setTimeout(() => this.stage()?.nativeElement.focus());
  }

  protected onKey(e: KeyboardEvent): void {
    switch (e.key) {
      case 'ArrowRight': e.preventDefault(); this.next(); break;
      case 'ArrowLeft': e.preventDefault(); this.prev(); break;
      case 'Home': e.preventDefault(); this.activeIndex.set(0); break;
      case 'End': e.preventDefault(); this.activeIndex.set(Math.max(0, this.value().length - 1)); break;
      case 'f': case 'F': if (this.showFullscreenButton()) this.toggleFullscreen(); break;
    }
  }

  private startX = 0;
  private tracking = false;

  protected dragStart(e: PointerEvent): void {
    if ((e.target as HTMLElement).closest('button')) return;
    this.startX = e.clientX;
    this.tracking = true;
  }

  protected dragMove(_e: PointerEvent): void {}

  protected dragEnd(e: PointerEvent): void {
    if (!this.tracking) return;
    this.tracking = false;
    const dx = e.clientX - this.startX;
    if (dx <= -50) this.next();
    else if (dx >= 50) this.prev();
  }
}
