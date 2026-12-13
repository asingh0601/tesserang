import { ChangeDetectionStrategy, Component, computed, input, signal, ViewEncapsulation } from '@angular/core';

/**
 * A round avatar: an image, or the initials of `label`.
 *
 * @example
 * ```html
 * <tng-avatar label="Asha Rao" image="/assets/asha.jpg" size="lg" />
 * ```
 */
@Component({
  selector: 'tng-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': '"tng-avatar tng-avatar--" + size()', role: 'img', '[attr.aria-label]': 'label() || null' },
  template: `
    @if (image(); as src) {
      @if (failed() !== src) {
        <img [src]="src" alt="" (error)="failed.set(src)" />
      } @else {
        {{ initials() }}
      }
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
  /** Text shown in the avatar, usually initials. */
  readonly label = input('');
  /** URL of the picture to show instead of the label. */
  readonly image = input<string | null>(null);
  /** Size of the avatar: sm, md (default) or lg. */
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  /** The picture URL that failed to load, so the initials show instead of a broken image. */
  protected readonly failed = signal<string | null>(null);

  protected readonly initials = computed(() =>
    this.label()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => (Array.from(w)[0] ?? '').toUpperCase())
      .join(''),
  );
}
