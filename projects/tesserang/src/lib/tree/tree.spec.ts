import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngTree, TngTreeNode, TngTreeSelectionMode } from './tree';

function sample(): TngTreeNode[] {
  return [
    {
      label: 'src',
      expanded: true,
      children: [
        { label: 'app.ts' },
        { label: 'lib', children: [{ label: 'a.ts' }, { label: 'b.ts', disabled: true }, { label: 'c.ts', selectable: false }] },
        { label: 'main.ts' },
      ],
    },
    { label: 'docs', children: [{ label: 'readme.md' }] },
    { label: 'LICENSE' },
  ];
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTree],
  template: `
    <tng-tree
      [value]="nodes()"
      [selectionMode]="mode()"
      [(selection)]="sel"
      [ariaLabel]="'Project files'"
      [emptyMessage]="empty()"
      (nodeExpand)="log.push('expand:' + $event.label)"
      (nodeCollapse)="log.push('collapse:' + $event.label)"
      (nodeSelect)="log.push('select:' + $event.label)"
      (nodeUnselect)="log.push('unselect:' + $event.label)"
    />
  `,
})
class Host {
  tree = viewChild.required(TngTree);
  nodes = signal<TngTreeNode[]>(sample());
  mode = signal<TngTreeSelectionMode | null>(null);
  sel = signal<TngTreeNode | TngTreeNode[] | null>(null);
  empty = signal('No items');
  log: string[] = [];
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTree],
  template: `
    <tng-tree [value]="nodes">
      <ng-template #node let-node let-level="level"><b class="custom">{{ level }}:{{ node.label }}</b></ng-template>
    </tng-tree>
  `,
})
class TemplateHost {
  nodes: TngTreeNode[] = [{ label: 'root', expanded: true, children: [{ label: 'kid' }] }];
}

