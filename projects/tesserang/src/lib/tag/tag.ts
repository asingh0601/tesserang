import { booleanAttribute, ChangeDetectionStrategy, Component, input, output, ViewEncapsulation } from '@angular/core';
import { TngIcon } from '../shell/icon';

export type TngSeverity = 'neutral' | 'primary' | 'success' | 'warn' | 'danger' | 'info' | 'secondary' | 'dark';
/** Look of a {@link TngTag}: `soft` (tinted, default), `outlined` (border only) or `solid` (filled). */
export type TngTagVariant = 'soft' | 'outlined' | 'solid';
export type TngTagSize = 'sm' | 'md' | 'lg';

/**
 * A small status label, e.g. "Paid" or "Draft".
 *
 * @example
 * ```html
 * <tng-tag [rounded]="false" severity="primary">v1.4</tng-tag>
 * <tng-tag severity="success" dot>Paid</tng-tag>
 * <tng-tag icon="clock" size="sm" color="#7c3aed">Review</tng-tag>
 * <tng-tag severity="danger" variant="outlined">Locked</tng-tag>
 * <tng-tag severity="dark" variant="solid" uppercase interactive [pressed]="on()" (activated)="toggle()">Open</tng-tag>
 * ```
 */
@Component({
  selector: 'tng-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngIcon],
  host: { class: 'tng-tag', '[class]': '"tng-tag tng-tag--" + severity() + " tng-tag--" + size()', '[class.tng-tag--square]': '!rounded()', '[class.tng-tag--custom]': '!!color()', '[style.--t]': 'color()', '[style.min-width]': 'minWidth() || null', '[class.tng-tag--fixed]': '!!minWidth()',
    '[class.tng-tag--outlined]': "variant() === 'outlined'",
    '[class.tng-tag--solid]': "variant() === 'solid'",
    '[class.tng-tag--upper]': 'uppercase()',
    '[class.tng-tag--interactive]': 'interactive()',
    '[attr.role]': "interactive() ? 'button' : null",
    '[attr.tabindex]': 'interactive() ? 0 : null',
    '[attr.aria-pressed]': 'interactive() && pressed() !== null ? pressed() : null',
    '(click)': 'onActivate()',
    '(keydown.enter)': 'onKey($event)',
    '(keydown.space)': 'onKey($event)',
  },
  template: `
    @if (dot()) {
      <span class="tng-tag__dot" aria-hidden="true"></span>
    }
    @if (icon(); as ic) {
      <tng-icon [name]="ic" [spin]="iconSpin()" />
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
    .tng-tag--fixed { box-sizing: border-box; justify-content: center; }
    .tng-tag--square { border-radius: var(--tng-radius-sm); }
    .tng-tag--sm { padding: 0.04rem 0.45rem; font-size: 0.68rem; }
    .tng-tag--lg { padding: 0.25rem 0.8rem; font-size: 0.85rem; }
    .tng-tag .tng-icon { width: 1em; height: 1em; }
    .tng-tag__dot { width: 0.5em; height: 0.5em; border-radius: 50%; background: currentColor; flex: none; }
    .tng-tag--outlined { background: transparent; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--t) 55%, transparent); }
    .tng-tag--solid { background: color-mix(in srgb, var(--t) 72%, black); color: #fff; }
    .tng-tag--solid .tng-tag__dot { background: #fff; }
    .tng-tag--upper { text-transform: uppercase; letter-spacing: 0.04em; font-size: 0.68rem; }
    .tng-tag--upper.tng-tag--lg { font-size: 0.78rem; }
    .tng-tag--interactive { cursor: pointer; user-select: none; transition: background var(--tng-transition, 0.15s ease), box-shadow var(--tng-transition, 0.15s ease); }
    .tng-tag--interactive:hover:not(.tng-tag--solid) { background: color-mix(in srgb, var(--t) 24%, transparent); }
    .tng-tag--interactive.tng-tag--outlined:hover { background: color-mix(in srgb, var(--t) 12%, transparent); }
    .tng-tag--interactive.tng-tag--solid:hover { background: color-mix(in srgb, var(--t) 62%, black); }
    .tng-tag--interactive[aria-pressed='true']:not(.tng-tag--solid) { background: color-mix(in srgb, var(--t) 30%, transparent); box-shadow: inset 0 0 0 1px var(--t); }
    .tng-tag--interactive[aria-pressed='true'].tng-tag--solid { box-shadow: 0 0 0 2px var(--tng-surface), 0 0 0 4px var(--t); }
    .tng-tag--interactive:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    .tng-tag--secondary { --t: color-mix(in srgb, var(--tng-text) 62%, var(--tng-surface)); }
    .tng-tag--dark { --t: color-mix(in srgb, var(--tng-text) 88%, var(--tng-surface)); }
    .tng-tag--info { --t: var(--tng-info); }
    .tng-tag--primary { --t: var(--tng-primary); }
    .tng-tag--success { --t: var(--tng-success); }
    .tng-tag--warn { --t: var(--tng-warning); }
    .tng-tag--danger { --t: var(--tng-danger); }
    :root[data-tng-mode='dark'] .tng-tag { color: color-mix(in srgb, var(--t) 62%, white); }
    :root[data-tng-mode='dark'] .tng-tag.tng-tag--solid { color: #fff; }
    @media (prefers-color-scheme: dark) {
      :root[data-tng-mode='system'] .tng-tag { color: color-mix(in srgb, var(--t) 62%, white); }
      :root[data-tng-mode='system'] .tng-tag.tng-tag--solid { color: #fff; }
    }
    @media (prefers-reduced-motion: reduce) { .tng-tag--interactive { transition: none; } }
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
  /** Spins the icon, for an in-progress state such as "Syncing". */
  readonly iconSpin = input(false, { transform: booleanAttribute });
  /** A minimum width (CSS length) that keeps the label on one line and centred, so tags of one column line up. */
  readonly minWidth = input<string | null | undefined>();
  /** Draws a small coloured dot before the text (a status dot). */
  readonly dot = input(false, { transform: booleanAttribute });
  /** Any CSS colour: replaces the severity colour (text, tint and dot). Dark mode lightens it like the others. */
  readonly color = input<string | null | undefined>();
  /** Look of the tag: `soft` (tinted, default), `outlined` (border, no fill) or `solid` (filled, white text). */
  readonly variant = input<TngTagVariant>('soft');
  /** Makes the tag a button (focusable, Enter and Space) that emits `activated`, for a tag that filters a list. Defaults to `false`. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** The on/off state of an interactive tag, exposed as `aria-pressed`; `null` (default) means it is not a toggle. */
  readonly pressed = input<boolean | null>(null);
  /** Small upper-case micro text with a little letter spacing. Defaults to `false`. */
  readonly uppercase = input(false, { transform: booleanAttribute });
  /** Emits when an interactive tag is clicked or activated with Enter or Space. */
  readonly activated = output<void>();

  protected onActivate(): void {
    if (this.interactive()) this.activated.emit();
  }

  protected onKey(e: Event): void {
    if (!this.interactive()) return;
    e.preventDefault();
    this.activated.emit();
  }
}
