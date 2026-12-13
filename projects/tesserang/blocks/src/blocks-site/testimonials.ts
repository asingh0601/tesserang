import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  model,
  signal,
  ViewEncapsulation,
  afterNextRender,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { tngUid } from 'tesserang';
import { TngHeadingLevel, TngSiteHeading } from './site-heading';

/** One quote of a {@link TngTestimonials}. */
export interface TngTestimonial {
  /** The quote text. */
  quote: string;
  /** Name of the person. */
  name: string;
  /** Role or job title. */
  role?: string;
  /** Company or organisation. */
  company?: string;
  /** Image URL of the person. Initials are shown when missing. */
  avatar?: string;
  /** Rating from 0 to 5. */
  rating?: number;
}

/** How the testimonials are arranged. */
export type TngTestimonialsLayout = 'grid' | 'carousel' | 'featured';

/** What decides whether a carousel advances by itself. */
export interface TngAutoplayState {
  /** Auto advance interval in ms; 0 or less switches autoplay off. */
  interval: number;
  /** The visitor pressed the pause control. */
  paused: boolean;
  /** The pointer is over the carousel. */
  hover: boolean;
  /** Keyboard focus is inside the carousel. */
  focus: boolean;
  /** The visitor prefers reduced motion. */
  reducedMotion: boolean;
  /** Number of slides. */
  count: number;
}

/**
 * Whether a carousel should be advancing right now. It never advances with a single slide, under reduced motion,
 * after the visitor paused it, or while it is hovered or focused.
 */
export function tngAutoplayRunning(s: TngAutoplayState): boolean {
  return s.interval > 0 && s.count > 1 && !s.paused && !s.hover && !s.focus && !s.reducedMotion;
}

/** Index after moving `step` slides from `index`, wrapping around `count`. */
export function tngWrapIndex(index: number, step: number, count: number): number {
  if (count <= 0) return 0;
  return (((index + step) % count) + count) % count;
}

/** Initials of a name, at most two letters. */
export function tngInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/**
 * Customer quotes as a grid, a carousel or one featured quote.
 *
 *     <tng-testimonials heading="Loved by teams" [items]="quotes" layout="carousel" [autoplayInterval]="6000" />
 *
 * @example
 * ```html
 * <tng-testimonials heading="Teams ship faster" [items]="quotes" />
 * ```
 */
