import { Component, signal } from '@angular/core';
import { TngButton, TngPanel, TngScrollPanel, TngSplitter, TngSplitterPanel, TngToolbar } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './panel-page.en.json';

registerEn('panel', en);

@Component({
  imports: [TngButton, TngPanel, TngSplitter, TngSplitterPanel, TngScrollPanel, TngToolbar, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'panel.title' | t }}</h1>
    <p class="lead">{{ 'panel.lead' | t }}</p>

    <h2>{{ 'panel.panel.heading' | t }}</h2>
    <web-demo [title]="'panel.panel.heading' | t" [code]="panelCode">
      <div class="full">
        <tng-panel header="Account" [toggleable]="true" [toggleOnTitleClick]="true" [(collapsed)]="collapsed">
          <button tng-button size="sm" variant="outline" tngPanelActions>Edit</button>
          <p class="p">{{ 'panel.panel.body' | t }}</p>
          <div tngPanelFooter><span class="muted">Updated today</span></div>
        </tng-panel>
        <p class="muted">{{ 'panel.panel.collapsed' | t: { value: collapsed() } }}</p>
      </div>
    </web-demo>

    <h2>{{ 'panel.splitter.heading' | t }}</h2>
    <web-demo [title]="'panel.splitter.demo' | t" [code]="splitCode">
      <tng-splitter class="split" (resized)="sizes.set($event.map(round).join(' / '))">
        <tng-splitter-panel [size]="30" [minSize]="15">Navigation</tng-splitter-panel>
        <tng-splitter-panel>
          <tng-splitter layout="vertical" class="inner">
            <tng-splitter-panel [size]="60">Editor</tng-splitter-panel>
            <tng-splitter-panel [minSize]="10">Terminal</tng-splitter-panel>
          </tng-splitter>
        </tng-splitter-panel>
      </tng-splitter>
      <p class="muted">{{ 'panel.splitter.sizes' | t: { value: sizes() || ('panel.splitter.noneYet' | t) } }}</p>
    </web-demo>

    <h2>{{ 'panel.scroll.heading' | t }}</h2>
    <web-demo [title]="'panel.scroll.heading' | t" [code]="scrollCode">
      <tng-scroll-panel class="scroll" [ariaLabel]="'panel.scroll.label' | t">
        @for (n of rows; track n) {
          <p class="row">{{ 'panel.scroll.line' | t: { n: n } }}</p>
        }
      </tng-scroll-panel>
    </web-demo>

    <h2>{{ 'panel.toolbar.heading' | t }}</h2>
    <web-demo [title]="'panel.toolbar.heading' | t" [code]="toolbarCode">
      <div class="full">
        <tng-toolbar [ariaLabel]="'panel.toolbar.label' | t">
          <button tng-button size="sm" tngToolbarStart>New</button>
          <button tng-button size="sm" variant="outline" tngToolbarStart>Open</button>
          <strong tngToolbarCenter>Quarterly report</strong>
          <button tng-button size="sm" variant="text" tngToolbarEnd>Share</button>
          <button tng-button size="sm" tngToolbarEnd>Save</button>
        </tng-toolbar>
      </div>
    </web-demo>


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
