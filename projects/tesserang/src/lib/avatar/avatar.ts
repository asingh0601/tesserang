import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';

/** A round avatar: an image, or the initials of `label`. */
@Component({
  selector: 'tng-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': '"tng-avatar tng-avatar--" + size()', role: 'img', '[attr.aria-label]': 'label()' },
  template: `
    @if (image(); as src) {
      <img [src]="src" [alt]="label()" />
    } @else {
      {{ initials() }}
    }
  `,
  styles: `
    .tng-avatar {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      border-radius: 50%;
      background: color-mix(in srgb, var(--tng-primary) 16%, transparent);
      color: var(--tng-primary);
      font-weight: 700;
      user-select: none;
    }
    .tng-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .tng-avatar--sm { width: 1.7rem; height: 1.7rem; font-size: 0.68rem; }
    .tng-avatar--md { width: 2.4rem; height: 2.4rem; font-size: 0.85rem; }
    .tng-avatar--lg { width: 3.4rem; height: 3.4rem; font-size: 1.15rem; }
  `,
})
export class TngAvatar {
  readonly label = input('');
  readonly image = input<string | null>(null);
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  protected readonly initials = computed(() =>
    this.label()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join(''),
  );
}
