import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';

export type TngButtonVariant = 'solid' | 'outline' | 'text' | 'danger';
export type TngButtonSize = 'sm' | 'md' | 'lg';

/** Use on a native button or link: <button tng-button variant="outline">Save</button> */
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
    '[attr.disabled]': 'loading() ? "" : null',
  },
})
export class TngButton {
  readonly variant = input<TngButtonVariant>('solid');
  readonly size = input<TngButtonSize>('md');
  readonly loading = input(false);

  protected readonly classes = computed(
    () => `tng-button tng-button--${this.variant()} tng-button--${this.size()}`,
  );
}
