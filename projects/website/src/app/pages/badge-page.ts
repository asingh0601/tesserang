import { Component } from '@angular/core';
import { TngBadge, TngButton, TngDivider } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngBadge, TngButton, TngDivider, DemoBlock],
  template: `
    <h1>Badge and divider</h1>
    <p class="lead">A count or status mark, and a line between content.</p>

    <h2>Badge</h2>
    <web-demo title="Severities and sizes" [code]="severityCode">
      <tng-badge value="2" />
      <tng-badge value="8" severity="neutral" />
      <tng-badge value="12" severity="success" />
      <tng-badge value="99+" severity="warning" />
      <tng-badge value="!" severity="danger" />
      <tng-badge value="S" size="small" />
      <tng-badge value="Large" size="large" />
      <tng-badge [dot]="true" severity="success" />
    </web-demo>

    <web-demo title="Overlay on a button" [code]="overlayCode">
      <span class="anchor">
        <button tng-button variant="outline">Inbox</button>
        <tng-badge value="4" severity="danger" [overlay]="true" size="small" />
      </span>
    </web-demo>

    <h2>Divider</h2>
    <web-demo title="Horizontal" [code]="dividerCode">
      <div class="col">
        <p>Above</p>
        <tng-divider />
        <tng-divider>OR</tng-divider>
        <tng-divider align="start" type="dashed">Start</tng-divider>
        <tng-divider align="end" type="dotted">End</tng-divider>
        <p>Below</p>
      </div>
    </web-demo>

    <web-demo title="Vertical" [code]="vertCode">
      <div class="row">
        <span>One</span>
        <tng-divider layout="vertical" />
        <span>Two</span>
        <tng-divider layout="vertical">or</tng-divider>
        <span>Three</span>
      </div>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Component</th><th>Input</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>tng-badge</td><td>value: string | number</td><td>''</td></tr>
        <tr><td></td><td>severity: 'primary' | 'neutral' | 'success' | 'warning' | 'danger'</td><td>'primary'</td></tr>
        <tr><td></td><td>size: 'small' | 'medium' | 'large'</td><td>'medium'</td></tr>
        <tr><td></td><td>dot, overlay</td><td>false</td></tr>
        <tr><td>tng-divider</td><td>layout: 'horizontal' | 'vertical'</td><td>'horizontal'</td></tr>
        <tr><td></td><td>type: 'solid' | 'dashed' | 'dotted'</td><td>'solid'</td></tr>
        <tr><td></td><td>align: 'start' | 'center' | 'end'</td><td>'center'</td></tr>
      </tbody>
    </table>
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
