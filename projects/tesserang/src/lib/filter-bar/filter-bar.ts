import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  effect,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { Router } from '@angular/router';
import { TngChip } from '../chip/chip';
import { TngI18n, tngText } from '../i18n/i18n';
import { tngUid } from '../overlay/overlay';
import { TngIcon } from '../shell/icon';

/**
 * One labelled control of a {@link TngFilterBar}: the label sits above the control (a `tng-select`, a `tng-datepicker`, a `tng-select-button`, a search box...)
 * and the groups of a bar share one height and wrap onto new lines. Give it `name`, the key of the bar's `value`, so the bar can show a chip for it.
 *
 * @example
 * ```html
 * <tng-filter-group label="Status" name="status"><tng-select [options]="statuses" [(ngModel)]="status" /></tng-filter-group>
 * ```
 */
@Component({
  selector: 'tng-filter-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-filter-group',
    role: 'group',
    '[attr.aria-labelledby]': 'label() ? labelId : null',
    '[class.tng-filter-group--grow]': 'grow()',
    '[style.min-width]': 'minWidth() || null',
  },
  template: `
    @if (label()) {
      <span class="tng-filter-group__label" [id]="labelId">{{ label() }}</span>
    }
    <div class="tng-filter-group__control"><ng-content /></div>
  `,
})
export class TngFilterGroup {
  protected readonly labelId = tngUid('tng-filter-label');
  /** The text above the control. */
  readonly label = input('');
  /** The key of this filter in the bar's `value`; the bar uses it to draw and remove the chip of an active filter. */
  readonly name = input('');
  /** The text the chip shows for the current value (for example the option's label), when the raw value is not readable; empty (default) formats the value itself. */
  readonly valueText = input('');
  /** Lets the group take the free space of its line (a search box). Defaults to `false`. */
  readonly grow = input(false, { transform: booleanAttribute });
  /** A minimum width (a CSS length) for the group. */
  readonly minWidth = input<string | null | undefined>();
}

interface FilterChip {
  name: string;
  label: string;
  text: string;
}

