import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/**
 * Gives a plain native table the look of the data grid: header band, row lines, hover, tokens and dark mode.
 * Add `tngTable` to a `<table>`. Add the class `tng-table--striped` for zebra rows, `tng-table--compact` for tighter
 * cells, and `tng-table--stack` to show each row as a card on narrow screens (put `data-label="Header"` on every `td`).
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
    }
    .tng-table th,
    .tng-table td {
      padding: 0.8rem 1rem;
      border-bottom: 1px solid var(--tng-border);
      text-align: left;
      vertical-align: middle;
    }
    .tng-table thead th {
      background: var(--tng-surface-raised);
      color: var(--tng-text-muted);
      font-size: 0.78rem;
      font-weight: 600;
      letter-spacing: 0.02em;
      white-space: nowrap;
    }
    .tng-table tbody tr:last-child td,
    .tng-table tbody tr:last-child th {
      border-bottom: 0;
    }
    .tng-table tbody tr:hover td {
      background: color-mix(in srgb, var(--tng-primary) 6%, var(--tng-surface));
    }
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
      .tng-table.tng-table--stack,
      .tng-table.tng-table--stack tbody {
        display: block;
      }
      .tng-table.tng-table--stack {
        border: 0;
        background: transparent;
      }
      .tng-table.tng-table--stack thead {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
      .tng-table.tng-table--stack tbody tr {
        display: block;
        margin-bottom: 0.6rem;
        border: 1px solid var(--tng-border);
        border-radius: var(--tng-radius);
        background: var(--tng-surface);
        overflow: hidden;
      }
      .tng-table.tng-table--stack tbody td {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 1rem;
        text-align: right;
        overflow-wrap: anywhere;
      }
      .tng-table.tng-table--stack tbody tr td:last-child {
        border-bottom: 0;
      }
      .tng-table.tng-table--stack tbody td[data-label]::before {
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
