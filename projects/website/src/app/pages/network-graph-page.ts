import { Component, signal, viewChild } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngGraphLink, TngGraphNode, TngNetworkGraph, TngNetworkGraphMove, TngNetworkGraphNodeEvent } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './network-graph-page.en.json';

registerEn('network-graph', en);

@Component({
  imports: [TngNetworkGraph, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'network-graph.title' | t }}</h1>
    <p class="lead" [tHtml]="'network-graph.lead'"></p>

    <web-demo [title]="'network-graph.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-network-graph [nodes]="people" [links]="mentoring" [directed]="true" [(selected)]="picked" [ariaLabel]="'network-graph.demos.basic.ariaLabel' | t" (nodeClick)="clicked.set($event)" />
      <p class="muted">
        {{
          'network-graph.demos.basic.status' | t: {
            selected: picked().length ? picked().join(', ') : ('network-graph.demos.basic.none' | t),
            click: clicked() ? ((clicked()!.selected ? 'network-graph.demos.basic.clickSelected' : 'network-graph.demos.basic.clickUnselected') | t: { id: clicked()!.node.id }) : ('network-graph.demos.basic.noneYet' | t)
          }
        }}
      </p>
    </web-demo>

    <web-demo [title]="'network-graph.demos.static.title' | t" [code]="staticCode" [ts]="staticTs">
      <tng-network-graph [nodes]="servers" [links]="traffic" layout="static" [directed]="true" [height]="300" [ariaLabel]="'network-graph.demos.static.ariaLabel' | t" />
    </web-demo>

    <web-demo [title]="'network-graph.demos.big.title' | t" [code]="bigCode" [ts]="bigTs">
      <div class="row">
        <button tng-button size="sm" variant="outline" type="button" (click)="regenerate()">{{ 'network-graph.demos.big.regenerate' | t }}</button>
        <span class="muted">{{ 'network-graph.demos.big.status' | t: { nodes: big().nodes.length, links: big().links.length, state: (layoutDone() ? 'network-graph.demos.big.finished' : 'network-graph.demos.big.running') | t } }}</span>
      </div>
      <tng-network-graph
        [nodes]="big().nodes"
        [links]="big().links"
        [showMinimap]="true"
        [height]="460"
        wheelZoom="ctrl"
        [ariaLabel]="'network-graph.demos.big.ariaLabel' | t"
        (layoutEnd)="layoutDone.set(true)"
      />
    </web-demo>

    <web-demo [title]="'network-graph.demos.methods.title' | t" [code]="methodsCode" [ts]="methodsTs">
      <div class="row">
        <button tng-button size="sm" variant="outline" type="button" (click)="graph().fit()">{{ 'network-graph.demos.methods.fit' | t }}</button>
        <button tng-button size="sm" variant="outline" type="button" (click)="graph().reheat()">{{ 'network-graph.demos.methods.shake' | t }}</button>
        <button tng-button size="sm" variant="outline" type="button" (click)="graph().focusNode('Rae')">{{ 'network-graph.demos.methods.goTo' | t }}</button>
        <button tng-button size="sm" variant="outline" type="button" (click)="many.set([])">{{ 'network-graph.demos.methods.clear' | t }}</button>
      </div>
      <tng-network-graph
        #g
        [nodes]="people"
        [links]="mentoring"
        selectionMode="multiple"
        [(selected)]="many"
        [showLegend]="false"
        [searchable]="false"
        (nodeMove)="moved.set($event)"
        [ariaLabel]="'network-graph.demos.methods.ariaLabel' | t"
      />
      <p class="muted">{{ 'network-graph.demos.methods.status' | t: { count: many().length, pinned: moved() ? ('network-graph.demos.methods.pinned' | t: { id: moved()!.node.id, x: round(moved()!.x), y: round(moved()!.y) }) : ('network-graph.demos.methods.noneYet' | t) } }}</p>
    </web-demo>

    <h2>{{ 'network-graph.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'network-graph.a11y.keyboard'"></li>
      <li [tHtml]="'network-graph.a11y.announce'"></li>
      <li>{{ 'network-graph.a11y.colour' | t }}</li>
      <li [tHtml]="'network-graph.a11y.wheel'"></li>
      <li [tHtml]="'network-graph.a11y.motion'"></li>
      <li [tHtml]="'network-graph.a11y.texts'"></li>
    </ul>

    <h2>{{ 'network-graph.notes.heading' | t }}</h2>
    <ul>
      <li>{{ 'network-graph.notes.duplicates' | t }}</li>
      <li [tHtml]="'network-graph.notes.layout'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-bottom: 0.6rem; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
    kbd { padding: 0 0.3rem; border: 1px solid var(--tng-border-strong); border-radius: 4px; font-size: 0.8em; }
  `,
})
export class NetworkGraphPage {
  protected readonly graph = viewChild.required<TngNetworkGraph>('g');

  protected readonly picked = signal<string[]>([]);
  protected readonly many = signal<string[]>([]);
  protected readonly clicked = signal<TngNetworkGraphNodeEvent | null>(null);
  protected readonly moved = signal<TngNetworkGraphMove | null>(null);
  protected readonly layoutDone = signal(false);

  protected readonly people: TngGraphNode[] = [
    { id: 'Ada', group: 'Engineering', size: 2.2 },
    { id: 'Bo', group: 'Engineering' },
    { id: 'Cy', group: 'Engineering' },
    { id: 'Di', group: 'Engineering' },
    { id: 'Eli', group: 'Engineering' },
    { id: 'Fay', group: 'Design', size: 1.6 },
    { id: 'Gus', group: 'Design' },
    { id: 'Hana', group: 'Design' },
    { id: 'Ivo', group: 'Product', size: 1.8 },
    { id: 'Jun', group: 'Product' },
    { id: 'Kai', group: 'Product' },
    { id: 'Lou', group: 'Support' },
    { id: 'Mia', group: 'Support' },
    { id: 'Ned', group: 'Support' },
    { id: 'Oda', group: 'Support' },
    { id: 'Pia', group: 'Engineering' },
    { id: 'Quin', group: 'Design' },
    { id: 'Rae', group: 'Product', size: 1.4 },
    { id: 'Sol' },
  ];

  protected readonly mentoring: TngGraphLink[] = [
    { source: 'Ada', target: 'Bo', weight: 3 },
    { source: 'Ada', target: 'Cy' },
    { source: 'Ada', target: 'Di' },
    { source: 'Bo', target: 'Eli' },
    { source: 'Ada', target: 'Pia' },
    { source: 'Fay', target: 'Gus', weight: 2 },
    { source: 'Fay', target: 'Hana' },
    { source: 'Fay', target: 'Quin' },
    { source: 'Ivo', target: 'Jun', weight: 2 },
    { source: 'Ivo', target: 'Kai' },
    { source: 'Ivo', target: 'Rae' },
    { source: 'Lou', target: 'Mia' },
    { source: 'Lou', target: 'Ned' },
    { source: 'Mia', target: 'Oda' },
    { source: 'Ada', target: 'Fay', weight: 4 },
    { source: 'Fay', target: 'Ivo', weight: 4 },
    { source: 'Ivo', target: 'Lou', weight: 3 },
    { source: 'Cy', target: 'Gus' },
    { source: 'Kai', target: 'Oda' },
    { source: 'Rae', target: 'Rae' },
    { source: 'Rae', target: 'Nobody' },
  ];

  protected readonly servers: TngGraphNode[] = [
    { id: 'web', label: 'Web', group: 'Edge', x: 0, y: 0, size: 1.6 },
    { id: 'api', label: 'API', group: 'Service', x: 170, y: -60, size: 1.6 },
    { id: 'auth', label: 'Auth', group: 'Service', x: 170, y: 70 },
    { id: 'db', label: 'Database', group: 'Data', x: 340, y: -60, size: 1.8 },
    { id: 'cache', label: 'Cache', group: 'Data', x: 340, y: 70 },
    { id: 'jobs', label: 'Jobs', group: 'Service', x: 510, y: 0 },
  ];
  protected readonly traffic: TngGraphLink[] = [
    { source: 'web', target: 'api', label: 'HTTPS', weight: 4 },
    { source: 'web', target: 'auth', label: 'login' },
    { source: 'api', target: 'db', label: 'SQL', weight: 3 },
    { source: 'api', target: 'cache', label: 'get / set', weight: 2 },
    { source: 'auth', target: 'cache' },
    { source: 'db', target: 'jobs', label: 'queue' },
    { source: 'jobs', target: 'api', label: 'callback' },
  ];

  protected readonly big = signal(this.generate(2000, 3000, 1));

  protected regenerate(): void {
    this.layoutDone.set(false);
    this.big.set(this.generate(2000, 3000, Math.floor(Math.random() * 1000) + 2));
  }

  protected round(n: number): number {
    return Math.round(n);
  }

  /** Clusters that are loosely connected to each other. */
  private generate(n: number, m: number, seed: number): { nodes: TngGraphNode[]; links: TngGraphLink[] } {
    let s = (seed * 2654435761) % 4294967296;
    const rnd = (): number => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
    const clusters = 8;
    const nodes = Array.from({ length: n }, (_, i) => ({ id: `n${i}`, label: `Node ${i}`, group: `Cluster ${(i % clusters) + 1}` }));
    const links: TngGraphLink[] = [];
    for (let i = 0; i < m; i++) {
      const a = Math.floor(rnd() * n);
      let b = Math.floor(rnd() * Math.floor(n / clusters)) * clusters + (a % clusters);
      if (rnd() >= 0.85) b = Math.floor(rnd() * n);
      if (a !== b && b < n) links.push({ source: `n${a}`, target: `n${b}` });
    }
    return { nodes, links };
  }

  protected readonly basicCode = `<tng-network-graph
  [nodes]="people"
  [links]="mentoring"
  [directed]="true"
  [(selected)]="picked"
  ariaLabel="Who mentors whom"
  (nodeClick)="clicked.set($event)" />`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngGraphLink, TngGraphNode, TngNetworkGraph, TngNetworkGraphNodeEvent } from 'tesserang/viz';

@Component({
  imports: [TngNetworkGraph],
  template: \`<!-- the HTML tab -->\`,
})
export class Team {
  picked = signal<string[]>([]);
  clicked = signal<TngNetworkGraphNodeEvent | null>(null);

  // Nodes of one group share a colour and a shape; size is relative.
  people: TngGraphNode[] = [
    { id: 'Ada', group: 'Engineering', size: 2.2 },
    { id: 'Bo', group: 'Engineering' },
    { id: 'Fay', group: 'Design', size: 1.6 },
  ];
  // Links refer to node ids. weight makes a link thicker and pulls its nodes closer.
  mentoring: TngGraphLink[] = [
    { source: 'Ada', target: 'Bo', weight: 3 },
    { source: 'Ada', target: 'Fay', weight: 4 },
  ];
}`;

  protected readonly staticCode = `<tng-network-graph [nodes]="servers" [links]="traffic" layout="static"
  [directed]="true" [height]="300" ariaLabel="Network topology" />`;
  protected readonly staticTs = `// layout="static" uses x and y of every node (nodes without them are placed on a spiral).
servers: TngGraphNode[] = [
  { id: 'web', label: 'Web', group: 'Edge', x: 0, y: 0 },
  { id: 'api', label: 'API', group: 'Service', x: 170, y: -60 },
  { id: 'db', label: 'Database', group: 'Data', x: 340, y: -60 },
];
traffic: TngGraphLink[] = [
  { source: 'web', target: 'api', label: 'HTTPS', weight: 4 },
  { source: 'api', target: 'db', label: 'SQL', weight: 3 },
];
// Link labels appear when you zoom in.`;

  protected readonly bigCode = `<tng-network-graph
  [nodes]="big().nodes"
  [links]="big().links"
  [showMinimap]="true"
  [height]="460"
  (layoutEnd)="layoutDone.set(true)" />`;
  protected readonly bigTs = `// renderer="auto" draws SVG up to canvasThreshold nodes (default 400) and a canvas above it.
// Force the choice with renderer="svg" or renderer="canvas".
// Repulsion is computed on a grid, so 2,000 nodes and 3,000 links stay interactive.
big = signal(generate(2000, 3000));
layoutDone = signal(false);`;

  protected readonly methodsCode = `<tng-network-graph #g [nodes]="people" [links]="mentoring"
  selectionMode="multiple" [(selected)]="many" (nodeMove)="moved.set($event)" />

<button (click)="graph().fit()">Fit</button>
<button (click)="graph().reheat()">Shake layout</button>
<button (click)="graph().focusNode('Rae')">Go to Rae</button>`;
  protected readonly methodsTs = `graph = viewChild.required<TngNetworkGraph>('g');
many = signal<string[]>([]);
moved = signal<TngNetworkGraphMove | null>(null);

// A dragged node is pinned where you drop it and nodeMove tells you where.`;
}
