import { booleanAttribute, ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

export type TngBadgeSeverity = 'primary' | 'neutral' | 'success' | 'warning' | 'danger';

/**
 * A small count or status mark. `<tng-badge value="3" />`, or `dot` for a bare dot.
 * Set `overlay` and put it inside a `position: relative` element to pin it to the top right corner.
 *
 * @example
 * ```html
 * <tng-badge value="4" severity="danger" [overlay]="true" size="small" />
 * ```
 */
@Component({
  selector: 'tng-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './badge.scss',
  host: {
    class: 'tng-badge',
    '[class.tng-badge--dot]': 'dot()',
    '[class.tng-badge--sm]': 'size() === "small"',
    '[class.tng-badge--lg]': 'size() === "large"',
    '[class.tng-badge--overlay]': 'overlay()',
    '[class.tng-badge--neutral]': 'severity() === "neutral"',
    '[class.tng-badge--success]': 'severity() === "success"',
    '[class.tng-badge--warning]': 'severity() === "warning"',
    '[class.tng-badge--danger]': 'severity() === "danger"',
  },
  template: `
    @if (!dot()) {
      {{ value() }}<ng-content />
    }
  `,
})
export class TngBadge {
  /** Text or number shown in the badge. */
  readonly value = input<string | number>('');
  /** Colour role of the badge. */
  readonly severity = input<TngBadgeSeverity>('primary');
  /** Size of the badge: small, medium (default) or large. */
  readonly size = input<'small' | 'medium' | 'large'>('medium');
  /** Shows a small dot instead of the value. */
  readonly dot = input(false, { transform: booleanAttribute });
  /** Positions the badge over the corner of the host element. */
  readonly overlay = input(false, { transform: booleanAttribute });
}
