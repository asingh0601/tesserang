import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/**
 * `<tng-footer><span>© 2026 Acme</span><nav links>...</nav></tng-footer>`
 *
 * @example
 * ```html
 * <tng-footer>© 2026 Acme</tng-footer>
 * ```
 */
@Component({
  selector: 'tng-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-footer' },
  template: `
    <div class="tng-footer__inner">
      <div class="tng-footer__text"><ng-content /></div>
      <div class="tng-footer__links"><ng-content select="[links]" /></div>
    </div>
  `,
  styles: `
    .tng-footer {
      display: block;
      border-top: 1px solid var(--tng-border);
      background: var(--tng-surface);
      color: var(--tng-text-muted);
      font-size: 0.85rem;
    }
    .tng-footer__inner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem 1.5rem;
      padding: 1rem;
    }
    .tng-footer__links {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1rem;
    }
    .tng-footer a {
      color: var(--tng-text-muted);
      text-decoration: none;
    }
    .tng-footer a:hover {
      color: var(--tng-primary);
    }
  `,
})
export class TngFooter {}
