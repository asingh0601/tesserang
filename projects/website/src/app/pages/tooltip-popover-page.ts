import { Component } from '@angular/core';
import { TngButton, TngPopover, TngTooltip } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './tooltip-popover-page.en.json';

registerEn('tooltip', en);

@Component({
  imports: [TngButton, TngTooltip, TngPopover, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'tooltip.title' | t }}</h1>
    <p class="lead">{{ 'tooltip.lead' | t }}</p>

    <web-demo [title]="'tooltip.positions.title' | t" [code]="tooltipCode">
      <button tng-button variant="outline" tngTooltip="Shown above" tooltipPosition="top">Top</button>
      <button tng-button variant="outline" tngTooltip="Shown below" tooltipPosition="bottom">Bottom</button>
      <button tng-button variant="outline" tngTooltip="Shown on the left" tooltipPosition="left">Left</button>
      <button tng-button variant="outline" tngTooltip="Shown on the right" tooltipPosition="right">Right</button>
      <button tng-button variant="text" tngTooltip="No delay" [tooltipShowDelay]="0">No delay</button>
    </web-demo>

    <web-demo [title]="'tooltip.popover.title' | t" [code]="popoverCode">
      <button tng-button (click)="pop.toggle($event)">Account</button>
      <tng-popover #pop width="16rem" ariaLabel="Account">
        <strong>Signed in</strong>
        <p class="body">{{ 'tooltip.popover.body' | t }}</p>
        <button tng-button size="sm" variant="outline" (click)="pop.hide()">Close</button>
      </tng-popover>
      <button tng-button variant="outline" (click)="pop2.toggle($event)">Above, aligned right</button>
      <tng-popover #pop2 placement="top-end">{{ 'tooltip.popover.above' | t }}</tng-popover>
    </web-demo>

    <h2>{{ 'tooltip.tooltipApi.heading' | t }}</h2>
    <table>
      <thead><tr><th>{{ 'tooltip.tooltipApi.input' | t }}</th><th>{{ 'tooltip.tooltipApi.type' | t }}</th><th>{{ 'tooltip.tooltipApi.default' | t }}</th></tr></thead>
      <tbody>
        <tr><td>tngTooltip</td><td>string</td><td>-</td></tr>
        <tr><td>tooltipPosition</td><td>{{ 'tooltip.tooltipApi.positionType' | t }}</td><td>'top'</td></tr>
        <tr><td>tooltipShowDelay / tooltipHideDelay</td><td>ms</td><td>250 / 0</td></tr>
        <tr><td>tooltipDisabled</td><td>boolean</td><td>false</td></tr>
      </tbody>
    </table>

    <h2>{{ 'tooltip.popoverApi.heading' | t }}</h2>
    <table>
      <thead><tr><th>{{ 'tooltip.popoverApi.member' | t }}</th><th>{{ 'tooltip.popoverApi.description' | t }}</th></tr></thead>
      <tbody>
        <tr><td>toggle(eventOrElement) / show(...) / hide()</td><td>{{ 'tooltip.popoverApi.toggle' | t }}</td></tr>
        <tr><td>placement</td><td>'bottom-start' (default), 'bottom-end', 'top-start', 'top-end', 'top', 'bottom', 'left', 'right'</td></tr>
        <tr><td>width, ariaLabel, dismissable, offset</td><td>{{ 'tooltip.popoverApi.options' | t }}</td></tr>
        <tr><td>shown / hidden</td><td [tHtml]="'tooltip.popoverApi.outputs'"></td></tr>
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
