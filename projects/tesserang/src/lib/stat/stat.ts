import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, output, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { tngSafeUrl } from '../menu/safe-url';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngIcon } from '../shell/icon';
import { TngSparkline, TngSparklineType } from '../sparkline/sparkline';

/** Colour meaning of a {@link TngStat}. */
export type TngStatTone = 'default' | 'success' | 'warning' | 'danger' | 'info';

/**
 * A key figure with a label and an optional change, e.g. "+12%". It can also show a trend chip and a sparkline.
 *
 * @example
 * ```html
 * <tng-stat label="Revenue" value="$48,200" change="+12.4% vs last month" trend="up" />
 * <tng-stat label="Unpaid" [value]="12" icon="clock" size="sm" interactive [pressed]="filter() === 'unpaid'" (activated)="filter.set('unpaid')" />
 * <tng-stat label="Account" value="Pro" icon="user" href="/account" />
 * ```
 */
@Component({
  selector: 'tng-stat',
  imports: [TngIcon, TngSparkline, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-stat',
    '[class.tng-stat--toned]': "tone() !== 'default'",
    '[class.tng-stat--success]': "tone() === 'success'",
    '[class.tng-stat--warning]': "tone() === 'warning'",
    '[class.tng-stat--danger]': "tone() === 'danger'",
    '[class.tng-stat--info]': "tone() === 'info'",
    '[class.tng-stat--accented]': 'accentColor() !== null',
    '[style.--tng-stat-accent]': 'accentColor()',
    '[class.tng-stat--sm]': "size() === 'sm'",
    '[class.tng-stat--link]': 'hasLink()',
    '[class.tng-stat--interactive]': 'isButton()',
    '[attr.role]': "isButton() ? 'button' : null",
    '[attr.tabindex]': 'isButton() ? 0 : null',
    '[attr.aria-pressed]': 'isButton() && pressed() !== null ? pressed() : null',
    '(click)': 'onActivate()',
    '(keydown.enter)': 'onKey($event)',
    '(keydown.space)': 'onKey($event)',
  },
  template: `
    @if (safeHref(); as h) {
      <a class="tng-stat__hit" [href]="h" [attr.aria-label]="label() + ': ' + value()"></a>
    } @else if (routerLink() !== null && routerLink() !== undefined) {
      <a class="tng-stat__hit" [routerLink]="routerLink()!" [attr.aria-label]="label() + ': ' + value()"></a>
    }
    @if (icon() || hasLink()) {
      <p class="tng-stat__label tng-stat__label--row">
        @if (icon()) {
          <tng-icon class="tng-stat__icon" [name]="icon()" />
        }
        <span class="tng-stat__label-text">{{ label() }}</span>
        @if (hasLink()) {
          <tng-icon class="tng-stat__arrow" name="chevron-right" />
        }
      </p>
    } @else {
      <p class="tng-stat__label">{{ label() }}</p>
    }
    <p class="tng-stat__line">
      <strong class="tng-stat__value">{{ value() }}</strong>
      @if (change()) {
        <span class="tng-stat__change" [class.is-up]="trend() === 'up'" [class.is-down]="trend() === 'down'">{{ change() }}</span>
      }
      @if (deltaText(); as d) {
        <span class="tng-stat__delta" [class.is-up]="deltaTone() === 'good'" [class.is-down]="deltaTone() === 'bad'" [attr.aria-label]="deltaWord() + ' ' + d + (deltaLabel() ? ' ' + deltaLabel() : '')">
          @if (deltaTrend() !== 'flat') {
            <tng-icon [name]="deltaTrend() === 'up' ? 'arrow-up' : 'arrow-down'" />
          }
          {{ d }}
        </span>
        @if (deltaLabel()) {
          <span class="tng-stat__delta-label">{{ deltaLabel() }}</span>
        }
      }
    </p>
    @if (sparkline()?.length) {
      <div class="tng-stat__spark">
        <tng-sparkline [data]="sparkline()" [type]="sparklineType()" [height]="sparklineHeight()" [label]="sparklineLabel()" />
      </div>
    }
    @if (note()) {
      <p class="tng-stat__note">{{ note() }}</p>
    }
    <ng-content select="[tngStatSparkline]" />
  `,
  styles: `
    .tng-stat {
      display: block;
      padding: 1rem 1.1rem;
      border: 1px solid var(--tng-border);
      border-radius: calc(var(--tng-radius) * 1.5);
      background: var(--tng-surface);
    }
    .tng-stat { position: relative; }
    .tng-stat__label { margin: 0; color: var(--tng-text-muted); font-size: 0.8125rem; }
    .tng-stat__label--row { display: flex; align-items: center; gap: 0.4rem; }
    .tng-stat__label-text { flex: 1; min-width: 0; }
    .tng-stat__icon { flex: none; width: 1.1rem; height: 1.1rem; color: var(--tng-stat-accent, var(--tng-primary)); }
    .tng-stat__arrow { flex: none; width: 1rem; height: 1rem; opacity: 0.6; }
    .tng-stat__hit { position: absolute; inset: 0; z-index: 1; border-radius: inherit; }
    .tng-stat__hit:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    .tng-stat--link:hover, .tng-stat--interactive:hover { border-color: color-mix(in srgb, var(--tng-primary) 45%, var(--tng-border)); background: color-mix(in srgb, var(--tng-primary) 4%, var(--tng-surface)); }
    .tng-stat--interactive { cursor: pointer; user-select: none; }
    .tng-stat--interactive:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    .tng-stat--interactive[aria-pressed='true'] { border-color: var(--tng-primary); box-shadow: 0 0 0 1px var(--tng-primary); }
    .tng-stat--sm { padding: 0.6rem 0.8rem; }
    .tng-stat--sm .tng-stat__value { font-size: 1.2rem; }
    .tng-stat--sm .tng-stat__label { font-size: 0.75rem; }
    .tng-stat--sm .tng-stat__spark { margin-top: 0.35rem; }
    .tng-stat__line { margin: 0.15rem 0 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 0.5rem; }
    .tng-stat__value { font-size: 1.6rem; font-weight: 750; letter-spacing: -0.02em; }
    .tng-stat__change { color: var(--tng-text-muted); font-size: 0.78rem; font-weight: 700; }
    .tng-stat__change.is-up { color: var(--tng-success); }
    .tng-stat__change.is-down { color: var(--tng-warning); }
    .tng-stat__delta {
      display: inline-flex; align-items: center; gap: 0.15rem; padding: 0.05rem 0.45rem; border-radius: 999px;
      background: var(--tng-surface-raised); color: var(--tng-text-muted); font-size: 0.75rem; font-weight: 700;
    }
    .tng-stat__delta .tng-icon { width: 0.8rem; height: 0.8rem; }
    .tng-stat__delta.is-up { color: var(--tng-success); background: color-mix(in srgb, var(--tng-success) 14%, transparent); }
    .tng-stat__delta.is-down { color: var(--tng-warning); background: color-mix(in srgb, var(--tng-warning) 16%, transparent); }
    .tng-stat__delta-label { color: var(--tng-text-muted); font-size: 0.75rem; }
    .tng-stat__spark { margin-top: 0.6rem; }
    .tng-stat__note { margin: 0.35rem 0 0; color: var(--tng-text-muted); font-size: 0.78rem; }
    .tng-stat--success { --tng-stat-accent: var(--tng-success); }
    .tng-stat--warning { --tng-stat-accent: var(--tng-warning); }
    .tng-stat--danger { --tng-stat-accent: var(--tng-danger); }
    .tng-stat--info { --tng-stat-accent: var(--tng-info, var(--tng-primary)); }
    .tng-stat--toned, .tng-stat--accented { border-inline-start: 3px solid var(--tng-stat-accent); }
    .tng-stat--toned .tng-stat__value, .tng-stat--accented .tng-stat__value { color: color-mix(in srgb, var(--tng-stat-accent) 75%, var(--tng-text)); }
    :root[data-tng-mode='dark'] .tng-stat__icon { color: color-mix(in srgb, var(--tng-stat-accent, var(--tng-primary)) 65%, white); }
    :root[data-tng-mode='dark'] .tng-stat__delta.is-up { color: color-mix(in srgb, var(--tng-success) 70%, white); }
    :root[data-tng-mode='dark'] .tng-stat__delta.is-down { color: color-mix(in srgb, var(--tng-warning) 70%, white); }
    @media (prefers-color-scheme: dark) {
      :root[data-tng-mode='system'] .tng-stat__icon { color: color-mix(in srgb, var(--tng-stat-accent, var(--tng-primary)) 65%, white); }
      :root[data-tng-mode='system'] .tng-stat__delta.is-up { color: color-mix(in srgb, var(--tng-success) 70%, white); }
      :root[data-tng-mode='system'] .tng-stat__delta.is-down { color: color-mix(in srgb, var(--tng-warning) 70%, white); }
    }
  `,
})
export class TngStat {
  /** Caption describing the metric. */
  readonly label = input.required<string>();
  /** The metric value to display. */
  readonly value = input.required<string | number>();
  /** Text showing the change since the last period, for example a percentage. */
  readonly change = input('');
  /** Direction of the change: up, down or flat (default). */
  readonly trend = input<'up' | 'down' | 'flat'>('flat');
  /** Data of an optional sparkline under the value; empty (default) shows none. */
  readonly sparkline = input<readonly (number | null | undefined)[]>([]);
  /** Chart style of the sparkline. */
  readonly sparklineType = input<TngSparklineType>('area');
  /** Height of the sparkline in pixels. */
  readonly sparklineHeight = input(36);
  /** Accessible name of the sparkline; empty (default) lets it describe its own data, for example "Trend of 5 values, from 3 to 9, up 200%". */
  readonly sparklineLabel = input('');
  /** Change in percent shown as a trend chip with an arrow, for example 12.4 or -3.1; null (default) shows no chip. */
  readonly delta = input<number | null>(null);
  /** Locale for the delta number, for example en-GB; defaults to the browser locale. */
  readonly locale = input<string | undefined>(undefined);
  /** Screen reader word before an upward delta. */
  readonly upLabel = input('Up');
  /** Screen reader word before a downward delta. */
  readonly downLabel = input('Down');
  /** Screen reader word before a delta of zero. */
  readonly unchangedLabel = input('Unchanged');

