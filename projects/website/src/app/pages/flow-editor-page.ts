import { Component, signal, viewChild } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngFlowConnection, TngFlowEdge, TngFlowEditor, TngFlowNode, TngFlowSelection, tngLayoutFlow } from 'tesserang/diagrams';
import { DemoBlock } from '../shared/demo-block';

interface StepData {
  kind: 'text' | 'number';
  owner: string;
}

@Component({
  imports: [TngFlowEditor, TngButton, DemoBlock],
  template: `
    <h1>Flow editor</h1>
    <p class="lead">
      Nodes and edges you can arrange and wire up: workflows, pipelines, state machines. Nodes are HTML, edges are SVG, and there is nothing
      to install besides the library. Drag the background to pan, hold <kbd>Ctrl</kbd> and scroll or pinch to zoom, drag from a dot on the
      right of a node to a dot on the left of another to connect them.
    </p>

    <web-demo title="Approval workflow" [code]="basicCode" [ts]="basicTs">
      <tng-flow-editor
        class="demo"
        [(nodes)]="nodes"
        [(edges)]="edges"
        [minimap]="true"
        [grid]="20"
        ariaLabel="Invoice approval workflow"
        (connect)="log.set('connect ' + $event.source + ' to ' + $event.target)"
        (nodeClick)="log.set('clicked ' + $event.label)"
        (selectionChange)="selection.set($event)"
      />
      <p class="status" aria-live="polite">
        {{ nodes().length }} nodes, {{ edges().length }} edges. Selected: {{ selection().nodes.length }} nodes, {{ selection().edges.length }} edges.
        Last event: {{ log() }}
      </p>
    </web-demo>

    <web-demo title="Custom node template" [code]="customCode" [ts]="customTs">
      <tng-flow-editor class="demo" [(nodes)]="steps" [(edges)]="stepEdges" defaultEdgeType="step" background="grid">
        <ng-template #node let-node let-selected="selected">
          <div class="step" [class.step--on]="selected">
            <span class="step__kind" [class.step__kind--num]="node.data.kind === 'number'">{{ node.data.kind }}</span>
            <strong>{{ node.label }}</strong>
            <small>{{ node.data.owner }}</small>
          </div>
        </ng-template>
      </tng-flow-editor>
    </web-demo>

    <web-demo title="Read only with automatic layout" [code]="layoutCode" [ts]="layoutTs">
      <div class="bar">
        <button tng-button variant="outline" size="sm" (click)="arrange('LR')">Left to right</button>
        <button tng-button variant="outline" size="sm" (click)="arrange('TB')">Top to bottom</button>
        <button tng-button variant="outline" size="sm" (click)="shuffle()">Scramble</button>
      </div>
      <tng-flow-editor #ro class="demo" [(nodes)]="pipeline" [edges]="pipelineEdges" [readonly]="true" [minimap]="true" ariaLabel="Build pipeline" />
    </web-demo>

    <web-demo title="Validating connections" [code]="validCode" [ts]="validTs">
      <tng-flow-editor class="demo" [(nodes)]="typed" [(edges)]="typedEdges" [isValidConnection]="rule" ariaLabel="Typed connections" (connect)="note.set('Connected.')" />
      <p class="status" aria-live="polite">Rule: text goes to text, numbers to numbers, and an input takes one edge. {{ note() }}</p>
    </web-demo>

    <h2>Interaction</h2>
    <ul>
      <li><strong>Pan:</strong> drag the background, hold <kbd>Space</kbd> and drag anywhere, or use two fingers on a touch screen.</li>
      <li><strong>Zoom:</strong> <kbd>Ctrl</kbd> and the wheel (around the pointer), pinch, the plus and minus buttons, or <kbd>+</kbd> and <kbd>-</kbd>. <code>minZoom</code> and <code>maxZoom</code> set the limits.</li>
      <li><strong>Select:</strong> click a node or an edge. <kbd>Ctrl</kbd> or <kbd>Shift</kbd> click adds to the selection; <kbd>Shift</kbd> and drag on the background selects with a box. <kbd>Ctrl</kbd>+<kbd>A</kbd> selects all.</li>
      <li><strong>Move:</strong> drag a node (the whole selection moves). <code>grid</code> snaps to a size.</li>
      <li><strong>Connect:</strong> drag from a port to a port. Dropping on the body of a node uses its first port that accepts the connection. Invalid targets turn red.</li>
      <li><strong>Edit:</strong> <kbd>Delete</kbd> removes the selection, <kbd>Ctrl</kbd>+<kbd>Z</kbd> and <kbd>Ctrl</kbd>+<kbd>Y</kbd> undo and redo (<code>historyLimit</code> steps), <kbd>Ctrl</kbd>+<kbd>D</kbd> duplicates, <kbd>Ctrl</kbd>+<kbd>C</kbd> and <kbd>Ctrl</kbd>+<kbd>V</kbd> copy and paste.</li>
    </ul>

    <h2>Keyboard and screen readers</h2>
    <p>
      Every node is a tab stop with a name. With a node focused, the arrow keys move it by the grid step (10 without a grid; hold <kbd>Shift</kbd> for five times
      that) and <kbd>Space</kbd> toggles its selection. <kbd>Enter</kbd> starts a connection: <kbd>Tab</kbd> and <kbd>Shift</kbd>+<kbd>Tab</kbd> walk through the nodes that
      accept it (the target is outlined and a preview line is drawn), <kbd>Enter</kbd> connects and <kbd>Escape</kbd> cancels. <kbd>E</kbd> selects the next edge of the node so that
      <kbd>Delete</kbd> can remove it. On the canvas itself the arrows pan. Every action is announced in a polite live region, and all texts can be replaced with the
      <code>labels</code> input. With <code>readonly</code> or after locking from the controls, editing keys do nothing but panning, zooming and selecting remain.
    </p>

    <h2>Layout helper</h2>
    <p>
      <code>tngLayoutFlow(nodes, edges, options)</code> returns the nodes with new positions: a layered layout, left to right by default (also
      <code>RL</code>, <code>TB</code> and <code>BT</code>). Cycles are broken by reversing the edges that close them (the pipeline above has one), each layer is ordered to
      reduce crossings, and the input is not changed. The editor also has <code>autoLayout(direction)</code>. The helpers <code>tngFlowEdgePath</code>,
      <code>tngFlowValidateConnection</code> and <code>tngFlowBoxSelect</code> are exported too.
    </p>

    <h2>Large diagrams</h2>
    <p>
      The canvas moves with a single CSS transform, nodes are positioned with transforms, and dragging recomputes only the edges whose end points moved. 500 nodes
      and 800 edges stay smooth. Edge ends come from the declared node size (the width and height, or the default), so node templates should fill their box
      rather than size themselves.
    </p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .demo { --tng-flow-height: 26rem; }
    .status { margin: 0.6rem 0 0; font-size: 0.85rem; color: var(--tng-text-muted); }
    .bar { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.6rem; }
    .step { display: flex; flex-direction: column; justify-content: center; gap: 0.1rem; height: 100%; padding: 0 0.8rem; border-radius: inherit; }
    .step--on { background: color-mix(in srgb, var(--tng-primary) 10%, transparent); }
    .step small { color: var(--tng-text-muted); }
    .step__kind { align-self: flex-start; padding: 0 0.4rem; border-radius: 999px; font-size: 0.65rem; text-transform: uppercase; letter-spacing: 0.04em; font-weight: 700; background: color-mix(in srgb, var(--tng-success) 22%, transparent); color: var(--tng-text); }
    .step__kind--num { background: color-mix(in srgb, var(--tng-warning) 26%, transparent); }
    @media (max-width: 480px) { .demo { --tng-flow-height: 22rem; } }
  `,
})
export class FlowEditorPage {
  protected readonly ro = viewChild<TngFlowEditor>('ro');
  protected readonly log = signal('none yet');
  protected readonly note = signal('');
  protected readonly selection = signal<TngFlowSelection>({ nodes: [], edges: [] });

