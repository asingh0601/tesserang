import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  inject,
  input,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { TngIcon } from '../shell/icon';
import { TngTextPipe } from '../i18n/i18n';

/**
 * A round button that appears after the page scrolls down and returns it to the top. Place it once, anywhere.
 *
 * @example
 * ```html
 * <tng-scroll-top [threshold]="300" />
 * ```
 */
@Component({
  selector: 'tng-scroll-top',
  imports: [TngIcon, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './scroll-top.scss',
  host: { class: 'tng-scroll-top-host' },
  template: `
    @if (visible()) {
      <button
        type="button"
        class="tng-scroll-top"
        [class.tng-scroll-top--start]="position() === 'start'"
        [attr.aria-label]="ariaLabel() | tngText: 'tng.scrollTop.ariaLabel' : 'Scroll to top'"
        (click)="toTop()"
      >
        <tng-icon name="arrow-up" />
      </button>
    }
  `,
})
export class TngScrollTop {
  private readonly doc = inject(DOCUMENT);

  /** Scroll distance in px before the button shows. */
  readonly threshold = input(400);
  /** Scroll animation used when going to the top: smooth (default) or auto. */
  readonly behavior = input<'smooth' | 'auto'>('smooth');
  /** Side of the screen where the button sits: start or end (default). */
  readonly position = input<'start' | 'end'>('end');
  /** Accessible label of the button. */
  readonly ariaLabel = input('Scroll to top');

  protected readonly visible = signal(false);

  constructor() {
    let cleanup: (() => void) | null = null;
    afterNextRender(() => {
      const win = this.doc.defaultView;
      if (!win) return;
      const check = () => {
        const v = (win.scrollY || this.doc.documentElement.scrollTop || 0) > this.threshold();
        if (v !== this.visible()) this.visible.set(v);
      };
      win.addEventListener('scroll', check, { passive: true });
      cleanup = () => win.removeEventListener('scroll', check);
      check();
    });
    inject(DestroyRef).onDestroy(() => cleanup?.());
  }

  protected toTop(): void {
    const win = this.doc.defaultView;
    if (!win) return;
    const reduce = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    win.scrollTo({ top: 0, behavior: reduce ? 'auto' : this.behavior() });
  }
}
