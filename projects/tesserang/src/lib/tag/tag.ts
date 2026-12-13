import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

export type TngSeverity = 'neutral' | 'primary' | 'success' | 'warn' | 'danger';

/**
 * A small status label, e.g. "Paid" or "Draft".
 *
 * @example
 * ```html
 * <tng-tag [rounded]="false" severity="primary">v1.4</tng-tag>
 * ```
 */
@Component({
  selector: 'tng-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-tag', '[class]': '"tng-tag tng-tag--" + severity()', '[class.tng-tag--square]': '!rounded()' },
  template: `<ng-content />`,
  styles: `
    .tng-tag {
      --t: var(--tng-text-muted);
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      padding: 0.12rem 0.6rem;
      border-radius: 999px;
      background: color-mix(in srgb, var(--t) 15%, transparent);
      color: var(--t);
      font-size: 0.75rem;
      font-weight: 700;
      line-height: 1.4;
      white-space: nowrap;
    }
    .tng-tag--square { border-radius: var(--tng-radius-sm); }
    .tng-tag--primary { --t: var(--tng-primary); }
    .tng-tag--success { --t: var(--tng-success); }
    .tng-tag--warn { --t: var(--tng-warning); }
    .tng-tag--danger { --t: var(--tng-danger); }
    :root[data-tng-mode='dark'] .tng-tag { color: color-mix(in srgb, var(--t) 62%, white); }
    @media (prefers-color-scheme: dark) {
      :root[data-tng-mode='system'] .tng-tag { color: color-mix(in srgb, var(--t) 62%, white); }
    }
  `,
})
export class TngTag {
  /** Colour meaning of the tag, for example neutral (default), primary, success, warn or danger. */
  readonly severity = input<TngSeverity>('neutral');
  /** Whether the tag has fully rounded (pill) corners; true by default. */
  readonly rounded = input(true);
}
