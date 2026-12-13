import { Component } from '@angular/core';
import { TngBadge, TngButton, TngDivider } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './badge-page.en.json';

registerEn('badge', en);

@Component({
  imports: [TngBadge, TngButton, TngDivider, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'badge.title' | t }}</h1>
    <p class="lead">{{ 'badge.lead' | t }}</p>

    <h2>{{ 'badge.badge.heading' | t }}</h2>
    <web-demo [title]="'badge.badge.severities' | t" [code]="severityCode">
      <tng-badge value="2" />
      <tng-badge value="8" severity="neutral" />
      <tng-badge value="12" severity="success" />
      <tng-badge value="99+" severity="warning" />
      <tng-badge value="!" severity="danger" />
      <tng-badge value="S" size="small" />
      <tng-badge value="Large" size="large" />
      <tng-badge [dot]="true" severity="success" />
    </web-demo>

    <web-demo [title]="'badge.badge.overlay' | t" [code]="overlayCode">
      <span class="anchor">
        <button tng-button variant="outline">Inbox</button>
        <tng-badge value="4" severity="danger" [overlay]="true" size="small" />
      </span>
    </web-demo>

    <h2>{{ 'badge.divider.heading' | t }}</h2>
    <web-demo [title]="'badge.divider.horizontal' | t" [code]="dividerCode">
      <div class="col">
        <p>{{ 'badge.divider.above' | t }}</p>
        <tng-divider />
        <tng-divider>OR</tng-divider>
        <tng-divider align="start" type="dashed">Start</tng-divider>
        <tng-divider align="end" type="dotted">End</tng-divider>
        <p>{{ 'badge.divider.below' | t }}</p>
      </div>
    </web-demo>

    <web-demo [title]="'badge.divider.vertical' | t" [code]="vertCode">
      <div class="row">
        <span>{{ 'badge.divider.one' | t }}</span>
        <tng-divider layout="vertical" />
        <span>{{ 'badge.divider.two' | t }}</span>
        <tng-divider layout="vertical">or</tng-divider>
        <span>{{ 'badge.divider.three' | t }}</span>
      </div>
    </web-demo>


  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .anchor { position: relative; display: inline-block; }
    .col { width: 100%; max-width: 28rem; }
    .row { display: flex; align-items: center; min-height: 3rem; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class BadgePage {
  protected readonly severityCode = `<tng-badge value="2" />
<tng-badge value="8" severity="neutral" />
<tng-badge value="12" severity="success" />
<tng-badge value="!" severity="danger" />
<tng-badge value="S" size="small" />
<tng-badge [dot]="true" severity="success" />`;
  protected readonly overlayCode = `<span style="position: relative; display: inline-block">
  <button tng-button variant="outline">Inbox</button>
  <tng-badge value="4" severity="danger" [overlay]="true" size="small" />
</span>`;
  protected readonly dividerCode = `<tng-divider />
<tng-divider>OR</tng-divider>
<tng-divider align="start" type="dashed">Start</tng-divider>`;
  protected readonly vertCode = `<span>One</span>
<tng-divider layout="vertical" />
<span>Two</span>`;
}
