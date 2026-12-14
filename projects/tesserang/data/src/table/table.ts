import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  numberAttribute,
  PLATFORM_ID,
  signal,
  ViewEncapsulation,
} from '@angular/core';

/**
 * Gives a plain native table the look of the data grid: header band, row lines, hover, tokens and dark mode.
 * Add `tngTable` to a `<table>`. Add the class `tng-table--striped` for zebra rows, `tng-table--compact` for tighter
 * cells, and `tng-table--stack` to show each row as a card on narrow screens (put `data-label="Header"` on every `td`).
 * Other modifiers: `tng-table--bare` (no frame: for a table inside a card or dialog), `tng-table--sticky` (the header stays at the top of a scrolling box;
 * set `--tng-table-sticky-top` when something else is pinned above it), `tng-table--no-hover`, `tng-table--caps` (small upper-case headers), and
 * `tng-table--cards` (on phones each row becomes a card: `tng-cell-title` cells head the card without a label, `tng-cell-hide-sm` cells are left out,
 * `tng-cell-actions` cells run along the bottom, a `tng-cell-status` cell sits at the top right beside the title, a `tng-cell-wide` cell takes the whole row with
 * its label above, and `tng-cell-order-1` to `tng-cell-order-6` move a cell later in the card).
 * Row classes for state: `tng-row--muted`, `tng-row--disabled`, `tng-row--success`, `tng-row--warning`, `tng-row--danger`, `tng-row--info`.
 * Cell classes: `tng-cell-num` (right aligned, tabular figures: money and counts), `tng-cell-sticky-end` and `tng-cell-sticky-start` (the cell stays at the
 * edge of the scrolling wrapper, for an actions column or a name column). A `<tfoot>` is styled as a totals band.
 * Clickable and expandable rows: the class `tng-table--clickable` (or `tng-row--clickable` on one row) gives rows a pointer and a focus ring; put the
 * {@link TngRowToggle} directive on a row to make it open and close a following `<tr class="tng-row-detail">`. Sort headers: {@link TngSortableHeader}.
 * Tokens: `--tng-table-cell-padding`, `--tng-table-head-size`, `--tng-table-head-weight`, `--tng-table-head-spacing`, `--tng-table-head-transform`,
 * `--tng-table-card-label-width` (width of the label column in a card, default 40%).
 * Wrap the table in an element with `overflow-x: auto` to scroll it sideways on a phone instead.
 *
 * @example
 * ```html
 * <table tngTable class="tng-table--striped" [loading]="busy()">
 *   <thead><tr><th>Name</th><th>Plan</th></tr></thead>
 *   <tbody><tr><td data-label="Name">Ada</td><td data-label="Plan">Pro</td></tr></tbody>
 * </table>
 * ```
 */
