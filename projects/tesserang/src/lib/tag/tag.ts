import { booleanAttribute, ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { TngIcon } from '../shell/icon';

export type TngSeverity = 'neutral' | 'primary' | 'success' | 'warn' | 'danger' | 'info';
export type TngTagSize = 'sm' | 'md' | 'lg';

/**
 * A small status label, e.g. "Paid" or "Draft".
 *
 * @example
 * ```html
 * <tng-tag [rounded]="false" severity="primary">v1.4</tng-tag>
 * <tng-tag severity="success" dot>Paid</tng-tag>
 * <tng-tag icon="clock" size="sm" color="#7c3aed">Review</tng-tag>
 * ```
 */
@Component({
  selector: 'tng-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngIcon],
  host: { class: 'tng-tag', '[class]': '"tng-tag tng-tag--" + severity() + " tng-tag--" + size()', '[class.tng-tag--square]': '!rounded()', '[class.tng-tag--custom]': '!!color()', '[style.--t]': 'color()' },
  template: `
    @if (dot()) {
      <span class="tng-tag__dot" aria-hidden="true"></span>
    }
    @if (icon(); as ic) {
      <tng-icon [name]="ic" />
    }
    <ng-content />
  `,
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
    .tng-tag--sm { padding: 0.04rem 0.45rem; font-size: 0.68rem; }
    .tng-tag--lg { padding: 0.25rem 0.8rem; font-size: 0.85rem; }
    .tng-tag .tng-icon { width: 1em; height: 1em; }
    .tng-tag__dot { width: 0.5em; height: 0.5em; border-radius: 50%; background: currentColor; flex: none; }
    .tng-tag--info { --t: var(--tng-info); }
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
  /** Size: sm, md (default) or lg. */
  readonly size = input<TngTagSize>('md');
  /** A `tng-icon` name drawn before the text. */
  readonly icon = input<string | null | undefined>();
  /** Draws a small coloured dot before the text (a status dot). */
  readonly dot = input(false, { transform: booleanAttribute });
  /** Any CSS colour: replaces the severity colour (text, tint and dot). Dark mode lightens it like the others. */
  readonly color = input<string | null | undefined>();
}
