import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  numberAttribute,
  OnDestroy,
  OnInit,
  output,
  PLATFORM_ID,
} from '@angular/core';
import { tngInjectStyle, tngPrefersReducedMotion } from '../common/inject-style';

const CSS = `
.tng-aos { opacity: 0; transform: translateY(1.25rem); }
.tng-aos--in { opacity: 1; transform: none; transition: opacity 500ms ease, transform 500ms ease; }
.tng-aos--instant, .tng-aos--instant.tng-aos--in { transition: none; }
@media (prefers-reduced-motion: reduce) {
  .tng-aos { opacity: 1; transform: none; }
  .tng-aos--in { transition: none; }
}`;

/**
 * Reveals an element when it scrolls into view: it starts faded and offset (`tng-aos`) and gets the enter class
 * (`tng-aos--in` by default) once it intersects the viewport. Under `prefers-reduced-motion` the element is shown
 * at once with no transition. On the server nothing is hidden, so content is never lost without JavaScript.
 *
 *     <div tngAnimateOnScroll>...</div>
 *     <div tngAnimateOnScroll="my-enter-class" [threshold]="0.4" [once]="false">...</div>
 *
 * @example
 * ```html
 * <div tngAnimateOnScroll="my-class" [threshold]="0.4" [once]="false">Repeats</div>
 * ```
 */
@Directive({ selector: '[tngAnimateOnScroll]' })
export class TngAnimateOnScroll implements OnInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private observer: IntersectionObserver | null = null;

  /** Extra class added on entry (in addition to `tng-aos--in`). */
  readonly tngAnimateOnScroll = input('');
  /** Fraction of the element that must be visible, 0 to 1. */
  readonly threshold = input(0.15, { transform: numberAttribute });
  /** Margin around the viewport used to trigger the animation, as a CSS margin string. */
  readonly rootMargin = input('0px');
  /** Animate only the first time; false removes the classes again when it scrolls out. */
  readonly once = input(true, { transform: booleanAttribute });

  /** Fires with true on entry and false on exit (exit only when `once` is false). */
  readonly visibleChange = output<boolean>();

  ngOnInit(): void {
    if (!this.browser) return;
    tngInjectStyle(this.doc, 'tng-aos-style', CSS);
    const reduced = tngPrefersReducedMotion(this.doc);
    this.el.classList.add('tng-aos');
    if (reduced) this.el.classList.add('tng-aos--instant');
    if (typeof IntersectionObserver === 'undefined') {
      this.enter();
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            this.enter();
            if (this.once()) this.observer?.disconnect();
          } else if (!this.once()) {
            this.leave();
          }
        }
      },
      { threshold: this.threshold(), rootMargin: this.rootMargin() },
    );
    this.observer.observe(this.el);
  }

  private classes(): string[] {
    return ['tng-aos--in', ...this.tngAnimateOnScroll().split(/\s+/).filter(Boolean)];
  }

  private enter(): void {
    this.el.classList.add(...this.classes());
    this.visibleChange.emit(true);
  }

  private leave(): void {
    this.el.classList.remove(...this.classes());
    this.visibleChange.emit(false);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
