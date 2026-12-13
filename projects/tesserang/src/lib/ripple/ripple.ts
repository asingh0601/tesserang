import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
} from '@angular/core';
import { tngInjectStyle, tngPrefersReducedMotion } from '../common/inject-style';

const CSS = `
.tng-ripple-host { position: relative; overflow: hidden; }
.tng-ripple {
  position: absolute; border-radius: 50%; pointer-events: none; transform: scale(0); opacity: 0.35;
  background: var(--tng-ripple-color, currentColor);
  animation: tng-ripple-grow 600ms ease-out forwards;
}
@keyframes tng-ripple-grow { to { transform: scale(1); opacity: 0; } }`;

/**
 * Material-style click ripple. Add it to a button or any block element; the colour follows `currentColor`
 * (override with `--tng-ripple-color`). Nothing is drawn under `prefers-reduced-motion`.
 *
 *     <button tngRipple class="tng-button">Press</button>
 *
 * @example
 * ```html
 * <button tng-button tngRipple>Press me</button>
 * ```
 */
@Directive({ selector: '[tngRipple]' })
export class TngRipple implements OnInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Turn the effect off without removing the directive. */
  readonly tngRippleDisabled = input(false, { transform: booleanAttribute });

  private readonly onDown = (e: PointerEvent): void => {
    if (this.tngRippleDisabled() || e.button > 0 || tngPrefersReducedMotion(this.doc)) return;
    if ((this.el as HTMLButtonElement).disabled || this.el.classList.contains('tng-disabled')) return;
    const r = this.el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    // Radius reaches the farthest corner so the wave always covers the element.
    const size = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) * 2;
    const dot = this.doc.createElement('span');
    dot.className = 'tng-ripple';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.width = dot.style.height = `${size}px`;
    dot.style.left = `${x - size / 2}px`;
    dot.style.top = `${y - size / 2}px`;
    dot.addEventListener('animationend', () => dot.remove(), { once: true });
    this.el.appendChild(dot);
  };

  ngOnInit(): void {
    if (!this.browser) return;
    tngInjectStyle(this.doc, 'tng-ripple-style', CSS);
    this.el.classList.add('tng-ripple-host');
    this.el.addEventListener('pointerdown', this.onDown);
  }

  ngOnDestroy(): void {
    this.el.removeEventListener('pointerdown', this.onDown);
  }
}
