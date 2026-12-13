import { Component, signal, viewChild } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngFlowConnection, TngFlowEdge, TngFlowEditor, TngFlowNode, TngFlowSelection, tngLayoutFlow } from 'tesserang/diagrams';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './flow-editor-page.en.json';

registerEn('flow-editor', en);

interface StepData {
  kind: 'text' | 'number';
  owner: string;
}

@Component({
  imports: [TngFlowEditor, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'flow-editor.title' | t }}</h1>
    <p class="lead" [tHtml]="'flow-editor.lead'"></p>

    <web-demo [title]="'flow-editor.demos.approval.title' | t" [code]="basicCode" [ts]="basicTs">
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
        {{ 'flow-editor.demos.approval.status' | t: { nodes: nodes().length, edges: edges().length, selNodes: selection().nodes.length, selEdges: selection().edges.length, last: log() || ('flow-editor.demos.approval.none' | t) } }}
      </p>
    </web-demo>

    <web-demo [title]="'flow-editor.demos.custom.title' | t" [code]="customCode" [ts]="customTs">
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

    <web-demo [title]="'flow-editor.demos.layout.title' | t" [code]="layoutCode" [ts]="layoutTs">
      <div class="bar">
        <button tng-button variant="outline" size="sm" (click)="arrange('LR')">{{ 'flow-editor.demos.layout.leftToRight' | t }}</button>
        <button tng-button variant="outline" size="sm" (click)="arrange('TB')">{{ 'flow-editor.demos.layout.topToBottom' | t }}</button>
        <button tng-button variant="outline" size="sm" (click)="shuffle()">{{ 'flow-editor.demos.layout.scramble' | t }}</button>
      </div>
      <tng-flow-editor #ro class="demo" [(nodes)]="pipeline" [edges]="pipelineEdges" [readonly]="true" [minimap]="true" ariaLabel="Build pipeline" />
    </web-demo>

    <web-demo [title]="'flow-editor.demos.valid.title' | t" [code]="validCode" [ts]="validTs">
      <tng-flow-editor class="demo" [(nodes)]="typed" [(edges)]="typedEdges" [isValidConnection]="rule" ariaLabel="Typed connections" (connect)="note.set('flow-editor.demos.valid.connected')" />
      <p class="status" aria-live="polite">{{ 'flow-editor.demos.valid.rule' | t }} {{ note() ? (note() | t) : '' }}</p>
    </web-demo>

    <h2>{{ 'flow-editor.interaction.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'flow-editor.interaction.pan'"></li>
      <li [tHtml]="'flow-editor.interaction.zoom'"></li>
      <li [tHtml]="'flow-editor.interaction.select'"></li>
      <li [tHtml]="'flow-editor.interaction.move'"></li>
      <li [tHtml]="'flow-editor.interaction.connect'"></li>
      <li [tHtml]="'flow-editor.interaction.edit'"></li>
    </ul>

    <h2>{{ 'flow-editor.keyboard.heading' | t }}</h2>
    <p [tHtml]="'flow-editor.keyboard.body'"></p>

    <h2>{{ 'flow-editor.layoutHelper.heading' | t }}</h2>
    <p [tHtml]="'flow-editor.layoutHelper.body'"></p>

    <h2>{{ 'flow-editor.large.heading' | t }}</h2>
    <p [tHtml]="'flow-editor.large.body'"></p>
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
  protected readonly log = signal('');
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
