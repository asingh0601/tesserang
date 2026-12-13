import { Component, signal, viewChild } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngGraphLink, TngGraphNode, TngNetworkGraph, TngNetworkGraphMove, TngNetworkGraphNodeEvent } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngNetworkGraph, TngButton, DemoBlock],
  template: `
    <h1>Network graph</h1>
    <p class="lead">
      Nodes and links laid out by a force simulation, or by the <code>x</code> and <code>y</code> you give. Groups get a colour <em>and</em> a
      shape, links can be directed and weighted, and the graph pans, zooms, drags, selects and searches. Small graphs are drawn as SVG, large
      ones on a canvas, with the same inputs.
    </p>

    <web-demo title="Teams, groups and directed links" [code]="basicCode" [ts]="basicTs">
      <tng-network-graph [nodes]="people" [links]="mentoring" [directed]="true" [(selected)]="picked" ariaLabel="Who mentors whom" (nodeClick)="clicked.set($event)" />
      <p class="muted">
        Selected: {{ picked().length ? picked().join(', ') : 'none' }}. Last click:
        {{ clicked() ? clicked()!.node.id + (clicked()!.selected ? ' (selected)' : ' (unselected)') : 'none yet' }}. Hover a node to highlight its
        neighbours, drag it to pin it (double click unpins), Ctrl and scroll zooms.
      </p>
    </web-demo>

    <web-demo title="Static layout with your own positions and link labels" [code]="staticCode" [ts]="staticTs">
      <tng-network-graph [nodes]="servers" [links]="traffic" layout="static" [directed]="true" [height]="300" ariaLabel="Network topology" />
    </web-demo>

    <web-demo title="Two thousand nodes on a canvas" [code]="bigCode" [ts]="bigTs">
      <div class="row">
        <button tng-button size="sm" variant="outline" type="button" (click)="regenerate()">Generate again</button>
        <span class="muted">{{ big().nodes.length }} nodes, {{ big().links.length }} links. Layout {{ layoutDone() ? 'finished' : 'running' }}.</span>
      </div>
      <tng-network-graph
        [nodes]="big().nodes"
        [links]="big().links"
        [showMinimap]="true"
        [height]="460"
        wheelZoom="ctrl"
        ariaLabel="Random graph with two thousand nodes"
        (layoutEnd)="layoutDone.set(true)"
      />
    </web-demo>

    <web-demo title="Several selections, pinned nodes and the methods" [code]="methodsCode" [ts]="methodsTs">
      <div class="row">
        <button tng-button size="sm" variant="outline" type="button" (click)="graph().fit()">Fit</button>
        <button tng-button size="sm" variant="outline" type="button" (click)="graph().reheat()">Shake layout</button>
        <button tng-button size="sm" variant="outline" type="button" (click)="graph().focusNode('Rae')">Go to Rae</button>
        <button tng-button size="sm" variant="outline" type="button" (click)="many.set([])">Clear selection</button>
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
        ariaLabel="Mentoring, multiple selection"
      />
      <p class="muted">{{ many().length }} selected. Last pinned: {{ moved() ? moved()!.node.id + ' at ' + round(moved()!.x) + ', ' + round(moved()!.y) : 'none yet' }}.</p>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The graph is one tab stop. Arrow keys walk along links to the connected node that lies in that direction; Page Up, Page Down, Home and End visit every node, so unconnected nodes are reachable too. Enter or Space selects, <kbd>+</kbd> and <kbd>-</kbd> zoom, <kbd>0</kbd> fits the view, <kbd>P</kbd> pins or unpins, Alt with the arrows pans, Escape clears the selection.</li>
      <li>Every move is announced in a live region, for example <em>Ada, group Engineering, 3 connections: Bo, Cy, Di</em>. A table that lists each node, its group and the nodes it links to (and from, for directed links) is always in the page for screen readers; <code>tableVisible</code> shows it on screen.</li>
      <li>Colour is never the only cue: each group also has its own shape, shown in the legend, and selected, searched and focused nodes get outlines.</li>
      <li>The wheel only zooms with Ctrl (or a trackpad pinch), so the page keeps scrolling; <code>wheelZoom="always"</code> changes that. On touch one finger drags a node or the background and two fingers pinch, so a tall graph can trap a swipe: keep it shorter than the screen.</li>
      <li>With <code>prefers-reduced-motion</code> (or <code>[animate]="false"</code>) the layout is settled at once instead of animating. Colours come from the <code>--tng-*</code> tokens and the visualisation palette, so dark mode follows the theme.</li>
      <li>Every text is replaceable through the <code>texts</code> input.</li>
    </ul>

    <h2>Notes</h2>
    <ul>
      <li>Duplicate node ids keep the first node, links to unknown nodes are ignored and a link from a node to itself is drawn as a small loop.</li>
      <li>The layout runs a few steps per frame and stops when it has cooled down. Repulsion is computed on a grid, so it grows about linearly with the number of nodes. The pure helpers (<code>tngGraphBuild</code>, <code>tngGraphCreateSim</code>, <code>tngGraphTick</code>, <code>tngGraphSettle</code> and others) are exported, so you can lay a graph out on the server or in a worker.</li>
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
