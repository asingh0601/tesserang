import { isPlatformBrowser } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, numberAttribute, output, PLATFORM_ID, signal, ViewEncapsulation } from '@angular/core';

/** Colour meaning of the stripe of a {@link TngListRow}. */
export type TngListRowTone = 'none' | 'neutral' | 'primary' | 'success' | 'warn' | 'danger' | 'info';

/**
 * One record of a list, drawn as a row: a coloured status stripe, then up to five regions that you fill by projection:
 * `[leading]` (an avatar or icon), the default content (the identity: a reference, a name, a date), `[meta]` (a grid of facts),
 * `[status]` (a tag or pill) and `[actions]` (buttons or a menu). Below `stackBelow` pixels the row stacks: the identity and the status share the first
 * line, then the facts, then the actions. Put it inside a `tng-data-view` item template, a plain `@for`, or a list of your own.
 * `interactive` adds a hover, a focus ring and Enter/Space on the row itself (clicks on buttons and links inside the row never count).
 *
 * @example
 * ```html
 * <tng-list-row tone="success" interactive (activated)="open(c)">
 *   <tng-avatar leading label="Ada Lovelace" />
 *   <div><strong>{{ c.ref }}</strong><br />{{ c.client }}</div>
 *   <dl meta>...</dl>
 *   <tng-tag status severity="success" dot>Filed</tng-tag>
 *   <div actions><button tng-button size="sm" variant="outline">Edit</button></div>
 * </tng-list-row>
 * ```
 */
