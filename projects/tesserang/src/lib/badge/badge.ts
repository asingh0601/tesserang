import { booleanAttribute, ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

export type TngBadgeSeverity = 'primary' | 'neutral' | 'success' | 'warning' | 'danger';

/**
 * A small count or status mark. `<tng-badge value="3" />`, or `dot` for a bare dot.
 * Set `overlay` and put it inside a `position: relative` element to pin it to the top right corner.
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
  readonly value = input<string | number>('');
  readonly severity = input<TngBadgeSeverity>('primary');
  readonly size = input<'small' | 'medium' | 'large'>('medium');
  readonly dot = input(false, { transform: booleanAttribute });
  readonly overlay = input(false, { transform: booleanAttribute });
}
