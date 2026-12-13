import { Component } from '@angular/core';
import { TngButton, TngPopover, TngTooltip } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngButton, TngTooltip, TngPopover, DemoBlock],
  template: `
    <h1>Tooltip and popover</h1>
    <p class="lead">
      A tooltip is a short hint shown on hover or keyboard focus. A popover is a panel with any content, anchored to the
      element you pass in.
    </p>

    <web-demo title="Tooltip positions" [code]="tooltipCode">
      <button tng-button variant="outline" tngTooltip="Shown above" tooltipPosition="top">Top</button>
      <button tng-button variant="outline" tngTooltip="Shown below" tooltipPosition="bottom">Bottom</button>
      <button tng-button variant="outline" tngTooltip="Shown on the left" tooltipPosition="left">Left</button>
      <button tng-button variant="outline" tngTooltip="Shown on the right" tooltipPosition="right">Right</button>
      <button tng-button variant="text" tngTooltip="No delay" [tooltipShowDelay]="0">No delay</button>
    </web-demo>

    <web-demo title="Popover" [code]="popoverCode">
      <button tng-button (click)="pop.toggle($event)">Account</button>
      <tng-popover #pop width="16rem" ariaLabel="Account">
        <strong>Signed in</strong>
        <p class="body">Any content goes here: text, forms, lists. Press Escape or click outside to close.</p>
        <button tng-button size="sm" variant="outline" (click)="pop.hide()">Close</button>
      </tng-popover>
      <button tng-button variant="outline" (click)="pop2.toggle($event)">Above, aligned right</button>
      <tng-popover #pop2 placement="top-end">A popover placed above its button.</tng-popover>
    </web-demo>

    <h2>tngTooltip API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>tngTooltip</td><td>string</td><td>-</td></tr>
        <tr><td>tooltipPosition</td><td>'top' | 'bottom' | 'left' | 'right' (flips when short of room)</td><td>'top'</td></tr>
        <tr><td>tooltipShowDelay / tooltipHideDelay</td><td>ms</td><td>250 / 0</td></tr>
        <tr><td>tooltipDisabled</td><td>boolean</td><td>false</td></tr>
      </tbody>
    </table>

    <h2>tng-popover API</h2>
    <table>
      <thead><tr><th>Member</th><th>Description</th></tr></thead>
      <tbody>
        <tr><td>toggle(eventOrElement) / show(...) / hide()</td><td>Open at the anchor, close. Passing the click event anchors to the clicked element.</td></tr>
        <tr><td>placement</td><td>'bottom-start' (default), 'bottom-end', 'top-start', 'top-end', 'top', 'bottom', 'left', 'right'</td></tr>
        <tr><td>width, ariaLabel, dismissable, offset</td><td>Panel width, label, close on outside press (true), gap (8px).</td></tr>
        <tr><td>shown / hidden</td><td>Outputs. <code>isOpen()</code> is a signal.</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .body { margin: 0.4rem 0 0.75rem; color: var(--tng-text-muted); }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class TooltipPopoverPage {
  protected readonly tooltipCode = `<button tng-button tngTooltip="Shown above" tooltipPosition="top">Top</button>
<button tng-button tngTooltip="Instant" [tooltipShowDelay]="0">No delay</button>`;
  protected readonly popoverCode = `<button tng-button (click)="pop.toggle($event)">Account</button>
<tng-popover #pop width="16rem" ariaLabel="Account">
  <strong>Signed in</strong>
  <button tng-button size="sm" (click)="pop.hide()">Close</button>
</tng-popover>`;
}
