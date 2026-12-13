import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, PLATFORM_ID, ViewEncapsulation, computed, inject, input } from '@angular/core';

export type TngButtonVariant = 'solid' | 'outline' | 'text' | 'danger';
export type TngButtonSize = 'sm' | 'md' | 'lg';

/**
 * Use on a native button or link: <button tng-button variant="outline">Save</button>
 *
 * @example
 * ```html
 * <button tng-button size="sm" variant="outline" (click)="exportSelected()">Export CSV</button>
 * ```
 */
@Component({
  selector: 'button[tng-button], a[tng-button]',
  template: `
    @if (loading()) {
      <span class="tng-button__spinner" aria-hidden="true"></span>
    }
    <ng-content />
  `,
  styleUrl: './button.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'tng-button',
    '[class]': 'classes()',
    '[attr.aria-busy]': 'loading() || null',
    '[attr.aria-disabled]': 'loading() || null',
  },
})
export class TngButton {
  /** Visual style of the button, such as solid (default). */
  readonly variant = input<TngButtonVariant>('solid');
  /** Size of the button: sm, md (default) or lg. */
  readonly size = input<TngButtonSize>('md');
  /** Shows a spinner and blocks clicks while true. */
  readonly loading = input(false);

  protected readonly classes = computed(
    () => `tng-button tng-button--${this.variant()} tng-button--${this.size()}`,
  );

  constructor() {
    // Loading must not touch the native `disabled` state: a template's [disabled] (on first render or later) stays in charge of it.
    // Clicks are stopped in the capture phase instead, so it also works on an <a>, and Enter / Space (which fire a click) are covered.
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const block = (e: Event): void => {
      if (this.loading()) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    el.addEventListener('click', block, true);
    inject(DestroyRef).onDestroy(() => el.removeEventListener('click', block, true));
  }
}
