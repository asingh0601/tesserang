import { Component, signal } from '@angular/core';
import { TngMindMap, TngMindNode } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './mind-map-page.en.json';

registerEn('mind-map', en);

@Component({
  imports: [TngMindMap, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'mind-map.title' | t }}</h1>
    <p class="lead">{{ 'mind-map.lead' | t }}</p>

    <web-demo [title]="'mind-map.demos.edit.title' | t" [code]="editCode" [ts]="editTs">
      <div class="full">
        <tng-mind-map [(root)]="plan" [height]="480" (nodeSelect)="selected.set($event.text)" />
        <p class="muted">{{ 'mind-map.demos.edit.selected' | t }} <code>{{ selected() ?? ('mind-map.none' | t) }}</code>. {{ 'mind-map.demos.edit.branches' | t }} <code>{{ branches() }}</code></p>
      </div>
    </web-demo>

    <web-demo [title]="'mind-map.demos.side.title' | t" [code]="sideCode" [ts]="sideTs">
      <div class="full"><tng-mind-map [root]="outline" mode="right" [readonly]="true" [height]="360" [labels]="{ tree: 'Course outline' }" /></div>
    </web-demo>

    <h2>{{ 'mind-map.keys.heading' | t }}</h2>
    <p class="muted">{{ 'mind-map.keys.intro' | t }}</p>
    <ul class="notes">
      <li [tHtml]="'mind-map.keys.arrows'"></li>
      <li [tHtml]="'mind-map.keys.edit'"></li>
      <li [tHtml]="'mind-map.keys.move'"></li>
      <li [tHtml]="'mind-map.keys.undoZoom'"></li>
      <li [tHtml]="'mind-map.keys.escape'"></li>
    </ul>

    <h2>{{ 'mind-map.accessibility.heading' | t }}</h2>
    <ul class="notes">
      <li [tHtml]="'mind-map.accessibility.tree'"></li>
      <li [tHtml]="'mind-map.accessibility.live'"></li>
      <li>{{ 'mind-map.accessibility.touch' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0.25rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .full { width: 100%; min-width: 0; }
    .muted { color: var(--tng-text-muted); margin: 0.5rem 0 0; }
    .notes { padding-left: 1.25rem; line-height: 1.6; }
    .notes li { margin-bottom: 0.4rem; }
  `,
})
export class MindMapPage {
  protected readonly selected = signal<string | null>(null);
  protected readonly plan = signal<TngMindNode>({
    id: 'launch',
    text: 'Product launch',
    children: [
      { id: 'mk', text: 'Marketing', children: [{ id: 'mk1', text: 'Landing page' }, { id: 'mk2', text: 'Launch email' }, { id: 'mk3', text: 'Social posts' }] },
      { id: 'pr', text: 'Product', children: [{ id: 'pr1', text: 'Final QA' }, { id: 'pr2', text: 'Release notes' }] },
      { id: 'op', text: 'Operations', children: [{ id: 'op1', text: 'Support training' }, { id: 'op2', text: 'Status page' }, { id: 'op3', text: 'On-call rota' }] },
      { id: 'lg', text: 'Legal', children: [{ id: 'lg1', text: 'Terms update' }] },
      { id: 'fi', text: 'Pricing and billing' },
    ],
  });

  protected branches(): string {
    return (this.plan().children ?? []).map((c) => c.text).join(', ');
  }

  protected readonly outline: TngMindNode = {
    id: 'c',
    text: 'Learn Angular',
    children: [
      { id: 'a', text: 'Basics', children: [{ id: 'a1', text: 'Components' }, { id: 'a2', text: 'Templates' }, { id: 'a3', text: 'Signals' }] },
      { id: 'b', text: 'Routing', children: [{ id: 'b1', text: 'Lazy loading' }, { id: 'b2', text: 'Guards' }] },
      { id: 'd', text: 'Forms', collapsed: true, children: [{ id: 'd1', text: 'Reactive forms' }, { id: 'd2', text: 'Signal forms' }] },
      { id: 'e', text: 'Testing' },
    ],
  };

  protected readonly editCode = `<tng-mind-map [(root)]="plan" [height]="480" (nodeSelect)="selected.set($event.text)" />`;
  protected readonly editTs = `import { TngMindMap, TngMindNode } from 'tesserang/viz';

@Component({ imports: [TngMindMap], /* ... */ })
export class Demo {
  selected = signal('none');
  plan = signal<TngMindNode>({
    id: 'launch',
    text: 'Product launch',
    children: [
      { id: 'mk', text: 'Marketing', children: [{ id: 'mk1', text: 'Landing page' }] },
      { id: 'pr', text: 'Product', collapsed: true, children: [/* ... */] },
    ],
  });
}`;
  protected readonly sideCode = `<tng-mind-map [root]="outline" mode="right" [readonly]="true" [height]="360"
  [labels]="{ tree: 'Course outline' }" />`;
  protected readonly sideTs = `import { TngMindMap, TngMindNode } from 'tesserang/viz';

export class Demo {
  outline: TngMindNode = { id: 'c', text: 'Learn Angular', children: [/* ... */] };
}

// Helpers for working on the tree yourself (they never mutate): tngMindAddChild, tngMindRename,
// tngMindRemove, tngMindMove, tngMindSetCollapsed, tngMindFind, tngMindLayout`;
}
