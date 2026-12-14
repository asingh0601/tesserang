import { ChangeDetectionStrategy, Component, computed, inject, input, numberAttribute, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngIconData, TngIconRegistry, TngIconSet } from '../icons/icon-registry';
import { TngIcon } from '../shell/icon';

/** The motions of a custom spinner picture. */
export type TngSpinnerAnimation =
  | 'spin' | 'spin-reverse' | 'spin-slow' | 'spin-steps' | 'flip' | 'swing' | 'wobble' | 'shake'
  | 'pulse' | 'beat' | 'zoom' | 'fade' | 'blink' | 'bounce' | 'float' | 'ping' | 'draw' | 'none';

/** Icons made from `svg` strings, kept in one set so the sanitising icon renderer draws them (scripts, handlers and links are dropped). */
const CUSTOM_PREFIX = 'tng-spinner';
const customSet: TngIconSet = { prefix: CUSTOM_PREFIX, width: 24, height: 24, icons: {} };
const customKeys = new Map<string, string>();

function customName(registry: TngIconRegistry, markup: string): string {
  let key = customKeys.get(markup);
  if (!key) {
    key = `s${customKeys.size}`;
    const open = /<svg\b[^>]*>/i.exec(markup);
    const viewBox = open && /viewBox\s*=\s*["']\s*([-\d.]+)[\s,]+([-\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(open[0]);
    const body = open ? markup.slice(open.index + open[0].length).replace(/<\/svg>\s*$/i, '') : markup;
    // fill, stroke and the like are often set on the <svg> itself: keep them by moving them onto a group around the body
    const keep = open
      ? [...open[0].matchAll(/\s(fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-miterlimit|fill-rule|clip-rule|opacity)\s*=\s*("[^"]*"|'[^']*')/gi)]
          .map((m) => `${m[1]}=${m[2]}`)
          .join(' ')
      : '';
    const data: TngIconData = { body: keep ? `<g ${keep}>${body}</g>` : body };
    if (viewBox) Object.assign(data, { left: +viewBox[1], top: +viewBox[2], width: +viewBox[3], height: +viewBox[4] });
    customSet.icons[key] = data;
    customKeys.set(markup, key);
    registry.add(customSet);
  }
  return `${CUSTOM_PREFIX}:${key}`;
}

/**
 * A circular progress indicator: indeterminate (spinning) or determinate (`value` 0 to 100).
 *
 * @example
 * ```html
 * <tng-progress-spinner [value]="68" size="4rem" />
 * ```
 *
 * Use your own picture instead of the ring with `svg` (any SVG markup) or `icon` (any icon name), and pick how it moves with `animation`:
 * ```html
 * <tng-progress-spinner animation="pulse" icon="tng-plus:gavel" />
 * <tng-progress-spinner [svg]="logoSvg" animation="spin" size="3rem" />
 * ```
 * The picture is drawn in the current colour when it uses `currentColor`; scripts, event handlers and external links in `svg` are removed.
 */
@Component({
  selector: 'tng-progress-spinner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-spinner',
    role: 'progressbar',
    '[class.tng-spinner--indeterminate]': 'indeterminate() && !custom()',
    '[class.tng-spinner--custom]': 'custom()',
    '[attr.data-animation]': 'custom() ? animation() : null',
    '[style.width]': 'size()',
    '[style.height]': 'size()',
    '[attr.aria-label]': 'labelText()',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'indeterminate() ? null : clamped()',
  },
  template: `
    @if (custom(); as name) {
      <tng-icon class="tng-spinner__custom" [name]="name" aria-hidden="true" />
    } @else {
    <svg viewBox="0 0 100 100" focusable="false" aria-hidden="true">
      <circle class="tng-spinner__track" cx="50" cy="50" r="45" fill="none" [attr.stroke-width]="strokeWidth()" />
      <circle
        class="tng-spinner__bar"
        cx="50"
        cy="50"
        r="45"
        fill="none"
        stroke-linecap="round"
        [attr.stroke-width]="strokeWidth()"
        [attr.stroke-dasharray]="dash()"
        [attr.stroke-dashoffset]="indeterminate() ? null : offset()"
      />
    </svg>
    }
  `,
  imports: [TngIcon],
  styles: `
    .tng-spinner--custom .tng-spinner__custom { width: 100%; height: 100%; }
    .tng-spinner--custom[data-animation='spin'] .tng-spinner__custom { animation: tng-spinner-rotate 1.2s linear infinite; }
    .tng-spinner--custom[data-animation='pulse'] .tng-spinner__custom { animation: tng-spinner-pulse 1.2s ease-in-out infinite; }
    .tng-spinner--custom[data-animation='bounce'] .tng-spinner__custom { animation: tng-spinner-bounce 0.9s ease-in-out infinite; }
    .tng-spinner--custom[data-animation='spin-reverse'] .tng-spinner__custom { animation: tng-spinner-rotate 1.2s linear infinite reverse; }
    .tng-spinner--custom[data-animation='spin-slow'] .tng-spinner__custom { animation: tng-spinner-rotate 3s linear infinite; }
    .tng-spinner--custom[data-animation='spin-steps'] .tng-spinner__custom { animation: tng-spinner-rotate 1.2s steps(8) infinite; }
    .tng-spinner--custom[data-animation='flip'] .tng-spinner__custom { animation: tng-spinner-flip 1.6s ease-in-out infinite; }
    .tng-spinner--custom[data-animation='swing'] .tng-spinner__custom { animation: tng-spinner-swing 1.4s ease-in-out infinite; transform-origin: 50% 0; }
    .tng-spinner--custom[data-animation='wobble'] .tng-spinner__custom { animation: tng-spinner-wobble 1.2s ease-in-out infinite; }
    .tng-spinner--custom[data-animation='shake'] .tng-spinner__custom { animation: tng-spinner-shake 0.8s ease-in-out infinite; }
    .tng-spinner--custom[data-animation='beat'] .tng-spinner__custom { animation: tng-spinner-beat 1.3s ease-in-out infinite; }
    .tng-spinner--custom[data-animation='blink'] .tng-spinner__custom { animation: tng-spinner-blink 1.1s steps(2, jump-none) infinite; }
    .tng-spinner--custom[data-animation='fade'] .tng-spinner__custom { animation: tng-spinner-fade 1.4s ease-in-out infinite; }
    .tng-spinner--custom[data-animation='float'] .tng-spinner__custom { animation: tng-spinner-float 2.2s ease-in-out infinite; }
    .tng-spinner--custom[data-animation='zoom'] .tng-spinner__custom { animation: tng-spinner-zoom 1.4s ease-in-out infinite; }
    .tng-spinner--custom[data-animation='ping'] { position: relative; }
    .tng-spinner--custom[data-animation='ping']::after { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 2px solid currentColor; animation: tng-spinner-ping 1.4s ease-out infinite; }
    .tng-spinner--custom[data-animation='draw'] .tng-spinner__custom svg * { stroke-dasharray: 100; stroke-dashoffset: 100; animation: tng-spinner-draw 1.8s ease-in-out infinite; }
    @keyframes tng-spinner-flip { 0%, 100% { transform: rotateY(0); } 50% { transform: rotateY(180deg); } }
    @keyframes tng-spinner-swing { 0%, 100% { transform: rotate(-18deg); } 50% { transform: rotate(18deg); } }
    @keyframes tng-spinner-wobble { 0%, 100% { transform: translateX(0) rotate(0); } 25% { transform: translateX(-12%) rotate(-8deg); } 75% { transform: translateX(12%) rotate(8deg); } }
    @keyframes tng-spinner-shake { 0%, 100% { transform: translateX(0); } 20%, 60% { transform: translateX(-8%); } 40%, 80% { transform: translateX(8%); } }
    @keyframes tng-spinner-beat { 0%, 40%, 80%, 100% { transform: scale(1); } 20% { transform: scale(1.2); } 60% { transform: scale(1.15); } }
    @keyframes tng-spinner-blink { 0% { opacity: 1; } 100% { opacity: 0.1; } }
    @keyframes tng-spinner-fade { 0%, 100% { opacity: 0.15; } 50% { opacity: 1; } }
    @keyframes tng-spinner-float { 0%, 100% { transform: translateY(6%); } 50% { transform: translateY(-10%); } }
    @keyframes tng-spinner-zoom { 0%, 100% { transform: scale(0.6); } 50% { transform: scale(1.1); } }
    @keyframes tng-spinner-ping { 0% { transform: scale(0.5); opacity: 0.9; } 100% { transform: scale(1.4); opacity: 0; } }
    @keyframes tng-spinner-draw { 0% { stroke-dashoffset: 100; } 60%, 100% { stroke-dashoffset: 0; } }
    @keyframes tng-spinner-pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(0.85); } }
    @keyframes tng-spinner-bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-25%); } }
    @media (prefers-reduced-motion: reduce) { .tng-spinner--custom .tng-spinner__custom { animation-duration: 4s !important; } }
    .tng-spinner { display: inline-block; width: 2.5rem; height: 2.5rem; color: var(--tng-primary); vertical-align: middle; }
    .tng-spinner svg { display: block; width: 100%; height: 100%; }
    .tng-spinner__track { stroke: var(--tng-border); }
    .tng-spinner__bar { stroke: currentColor; transform: rotate(-90deg); transform-origin: 50% 50%; transition: stroke-dashoffset 300ms ease; }
    .tng-spinner--indeterminate svg { animation: tng-spinner-rotate 1.6s linear infinite; }
    .tng-spinner--indeterminate .tng-spinner__bar { animation: tng-spinner-dash 1.4s ease-in-out infinite; transition: none; }
    @keyframes tng-spinner-rotate { to { transform: rotate(360deg); } }
    @keyframes tng-spinner-dash {
      0% { stroke-dasharray: 2 282.7; stroke-dashoffset: 0; }
      50% { stroke-dasharray: 190 282.7; stroke-dashoffset: -70; }
      100% { stroke-dasharray: 190 282.7; stroke-dashoffset: -282.7; }
    }
    @media (prefers-reduced-motion: reduce) {
      .tng-spinner--indeterminate svg { animation-duration: 4s; }
      .tng-spinner--indeterminate .tng-spinner__bar { animation: none; stroke-dasharray: 190 282.7; }
      .tng-spinner__bar { transition: none; }
    }
  `,
})
export class TngProgressSpinner {
  private readonly registry = inject(TngIconRegistry);
  /** Determinate value 0 to 100. Leave `null` for an indeterminate spinner. */
  readonly value = input<number | null, unknown>(null, { transform: (v) => (v === null || v === undefined || v === '' || Number.isNaN(numberAttribute(v)) ? null : numberAttribute(v)) });
  /** Stroke width in a 100 unit box. */
  readonly strokeWidth = input(8, { transform: numberAttribute });
  /** Any CSS length. */
  readonly size = input('2.5rem');
  /** Your own picture instead of the ring: SVG markup (`<svg viewBox="0 0 24 24">…</svg>`). Scripts, event handlers and external links are removed. */
  readonly svg = input<string | null, string | null | undefined>(null, {
    // registered here, not in a computed: adding an icon changes the registry's signal, and a computed may not write signals
    transform: (v) => (v?.trim() ? customName(this.registry, v.trim()) : null),
  });
  /** Your own picture instead of the ring: the name of any icon (`tng-plus:gavel`, `lucide:loader`). `svg` wins when both are set. */
  readonly icon = input<string | null | undefined>();
  /**
   * How a custom picture (`svg` or `icon`) moves. Default `spin`. The ring keeps its own motion.
   * Turning: `spin`, `spin-reverse`, `spin-slow`, `spin-steps` (ticks in eight steps), `flip`. Swaying: `swing`, `wobble`, `shake`.
   * Scaling and fading: `pulse`, `beat` (heartbeat), `zoom`, `fade`, `blink`. Moving: `bounce`, `float`. Drawing: `ping` (a ring that spreads from the
   * picture) and `draw` (outlines draw themselves; best for line pictures). `none` keeps it still.
   */
  readonly animation = input<TngSpinnerAnimation>('spin');
  /** Accessible label announced to screen readers (default Loading). */
  readonly label = input('Loading');

  private readonly i18n = inject(TngI18n);
  /** The icon name to draw in place of the ring, or null. */
  protected readonly custom = computed(() => {
    return this.svg() || this.icon() || null;
  });
  protected readonly labelText = computed(() => tngText(this.i18n, 'tng.progressSpinner.label', this.label(), 'Loading'));

  protected readonly indeterminate = computed(() => this.value() === null);
  protected readonly clamped = computed(() => Math.min(100, Math.max(0, this.value() ?? 0)));
  private static readonly C = 2 * Math.PI * 45;
  protected readonly dash = computed(() => (this.indeterminate() ? null : `${TngProgressSpinner.C} ${TngProgressSpinner.C}`));
  protected readonly offset = computed(() => TngProgressSpinner.C * (1 - this.clamped() / 100));
}