  /** Colour meaning of the card: default, success, warning, danger or info; it tints the left edge and the value. */
  readonly tone = input<TngStatTone>('default');
  /** A small line of text under the figures, for example "Updated 5 minutes ago"; empty (default) shows none. */
  readonly note = input('');
  /** Any CSS colour (for example #0d9488 or var(--brand)) for the left edge and the value; it wins over `tone`; empty (default) uses the tone. */
  readonly accent = input('');
  /** Which direction of `delta` is good news: `'up'` (default, a rise is green and a fall amber), `'down'` (for example churn or cost) or `'neutral'` (no colour). */
  readonly goodWhen = input<'up' | 'down' | 'neutral'>('up');
  /** Text after the change chip, for example `vs last month`. */
  readonly deltaLabel = input('');

  protected readonly accentColor = computed(() => this.accent().trim() || null);

  private readonly i18n = inject(TngI18n);

  protected readonly deltaTrend = computed<'up' | 'down' | 'flat'>(() => {
    const d = this.delta();
    return d === null || d === undefined || Number.isNaN(d) || d === 0 ? 'flat' : d > 0 ? 'up' : 'down';
  });
  protected readonly deltaTone = computed<'good' | 'bad' | 'neutral'>(() => {
    const t = this.deltaTrend();
    const g = this.goodWhen();
    return t === 'flat' || g === 'neutral' ? 'neutral' : t === g ? 'good' : 'bad';
  });
  protected readonly deltaWord = computed(() =>
    this.deltaTrend() === 'up'
      ? tngText(this.i18n, 'tng.stat.upLabel', this.upLabel(), 'Up')
      : this.deltaTrend() === 'down'
        ? tngText(this.i18n, 'tng.stat.downLabel', this.downLabel(), 'Down')
        : tngText(this.i18n, 'tng.stat.unchangedLabel', this.unchangedLabel(), 'Unchanged'),
  );
  protected readonly deltaText = computed(() => {
    const d = this.delta();
    if (d === null || d === undefined || Number.isNaN(d)) return '';
    return new Intl.NumberFormat(this.locale(), { style: 'percent', maximumFractionDigits: 1 }).format(Math.abs(d) / 100);
  });