function isActive(v: unknown): boolean {
  if (v === null || v === undefined || v === '' || v === false) return false;
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

/** One value as a query string value; arrays become repeated params. Dates use the ISO day, objects JSON. */
function toQueryValue(v: unknown): string | string[] {
  if (Array.isArray(v)) return v.map((x) => String(toQueryValue(x)));
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (v && typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

function sameQueryValue(a: unknown, b: unknown): boolean {
  if (a === undefined || a === null) return b === undefined || b === null;
  if (Array.isArray(a) || Array.isArray(b)) return JSON.stringify(a) === JSON.stringify(b);
  return a === b;
}

function formatValue(v: unknown): string {
  if (Array.isArray(v)) return v.map(formatValue).join(', ');
  if (v instanceof Date) return v.toLocaleDateString();
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if ('min' in o || 'max' in o || 'from' in o || 'to' in o) return [o['min'] ?? o['from'] ?? '', o['max'] ?? o['to'] ?? ''].map((x) => formatValue(x)).join(' - ');
    return Object.values(o).map(formatValue).join(', ');
  }
  return String(v);
}

/**
 * The strip of filters above a list: `tng-filter-group` children (label over control) wrap onto lines with equal height, a Reset button knows how many filters are
 * active, optional removable chips list the active values, and below `collapseBelow` pixels the groups fold into one "Filters (n)" button.
 * Keep your own models on the controls; mirror them in the bar's `[(value)]` record (key = the group's `name`) so it can count and draw the chips.
 * Set `queryParams` to keep the active filters in the page address (`?status=open&agency=7`): they are read once when the bar starts and written back
 * (history entry replaced) whenever `value` changes. It needs the Angular router and does nothing without it or on the server. Project a `[end]` element (a search box, a view toggle) to put it at the end of the bar.
 *
 * @example
 * ```html
 * <tng-filter-bar [(value)]="filters" showChips collapseBelow="640" (reset)="clear()">
 *   <tng-filter-group label="Status" name="status"><tng-select [options]="statuses" [(ngModel)]="filters.status" /></tng-filter-group>
 *   <tng-filter-group label="Agency" name="agency" grow><input tngInputText [(ngModel)]="filters.agency" /></tng-filter-group>
 * </tng-filter-bar>
 * ```
 */
@Component({
  selector: 'tng-filter-bar',
  imports: [TngChip, TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-filter-bar',
    '[class.tng-filter-bar--compact]': 'compact()',
    '[class.tng-filter-bar--collapsed]': 'collapsible() && !open()',
    '[class.tng-filter-bar--collapsible]': 'collapsible()',
    role: 'search',
    '[attr.aria-label]': 'label() || null',
  },
  template: `
    @if (collapsible()) {
      <button type="button" class="tng-filter-bar__toggle" [attr.aria-expanded]="open()" [attr.aria-controls]="panelId" (click)="open.set(!open())">
        <tng-icon name="filter" />
        <span>{{ filtersText() }}</span>
        @if (count() > 0) {
          <span class="tng-filter-bar__count">{{ count() }}</span>
        }
      </button>
    }
    <div class="tng-filter-bar__panel" [id]="panelId">
      <div class="tng-filter-bar__groups"><ng-content /></div>
      @if (count() > 0) {
        <button type="button" class="tng-filter-bar__reset" (click)="doReset()">{{ resetText() }}</button>
      }
    </div>
    <div class="tng-filter-bar__end"><ng-content select="[end]" /></div>
    @if (showChips() && chips().length) {
      <ul class="tng-filter-bar__chips" [attr.aria-label]="chipsText()">
        @for (c of chips(); track c.name) {
          <li><tng-chip [label]="c.label + ': ' + c.text" [removable]="true" (removed)="removeChip(c.name)" /></li>
        }
      </ul>
    }
  `,
  styles: `
    .tng-filter-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 0.75rem 1rem;
      padding: 0.75rem 1rem;
      border: 1px solid var(--tng-border);
      border-radius: calc(var(--tng-radius) * 1.5);
      background: var(--tng-surface);
      color: var(--tng-text);
      font-family: var(--tng-font);
      font-size: 0.875rem;
    }
    .tng-filter-bar__panel { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.75rem 1rem; flex: 1 1 auto; min-width: 0; }
    .tng-filter-bar__groups { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.75rem 1rem; min-width: 0; }
    .tng-filter-bar__end { margin-inline-start: auto; display: flex; align-items: flex-end; gap: 0.5rem; min-width: 0; }
    .tng-filter-bar__end:empty { display: none; }
    .tng-filter-group { display: flex; flex-direction: column; gap: 0.3rem; min-width: 0; }
    .tng-filter-group--grow { flex: 1 1 14rem; }
    .tng-filter-group__label { color: var(--tng-text-muted); font-size: 0.75rem; font-weight: 600; letter-spacing: 0.02em; }
    .tng-filter-group__control { display: flex; align-items: center; min-height: 2.25rem; min-width: 0; }
    .tng-filter-group__control > * { min-width: 0; }
    .tng-filter-bar__reset {
      align-self: flex-end;
      height: 2.25rem;
      padding: 0 0.7rem;
      border: 0;
      border-radius: var(--tng-radius);
      background: transparent;
      color: var(--tng-primary);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .tng-filter-bar__reset:hover { background: color-mix(in srgb, var(--tng-primary) 10%, transparent); }
    .tng-filter-bar__reset:focus-visible, .tng-filter-bar__toggle:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    .tng-filter-bar__toggle {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      height: 2.25rem;
      padding: 0 0.8rem;
      border: 1px solid var(--tng-border);
      border-radius: var(--tng-radius);
      background: var(--tng-surface);
      color: var(--tng-text);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .tng-filter-bar__count {
      min-width: 1.3rem;
      padding: 0 0.35rem;
      border-radius: 999px;
      background: var(--tng-primary);
      color: var(--tng-on-primary);
      font-size: 0.72rem;
      line-height: 1.3rem;
      text-align: center;
    }
    .tng-filter-bar--collapsible { align-items: center; }
    .tng-filter-bar--collapsible .tng-filter-bar__panel { flex: 1 1 100%; order: 3; }
    .tng-filter-bar--collapsible .tng-filter-bar__groups { flex-direction: column; align-items: stretch; width: 100%; }
    .tng-filter-bar--collapsible .tng-filter-group--grow { flex: none; }
    .tng-filter-bar--collapsible .tng-filter-bar__end { order: 2; }
    .tng-filter-bar--collapsed .tng-filter-bar__panel { display: none; }
    .tng-filter-bar__chips { display: flex; flex-wrap: wrap; gap: 0.4rem; flex: 1 1 100%; order: 4; margin: 0; padding: 0; list-style: none; }
    .tng-filter-bar--compact { gap: 0.5rem 0.75rem; padding: 0.5rem 0.75rem; }
    .tng-filter-bar--compact .tng-filter-group__label { font-size: 0.7rem; }
    .tng-filter-bar--compact .tng-filter-group__control, .tng-filter-bar--compact .tng-filter-bar__reset, .tng-filter-bar--compact .tng-filter-bar__toggle { min-height: 2rem; height: auto; }
    :root[data-tng-mode='dark'] .tng-filter-bar__reset { color: color-mix(in srgb, var(--tng-primary) 62%, white); }
    @media (prefers-color-scheme: dark) {
      :root[data-tng-mode='system'] .tng-filter-bar__reset { color: color-mix(in srgb, var(--tng-primary) 62%, white); }
    }
  `,
})
export class TngFilterBar {
  private readonly i18n = inject(TngI18n);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router, { optional: true });
  protected readonly panelId = tngUid('tng-filter-panel');

  /** The active filters as a record keyed by each group's `name` (two-way). Empty values (`''`, `null`, `false`, an empty array) do not count. Reset and the chips' remove buttons change it. */
  readonly value = model<Record<string, unknown>>({});
  /** The number of active filters when you do not mirror them in `value`; `null` (default) counts the non-empty entries of `value`. */
  readonly activeCount = input<number | null | undefined>(null);
  /** Lists the active values as removable chips under the bar. Defaults to `false`. */
  readonly showChips = input(false, { transform: booleanAttribute });
  /** Viewport width in pixels below which the filters fold into one "Filters (n)" button; 0 (default) never folds. */
  readonly collapseBelow = input(0, { transform: numberAttribute });
  /** Tighter spacing and a smaller label. Defaults to `false`. */
  readonly compact = input(false, { transform: booleanAttribute });
  /** Accessible name of the bar (it is a search landmark); empty (default) leaves it unnamed. */
  readonly label = input('');
  /** Text of the reset button. */
  readonly resetLabel = input('Reset');
  /** Text of the button that opens the folded filters. */
  readonly filtersLabel = input('Filters');
  /** Accessible name of the list of chips. */
  readonly chipsLabel = input('Active filters');
  /**
   * Keeps `value` in the page's query string (default off). `true` uses each group's `name` as the parameter name; a string is a prefix put before it
   * (`'f_'` gives `?f_status=open`). On start the parameters found are put into `value` as strings (repeated parameters as an array), so convert numbers,
   * booleans and dates when you read them; later changes of `value` replace the parameters with `replaceUrl`, other parameters are kept. Needs the router; without it nothing happens.
   */
  readonly queryParams = input<boolean | string>(false);
  /** Emits when the user presses Reset (the bar has already emptied `value`); clear your own models here. */
  readonly reset = output<void>();
  /** Emits the `name` of a filter whose chip was removed (the bar has already removed it from `value`). */
  readonly removed = output<string>();

  protected readonly groups = contentChildren(forwardRef(() => TngFilterGroup), { descendants: true });
  protected readonly narrow = signal(false);
  protected readonly collapsible = computed(() => this.collapseBelow() > 0 && this.narrow());
  /** Whether the folded filters are open. */
  readonly open = signal(false);

  protected readonly filtersText = computed(() => tngText(this.i18n, 'tng.filterBar.filtersLabel', this.filtersLabel(), 'Filters'));
  protected readonly resetText = computed(() => tngText(this.i18n, 'tng.filterBar.resetLabel', this.resetLabel(), 'Reset'));
  protected readonly chipsText = computed(() => tngText(this.i18n, 'tng.filterBar.chipsLabel', this.chipsLabel(), 'Active filters'));

  protected readonly chips = computed<FilterChip[]>(() => {
    const v = this.value();
    const groups = this.groups();
    return Object.keys(v)
      .filter((k) => isActive(v[k]))
      .map((name) => {
        const g = groups.find((x) => x.name() === name);
        return { name, label: g?.label() || name, text: g?.valueText() || formatValue(v[name]) };
      });
  });

  /** How many filters are active: `activeCount` when given, else the non-empty entries of `value`. */
  readonly count = computed(() => {
    const given = this.activeCount();
    if (given !== null && given !== undefined) return Math.max(0, given);
    const v = this.value();
    return Object.keys(v).filter((k) => isActive(v[k])).length;
  });

  constructor() {
    effect(() => {
      this.value();
      this.groups();
      this.queryParams();
      untracked(() => this.syncUrl());
    });
    effect((onCleanup) => {
      const px = this.collapseBelow();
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

  /** Names of the filters the URL sync owns: every group name plus every key seen in `value`. */
  private readonly managed = new Set<string>();
  private urlReady = false;

  private prefix(): string | null {
    const q = this.queryParams();
    return q === false || q === '' || !this.router ? null : q === true ? '' : q;
  }

  private currentParams(): Record<string, string | string[]> {
    try {
      return (this.router?.parseUrl(this.router.url).queryParams ?? {}) as Record<string, string | string[]>;
    } catch {
      return {};
    }
  }

  private syncUrl(): void {
    const prefix = this.prefix();
    if (prefix === null) return;
    const router = this.router!;
    for (const g of this.groups()) if (g.name()) this.managed.add(g.name());
    if (!this.urlReady) {
      this.urlReady = true;
      const params = this.currentParams();
      const restored: Record<string, unknown> = {};
      for (const k of this.managed) if (params[prefix + k] !== undefined) restored[k] = params[prefix + k];
      if (Object.keys(restored).length) this.value.update((v) => ({ ...v, ...restored }));
      return;
    }
    const v = this.value();
    for (const k of Object.keys(v)) this.managed.add(k);
    if (!isPlatformBrowser(this.platformId)) return;
    const current = this.currentParams();
    const next: Record<string, string | string[] | null> = {};
    let changed = false;
    for (const k of this.managed) {
      const want = isActive(v[k]) ? toQueryValue(v[k]) : null;
      next[prefix + k] = want;
      if (!sameQueryValue(current[prefix + k], want)) changed = true;
    }
    if (changed) void router.navigate([], { queryParams: next, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected doReset(): void {
    this.value.set({});
    this.reset.emit();
  }

  protected removeChip(name: string): void {
    this.value.update((v) => {
      const { [name]: _gone, ...rest } = v;
      return rest;
    });
    this.removed.emit(name);
  }
}
