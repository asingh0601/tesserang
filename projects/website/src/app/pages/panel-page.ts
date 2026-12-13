import { Component, signal } from '@angular/core';
import { TngButton, TngPanel, TngScrollPanel, TngSplitter, TngSplitterPanel, TngToolbar } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngButton, TngPanel, TngSplitter, TngSplitterPanel, TngScrollPanel, TngToolbar, DemoBlock],
  template: `
    <h1>Panel, splitter, scroll panel and toolbar</h1>
    <p class="lead">Containers for laying out a screen: a titled section, resizable panes, styled scrollbars and an action bar.</p>

    <h2>Panel</h2>
    <web-demo title="Panel" [code]="panelCode">
      <div class="full">
        <tng-panel header="Account" [toggleable]="true" [toggleOnTitleClick]="true" [(collapsed)]="collapsed">
          <button tng-button size="sm" variant="outline" tngPanelActions>Edit</button>
          <p class="p">Name, e-mail and billing details live here. Click the title or the arrow to collapse.</p>
          <div tngPanelFooter><span class="muted">Updated today</span></div>
        </tng-panel>
        <p class="muted">Collapsed: {{ collapsed() }}</p>
      </div>
    </web-demo>

    <h2>Splitter</h2>
    <web-demo title="Horizontal and nested vertical" [code]="splitCode">
      <tng-splitter class="split" (resized)="sizes.set($event.map(round).join(' / '))">
        <tng-splitter-panel [size]="30" [minSize]="15">Navigation</tng-splitter-panel>
        <tng-splitter-panel>
          <tng-splitter layout="vertical" class="inner">
            <tng-splitter-panel [size]="60">Editor</tng-splitter-panel>
            <tng-splitter-panel [minSize]="10">Terminal</tng-splitter-panel>
          </tng-splitter>
        </tng-splitter-panel>
      </tng-splitter>
      <p class="muted">Sizes after the last resize: {{ sizes() || 'none yet' }}. Focus a gutter and use the arrow keys.</p>
    </web-demo>

    <h2>Scroll panel</h2>
    <web-demo title="Scroll panel" [code]="scrollCode">
      <tng-scroll-panel class="scroll" ariaLabel="Long text">
        @for (n of rows; track n) {
          <p class="row">Line {{ n }}: a long line that is wide enough to make this panel scroll sideways as well as down.</p>
        }
      </tng-scroll-panel>
    </web-demo>

    <h2>Toolbar</h2>
    <web-demo title="Toolbar" [code]="toolbarCode">
      <div class="full">
        <tng-toolbar ariaLabel="Document actions">
          <button tng-button size="sm" tngToolbarStart>New</button>
          <button tng-button size="sm" variant="outline" tngToolbarStart>Open</button>
          <strong tngToolbarCenter>Quarterly report</strong>
          <button tng-button size="sm" variant="text" tngToolbarEnd>Share</button>
          <button tng-button size="sm" tngToolbarEnd>Save</button>
        </tng-toolbar>
      </div>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Component</th><th>Inputs, outputs and methods</th></tr></thead>
      <tbody>
        <tr><td>tng-panel</td><td>header, toggleable, collapsed (two-way), toggleOnTitleClick, expandLabel, collapseLabel; toggled. Slots: <code>tngPanelHeader</code>, <code>tngPanelActions</code>, <code>tngPanelFooter</code>.</td></tr>
        <tr><td>tng-splitter</td><td>layout 'horizontal' | 'vertical', keyStep (percent per key), gutterLabel; resized (sizes in percent); setSizes(number[]). Give it a height.</td></tr>
        <tr><td>tng-splitter-panel</td><td>size (percent, bind it: <code>[size]="30"</code>; omitted panels share the rest), minSize (percent)</td></tr>
        <tr><td>tng-scroll-panel</td><td>autoHide, ariaLabel; scrollTo(options), update(). Give it a height. Scrolling stays native.</td></tr>
        <tr><td>tng-toolbar</td><td>ariaLabel. Slots <code>tngToolbarStart</code> (also the default), <code>tngToolbarCenter</code>, <code>tngToolbarEnd</code>. Arrow keys move between buttons.</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); }
    .full { width: 100%; }
    .p { margin: 0; }
    .split { width: 100%; height: 14rem; }
    .inner { height: 100%; border: 0; border-radius: 0; }
    .scroll { width: 100%; height: 11rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); }
    .row { margin: 0; padding: 0.35rem 0.75rem; white-space: nowrap; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; vertical-align: top; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class PanelPage {
  protected readonly collapsed = signal(false);
  protected readonly sizes = signal('');
  protected readonly rows = Array.from({ length: 40 }, (_, i) => i + 1);
  protected readonly round = (n: number) => Math.round(n);

  protected readonly panelCode = `<tng-panel header="Account" [toggleable]="true" [(collapsed)]="collapsed">
  <button tng-button size="sm" tngPanelActions>Edit</button>
  Body content
  <div tngPanelFooter>Updated today</div>
</tng-panel>`;
  protected readonly splitCode = `<tng-splitter style="height: 14rem" (resized)="save($event)">
  <tng-splitter-panel [size]="30" [minSize]="15">Navigation</tng-splitter-panel>
  <tng-splitter-panel>
    <tng-splitter layout="vertical" style="height: 100%">
      <tng-splitter-panel [size]="60">Editor</tng-splitter-panel>
      <tng-splitter-panel [minSize]="10">Terminal</tng-splitter-panel>
    </tng-splitter>
  </tng-splitter-panel>
</tng-splitter>`;
  protected readonly scrollCode = `<tng-scroll-panel style="height: 11rem" ariaLabel="Long text">
  @for (line of lines; track line) { <p>{{ line }}</p> }
</tng-scroll-panel>`;
  protected readonly toolbarCode = `<tng-toolbar ariaLabel="Document actions">
  <button tng-button size="sm" tngToolbarStart>New</button>
  <strong tngToolbarCenter>Quarterly report</strong>
  <button tng-button size="sm" tngToolbarEnd>Save</button>
</tng-toolbar>`;
}