  /** A `tng-icon` name drawn before the label; empty (default) shows none. */
  readonly icon = input('');
  /** Size of the tile: `md` (default) or `sm` (tighter, smaller figure). */
  readonly size = input<'sm' | 'md'>('md');
  /** Makes the tile a button (focusable, Enter and Space) that emits `activated`, for a tile that filters a list. Ignored when `href` or `routerLink` is set. Defaults to `false`. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** The on/off state of an interactive tile, exposed as `aria-pressed` and drawn with a primary border; `null` (default) means it is not a toggle. */
  readonly pressed = input<boolean | null>(null);
  /** Makes the whole tile a link to this URL (relative, http, https, mailto or tel; anything else is ignored). */
  readonly href = input<string | null | undefined>();
  /** Makes the whole tile a router link: the same value as `routerLink` (a string or a commands array). */
  readonly routerLink = input<string | readonly unknown[] | null | undefined>();
  /** Emits when an interactive tile is clicked or activated with Enter or Space. */
  readonly activated = output<void>();

  protected readonly safeHref = computed(() => tngSafeUrl(this.href()));
  protected readonly hasLink = computed(() => !!this.safeHref() || (this.routerLink() !== null && this.routerLink() !== undefined));
  protected readonly isButton = computed(() => this.interactive() && !this.hasLink());

  protected onActivate(): void {
    if (this.isButton()) this.activated.emit();
  }

  protected onKey(e: Event): void {
    if (!this.isButton() || e.target !== e.currentTarget) return;
    e.preventDefault();
    this.activated.emit();
  }
}