@Component({
  selector: 'tng-list-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-list-row',
    '[class]': '"tng-list-row tng-list-row--" + tone()',
    '[class.tng-list-row--custom]': 'stackBelow() !== 760',
    '[class.tng-list-row--stacked]': 'stackBelow() !== 760 && narrow()',
    '[class.tng-list-row--interactive]': 'interactive()',
    '[class.tng-list-row--muted]': 'muted()',
    '[class.tng-list-row--colored]': '!!color()',
    '[style.--tng-list-row-stripe]': 'color() || null',
    '[attr.role]': "interactive() ? 'group' : null",
    '[attr.aria-label]': 'interactive() ? ariaLabel() || null : null',
    '[attr.tabindex]': 'interactive() ? 0 : null',
    '(click)': 'onClick($event)',
    '(keydown.enter)': 'onKey($event)',
    '(keydown.space)': 'onKey($event)',
  },
  template: `
    <div class="tng-list-row__leading"><ng-content select="[leading]" /></div>
    <div class="tng-list-row__main"><ng-content /></div>
    <div class="tng-list-row__meta"><ng-content select="[meta]" /></div>
    <div class="tng-list-row__status"><ng-content select="[status]" /></div>
    <div class="tng-list-row__actions"><ng-content select="[actions]" /></div>
  `,
  styles: `
    .tng-list-row {
      --tng-list-row-stripe: transparent;
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.75rem 1.1rem;
      box-sizing: border-box;
      padding: 0.8rem 1rem 0.8rem 1.15rem;
      border: 1px solid var(--tng-border);
      border-radius: calc(var(--tng-radius) * 1.5);
      background: var(--tng-surface);
      color: var(--tng-text);
      font-family: var(--tng-font);
      font-size: 0.875rem;
      overflow: hidden;
    }
    .tng-list-row::before {
      content: '';
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      width: 4px;
      background: var(--tng-list-row-stripe);
    }
    .tng-list-row--primary { --tng-list-row-stripe: var(--tng-primary); }
    .tng-list-row--success { --tng-list-row-stripe: var(--tng-success); }
    .tng-list-row--warn { --tng-list-row-stripe: var(--tng-warning); }
    .tng-list-row--danger { --tng-list-row-stripe: var(--tng-danger); }
    .tng-list-row--info { --tng-list-row-stripe: var(--tng-info); }
    .tng-list-row--neutral { --tng-list-row-stripe: var(--tng-border-strong, var(--tng-text-muted)); }
    .tng-list-row--none::before { display: none; }
    .tng-list-row--colored::before { display: block; }
    .tng-list-row--muted { color: var(--tng-text-muted); background: color-mix(in srgb, var(--tng-text) 3%, var(--tng-surface)); }
    .tng-list-row__leading, .tng-list-row__main, .tng-list-row__meta, .tng-list-row__status, .tng-list-row__actions { min-width: 0; }
    .tng-list-row__leading:empty, .tng-list-row__meta:empty, .tng-list-row__status:empty, .tng-list-row__actions:empty { display: none; }
    .tng-list-row__leading { flex: none; }
    .tng-list-row__main { flex: 1 1 12rem; overflow-wrap: anywhere; }
    .tng-list-row__meta { flex: 2 1 16rem; }
    .tng-list-row__status { flex: none; }
    .tng-list-row__actions { flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 0.4rem; min-width: var(--tng-list-row-actions-width, 0); }
    .tng-list-row--interactive { cursor: pointer; transition: background var(--tng-transition, 0.15s ease), border-color var(--tng-transition, 0.15s ease); }
    .tng-list-row--interactive:hover { background: color-mix(in srgb, var(--tng-primary) 5%, var(--tng-surface)); border-color: color-mix(in srgb, var(--tng-primary) 35%, var(--tng-border)); }
    .tng-list-row--interactive:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    @media (max-width: 760px) {
      .tng-list-row:not(.tng-list-row--custom) { flex-wrap: wrap; align-items: flex-start; }
      .tng-list-row:not(.tng-list-row--custom) .tng-list-row__main { flex: 1 1 0; order: 1; min-width: 8rem; }
      .tng-list-row:not(.tng-list-row--custom) .tng-list-row__leading { order: 0; }
      .tng-list-row:not(.tng-list-row--custom) .tng-list-row__status { order: 2; margin-inline-start: auto; }
      .tng-list-row:not(.tng-list-row--custom) .tng-list-row__meta { order: 3; flex: 1 1 100%; }
      .tng-list-row:not(.tng-list-row--custom) .tng-list-row__actions { order: 4; flex: 1 1 100%; justify-content: flex-start; flex-wrap: wrap; min-width: 0; }
    }
    .tng-list-row--custom.tng-list-row--stacked { flex-wrap: wrap; align-items: flex-start; }
    .tng-list-row--custom.tng-list-row--stacked .tng-list-row__main { flex: 1 1 0; order: 1; min-width: 8rem; }
    .tng-list-row--custom.tng-list-row--stacked .tng-list-row__leading { order: 0; }
    .tng-list-row--custom.tng-list-row--stacked .tng-list-row__status { order: 2; margin-inline-start: auto; }
    .tng-list-row--custom.tng-list-row--stacked .tng-list-row__meta { order: 3; flex: 1 1 100%; }
    .tng-list-row--custom.tng-list-row--stacked .tng-list-row__actions { order: 4; flex: 1 1 100%; justify-content: flex-start; flex-wrap: wrap; min-width: 0; }
    :root[data-tng-mode='dark'] .tng-list-row { box-shadow: none; }
    :root[data-tng-mode='dark'] .tng-list-row--interactive:hover { background: color-mix(in srgb, var(--tng-primary) 10%, var(--tng-surface)); }
    @media (prefers-color-scheme: dark) {
      :root[data-tng-mode='system'] .tng-list-row--interactive:hover { background: color-mix(in srgb, var(--tng-primary) 10%, var(--tng-surface)); }
    }
    @media (prefers-reduced-motion: reduce) { .tng-list-row--interactive { transition: none; } }
  `,
})
export class TngListRow {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  /** Colour of the stripe at the start of the row: `none` (default, no stripe), `neutral`, `primary`, `success`, `warn`, `danger` or `info`. */
  readonly tone = input<TngListRowTone>('none');
  /** Any CSS colour for the stripe; it wins over `tone`. */
  readonly color = input<string | null | undefined>();
  /** Makes the row respond to hover and focus and emit `activated` on a click, Enter or Space on the row itself. Defaults to `false`. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** Dims the row, for a closed or archived record. Defaults to `false`. */
  readonly muted = input(false, { transform: booleanAttribute });
  /** Accessible name of an interactive row (it is announced as a group). */
  readonly ariaLabel = input('');
  /** Viewport width in pixels below which the row stacks. The default 760 uses a plain media query; any other value (0 never stacks) follows a media query of its own. */
  readonly stackBelow = input(760, { transform: numberAttribute });
  /** Emits when an interactive row is clicked or activated with Enter or Space. */
  readonly activated = output<void>();

  protected readonly narrow = signal(false);

  constructor() {
    effect((onCleanup) => {
      const px = this.stackBelow();
      if (px <= 0 || px === 760 || !isPlatformBrowser(this.platformId) || typeof matchMedia !== 'function') {
        this.narrow.set(false);
        return;
      }
      const mq = matchMedia(`(max-width: ${px - 1}px)`);
      this.narrow.set(mq.matches);
      const on = () => this.narrow.set(mq.matches);
      mq.addEventListener('change', on);
      onCleanup(() => mq.removeEventListener('change', on));
    });
    this.destroyRef.onDestroy(() => this.narrow.set(false));
  }

  protected onClick(e: MouseEvent): void {
    if (!this.interactive()) return;
    const t = e.target as Element | null;
    const hit = t?.closest?.('a[href], button, input, select, textarea, label, summary, [role="button"], [role="link"], [role="menuitem"], [tngListRowSkip]');
    if (hit && e.currentTarget instanceof Element && e.currentTarget.contains(hit)) return;
    this.activated.emit();
  }

  protected onKey(e: Event): void {
    if (!this.interactive() || e.target !== e.currentTarget) return;
    e.preventDefault();
    this.activated.emit();
  }
}
