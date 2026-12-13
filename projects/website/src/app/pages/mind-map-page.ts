import { Component, signal } from '@angular/core';
import { TngMindMap, TngMindNode } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngMindMap, DemoBlock],
  template: `
    <h1>Mind map</h1>
    <p class="lead">
      A branching map of ideas around a centre. Expand and collapse branches, pan and zoom, and edit in place with the keyboard or
      the mouse: rename, add, delete, drag a node onto another to move it, undo and redo.
    </p>

    <web-demo title="Editable map, balanced around the centre" [code]="editCode" [ts]="editTs">
      <div class="full">
        <tng-mind-map [(root)]="plan" [height]="480" (nodeSelect)="selected.set($event.text)" />
        <p class="muted">Selected: <code>{{ selected() }}</code>. Top-level branches: <code>{{ branches() }}</code></p>
      </div>
    </web-demo>

    <web-demo title="One-sided and read-only" [code]="sideCode" [ts]="sideTs">
      <div class="full"><tng-mind-map [root]="outline" mode="right" [readonly]="true" [height]="360" [labels]="{ tree: 'Course outline' }" /></div>
    </web-demo>

    <h2>Keys</h2>
    <p class="muted">Focus a node (Tab into the map, or click one), then:</p>
    <ul class="notes">
      <li><b>Arrow keys</b> walk the tree: Up and Down between siblings; the key that points away from the centre opens a collapsed node and then enters its children; the other one collapses, then goes to the parent. Home selects the centre.</li>
      <li><b>F2</b> or double click renames; Enter saves, Escape cancels. <b>Tab</b> adds a child, <b>Enter</b> adds a sibling (a child on the centre), <b>Delete</b> removes a branch (never the centre).</li>
      <li><b>Space</b> collapses or expands. <b>Ctrl+Up and Ctrl+Down</b> move a node among its siblings, <b>Ctrl+arrow away from the centre</b> makes it a child of the sibling before it, <b>Ctrl+arrow toward the centre</b> lifts it out to the parent's level. Dragging a node onto another moves it there with the mouse.</li>
      <li><b>Ctrl+Z</b> undoes, <b>Ctrl+Shift+Z</b> or <b>Ctrl+Y</b> redoes. <b>+</b>, <b>-</b> and <b>0</b> zoom and fit; so do the buttons and the wheel (set <code>[wheelZoom]="false"</code> to keep page scrolling).</li>
      <li><b>Escape</b> moves focus to the toolbar, so keyboard users can leave the map forward: Tab is used for adding children while editing is on. Shift+Tab leaves backward.</li>
    </ul>

    <h2>Accessibility</h2>
    <ul class="notes">
      <li>The map is an ARIA <code>tree</code>; each idea is a <code>treeitem</code> with level, position, size, <code>aria-expanded</code> and <code>aria-selected</code>. One node is in the tab order.</li>
      <li>Every change (add, rename, remove, move, expand, collapse, undo, redo) is announced in a polite live region; all texts can be replaced with <code>[labels]</code>.</li>
      <li>Touch: one finger pans (nodes cannot be dragged on touch; use the keys or a mouse to move them). The map is fitted to its box on load and when the box is resized, so it fills a 390 px screen.</li>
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
  protected readonly selected = signal('none');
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
