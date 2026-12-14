import { Component } from '@angular/core';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import { DemoBlock } from '../shared/demo-block';
import en from './layout-page.en.json';
import bootstrapMap from '../../../../tesserang/src/styles/bootstrap-map.json';

registerEn('layout', en);

@Component({
  imports: [SiteTranslatePipe, SiteHtml, DemoBlock],
  template: `
    <h1>{{ 'layout.title' | t }}</h1>
    <p class="lead">{{ 'layout.lead' | t }}</p>

    <h2>{{ 'layout.install.heading' | t }}</h2>
    <p [tHtml]="'layout.install.text' | t"></p>
    <pre><code>&#64;import 'tesserang/styles/tesserang.css';
&#64;import 'tesserang/styles/tesserang-layout.css';</code></pre>
    <p class="muted">{{ 'layout.install.note' | t }}</p>

    <h2>{{ 'layout.grid.heading' | t }}</h2>
    <web-demo [title]="'layout.grid.demo' | t" [code]="gridCode">
      <div class="tng-row tng-g-3 demo">
        <div class="tng-col-12 tng-col-md-8"><div class="cell">{{ 'layout.grid.wide' | t }} · tng-col-md-8</div></div>
        <div class="tng-col-12 tng-col-md-4"><div class="cell">{{ 'layout.grid.narrow' | t }} · tng-col-md-4</div></div>
        <div class="tng-col-6 tng-col-md-3"><div class="cell">tng-col-md-3</div></div>
        <div class="tng-col-6 tng-col-md-3"><div class="cell">tng-col-md-3</div></div>
        <div class="tng-col-12 tng-col-md-6"><div class="cell">tng-col-md-6</div></div>
      </div>
    </web-demo>
    <web-demo [title]="'layout.grid.stack' | t" [code]="stackCode">
      <div class="tng-stack demo" style="--tng-gap: var(--tng-space-2)">
        <div class="tng-cluster tng-justify-between">
          <strong>tng-stack</strong>
          <span class="tng-cluster"><span class="chip">one</span><span class="chip">two</span><span class="chip">tng-cluster</span></span>
        </div>
        <div class="cell tng-text-muted">tng-text-muted</div>
        <div class="tng-d-none tng-d-md-block cell">tng-d-none tng-d-md-block</div>
      </div>
    </web-demo>
    <web-demo [title]="'layout.grid.auto' | t" [code]="autoCode">
      <div class="tng-auto-grid demo" style="--tng-min: 9rem">
        @for (n of [1, 2, 3, 4, 5, 6]; track n) {
          <div class="cell">{{ 'layout.grid.col' | t }} {{ n }}</div>
        }
      </div>
    </web-demo>

    <h2>{{ 'layout.tokens.heading' | t }}</h2>
    <p [tHtml]="'layout.tokens.lead' | t"></p>
    <div class="tones">
      @for (t of tones; track t) {
        <div class="tone" [style.background]="'var(--tng-' + t + '-subtle)'" [style.border-color]="'var(--tng-' + t + '-border)'" [style.color]="'var(--tng-' + t + '-emphasis)'">
          <span class="dot" [style.background]="'var(--tng-' + t + ')'"></span>{{ t }}
        </div>
      }
    </div>
    <h3>{{ 'layout.tokens.shadows' | t }}</h3>
    <div class="tng-cluster demo">
      @for (s of ['sm', 'md', 'lg']; track s) {
        <div class="cell shadow" [style.box-shadow]="'var(--tng-shadow-' + s + ')'">--tng-shadow-{{ s }}</div>
      }
    </div>
    <h3>{{ 'layout.tokens.spacing' | t }}</h3>
    <div class="tng-stack demo" style="--tng-gap: 0.4rem">
      @for (n of [0, 1, 2, 3, 4, 5]; track n) {
        <div class="tng-cluster"><code class="tag">--tng-space-{{ n }}</code><span class="bar" [style.width]="'var(--tng-space-' + n + ')'"></span></div>
      }
    </div>

    <h2>{{ 'layout.map.heading' | t }}</h2>
    <p [tHtml]="'layout.map.lead' | t"></p>
    <h3>{{ 'layout.map.vars' | t }}</h3>
    <div class="scroll">
      <table class="map">
        <thead><tr><th>{{ 'layout.map.bootstrap' | t }}</th><th>{{ 'layout.map.tesserang' | t }}</th><th>{{ 'layout.map.note' | t }}</th></tr></thead>
        <tbody>
          @for (v of map.variables; track v.bootstrap) {
            <tr><td><code>{{ v.bootstrap }}</code></td><td><code>{{ v.tesserang }}</code></td><td>{{ v.note }}</td></tr>
          }
        </tbody>
      </table>
    </div>
    <h3>{{ 'layout.map.classes' | t }}</h3>
    <div class="scroll">
      <table class="map">
        <thead><tr><th>{{ 'layout.map.from' | t }}</th><th>{{ 'layout.map.to' | t }}</th></tr></thead>
        <tbody>
          @for (c of map.classes; track c.from) {
            <tr><td><code>{{ c.from }}</code></td><td><code>{{ c.to }}</code></td></tr>
          }
        </tbody>
      </table>
    </div>
    <ul>
      @for (n of map.notes; track n) {
        <li>{{ n }}</li>
      }
    </ul>
  `,
  styles: `
    .demo { width: 100%; }
    .cell { padding: 0.7rem 0.9rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); background: var(--tng-surface-raised); font-size: 0.85rem; }
    .chip { padding: 0.1rem 0.6rem; border-radius: 999px; background: var(--tng-primary-subtle); color: var(--tng-primary-emphasis); font-size: 0.8rem; }
    .tones { display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: 0.6rem; }
    .tone { display: flex; align-items: center; gap: 0.5rem; padding: 0.7rem 0.9rem; border: 1px solid; border-radius: var(--tng-radius); font-weight: 600; text-transform: capitalize; }
    .dot { width: 0.7rem; height: 0.7rem; border-radius: 50%; }
    .shadow { background: var(--tng-surface); min-width: 9rem; text-align: center; }
    .tag { min-width: 8.5rem; }
    .bar { height: 0.9rem; min-width: 1px; background: var(--tng-primary); border-radius: 2px; }
    .scroll { overflow-x: auto; }
    table.map { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
    table.map th, table.map td { text-align: left; padding: 0.4rem 0.7rem; border-bottom: 1px solid var(--tng-border); vertical-align: top; }
    pre { overflow-x: auto; }
  `,
})
export class LayoutPage {
  protected readonly map = bootstrapMap;
  protected readonly tones = ['primary', 'success', 'warning', 'danger', 'info'];
  protected readonly gridCode = `<div class="tng-row tng-g-3">
  <div class="tng-col-12 tng-col-md-8">Wide</div>
  <div class="tng-col-12 tng-col-md-4">Narrow</div>
  <div class="tng-col-6 tng-col-md-3">…</div>
</div>`;
  protected readonly stackCode = `<div class="tng-stack" style="--tng-gap: var(--tng-space-2)">
  <div class="tng-cluster tng-justify-between">…</div>
  <div class="tng-d-none tng-d-md-block">Only from md up</div>
</div>`;
  protected readonly autoCode = `<div class="tng-auto-grid" style="--tng-min: 9rem">…</div>`;
}
