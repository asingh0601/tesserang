import { Component, signal } from '@angular/core';
import { TngButton, TngTree, TngTreeNode } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './tree-page.en.json';

registerEn('tree', en);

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
  imports: [TngTree, TngButton, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'tree.title' | t }}</h1>
    <p class="lead">{{ 'tree.lead' | t }}</p>

    <web-demo [title]="'tree.demos.single.title' | t" [code]="singleCode">
      <div class="box">
        <div class="bar">
          <button tng-button size="sm" variant="outline" (click)="tree.expandAll()">{{ 'tree.demos.single.expandAll' | t }}</button>
          <button tng-button size="sm" variant="outline" (click)="tree.collapseAll()">{{ 'tree.demos.single.collapseAll' | t }}</button>
        </div>
        <tng-tree #tree [value]="nodes" selectionMode="single" [(selection)]="single" [ariaLabel]="'tree.demos.single.ariaLabel' | t" />
        <p class="out">{{ 'tree.demos.single.selected' | t: { label: selectedLabel() ?? ('tree.none' | t) } }}</p>
      </div>
    </web-demo>

    <web-demo [title]="'tree.demos.checkbox.title' | t" [code]="checkCode">
      <div class="box">
        <tng-tree [value]="nodes2" selectionMode="checkbox" [(selection)]="checked" [ariaLabel]="'tree.demos.checkbox.ariaLabel' | t" />
        <p class="out">{{ 'tree.demos.checkbox.checked' | t: { count: checkedCount() } }}</p>
      </div>
    </web-demo>

    <web-demo [title]="'tree.demos.template.title' | t" [code]="templateCode">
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

  protected selectedLabel(): string | null {
    const s = this.single();
    return s && !Array.isArray(s) ? s.label : null;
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
