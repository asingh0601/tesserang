import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

export type TngSeverity = 'neutral' | 'primary' | 'success' | 'warn' | 'danger';

/** A small status label, e.g. "Paid" or "Draft". */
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
  `,
})
export class TngTag {
  readonly severity = input<TngSeverity>('neutral');
  readonly rounded = input(true);
}
