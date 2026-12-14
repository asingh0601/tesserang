import { ChangeDetectionStrategy, Component, computed, input, numberAttribute, ViewEncapsulation } from '@angular/core';
import { TngAvatar } from '../avatar/avatar';
import { TngTextPipe } from '../i18n/i18n';

export interface TngAvatarGroupItem {
  label: string;
  image?: string | null;
}

/**
 * Overlapping avatars with a "+n" counter for the ones that do not fit.
 *
 * @example
 * ```html
 * <tng-avatar-group [items]="people" [max]="4" />
 * ```
 */
@Component({
  selector: 'tng-avatar-group',
  imports: [TngAvatar, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-avatar-group', role: 'group', '[attr.aria-label]': 'ariaLabel() || summary()' },
  template: `
    @for (a of shown(); track $index) {
      <tng-avatar class="tng-avatar-group__item" [label]="a.label" [image]="a.image ?? null" [size]="size()" [title]="a.label" />
    }
    @if (extra() > 0) {
      <span class="tng-avatar-group__more tng-avatar-group__item" [class]="'tng-avatar-group__more tng-avatar-group__item tng-avatar--' + size()" [attr.aria-label]="undefined | tngText: 'tng.avatarGroup.moreLabel' : '{n} more' : { n: extra() }">+{{ extra() }}</span>
    }
  `,
  styles: `
    .tng-avatar-group { display: inline-flex; align-items: center; padding-left: 0.5rem; }
    .tng-avatar-group__item { margin-left: -0.5rem; box-shadow: 0 0 0 2px var(--tng-surface); }
    .tng-avatar-group__more {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: var(--tng-surface-raised);
      border: 1px solid var(--tng-border-strong);
      color: var(--tng-text);
      font-family: var(--tng-font);
      font-weight: 700;
      user-select: none;
    }
  `,
})
export class TngAvatarGroup {
  /** The avatars to show in the group. */
  readonly items = input<TngAvatarGroupItem[]>([]);
  /** How many avatars to show before collapsing the rest into "+n". 0 shows all. */
  readonly max = input(4, { transform: numberAttribute });
  /** Size of the avatars: sm, md (default) or lg. */
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Accessible name of the group. */
  readonly ariaLabel = input('');

  protected readonly shown = computed(() => (this.max() > 0 ? this.items().slice(0, this.max()) : this.items()));
  protected readonly extra = computed(() => Math.max(0, this.items().length - this.shown().length));
  protected readonly summary = computed(() => this.items().map((i) => i.label).join(', '));
}