  protected readonly nodes = signal<TngFlowNode[]>([
    { id: 'submit', x: 0, y: 120, label: 'Invoice submitted', icon: 'file', type: 'input' },
    { id: 'check', x: 280, y: 120, label: 'Amount over 5,000?', icon: 'zap', ports: { inputs: [{ id: 'in' }], outputs: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }] } },
    { id: 'manager', x: 580, y: 20, label: 'Manager approval', icon: 'user' },
    { id: 'auto', x: 580, y: 240, label: 'Auto approve', icon: 'check' },
    { id: 'pay', x: 880, y: 130, label: 'Schedule payment', icon: 'download', type: 'output' },
  ]);
  protected readonly edges = signal<TngFlowEdge[]>([
    { id: 'e1', source: 'submit', target: 'check', type: 'bezier' },
    { id: 'e2', source: 'check', sourcePort: 'yes', target: 'manager', label: 'Yes', type: 'bezier' },
    { id: 'e3', source: 'check', sourcePort: 'no', target: 'auto', label: 'No', type: 'bezier' },
    { id: 'e4', source: 'manager', target: 'pay', type: 'bezier', animated: true },
    { id: 'e5', source: 'auto', target: 'pay', type: 'bezier' },
  ]);

  protected readonly steps = signal<TngFlowNode<StepData>[]>([
    { id: 'name', x: 0, y: 20, width: 170, height: 76, label: 'Customer name', data: { kind: 'text', owner: 'Sales' }, type: 'input' },
    { id: 'qty', x: 0, y: 150, width: 170, height: 76, label: 'Quantity', data: { kind: 'number', owner: 'Sales' }, type: 'input' },
    { id: 'price', x: 260, y: 150, width: 170, height: 76, label: 'Unit price', data: { kind: 'number', owner: 'Finance' } },
    { id: 'total', x: 520, y: 90, width: 170, height: 76, label: 'Order total', data: { kind: 'number', owner: 'Finance' }, type: 'output' },
  ]);
  protected readonly stepEdges = signal<TngFlowEdge[]>([
    { id: 's1', source: 'qty', target: 'price', type: 'step' },
    { id: 's2', source: 'price', target: 'total', type: 'step', label: 'x quantity' },
  ]);

  protected readonly pipeline = signal<TngFlowNode[]>(this.scrambled());
  protected readonly pipelineEdges: TngFlowEdge[] = [
    ['checkout', 'install'],
    ['install', 'lint'],
    ['install', 'build'],
    ['install', 'test'],
    ['lint', 'package'],
    ['build', 'package'],
    ['test', 'package'],
    ['package', 'deploy'],
    ['deploy', 'smoke'],
    ['smoke', 'build'],
  ].map(([source, target], i) => ({ id: 'p' + i, source, target, type: 'bezier' as const }));

  protected readonly typed = signal<TngFlowNode[]>([
    { id: 't1', x: 0, y: 10, label: 'Title', icon: 'file', type: 'input', ports: { outputs: [{ id: 'text', label: 'text' }] } },
    { id: 't2', x: 0, y: 130, label: 'Page count', icon: 'grid', type: 'input', ports: { outputs: [{ id: 'number', label: 'number' }] } },
    {
      id: 't3',
      x: 330,
      y: 60,
      width: 200,
      label: 'Label printer',
      icon: 'sliders',
      type: 'output',
      ports: { inputs: [{ id: 'text', label: 'text' }, { id: 'number', label: 'number' }] },
    },
  ]);
  protected readonly typedEdges = signal<TngFlowEdge[]>([]);

  protected readonly rule = (c: TngFlowConnection, ctx: { edges: readonly TngFlowEdge[] }): boolean =>
    c.sourcePort === c.targetPort && !ctx.edges.some((e) => e.target === c.target && e.targetPort === c.targetPort);

  private scrambled(): TngFlowNode[] {
    const ids = ['checkout', 'install', 'lint', 'build', 'test', 'package', 'deploy', 'smoke'];
    return ids.map((id, i) => ({ id, label: id[0].toUpperCase() + id.slice(1), x: (i * 197) % 560, y: (i * 131) % 330 }));
  }

  protected arrange(direction: 'LR' | 'TB'): void {
    this.pipeline.set(tngLayoutFlow(this.pipeline(), this.pipelineEdges, { direction }));
    queueMicrotask(() => this.ro()?.fitView());
  }

  protected shuffle(): void {
    this.pipeline.set(this.scrambled());
    queueMicrotask(() => this.ro()?.fitView());
  }

  protected readonly basicCode = `<tng-flow-editor
  [(nodes)]="nodes"
  [(edges)]="edges"
  [minimap]="true"
  [grid]="20"
  ariaLabel="Invoice approval workflow"
  (connect)="log.set('connect ' + $event.source + ' to ' + $event.target)"
  (nodeClick)="log.set('clicked ' + $event.label)"
  (selectionChange)="selection.set($event)"
/>`;
  protected readonly basicTs = `import { signal } from '@angular/core';
import { TngFlowEdge, TngFlowEditor, TngFlowNode } from 'tesserang/diagrams';

nodes = signal<TngFlowNode[]>([
  { id: 'submit', x: 0, y: 120, label: 'Invoice submitted', icon: 'file', type: 'input' },
  { id: 'check', x: 280, y: 120, label: 'Amount over 5,000?', icon: 'zap',
    ports: { inputs: [{ id: 'in' }], outputs: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }] } },
  { id: 'manager', x: 580, y: 20, label: 'Manager approval', icon: 'user' },
  { id: 'auto', x: 580, y: 240, label: 'Auto approve', icon: 'check' },
  { id: 'pay', x: 880, y: 130, label: 'Schedule payment', icon: 'download', type: 'output' },
]);
edges = signal<TngFlowEdge[]>([
  { id: 'e1', source: 'submit', target: 'check' },
  { id: 'e2', source: 'check', sourcePort: 'yes', target: 'manager', label: 'Yes' },
  { id: 'e3', source: 'check', sourcePort: 'no', target: 'auto', label: 'No' },
  { id: 'e4', source: 'manager', target: 'pay', animated: true },
  { id: 'e5', source: 'auto', target: 'pay' },
]);`;

  protected readonly customCode = `<tng-flow-editor [(nodes)]="steps" [(edges)]="edges" defaultEdgeType="step" background="grid">
  <ng-template #node let-node let-selected="selected">
    <div class="step" [class.step--on]="selected">
      <span class="step__kind">{{ node.data.kind }}</span>
      <strong>{{ node.label }}</strong>
      <small>{{ node.data.owner }}</small>
    </div>
  </ng-template>
</tng-flow-editor>`;
  protected readonly customTs = `// Ports are always drawn by the editor, the template only fills the box.
steps = signal<TngFlowNode<{ kind: string; owner: string }>[]>([
  { id: 'qty', x: 0, y: 150, width: 170, height: 76, label: 'Quantity',
    data: { kind: 'number', owner: 'Sales' }, type: 'input' },
  // ...
]);`;

  protected readonly layoutCode = `<button (click)="arrange('LR')">Left to right</button>
<button (click)="arrange('TB')">Top to bottom</button>
<tng-flow-editor #flow [(nodes)]="nodes" [edges]="edges" [readonly]="true" [minimap]="true" />`;
  protected readonly layoutTs = `import { tngLayoutFlow } from 'tesserang/diagrams';

arrange(direction: 'LR' | 'TB') {
  // Returns new nodes; the edges may contain cycles (smoke -> build here).
  this.nodes.set(tngLayoutFlow(this.nodes(), this.edges, { direction }));
  queueMicrotask(() => this.flow().fitView());
}`;

  protected readonly validCode = `<tng-flow-editor [(nodes)]="nodes" [(edges)]="edges" [isValidConnection]="rule" />`;
  protected readonly validTs = `import { TngFlowConnection, TngFlowEdge } from 'tesserang/diagrams';

// Self loops and duplicate edges are always refused; this adds two rules.
rule = (c: TngFlowConnection, ctx: { edges: readonly TngFlowEdge[] }) =>
  c.sourcePort === c.targetPort &&
  !ctx.edges.some((e) => e.target === c.target && e.targetPort === c.targetPort);`;
}
