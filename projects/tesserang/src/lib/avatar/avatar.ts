import { ChangeDetectionStrategy, Component, computed, input, signal, ViewEncapsulation } from '@angular/core';
import { TngIcon } from '../shell/icon';

export type TngAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
export type TngAvatarTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
export type TngAvatarStatus = 'online' | 'away' | 'busy' | 'offline';

/**
 * A round avatar: an image, or the initials of `label`.
 *
 * @example
 * ```html
 * <tng-avatar label="Asha Rao" image="/assets/asha.jpg" size="lg" />
 * <tng-avatar label="Ravi Kumar" [size]="48" tone="success" status="online" initials="first-last" />
 * <tng-avatar label="Acme Law" icon="building" shape="square" />
 * ```
 */
@Component({
  selector: 'tng-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngIcon],
  host: {
    '[class]': '"tng-avatar tng-avatar--" + sizeName() + " tng-avatar--tone-" + tone() + (shape() === "square" ? " tng-avatar--square" : "")',
    '[style.--tng-avatar-size]': 'sizePx()',
    role: 'img',
    '[attr.aria-label]': 'label() ? (status() ? label() + ", " + status() : label()) : null',
  },
  template: `
    @if (image(); as src) {
      @if (failed() !== src) {
        <img [src]="src" alt="" (error)="failed.set(src)" />
      } @else {
        {{ initials() }}
      }
    } @else if (icon(); as ic) {
      <tng-icon [name]="ic" />
    } @else {
      {{ initials() }}
    }
    @if (status(); as st) {
      <span class="tng-avatar__status tng-avatar__status--{{ st }}" aria-hidden="true"></span>
    }
  `,
  styles: `
    .tng-avatar {
      --_tone: var(--tng-primary);
      --_s: var(--tng-avatar-size, 2.4rem);
      position: relative;
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: var(--_s);
      height: var(--_s);
      font-size: calc(var(--_s) * 0.36);
      border-radius: 50%;
      background: color-mix(in srgb, var(--_tone) 16%, transparent);
      color: var(--_tone);
      font-weight: 700;
      user-select: none;
    }
    .tng-avatar img { width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
    .tng-avatar--square { border-radius: calc(var(--_s) * 0.22); }
    .tng-avatar--xs { --_s: 1.4rem; }
    .tng-avatar--sm { --_s: 1.7rem; }
    .tng-avatar--md { --_s: 2.4rem; }
    .tng-avatar--lg { --_s: 3.4rem; }
    .tng-avatar--xl { --_s: 4.6rem; }
    .tng-avatar--tone-success { --_tone: var(--tng-success); }
    .tng-avatar--tone-warning { --_tone: var(--tng-warning); }
    .tng-avatar--tone-danger { --_tone: var(--tng-danger); }
    .tng-avatar--tone-info { --_tone: var(--tng-info); }
    .tng-avatar--tone-neutral { --_tone: var(--tng-text-muted); }
    .tng-avatar .tng-icon { width: 55%; height: 55%; }
    .tng-avatar__status { position: absolute; right: 0; bottom: 0; width: max(0.55rem, 24%); height: max(0.55rem, 24%); border-radius: 50%; border: 2px solid var(--tng-surface); background: var(--tng-text-muted); }
    .tng-avatar__status--online { background: var(--tng-success); }
    .tng-avatar__status--away { background: var(--tng-warning); }
    .tng-avatar__status--busy { background: var(--tng-danger); }
    :root[data-tng-mode='dark'] .tng-avatar { color: color-mix(in srgb, var(--_tone) 62%, white); }
    @media (prefers-color-scheme: dark) {
      :root[data-tng-mode='system'] .tng-avatar { color: color-mix(in srgb, var(--_tone) 62%, white); }
    }
  `,
})
export class TngAvatar {
  /** Text shown in the avatar, usually initials. */
  readonly label = input('');
  /** URL of the picture to show instead of the label. */
  readonly image = input<string | null>(null);
  /** Size of the avatar: sm, md (default) or lg. */
  readonly size = input<TngAvatarSize>('md');
  /** Colour of the tint and the initials: primary (default), success, warning, danger, info or neutral. Give each person their own. */
  readonly tone = input<TngAvatarTone>('primary');
  /** A small presence dot at the corner: online, away, busy or offline. It is added to the accessible name. */
  readonly status = input<TngAvatarStatus | null | undefined>();
  /** A `tng-icon` name shown when there is no picture, for organisations and groups. */
  readonly icon = input<string | null | undefined>();
  /** `circle` (default) or `square` with softly rounded corners. */
  readonly shape = input<'circle' | 'square'>('circle');
  /** How initials are made: `first-two` (default) takes the first letter of the first two words, a single word gives one letter; `first-last` takes the first and last word and gives two letters from a single word. */
  readonly initialsMode = input<'first-two' | 'first-last'>('first-two');

  protected readonly sizeName = computed(() => (typeof this.size() === 'number' ? 'custom' : this.size()));
  protected readonly sizePx = computed(() => {
    const s = this.size();
    return typeof s === 'number' ? `${s}px` : null;
  });

  /** The picture URL that failed to load, so the initials show instead of a broken image. */
  protected readonly failed = signal<string | null>(null);

  protected readonly initials = computed(() => {
    const words = this.label().split(/\s+/).filter(Boolean);
    const first = (w: string) => (Array.from(w)[0] ?? '').toUpperCase();
    if (this.initialsMode() === 'first-last') {
      if (words.length === 1) return Array.from(words[0]).slice(0, 2).join('').toUpperCase();
      return words.length ? first(words[0]) + first(words[words.length - 1]) : '';
    }
    return words.slice(0, 2).map(first).join('');
  });
}
