import {
  afterNextRender,
  booleanAttribute,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  numberAttribute,
} from '@angular/core';

/**
 * Focuses the element once it has rendered. If the host is not itself focusable (a `tng-*` wrapper), the first
 * input, textarea, select or button inside it gets the focus.
 *
 *     <input tngInputText tngAutoFocus />
 *     <tng-select tngAutoFocus [tngAutoFocusDelay]="100" ...>
 *
 * @example
 * ```html
 * <input tngInputText tngAutoFocus />
 * ```
 */
@Directive({ selector: '[tngAutoFocus]' })
export class TngAutoFocus {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);

  /** `tngAutoFocus="false"` switches it off. */
  readonly tngAutoFocus = input(true, { transform: (v: unknown) => (v === '' ? true : booleanAttribute(v)) });
  /** Wait this many milliseconds before focusing (for elements inside animated containers). */
  readonly tngAutoFocusDelay = input(0, { transform: numberAttribute });
  /** Focuses the element without scrolling it into view. */
  readonly preventScroll = input(false, { transform: booleanAttribute });

  constructor() {
    afterNextRender(() => {
      const go = () => {
        if (!this.tngAutoFocus()) return;
        const native = /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(this.el.tagName) || this.el.isContentEditable;
        const target = native
          ? this.el
          : (this.el.querySelector<HTMLElement>('input:not([type="hidden"]),textarea,select,button,[tabindex]') ?? this.el);
        if (target === this.el && !native && !this.el.hasAttribute('tabindex')) return;
        target.focus({ preventScroll: this.preventScroll() });
      };
      const d = this.tngAutoFocusDelay();
      if (d > 0) {
        const t = setTimeout(go, d);
        this.destroyRef.onDestroy(() => clearTimeout(t));
      }
      else go();
    });
  }
}