describe('TngTree', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host, TemplateHost] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const root = (fx: Fx) => fx.nativeElement as HTMLElement;
  const rows = (fx: Fx) => Array.from(root(fx).querySelectorAll<HTMLElement>('[role=treeitem]'));
  const labels = (fx: Fx) => rows(fx).map((r) => r.querySelector('.tng-tree__label')!.textContent);
  const row = (fx: Fx, label: string) => rows(fx).find((r) => r.querySelector('.tng-tree__label')!.textContent === label)!;
  async function flush(fx: Fx) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }
  async function key(fx: Fx, el: HTMLElement, k: string) {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    await flush(fx);
    return ev;
  }
  async function click(fx: Fx, el: HTMLElement) {
    el.click();
    await flush(fx);
  }
  afterEach(() => document.body.replaceChildren());

  describe('structure and ARIA', () => {
    it('renders a tree with only the expanded branches visible', async () => {
      const fx = await render();
      expect(root(fx).querySelector('[role=tree]')!.getAttribute('aria-label')).toBe('Project files');
      expect(labels(fx)).toEqual(['src', 'app.ts', 'lib', 'main.ts', 'docs', 'LICENSE']);
    });

    it('sets aria-level, aria-setsize, aria-posinset and aria-expanded (parents only)', async () => {
      const fx = await render();
      const src = row(fx, 'src');
      expect(src.getAttribute('aria-level')).toBe('1');
      expect(src.getAttribute('aria-setsize')).toBe('3');
      expect(src.getAttribute('aria-posinset')).toBe('1');
      expect(src.getAttribute('aria-expanded')).toBe('true');
      expect(row(fx, 'docs').getAttribute('aria-expanded')).toBe('false');
      expect(row(fx, 'LICENSE').hasAttribute('aria-expanded')).toBe(false);
      expect(row(fx, 'lib').getAttribute('aria-level')).toBe('2');
      expect(row(fx, 'main.ts').getAttribute('aria-posinset')).toBe('3');
      expect(row(fx, 'main.ts').getAttribute('aria-setsize')).toBe('3');
    });

    it('no selection mode: no aria-selected, aria-checked or multiselectable', async () => {
      const fx = await render();
      expect(row(fx, 'src').hasAttribute('aria-selected')).toBe(false);
      expect(row(fx, 'src').hasAttribute('aria-checked')).toBe(false);
      expect(root(fx).querySelector('[role=tree]')!.hasAttribute('aria-multiselectable')).toBe(false);
    });

    it('roving tabindex: exactly one row is tabbable, the first by default', async () => {
      const fx = await render();
      expect(rows(fx).filter((r) => r.tabIndex === 0)).toEqual([rows(fx)[0]]);
    });

    it('custom node template receives the node and its level', async () => {
      const fx = TestBed.createComponent(TemplateHost);
      fx.detectChanges();
      const t = Array.from((fx.nativeElement as HTMLElement).querySelectorAll('.custom')).map((e) => e.textContent);
      expect(t).toEqual(['0:root', '1:kid']);
      expect((fx.nativeElement as HTMLElement).querySelector('.tng-tree__label')).toBeNull();
    });
  });

  describe('expansion', () => {
    it('without a selection mode clicking a parent row toggles it and emits', async () => {
      const fx = await render();
      await click(fx, row(fx, 'docs'));
      expect(labels(fx)).toContain('readme.md');
      expect(row(fx, 'docs').getAttribute('aria-expanded')).toBe('true');
      await click(fx, row(fx, 'docs'));
      expect(labels(fx)).not.toContain('readme.md');
      expect(fx.componentInstance.log).toEqual(['expand:docs', 'collapse:docs']);
    });

    it('the chevron toggles without selecting', async () => {
      const fx = await render();
      fx.componentInstance.mode.set('single');
      await flush(fx);
      await click(fx, row(fx, 'docs').querySelector<HTMLElement>('.tng-tree__toggle')!);
      expect(labels(fx)).toContain('readme.md');
      expect(fx.componentInstance.sel()).toBeNull();
    });

    it('expandAll and collapseAll', async () => {
      const fx = await render();
      fx.componentInstance.tree().expandAll();
      await flush(fx);
      expect(labels(fx)).toContain('a.ts');
      expect(labels(fx)).toContain('readme.md');
      fx.componentInstance.tree().collapseAll();
      await flush(fx);
      expect(labels(fx)).toEqual(['src', 'docs', 'LICENSE']);
    });

    it('expand/collapse of a leaf or an already open node does nothing and does not emit', async () => {
      const fx = await render();
      const t = fx.componentInstance.tree();
      const nodes = fx.componentInstance.nodes();
      t.expand(nodes[2]);
      t.expand(nodes[0]);
      t.collapse(nodes[1]);
      expect(fx.componentInstance.log).toEqual([]);
    });
  });

  describe('keyboard', () => {
    it('ArrowDown and ArrowUp move focus between visible rows', async () => {
      const fx = await render();
      row(fx, 'src').focus();
      await key(fx, row(fx, 'src'), 'ArrowDown');
      expect(document.activeElement).toBe(row(fx, 'app.ts'));
      expect(row(fx, 'app.ts').tabIndex).toBe(0);
      expect(row(fx, 'src').tabIndex).toBe(-1);
      await key(fx, row(fx, 'app.ts'), 'ArrowUp');
      expect(document.activeElement).toBe(row(fx, 'src'));
      await key(fx, row(fx, 'src'), 'ArrowUp');
      expect(document.activeElement).toBe(row(fx, 'src'));
    });

    it('Home and End jump to the first and last visible row', async () => {
      const fx = await render();
      row(fx, 'app.ts').focus();
      await key(fx, row(fx, 'app.ts'), 'End');
      expect(document.activeElement).toBe(row(fx, 'LICENSE'));
      await key(fx, row(fx, 'LICENSE'), 'ArrowDown');
      expect(document.activeElement).toBe(row(fx, 'LICENSE'));
      await key(fx, row(fx, 'LICENSE'), 'Home');
      expect(document.activeElement).toBe(row(fx, 'src'));
    });

    it('ArrowRight expands, then moves to the first child; ArrowLeft collapses, then moves to the parent', async () => {
      const fx = await render();
      row(fx, 'docs').focus();
      await key(fx, row(fx, 'docs'), 'ArrowRight');
      expect(row(fx, 'docs').getAttribute('aria-expanded')).toBe('true');
      expect(document.activeElement).toBe(row(fx, 'docs'));
      await key(fx, row(fx, 'docs'), 'ArrowRight');
      expect(document.activeElement).toBe(row(fx, 'readme.md'));
      await key(fx, row(fx, 'readme.md'), 'ArrowLeft');
      expect(document.activeElement).toBe(row(fx, 'docs'));
      await key(fx, row(fx, 'docs'), 'ArrowLeft');
      expect(row(fx, 'docs').getAttribute('aria-expanded')).toBe('false');
      await key(fx, row(fx, 'docs'), 'ArrowLeft'); // top level, no parent: stays
      expect(document.activeElement).toBe(row(fx, 'docs'));
    });

    it('ArrowRight on a leaf does nothing', async () => {
      const fx = await render();
      row(fx, 'LICENSE').focus();
      await key(fx, row(fx, 'LICENSE'), 'ArrowRight');
      expect(document.activeElement).toBe(row(fx, 'LICENSE'));
      expect(fx.componentInstance.log).toEqual([]);
    });

    it('Enter and Space toggle a parent when there is no selection mode', async () => {
      const fx = await render();
      const ev = await key(fx, row(fx, 'docs'), 'Enter');
      expect(ev.defaultPrevented).toBe(true);
      expect(labels(fx)).toContain('readme.md');
      await key(fx, row(fx, 'docs'), ' ');
      expect(labels(fx)).not.toContain('readme.md');
    });

    it('Enter and Space select in single mode', async () => {
      const fx = await render();
      fx.componentInstance.mode.set('single');
      await flush(fx);
      await key(fx, row(fx, 'LICENSE'), 'Enter');
      expect((fx.componentInstance.sel() as TngTreeNode).label).toBe('LICENSE');
      await key(fx, row(fx, 'main.ts'), ' ');
      expect((fx.componentInstance.sel() as TngTreeNode).label).toBe('main.ts');
    });

    it('* expands all siblings of the focused row', async () => {
      const fx = await render();
      await key(fx, row(fx, 'src'), '*');
      expect(labels(fx)).toContain('readme.md');
      expect(fx.componentInstance.log).toEqual(['expand:docs']); // src was already open
      await key(fx, row(fx, 'app.ts'), '*');
      expect(labels(fx)).toContain('a.ts');
    });

    it('keys pressed inside a custom node content are not handled', async () => {
      const fx = await render();
      const inner = row(fx, 'src').querySelector('.tng-tree__label') as HTMLElement;
      const ev = await key(fx, inner, 'ArrowDown');
      expect(ev.defaultPrevented).toBe(false);
    });

    it('other keys are ignored (no typeahead is implemented)', async () => {
      const fx = await render();
      row(fx, 'src').focus();
      const ev = await key(fx, row(fx, 'src'), 'd');
      expect(ev.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(row(fx, 'src'));
    });
  });

  describe('selection', () => {
    it('single: click selects, sets aria-selected, emits once and does not unselect on a second click', async () => {
      const fx = await render();
      fx.componentInstance.mode.set('single');
      await flush(fx);
      expect(row(fx, 'LICENSE').getAttribute('aria-selected')).toBe('false');
      await click(fx, row(fx, 'LICENSE'));
      expect(row(fx, 'LICENSE').getAttribute('aria-selected')).toBe('true');
      expect(row(fx, 'LICENSE').className).toContain('tng-tree__row--selected');
      await click(fx, row(fx, 'LICENSE'));
      expect(fx.componentInstance.log).toEqual(['select:LICENSE']);
      await click(fx, row(fx, 'main.ts'));
      expect(row(fx, 'LICENSE').getAttribute('aria-selected')).toBe('false');
    });

    it('multiple: toggles items, keeps the others, aria-multiselectable is set', async () => {
      const fx = await render();
      fx.componentInstance.mode.set('multiple');
      await flush(fx);
      expect(root(fx).querySelector('[role=tree]')!.getAttribute('aria-multiselectable')).toBe('true');
      await click(fx, row(fx, 'LICENSE'));
      await click(fx, row(fx, 'main.ts'));
      expect((fx.componentInstance.sel() as TngTreeNode[]).map((n) => n.label)).toEqual(['LICENSE', 'main.ts']);
      await click(fx, row(fx, 'LICENSE'));
      expect((fx.componentInstance.sel() as TngTreeNode[]).map((n) => n.label)).toEqual(['main.ts']);
      expect(fx.componentInstance.log).toEqual(['select:LICENSE', 'select:main.ts', 'unselect:LICENSE']);
    });

    it('checkbox: parent selects its enabled children, partial state shows as mixed, full child set checks the parent', async () => {
      const fx = await render();
      fx.componentInstance.mode.set('checkbox');
      fx.componentInstance.tree().expandAll();
      await flush(fx);
      expect(row(fx, 'lib').getAttribute('aria-checked')).toBe('false');
      await click(fx, row(fx, 'a.ts'));
      expect(row(fx, 'a.ts').getAttribute('aria-checked')).toBe('true');
      // b.ts disabled and c.ts not selectable do not hold the parent back
      expect(row(fx, 'lib').getAttribute('aria-checked')).toBe('true');
      expect(row(fx, 'src').getAttribute('aria-checked')).toBe('mixed');
      await click(fx, row(fx, 'src').querySelector<HTMLElement>('.tng-tree__check')!.closest<HTMLElement>('[role=treeitem]')!);
      const labelsSel = (fx.componentInstance.sel() as TngTreeNode[]).map((n) => n.label);
      expect(labelsSel).toContain('src');
      expect(labelsSel).toContain('app.ts');
      expect(labelsSel).toContain('main.ts');
      expect(labelsSel).not.toContain('b.ts');
      expect(labelsSel).not.toContain('c.ts');
      await click(fx, row(fx, 'src'));
      expect(fx.componentInstance.sel()).toEqual([]);
      expect(row(fx, 'src').getAttribute('aria-checked')).toBe('false');
    });

    it('disabled and selectable=false nodes cannot be selected; disabled rows get aria-disabled', async () => {
      const fx = await render();
      fx.componentInstance.mode.set('single');
      fx.componentInstance.tree().expandAll();
      await flush(fx);
      await click(fx, row(fx, 'b.ts'));
      await click(fx, row(fx, 'c.ts'));
      expect(fx.componentInstance.sel()).toBeNull();
      expect(row(fx, 'b.ts').getAttribute('aria-disabled')).toBe('true');
      expect(row(fx, 'b.ts').className).toContain('tng-disabled');
      await key(fx, row(fx, 'b.ts'), 'Enter');
      expect(fx.componentInstance.sel()).toBeNull();
    });

    it('a preselected value (even a node not in the tree) renders without error', async () => {
      const fx = await render();
      fx.componentInstance.mode.set('single');
      fx.componentInstance.sel.set({ label: 'ghost' });
      await flush(fx);
      expect(rows(fx).every((r) => r.getAttribute('aria-selected') === 'false')).toBe(true);
    });

    it('a selection mode switch mid-way (single to checkbox with a single node) does not throw', async () => {
      const fx = await render();
      fx.componentInstance.mode.set('single');
      await flush(fx);
      await click(fx, row(fx, 'LICENSE'));
      fx.componentInstance.mode.set('checkbox');
      await flush(fx);
      expect(row(fx, 'LICENSE').getAttribute('aria-checked')).toBe('true');
    });
  });

  describe('negative cases', () => {
    it('empty list shows the empty message (and translates)', async () => {
      const fx = await render();
      fx.componentInstance.nodes.set([]);
      fx.componentInstance.empty.set('Keine Eintraege');
      await flush(fx);
      expect(rows(fx).length).toBe(0);
      expect(root(fx).querySelector('.tng-tree__empty')!.textContent).toBe('Keine Eintraege');
    });

    it('null and undefined value are treated as empty', async () => {
      const fx = await render();
      fx.componentInstance.nodes.set(null as unknown as TngTreeNode[]);
      await flush(fx);
      expect(rows(fx).length).toBe(0);
      fx.componentInstance.nodes.set(undefined as unknown as TngTreeNode[]);
      await flush(fx);
      expect(rows(fx).length).toBe(0);
      fx.componentInstance.tree().expandAll();
    });

    it('a cyclic tree does not hang or overflow the stack', async () => {
      const fx = await render();
      const a: TngTreeNode = { label: 'a', expanded: true, children: [] };
      const b: TngTreeNode = { label: 'b', expanded: true, children: [a] };
      a.children!.push(b);
      fx.componentInstance.mode.set('checkbox');
      fx.componentInstance.nodes.set([a]);
      await flush(fx);
      expect(rows(fx).length).toBeGreaterThan(0);
      expect(rows(fx).length).toBeLessThan(5);
      fx.componentInstance.tree().expandAll();
      await flush(fx);
      await click(fx, rows(fx)[0]);
      await key(fx, rows(fx)[0], '*');
    });

    it('a very deep tree (500 levels) renders and expands', async () => {
      const fx = await render();
      let leaf: TngTreeNode = { label: 'leaf' };
      for (let i = 0; i < 500; i++) leaf = { label: `n${i}`, expanded: true, children: [leaf] };
      fx.componentInstance.nodes.set([leaf]);
      await flush(fx);
      expect(rows(fx).length).toBe(501);
      expect(rows(fx)[500].getAttribute('aria-level')).toBe('501');
    });

    it('a wide tree (10,000 siblings) gets correct set sizes', async () => {
      const fx = await render();
      fx.componentInstance.nodes.set(Array.from({ length: 10_000 }, (_, i) => ({ label: `x${i}` })));
      await flush(fx);
      expect(rows(fx).length).toBe(10_000);
      expect(rows(fx)[9999].getAttribute('aria-posinset')).toBe('10000');
      expect(rows(fx)[0].getAttribute('aria-setsize')).toBe('10000');
    });

    it('duplicate labels and keys render as separate rows and select independently', async () => {
      const fx = await render();
      fx.componentInstance.mode.set('multiple');
      fx.componentInstance.nodes.set([
        { label: 'same', key: 'k' },
        { label: 'same', key: 'k' },
      ]);
      await flush(fx);
      expect(rows(fx).length).toBe(2);
      await click(fx, rows(fx)[0]);
      expect(rows(fx)[0].getAttribute('aria-selected')).toBe('true');
      expect(rows(fx)[1].getAttribute('aria-selected')).toBe('false');
    });

    it('swapping the node list resets focus and expansion without throwing', async () => {
      const fx = await render();
      row(fx, 'LICENSE').focus();
      await key(fx, row(fx, 'LICENSE'), 'Home');
      fx.componentInstance.nodes.set([{ label: 'fresh', children: [{ label: 'child' }] }]);
      await flush(fx);
      expect(labels(fx)).toEqual(['fresh']);
      expect(rows(fx)[0].tabIndex).toBe(0);
    });

    it('rapid repeated toggling ends in a consistent state', async () => {
      const fx = await render();
      for (let i = 0; i < 101; i++) await click(fx, row(fx, 'docs'));
      expect(row(fx, 'docs').getAttribute('aria-expanded')).toBe('true');
      expect(labels(fx).filter((l) => l === 'readme.md').length).toBe(1);
    });

    it('markup in labels is shown as text', async () => {
      const fx = await render();
      fx.componentInstance.nodes.set([{ label: '<img src=x onerror=alert(1)>' }]);
      await flush(fx);
      expect(root(fx).querySelector('img')).toBeNull();
    });

    it('a node with an empty children array is a leaf (no aria-expanded)', async () => {
      const fx = await render();
      fx.componentInstance.nodes.set([{ label: 'empty', children: [] }]);
      await flush(fx);
      expect(rows(fx)[0].hasAttribute('aria-expanded')).toBe(false);
    });

    it('destroys cleanly', async () => {
      const fx = await render();
      fx.destroy();
    });
  });

  it('exports the selection modes as a type usable at runtime', () => {
    const m: TngTreeSelectionMode[] = ['single', 'multiple', 'checkbox'];
    expect(m.length).toBe(3);
  });
});
