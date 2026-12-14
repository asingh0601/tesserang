import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, PLATFORM_ID, ViewEncapsulation, afterNextRender, booleanAttribute, computed, inject, input, isDevMode } from '@angular/core';

export type TngButtonVariant = 'solid' | 'outline' | 'text' | 'danger';
export type TngButtonSize = 'sm' | 'md' | 'lg';
/** Colour of the button: it replaces the primary colour of the solid, outline and text variants. */
export type TngButtonSeverity = 'success' | 'secondary' | 'warn' | 'danger' | 'info' | 'help' | 'contrast';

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
  /** Colour of the button: success, secondary, warn, danger, info, help or contrast; none (default) keeps the variant's own colour. */
  readonly severity = input<TngButtonSeverity | null | undefined>(undefined);
  /** Makes the button fully rounded (a pill); false by default. */
  readonly rounded = input(false, { transform: booleanAttribute });
  /** Adds a drop shadow; false by default. */
  readonly raised = input(false, { transform: booleanAttribute });
  /** Stretches the button to the full width of its container; false by default. */
  readonly block = input(false, { transform: booleanAttribute });
  /** Makes the button a square for an icon alone; false by default. It needs an aria-label (or aria-labelledby or title) because it has no text. */
  readonly iconOnly = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() => {
    const sev = this.severity();
    return (
      `tng-button tng-button--${this.variant()} tng-button--${this.size()}` +
      (sev ? ` tng-button--sev-${sev}` : '') +
      (this.rounded() ? ' tng-button--rounded' : '') +
      (this.raised() ? ' tng-button--raised' : '') +
      (this.iconOnly() ? ' tng-button--icon' : '') +
      (this.block() ? ' tng-button--block' : '')
    );
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    if (isDevMode()) {
      // An icon-only button has no text, so a missing name would leave it unannounced.
      afterNextRender(() => {
        if (this.iconOnly() && !host.hasAttribute('aria-label') && !host.hasAttribute('aria-labelledby') && !host.hasAttribute('title') && !host.textContent?.trim()) {
          console.warn('tng-button: an icon-only button needs an aria-label (or aria-labelledby or title).', host);
        }
      });
    }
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
