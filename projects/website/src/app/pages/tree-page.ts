import { Component, signal } from '@angular/core';
import { TngButton, TngTree, TngTreeNode } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

function files(): TngTreeNode[] {
  return [
    {
      label: 'src',
      icon: 'folder',
      expanded: true,
      children: [
        { label: 'app', icon: 'folder', children: [{ label: 'app.ts', icon: 'file' }, { label: 'app.html', icon: 'file' }] },
        { label: 'main.ts', icon: 'file' },
        { label: 'styles.scss', icon: 'file' },
      ],
    },
    { label: 'docs', icon: 'folder', children: [{ label: 'guide.md', icon: 'file' }, { label: 'api.md', icon: 'file' }] },
    { label: 'package.json', icon: 'file' },
    { label: 'locked.txt', icon: 'file', disabled: true },
  ];
}

@Component({
  imports: [TngTree, TngButton, DemoBlock],
  template: `
    <h1>Tree</h1>
    <p class="lead">
      Hierarchical data with expand and collapse, single, multiple or checkbox selection (parents show a partial state) and
      full keyboard support: up and down, Right to expand, Left to collapse or go to the parent, Home, End, Enter or Space,
      and * to expand siblings.
    </p>

    <web-demo title="Single selection" [code]="singleCode">
      <div class="box">
        <div class="bar">
          <button tng-button size="sm" variant="outline" (click)="tree.expandAll()">Expand all</button>
          <button tng-button size="sm" variant="outline" (click)="tree.collapseAll()">Collapse all</button>
        </div>
        <tng-tree #tree [value]="nodes" selectionMode="single" [(selection)]="single" ariaLabel="Project files" />
        <p class="out">Selected: {{ selectedLabel() }}</p>
      </div>
    </web-demo>

    <web-demo title="Checkbox selection" [code]="checkCode">
      <div class="box">
        <tng-tree [value]="nodes2" selectionMode="checkbox" [(selection)]="checked" ariaLabel="Choose files" />
        <p class="out">Checked: {{ checkedCount() }}</p>
      </div>
    </web-demo>

    <web-demo title="Custom node template" [code]="templateCode">
      <div class="box">
        <tng-tree [value]="nodes3">
          <ng-template #node let-node>
            <strong>{{ node.label }}</strong>
            @if (node.children) {
              <span class="count">{{ node.children.length }}</span>
            }
          </ng-template>
        </tng-tree>
      </div>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Member</th><th>Description</th></tr></thead>
      <tbody>
        <tr><td>value</td><td>TngTreeNode[]: label, icon, children, expanded, selectable, disabled, data, key</td></tr>
        <tr><td>selectionMode</td><td>null (default, clicking toggles expansion) | 'single' | 'multiple' | 'checkbox'</td></tr>
        <tr><td>[(selection)]</td><td>The node (single) or an array of nodes (multiple, checkbox). In checkbox mode a parent is in the array when all its children are.</td></tr>
        <tr><td>expand(node), collapse(node), toggle(node), expandAll(), collapseAll()</td><td>Methods.</td></tr>
        <tr><td>nodeExpand, nodeCollapse, nodeSelect, nodeUnselect</td><td>Outputs, each with the node.</td></tr>
        <tr><td>ariaLabel, emptyMessage</td><td>Tree label, text when there are no nodes.</td></tr>
        <tr><td>&lt;ng-template #node let-node&gt;</td><td>Replaces a node's content.</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .box { width: 100%; max-width: 26rem; }
    .bar { display: flex; gap: 0.5rem; margin-bottom: 0.5rem; }
    .out { color: var(--tng-text-muted); margin: 0.6rem 0 0; }
    .count { margin-left: 0.4rem; padding: 0 0.45rem; border-radius: 999px; background: var(--tng-surface-raised); color: var(--tng-text-muted); font-size: 0.8rem; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class TreePage {
  protected readonly nodes = files();
  protected readonly nodes2 = files();
  protected readonly nodes3 = files();
  protected readonly single = signal<TngTreeNode | TngTreeNode[] | null>(null);
  protected readonly checked = signal<TngTreeNode | TngTreeNode[] | null>([]);

  protected selectedLabel(): string {
    const s = this.single();
    return s && !Array.isArray(s) ? s.label : 'none';
  }
  protected checkedCount(): number {
    const c = this.checked();
    return Array.isArray(c) ? c.filter((n) => !n.children).length : 0;
  }

  protected readonly singleCode = `<tng-tree #tree [value]="nodes" selectionMode="single" [(selection)]="selected" ariaLabel="Project files" />

nodes: TngTreeNode[] = [
  { label: 'src', icon: 'folder', expanded: true, children: [{ label: 'main.ts', icon: 'file' }] },
  { label: 'package.json', icon: 'file' },
];`;
  protected readonly checkCode = `<tng-tree [value]="nodes" selectionMode="checkbox" [(selection)]="checked" />`;
  protected readonly templateCode = `<tng-tree [value]="nodes">
  <ng-template #node let-node>
    <strong>{{ node.label }}</strong>
    @if (node.children) { <span>{{ node.children.length }}</span> }
  </ng-template>
</tng-tree>`;
}
