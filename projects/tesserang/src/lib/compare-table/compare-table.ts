import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, numberAttribute, PLATFORM_ID, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngIcon } from '../shell/icon';

/** A column of a {@link TngCompareTable}: a plan, a product or an edition. A `TngPlan` of the pricing table fits. */
export interface TngComparePlan {
  /** Unique id; the cells of a row are keyed by it. */
  id: string;
  /** Column heading, for example Pro. */
  name: string;
  /** A second line under the name, for example the price per month. */
  description?: string;
  /** A small label above the name, for example "Recommended". */
  badge?: string;
  /** Tints the whole column and marks it as the recommended one. */
  highlighted?: boolean;
}

/** What one cell of a {@link TngCompareTable} can hold. */
export type TngCompareCell =
  | boolean
  | string
  | number
  | null
  | undefined
  | {
      /** A price: a number is formatted with the table's `currency` and `locale`, a string is shown as it is. */
      price?: number | string;
      /** Text after the price, for example `/ month`. */
      unit?: string;
      /** Shows the "Free" label instead of a price. */
      free?: boolean;
      /** Plain text (used when there is no price). */
      text?: string;
      /** A check mark (true) or a cross (false) before the text. */
      included?: boolean;
    };

/** One line of a group: a feature, a service. */
export interface TngCompareRow {
  /** The row heading, for example "Document generation". */
  label: string;
  /** A short explanation shown under the label. */
  hint?: string;
  /** The cells: an object keyed by plan id, or an array in the order of `plans`. */
  cells: Record<string, TngCompareCell> | readonly TngCompareCell[];
}

/** A block of rows under one heading. */
export interface TngCompareGroup {
  /** The heading of the group. */
  label: string;
  /** A `tng-icon` name before the heading. */
  icon?: string;
  /** The rows of the group. */
  rows: readonly TngCompareRow[];
}

interface Resolved {
  kind: 'yes' | 'no' | 'text' | 'price' | 'free' | 'empty';
  text: string;
  unit: string;
  included: boolean | null;
}

/**
 * A feature comparison matrix: plans as columns, services or features as rows in labelled groups. Cells can be a tick, a cross, text, a price or "Free".
 * One plan can be highlighted as the recommended column; the first column stays in place while a narrow table scrolls sideways, and below `stackBelow`
 * pixels each row becomes a small card that lists the plans one under another.
 *
 * @example
 * ```html
 * <tng-compare-table
 *   label="Plans compared"
 *   highlight="pro"
 *   [plans]="[{ id: 'free', name: 'Free' }, { id: 'pro', name: 'Pro', badge: 'Popular' }]"
 *   [groups]="[{ label: 'Cases', rows: [{ label: 'Divorce', cells: { free: false, pro: { price: 99 } } }] }]" />
 * ```
 */