@Component({
  selector: 'tng-testimonials',
  imports: [TngSiteHeading, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './testimonials.scss',
  host: { class: 'tng-testimonials' },
  template: `
    <section class="tng-testimonials__section" [attr.aria-labelledby]="heading() ? uid + '-h' : null" [attr.aria-label]="heading() ? null : ariaLabel() || null">
      @if (heading()) {
        <tng-site-heading [level]="headingLevel()" [text]="heading()" [headingId]="uid + '-h'" headingClass="tng-testimonials__heading" />
      }

      <ng-template #card let-t let-featured="featured">
        <figure class="tng-testimonials__card" [class.tng-testimonials__card--featured]="featured">
          @if (t.rating !== undefined && t.rating !== null) {
            <div class="tng-testimonials__stars" role="img" [attr.aria-label]="ratingText(t.rating)">
              @for (n of stars; track n) {
                <svg viewBox="0 0 24 24" aria-hidden="true" [class.is-on]="n <= t.rating"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>
              }
            </div>
          }
          <blockquote class="tng-testimonials__quote"><p>{{ t.quote }}</p></blockquote>
          <figcaption class="tng-testimonials__person">
            @if (t.avatar) {
              <img class="tng-testimonials__avatar" [src]="t.avatar" alt="" width="44" height="44" loading="lazy" />
            } @else {
              <span class="tng-testimonials__avatar tng-testimonials__avatar--initials" aria-hidden="true">{{ initials(t.name) }}</span>
            }
            <span class="tng-testimonials__who">
              <span class="tng-testimonials__name">{{ t.name }}</span>
              @if (t.role || t.company) {
                <span class="tng-testimonials__role">{{ roleLine(t) }}</span>
              }
            </span>
          </figcaption>
        </figure>
      </ng-template>

      @switch (layout()) {
        @case ('grid') {
          <ul class="tng-testimonials__grid">
            @for (t of items(); track $index) {
              <li><ng-container *ngTemplateOutlet="card; context: { $implicit: t, featured: false }" /></li>
            }
          </ul>
        }
        @case ('featured') {
          @if (current(); as t) {
            <div class="tng-testimonials__featured">
              <ng-container *ngTemplateOutlet="card; context: { $implicit: t, featured: true }" />
            </div>
          }
        }
        @default {
          @if (items().length) {
            <div
              class="tng-testimonials__carousel"
              role="region"
              aria-roledescription="carousel"
              [attr.aria-label]="carouselLabel()"
              (mouseenter)="hover.set(true)"
              (mouseleave)="hover.set(false)"
              (focusin)="focus.set(true)"
              (focusout)="onFocusOut($event)"
              (keydown.arrowLeft)="go(-1)"
              (keydown.arrowRight)="go(1)"
            >
              <div
                class="tng-testimonials__viewport"
                (pointerdown)="swipeStart($event)"
                (pointerup)="swipeEnd($event)"
                (pointercancel)="swipeX = null"
              >
                <div class="tng-testimonials__track" [style.transform]="'translateX(' + -index() * 100 + '%)'" [attr.id]="uid + '-track'" [attr.aria-live]="running() ? 'off' : 'polite'" aria-atomic="false">
                  @for (t of items(); track $index) {
                    <div
                      class="tng-testimonials__slide"
                      role="group"
                      aria-roledescription="slide"
                      [attr.aria-label]="slideText($index)"
                      [attr.aria-hidden]="$index === index() ? null : 'true'"
                      [attr.inert]="$index === index() ? null : ''"
                    >
                      <ng-container *ngTemplateOutlet="card; context: { $implicit: t, featured: true }" />
                    </div>
                  }
                </div>
              </div>
              @if (items().length > 1) {
                <div class="tng-testimonials__controls">
                  @if (autoplayInterval() > 0) {
                    <button type="button" class="tng-testimonials__btn" [attr.aria-label]="userPaused() ? playLabel() : pauseLabel()" [attr.aria-pressed]="userPaused()" (click)="userPaused.set(!userPaused())">
                      @if (userPaused()) {
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                      } @else {
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z" /></svg>
                      }
                    </button>
                  }
                  <button type="button" class="tng-testimonials__btn" [attr.aria-label]="previousLabel()" [attr.aria-controls]="uid + '-track'" (click)="go(-1)">
                    <svg viewBox="0 0 24 24" aria-hidden="true" class="is-line"><path d="M15 6l-6 6 6 6" /></svg>
                  </button>
                  <div class="tng-testimonials__dots">
                    @for (t of items(); track $index) {
                      <button
                        type="button"
                        class="tng-testimonials__dot"
                        [class.is-active]="$index === index()"
                        [attr.aria-label]="dotText($index)"
                        [attr.aria-current]="$index === index() ? 'true' : null"
                        (click)="index.set($index)"
                      ></button>
                    }
                  </div>
                  <button type="button" class="tng-testimonials__btn" [attr.aria-label]="nextLabel()" [attr.aria-controls]="uid + '-track'" (click)="go(1)">
                    <svg viewBox="0 0 24 24" aria-hidden="true" class="is-line"><path d="M9 6l6 6-6 6" /></svg>
                  </button>
                </div>
              }
            </div>
          }
        }
      }
    </section>
  `,
})
export class TngTestimonials {
  protected readonly uid = tngUid('tng-tm');
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly stars = [1, 2, 3, 4, 5];

  /** The quotes to show. */
  readonly items = input<readonly TngTestimonial[]>([]);
  /** Arrangement of the quotes. */
  readonly layout = input<TngTestimonialsLayout>('grid');
  /** Optional heading above the quotes. */
  readonly heading = input('');
  /** Heading level of `heading`. */
  readonly headingLevel = input<TngHeadingLevel>(2);
  /** Accessible name of the section when there is no heading. */
  readonly ariaLabel = input('');
  /** Index of the shown slide (carousel) or quote (featured). */
  readonly index = model(0);
  /** Milliseconds between automatic slides in the carousel layout; 0 switches autoplay off. */
  readonly autoplayInterval = input(0);
  /** Accessible name of the carousel region. */
  readonly carouselLabel = input('Testimonials');
  /** Label of the previous button. */
  readonly previousLabel = input('Previous testimonial');
  /** Label of the next button. */
  readonly nextLabel = input('Next testimonial');
  /** Label of the pause button. */
  readonly pauseLabel = input('Pause automatic slide show');
  /** Label of the play button. */
  readonly playLabel = input('Start automatic slide show');
  /** Label of a slide dot; `{n}` is replaced by its number. */
  readonly dotLabel = input('Go to testimonial {n}');
  /** Label of a slide; `{n}` and `{count}` are replaced. */
  readonly slideLabel = input('{n} of {count}');
  /** Text of the star rating; `{rating}` and `{max}` are replaced. */
  readonly ratingLabel = input('Rated {rating} out of {max}');

  protected readonly hover = signal(false);
  protected readonly focus = signal(false);
  /** True after the visitor pressed the pause control. */
  protected readonly userPaused = signal(false);
  private readonly reduced = signal(false);

  protected readonly current = computed(() => this.items()[Math.min(this.index(), Math.max(0, this.items().length - 1))]);

  /** True while the carousel is advancing by itself. */
  protected readonly running = computed(
    () =>
      this.layout() === 'carousel' &&
      tngAutoplayRunning({
        interval: this.autoplayInterval(),
        paused: this.userPaused(),
        hover: this.hover(),
        focus: this.focus(),
        reducedMotion: this.reduced(),
        count: this.items().length,
      }),
  );

  protected swipeX: number | null = null;

  constructor() {
    afterNextRender(() => {
      const mq = this.doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
      if (!mq) return;
      this.reduced.set(mq.matches);
      const fn = () => this.reduced.set(mq.matches);
      mq.addEventListener('change', fn);
      this.destroyRef.onDestroy(() => mq.removeEventListener('change', fn));
    });

    effect((onCleanup) => {
      if (!this.running()) return;
      const id = setInterval(() => this.go(1), this.autoplayInterval());
      onCleanup(() => clearInterval(id));
    });
  }

  /** Moves the shown slide by `step`, wrapping at the ends. */
  go(step: number): void {
    this.index.set(tngWrapIndex(this.index(), step, this.items().length));
  }

  protected onFocusOut(e: FocusEvent): void {
    const root = e.currentTarget as HTMLElement;
    if (!root.contains(e.relatedTarget as Node | null)) this.focus.set(false);
  }

  protected swipeStart(e: PointerEvent): void {
    this.swipeX = e.clientX;
  }

  protected swipeEnd(e: PointerEvent): void {
    if (this.swipeX === null) return;
    const dx = e.clientX - this.swipeX;
    this.swipeX = null;
    if (Math.abs(dx) > 40) this.go(dx < 0 ? 1 : -1);
  }

  protected initials(name: string): string {
    return tngInitials(name);
  }

  protected roleLine(t: TngTestimonial): string {
    return [t.role, t.company].filter(Boolean).join(', ');
  }

  protected ratingText(r: number): string {
    return this.ratingLabel().replace('{rating}', String(r)).replace('{max}', '5');
  }

  protected slideText(i: number): string {
    return this.slideLabel().replace('{n}', String(i + 1)).replace('{count}', String(this.items().length));
  }

  protected dotText(i: number): string {
    return this.dotLabel().replace('{n}', String(i + 1));
  }
}