@Component({
  selector: 'table[tngTable]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-table',
    '[class.tng-table--loading]': 'loading()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    '[class.tng-table--custom-stack]': 'stackBelow() > 0',
    '[class.tng-table--stack-on]': 'narrow()',
  },
  template: '<ng-content />',
  styles: `
    .tng-table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      color: var(--tng-text);
      font-family: var(--tng-font);
      font-size: 0.875rem;
      background: var(--tng-surface);
      border: 1px solid var(--tng-border);
      border-radius: calc(var(--tng-radius) * 1.5);
      overflow: hidden;
      overflow: clip;
    }
    .tng-table.tng-table--bare {
      border: 0;
      border-radius: 0;
      background: transparent;
      overflow: visible;
    }
    .tng-table th,
    .tng-table td {
      padding: var(--tng-table-cell-padding, 0.8rem 1rem);
      border-bottom: 1px solid var(--tng-border);
      text-align: left;
      vertical-align: middle;
    }
    .tng-table thead th {
      background: var(--tng-surface-raised);
      color: var(--tng-text-muted);
      font-size: var(--tng-table-head-size, 0.78rem);
      font-weight: var(--tng-table-head-weight, 600);
      letter-spacing: var(--tng-table-head-spacing, 0.02em);
      text-transform: var(--tng-table-head-transform, none);
      white-space: nowrap;
    }
    .tng-table.tng-table--caps thead th {
      --tng-table-head-size: 0.7rem;
      --tng-table-head-spacing: 0.06em;
      --tng-table-head-transform: uppercase;
    }
    .tng-table.tng-table--sticky thead th {
      position: sticky;
      top: var(--tng-table-sticky-top, 0);
      z-index: 2;
    }
    .tng-table tbody tr:last-child td,
    .tng-table tbody tr:last-child th {
      border-bottom: 0;
    }
    .tng-table tbody tr:hover td {
      background: color-mix(in srgb, var(--tng-primary) 6%, var(--tng-surface));
    }
    .tng-table.tng-table--no-hover tbody tr:hover td {
      background: transparent;
    }
    .tng-table tbody tr.tng-row--muted td { color: var(--tng-text-muted); }
    .tng-table tbody tr.tng-row--disabled td { color: var(--tng-text-muted); opacity: 0.6; }
    .tng-table tbody tr.tng-row--success td { background: color-mix(in srgb, var(--tng-success) 10%, var(--tng-surface)); }
    .tng-table tbody tr.tng-row--warning td { background: color-mix(in srgb, var(--tng-warning) 12%, var(--tng-surface)); }
    .tng-table tbody tr.tng-row--danger td { background: color-mix(in srgb, var(--tng-danger) 10%, var(--tng-surface)); }
    .tng-table tbody tr.tng-row--info td { background: color-mix(in srgb, var(--tng-info) 10%, var(--tng-surface)); }
    .tng-table.tng-table--striped tbody tr:nth-child(even) td {
      background: color-mix(in srgb, var(--tng-text) 3%, var(--tng-surface));
    }
    .tng-table.tng-table--compact th,
    .tng-table.tng-table--compact td {
      padding: 0.4rem 0.65rem;
    }
    .tng-table .tng-align-end {
      text-align: right;
    }
    .tng-table .tng-align-center {
      text-align: center;
    }
    .tng-table .tng-cell-num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .tng-table tr[hidden] {
      display: none !important;
    }
    .tng-table.tng-table--clickable tbody tr:not(.tng-row-detail),
    .tng-table tbody tr.tng-row--clickable {
      cursor: pointer;
    }
    .tng-table tbody tr.tng-row--clickable:focus-visible {
      outline: 2px solid var(--tng-primary);
      outline-offset: -2px;
    }
    .tng-table tbody tr.tng-row--open > td {
      background: color-mix(in srgb, var(--tng-primary) 5%, var(--tng-surface));
      border-bottom-color: transparent;
    }
    .tng-table tbody tr.tng-row-detail > td,
    .tng-table tbody tr.tng-row-detail:hover > td {
      background: var(--tng-surface-raised);
      cursor: default;
      padding: var(--tng-table-detail-padding, 1rem 1.25rem);
    }
    .tng-table.tng-table--loading tbody {
      opacity: 0.5;
      pointer-events: none;
      transition: opacity var(--tng-transition, 0.15s ease);
    }
    .tng-table tfoot td,
    .tng-table tfoot th {
      background: var(--tng-surface-raised);
      border-top: 1px solid var(--tng-border);
      border-bottom: 0;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .tng-table .tng-cell-sticky-end,
    .tng-table .tng-cell-sticky-start {
      position: sticky;
      z-index: 1;
      background: var(--tng-surface);
    }
    .tng-table .tng-cell-sticky-end { right: 0; box-shadow: -1px 0 0 var(--tng-border); }
    .tng-table .tng-cell-sticky-start { left: 0; box-shadow: 1px 0 0 var(--tng-border); }
    .tng-table thead th.tng-cell-sticky-end,
    .tng-table thead th.tng-cell-sticky-start,
    .tng-table tfoot .tng-cell-sticky-end,
    .tng-table tfoot .tng-cell-sticky-start {
      background: var(--tng-surface-raised);
      z-index: 3;
    }
    .tng-table.tng-table--no-hover tbody tr:hover td.tng-cell-sticky-end,
    .tng-table.tng-table--no-hover tbody tr:hover td.tng-cell-sticky-start {
      background: var(--tng-surface);
    }
    :root[data-tng-mode='dark'] .tng-table .tng-cell-sticky-end { box-shadow: -1px 0 0 var(--tng-border), -8px 0 12px -8px rgba(0, 0, 0, 0.6); }
    :root[data-tng-mode='dark'] .tng-table .tng-cell-sticky-start { box-shadow: 1px 0 0 var(--tng-border), 8px 0 12px -8px rgba(0, 0, 0, 0.6); }
    @media (prefers-color-scheme: dark) {
      :root[data-tng-mode='system'] .tng-table .tng-cell-sticky-end { box-shadow: -1px 0 0 var(--tng-border), -8px 0 12px -8px rgba(0, 0, 0, 0.6); }
      :root[data-tng-mode='system'] .tng-table .tng-cell-sticky-start { box-shadow: 1px 0 0 var(--tng-border), 8px 0 12px -8px rgba(0, 0, 0, 0.6); }
    }
    @media (prefers-reduced-motion: reduce) {
      .tng-table.tng-table--loading tbody { transition: none; }
    }
    @media (max-width: 640px) {
      .tng-table:not(.tng-table--custom-stack).tng-table--cards .tng-cell-hide-sm {
        display: none !important;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-title {
        display: block;
        text-align: left;
        font-weight: 700;
        font-size: 1rem;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-title::before {
        display: none;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.5rem;
        background: var(--tng-surface-raised);
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-actions::before {
        display: none;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-status {
        grid-column: 2;
        order: -1;
        display: flex;
        justify-content: flex-end;
        align-items: flex-start;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-status::before {
        display: none;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody tr:has(td.tng-cell-status) td.tng-cell-title {
        grid-column: 1;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-wide {
        display: block;
        text-align: left;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-wide[data-label]::before {
        display: block;
        flex: none;
        max-width: none;
        margin-bottom: 0.2rem;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-order-1 { order: 1; }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-order-2 { order: 2; }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-order-3 { order: 3; }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-order-4 { order: 4; }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-order-5 { order: 5; }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-order-6 { order: 6; }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody tr {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody tr > td {
        grid-column: 1 / -1;
        min-width: 0;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody tr > td.tng-cell-status {
        grid-column: 2;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody tr > td.tng-cell-title {
        order: -2;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--stack,
      .tng-table:not(.tng-table--custom-stack).tng-table--cards,
      .tng-table:not(.tng-table--custom-stack).tng-table--stack tbody,
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody {
        display: block;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--stack,
      .tng-table:not(.tng-table--custom-stack).tng-table--cards {
        border: 0;
        background: transparent;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--stack thead,
      .tng-table:not(.tng-table--custom-stack).tng-table--cards thead {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--stack tbody tr,
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody tr {
        margin-bottom: 0.6rem;
        border: 1px solid var(--tng-border);
        border-radius: var(--tng-radius);
        background: var(--tng-surface);
        overflow: hidden;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--stack tbody tr {
        display: block;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--stack tbody td,
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 1rem;
        text-align: right;
        overflow-wrap: anywhere;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--stack tbody tr td:last-child,
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody tr td:last-child {
        border-bottom: 0;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--stack tbody td[data-label]::before,
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td[data-label]::before {
        content: attr(data-label);
        flex: 0 0 var(--tng-table-card-label-width, 40%);
        max-width: var(--tng-table-card-label-width, 40%);
        color: var(--tng-text-muted);
        font-size: 0.78rem;
        font-weight: 600;
        text-align: left;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--stack tbody td.tng-cell-sticky-end,
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-sticky-end,
      .tng-table:not(.tng-table--custom-stack).tng-table--stack tbody td.tng-cell-sticky-start,
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody td.tng-cell-sticky-start {
        position: static;
        box-shadow: none;
      }
      .tng-table:not(.tng-table--custom-stack).tng-table--cards tbody tr.tng-row-detail,
      .tng-table:not(.tng-table--custom-stack).tng-table--stack tbody tr.tng-row-detail {
        margin-top: -0.6rem;
        border-top: 0;
        border-radius: 0 0 var(--tng-radius) var(--tng-radius);
      }
      }

      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards .tng-cell-hide-sm {
        display: none !important;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-title {
        display: block;
        text-align: left;
        font-weight: 700;
        font-size: 1rem;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-title::before {
        display: none;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.5rem;
        background: var(--tng-surface-raised);
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-actions::before {
        display: none;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-status {
        grid-column: 2;
        order: -1;
        display: flex;
        justify-content: flex-end;
        align-items: flex-start;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-status::before {
        display: none;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody tr:has(td.tng-cell-status) td.tng-cell-title {
        grid-column: 1;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-wide {
        display: block;
        text-align: left;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-wide[data-label]::before {
        display: block;
        flex: none;
        max-width: none;
        margin-bottom: 0.2rem;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-order-1 { order: 1; }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-order-2 { order: 2; }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-order-3 { order: 3; }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-order-4 { order: 4; }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-order-5 { order: 5; }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-order-6 { order: 6; }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody tr {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody tr > td {
        grid-column: 1 / -1;
        min-width: 0;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody tr > td.tng-cell-status {
        grid-column: 2;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody tr > td.tng-cell-title {
        order: -2;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--stack,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--stack tbody,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody {
        display: block;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--stack,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards {
        border: 0;
        background: transparent;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--stack thead,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards thead {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--stack tbody tr,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody tr {
        margin-bottom: 0.6rem;
        border: 1px solid var(--tng-border);
        border-radius: var(--tng-radius);
        background: var(--tng-surface);
        overflow: hidden;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--stack tbody tr {
        display: block;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--stack tbody td,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 1rem;
        text-align: right;
        overflow-wrap: anywhere;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--stack tbody tr td:last-child,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody tr td:last-child {
        border-bottom: 0;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--stack tbody td[data-label]::before,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td[data-label]::before {
        content: attr(data-label);
        flex: 0 0 var(--tng-table-card-label-width, 40%);
        max-width: var(--tng-table-card-label-width, 40%);
        color: var(--tng-text-muted);
        font-size: 0.78rem;
        font-weight: 600;
        text-align: left;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--stack tbody td.tng-cell-sticky-end,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-sticky-end,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--stack tbody td.tng-cell-sticky-start,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody td.tng-cell-sticky-start {
        position: static;
        box-shadow: none;
      }
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--cards tbody tr.tng-row-detail,
      .tng-table.tng-table--custom-stack.tng-table--stack-on.tng-table--stack tbody tr.tng-row-detail {
        margin-top: -0.6rem;
        border-top: 0;
        border-radius: 0 0 var(--tng-radius) var(--tng-radius);
      }
  
  `,
})
export class TngTable {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  /** Dims the rows and sets `aria-busy` while a page of data loads. Defaults to `false`. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Viewport width in pixels below which `tng-table--stack` and `tng-table--cards` switch to cards; 0 (default) keeps the fixed 640 px breakpoint. */
  readonly stackBelow = input(0, { transform: numberAttribute });

  /** True while the viewport is narrower than `stackBelow`. */
  protected readonly narrow = signal(false);

  constructor() {
    effect((onCleanup) => {
      const px = this.stackBelow();
      if (px <= 0 || !isPlatformBrowser(this.platformId) || typeof matchMedia !== 'function') {
        this.narrow.set(false);
        return;
      }
      const mq = matchMedia(`(max-width: ${Math.max(0, px - 1)}px)`);
      this.narrow.set(mq.matches);
      const on = () => this.narrow.set(mq.matches);
      mq.addEventListener('change', on);
      onCleanup(() => mq.removeEventListener('change', on));
    });
    this.destroyRef.onDestroy(() => this.narrow.set(false));
  }
}