@Component({
  selector: 'tng-compare-table',
  imports: [TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-compare', '[class.tng-compare--stacked]': 'stacked()' },
  template: `
    <div class="tng-compare__scroll" [attr.tabindex]="stacked() ? null : 0" [attr.role]="stacked() ? null : 'region'" [attr.aria-label]="stacked() ? null : label() || null">
      <table class="tng-compare__table">
        @if (label()) {
          <caption class="tng-compare__caption">{{ label() }}</caption>
        }
        <thead>
          <tr>
            <th scope="col" class="tng-compare__corner">
              <span class="tng-compare__sr">{{ featureText() }}</span>
            </th>
            @for (p of plans(); track p.id) {
              <th scope="col" class="tng-compare__plan" [class.is-highlight]="isHighlight(p)">
                @if (p.badge) {
                  <span class="tng-compare__badge">{{ p.badge }}</span>
                }
                <span class="tng-compare__name">{{ p.name }}</span>
                @if (p.description) {
                  <span class="tng-compare__desc">{{ p.description }}</span>
                }
              </th>
            }
          </tr>
        </thead>
        @for (g of groups(); track g.label; let gi = $index) {
          <tbody>
            <tr class="tng-compare__group">
              <th scope="rowgroup" [attr.colspan]="plans().length + 1">
                @if (g.icon) {
                  <tng-icon [name]="g.icon" />
                }
                {{ g.label }}
              </th>
            </tr>
            @for (r of g.rows; track $index) {
              <tr>
                <th scope="row" class="tng-compare__row-head">
                  <span class="tng-compare__row-label">{{ r.label }}</span>
                  @if (r.hint) {
                    <span class="tng-compare__row-hint">{{ r.hint }}</span>
                  }
                </th>
                @for (p of plans(); track p.id; let pi = $index) {
                  @let c = cellOf(r, p, pi);
                  <td class="tng-compare__cell" [class.is-highlight]="isHighlight(p)" [attr.data-label]="p.name">
                    @switch (c.kind) {
                      @case ('yes') {
                        <tng-icon class="tng-compare__yes" name="check" /><span class="tng-compare__sr">{{ includedText() }}</span>
                      }
                      @case ('no') {
                        <tng-icon class="tng-compare__no" name="x" /><span class="tng-compare__sr">{{ notIncludedText() }}</span>
                      }
                      @case ('free') {
                        <span class="tng-compare__free">{{ freeText() }}</span>
                      }
                      @case ('price') {
                        <span class="tng-compare__price">{{ c.text }}</span>
                        @if (c.unit) {
                          <span class="tng-compare__unit">{{ c.unit }}</span>
                        }
                      }
                      @case ('text') {
                        @if (c.included === true) {
                          <tng-icon class="tng-compare__yes" name="check" />
                        } @else if (c.included === false) {
                          <tng-icon class="tng-compare__no" name="x" />
                        }
                        {{ c.text }}
                      }
                      @default {
                        <span class="tng-compare__dash" aria-hidden="true">&ndash;</span><span class="tng-compare__sr">{{ notIncludedText() }}</span>
                      }
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        }
      </table>
    </div>
  `,
  styles: `
    .tng-compare { display: block; color: var(--tng-text); font-family: var(--tng-font); font-size: 0.875rem; }
    .tng-compare__scroll { overflow-x: auto; border: 1px solid var(--tng-border); border-radius: calc(var(--tng-radius) * 1.5); background: var(--tng-surface); }
    .tng-compare__scroll:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    .tng-compare__table { width: 100%; min-width: var(--tng-compare-min-width, 36rem); border-collapse: separate; border-spacing: 0; }
    .tng-compare__caption { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .tng-compare__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .tng-compare th, .tng-compare td { padding: 0.7rem 1rem; border-bottom: 1px solid var(--tng-border); text-align: center; vertical-align: middle; }
    .tng-compare thead th { background: var(--tng-surface-raised); vertical-align: bottom; }
    .tng-compare__plan { min-width: 8rem; font-weight: 700; }
    .tng-compare__name { display: block; font-size: 1rem; }
    .tng-compare__desc { display: block; margin-top: 0.15rem; color: var(--tng-text-muted); font-size: 0.78rem; font-weight: 400; }
    .tng-compare__badge { display: inline-block; margin-bottom: 0.3rem; padding: 0.05rem 0.55rem; border-radius: 999px; background: var(--tng-primary); color: var(--tng-on-primary); font-size: 0.68rem; font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; }
    .tng-compare__corner, .tng-compare__row-head { position: sticky; inset-inline-start: 0; z-index: 1; min-width: 11rem; text-align: start !important; background: var(--tng-surface); box-shadow: 1px 0 0 var(--tng-border); }
    .tng-compare thead .tng-compare__corner { background: var(--tng-surface-raised); z-index: 2; }
    .tng-compare__row-head { font-weight: 600; }
    .tng-compare__row-label { display: block; }
    .tng-compare__row-hint { display: block; color: var(--tng-text-muted); font-size: 0.78rem; font-weight: 400; }
    .tng-compare__group th { position: sticky; inset-inline-start: 0; background: var(--tng-surface-raised); color: var(--tng-text-muted); font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; text-align: start; text-transform: uppercase; }
    .tng-compare__group .tng-icon { width: 0.95rem; height: 0.95rem; margin-inline-end: 0.35rem; vertical-align: -0.15em; }
    .tng-compare tbody:last-child tr:last-child th, .tng-compare tbody:last-child tr:last-child td { border-bottom: 0; }
    .tng-compare .is-highlight { background: color-mix(in srgb, var(--tng-primary) 7%, var(--tng-surface)); }
    .tng-compare thead .is-highlight { background: color-mix(in srgb, var(--tng-primary) 14%, var(--tng-surface-raised)); border-top: 3px solid var(--tng-primary); }
    .tng-compare__cell { font-variant-numeric: tabular-nums; }
    .tng-compare__yes { color: var(--tng-success); width: 1.2rem; height: 1.2rem; vertical-align: -0.2em; }
    .tng-compare__no, .tng-compare__dash { color: var(--tng-text-muted); opacity: 0.7; }
    .tng-compare__no { width: 1.1rem; height: 1.1rem; vertical-align: -0.2em; }
    .tng-compare__price { font-weight: 700; }
    .tng-compare__unit { margin-inline-start: 0.2rem; color: var(--tng-text-muted); font-size: 0.78rem; }
    .tng-compare__free { color: var(--tng-success); font-weight: 700; }
    :root[data-tng-mode='dark'] .tng-compare__yes, :root[data-tng-mode='dark'] .tng-compare__free { color: color-mix(in srgb, var(--tng-success) 70%, white); }
    :root[data-tng-mode='dark'] .tng-compare .is-highlight { background: color-mix(in srgb, var(--tng-primary) 12%, var(--tng-surface)); }
    :root[data-tng-mode='dark'] .tng-compare thead .is-highlight { background: color-mix(in srgb, var(--tng-primary) 20%, var(--tng-surface-raised)); }
    @media (prefers-color-scheme: dark) {
      :root[data-tng-mode='system'] .tng-compare__yes, :root[data-tng-mode='system'] .tng-compare__free { color: color-mix(in srgb, var(--tng-success) 70%, white); }
      :root[data-tng-mode='system'] .tng-compare .is-highlight { background: color-mix(in srgb, var(--tng-primary) 12%, var(--tng-surface)); }
      :root[data-tng-mode='system'] .tng-compare thead .is-highlight { background: color-mix(in srgb, var(--tng-primary) 20%, var(--tng-surface-raised)); }
    }
    .tng-compare--stacked .tng-compare__scroll { overflow: visible; border: 0; background: transparent; }
    .tng-compare--stacked .tng-compare__table, .tng-compare--stacked tbody, .tng-compare--stacked tr, .tng-compare--stacked .tng-compare__group th { display: block; min-width: 0; }
    .tng-compare--stacked thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .tng-compare--stacked tbody { margin-bottom: 0.8rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); overflow: hidden; }
    .tng-compare--stacked .tng-compare__group th { padding: 0.55rem 0.9rem; }
    .tng-compare--stacked tbody tr:not(.tng-compare__group) { border-bottom: 1px solid var(--tng-border); }
    .tng-compare--stacked tbody tr:last-child { border-bottom: 0; }
    .tng-compare--stacked .tng-compare__row-head { position: static; display: block; min-width: 0; padding: 0.6rem 0.9rem 0.2rem; border: 0; box-shadow: none; background: transparent; }
    .tng-compare--stacked .tng-compare__cell { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; padding: 0.3rem 0.9rem; border: 0; text-align: right; }
    .tng-compare--stacked .tng-compare__cell:last-child { padding-bottom: 0.6rem; }
    .tng-compare--stacked .tng-compare__cell::before { content: attr(data-label); color: var(--tng-text-muted); font-size: 0.78rem; font-weight: 600; text-align: left; }
  `,
})
export class TngCompareTable {
  private readonly i18n = inject(TngI18n);
  private readonly platformId = inject(PLATFORM_ID);

  /** The columns, in order. A `TngPlan` of the pricing table can be passed as it is. */
  readonly plans = input<readonly TngComparePlan[]>([]);
  /** The rows, in labelled groups. */
  readonly groups = input<readonly TngCompareGroup[]>([]);
  /** The `id` of the recommended plan: its column is tinted. It wins over `highlighted` on the plans; empty (default) uses those. */
  readonly highlight = input('');
  /** Accessible name of the table (also its hidden caption). */
  readonly label = input('');
  /** ISO 4217 currency code that numeric prices are formatted with. Defaults to USD. */
  readonly currency = input('USD');
  /** Locale of the number formats, for example en-GB; empty (default) uses the browser's. */
  readonly locale = input('');
  /** Viewport width in pixels below which each row becomes a card listing the plans one under another; 0 (default) keeps the table and scrolls it sideways. */
  readonly stackBelow = input(0, { transform: numberAttribute });
  /** Screen reader text of the empty top-left heading. */
  readonly featureLabel = input('Feature');
  /** Screen reader text of a tick. */
  readonly includedLabel = input('Included');
  /** Screen reader text of a cross or an empty cell. */
  readonly notIncludedLabel = input('Not included');
  /** Text of a cell that is free. */
  readonly freeLabel = input('Free');

  protected readonly narrow = signal(false);
  protected readonly stacked = computed(() => this.stackBelow() > 0 && this.narrow());
  protected readonly featureText = computed(() => tngText(this.i18n, 'tng.compareTable.featureLabel', this.featureLabel(), 'Feature'));
  protected readonly includedText = computed(() => tngText(this.i18n, 'tng.compareTable.includedLabel', this.includedLabel(), 'Included'));
  protected readonly notIncludedText = computed(() => tngText(this.i18n, 'tng.compareTable.notIncludedLabel', this.notIncludedLabel(), 'Not included'));
  protected readonly freeText = computed(() => tngText(this.i18n, 'tng.compareTable.freeLabel', this.freeLabel(), 'Free'));

  constructor() {
    effect((onCleanup) => {
      const px = this.stackBelow();
      if (px <= 0 || !isPlatformBrowser(this.platformId) || typeof matchMedia !== 'function') {
        this.narrow.set(false);
        return;
      }
      const mq = matchMedia(`(max-width: ${px - 1}px)`);
      this.narrow.set(mq.matches);
      const on = () => this.narrow.set(mq.matches);
      mq.addEventListener('change', on);
      onCleanup(() => mq.removeEventListener('change', on));
    });
  }

  protected isHighlight(p: TngComparePlan): boolean {
    const h = this.highlight();
    return h ? p.id === h : !!p.highlighted;
  }

  private money(n: number): string {
    try {
      return new Intl.NumberFormat(this.locale() || undefined, { style: 'currency', currency: this.currency(), maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
    } catch {
      return String(n);
    }
  }

  protected cellOf(row: TngCompareRow, plan: TngComparePlan, index: number): Resolved {
    const cells = row.cells;
    const raw: TngCompareCell = Array.isArray(cells) ? (cells as readonly TngCompareCell[])[index] : (cells as Record<string, TngCompareCell>)[plan.id];
    const empty: Resolved = { kind: 'empty', text: '', unit: '', included: null };
    if (raw === null || raw === undefined) return empty;
    if (raw === true) return { kind: 'yes', text: '', unit: '', included: true };
    if (raw === false) return { kind: 'no', text: '', unit: '', included: false };
    if (typeof raw === 'string' || typeof raw === 'number') return raw === '' ? empty : { kind: 'text', text: String(raw), unit: '', included: null };
    if (raw.free) return { kind: 'free', text: '', unit: '', included: null };
    if (raw.price !== undefined && raw.price !== null && raw.price !== '') {
      return { kind: 'price', text: typeof raw.price === 'number' ? this.money(raw.price) : raw.price, unit: raw.unit ?? '', included: null };
    }
    if (raw.text) return { kind: 'text', text: raw.text, unit: '', included: raw.included ?? null };
    if (raw.included === true) return { kind: 'yes', text: '', unit: '', included: true };
    if (raw.included === false) return { kind: 'no', text: '', unit: '', included: false };
    return empty;
  }
}
