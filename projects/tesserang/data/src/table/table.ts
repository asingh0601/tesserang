import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/**
 * Gives a plain native table the look of the data grid: header band, row lines, hover, tokens and dark mode.
 * Add `tngTable` to a `<table>`. Add the class `tng-table--striped` for zebra rows, `tng-table--compact` for tighter
 * cells, and `tng-table--stack` to show each row as a card on narrow screens (put `data-label="Header"` on every `td`).
 * Other modifiers: `tng-table--bare` (no frame: for a table inside a card or dialog), `tng-table--sticky` (the header stays at the top of a scrolling box;
 * set `--tng-table-sticky-top` when something else is pinned above it), `tng-table--no-hover`, `tng-table--caps` (small upper-case headers), and
 * `tng-table--cards` (on phones each row becomes a card: `tng-cell-title` cells head the card without a label, `tng-cell-hide-sm` cells are left out, `tng-cell-actions` cells run along the bottom).
 * Row classes for state: `tng-row--muted`, `tng-row--disabled`, `tng-row--success`, `tng-row--warning`, `tng-row--danger`, `tng-row--info`.
 * Tokens: `--tng-table-cell-padding`, `--tng-table-head-size`, `--tng-table-head-weight`, `--tng-table-head-spacing`, `--tng-table-head-transform`.
 * Wrap the table in an element with `overflow-x: auto` to scroll it sideways on a phone instead.
 *
 * @example
 * ```html
 * <table tngTable class="tng-table--striped">
 *   <thead><tr><th>Name</th><th>Plan</th></tr></thead>
 *   <tbody><tr><td data-label="Name">Ada</td><td data-label="Plan">Pro</td></tr></tbody>
 * </table>
 * ```
 */
@Component({
  selector: 'table[tngTable]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-table' },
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
    @media (max-width: 640px) {
      .tng-table.tng-table--cards .tng-cell-hide-sm {
        display: none !important;
      }
      .tng-table.tng-table--cards tbody td.tng-cell-title {
        display: block;
        text-align: left;
        font-weight: 700;
        font-size: 1rem;
      }
      .tng-table.tng-table--cards tbody td.tng-cell-title::before {
        display: none;
      }
      .tng-table.tng-table--cards tbody td.tng-cell-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.5rem;
        background: var(--tng-surface-raised);
      }
      .tng-table.tng-table--cards tbody td.tng-cell-actions::before {
        display: none;
      }
      .tng-table.tng-table--stack,
      .tng-table.tng-table--cards,
      .tng-table.tng-table--stack tbody,
      .tng-table.tng-table--cards tbody {
        display: block;
      }
      .tng-table.tng-table--stack,
      .tng-table.tng-table--cards {
        border: 0;
        background: transparent;
      }
      .tng-table.tng-table--stack thead,
      .tng-table.tng-table--cards thead {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
      .tng-table.tng-table--stack tbody tr,
      .tng-table.tng-table--cards tbody tr {
        display: block;
        margin-bottom: 0.6rem;
        border: 1px solid var(--tng-border);
        border-radius: var(--tng-radius);
        background: var(--tng-surface);
        overflow: hidden;
      }
      .tng-table.tng-table--stack tbody td,
      .tng-table.tng-table--cards tbody td {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 1rem;
        text-align: right;
        overflow-wrap: anywhere;
      }
      .tng-table.tng-table--stack tbody tr td:last-child,
      .tng-table.tng-table--cards tbody tr td:last-child {
        border-bottom: 0;
      }
      .tng-table.tng-table--stack tbody td[data-label]::before,
      .tng-table.tng-table--cards tbody td[data-label]::before {
        content: attr(data-label);
        flex: 0 0 40%;
        max-width: 40%;
        color: var(--tng-text-muted);
        font-size: 0.78rem;
        font-weight: 600;
        text-align: left;
      }
    }
  `,
})
export class TngTable {}
