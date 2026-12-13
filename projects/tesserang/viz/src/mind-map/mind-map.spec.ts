import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MIND_MAP_MIN_FIT, TngMindMap } from './mind-map';
import {
  tngMindAddChild,
  tngMindAddSibling,
  tngMindCanMove,
  tngMindFind,
  tngMindIndent,
  tngMindLayout,
  tngMindMove,
  TngMindNode,
  tngMindOutdent,
  tngMindRemove,
  tngMindRename,
  tngMindSetAllCollapsed,
  tngMindSetCollapsed,
  tngMindShift,
} from './mind-map-tree';

const tree = (): TngMindNode => ({
  id: 'r',
  text: 'Root',
  children: [
    { id: 'a', text: 'A', children: [{ id: 'a1', text: 'A1' }, { id: 'a2', text: 'A2' }] },
    { id: 'b', text: 'B' },
    { id: 'c', text: 'C', children: [{ id: 'c1', text: 'C1' }] },
    { id: 'd', text: 'D' },
  ],
});
const ids = (n: TngMindNode | undefined): string[] => (n?.children ?? []).map((c) => c.id);

describe('mind map tree edits', () => {
  it('renames, adds and removes without mutating the original', () => {
    const t = tree();
    const r = tngMindRename(t, 'b', 'Bee');
    expect(tngMindFind(r, 'b')!.node.text).toBe('Bee');
    expect(tngMindFind(t, 'b')!.node.text).toBe('B');
    expect(tngMindRename(t, 'b', 'B')).toBe(t);

    const added = tngMindAddChild(t, 'b', { id: 'b1', text: 'B1' });
    expect(ids(tngMindFind(added, 'b')!.node)).toEqual(['b1']);
    expect(t.children![1].children).toBeUndefined();

    const sib = tngMindAddSibling(t, 'a', { id: 'x', text: 'X' });
    expect(ids(sib)).toEqual(['a', 'x', 'b', 'c', 'd']);
    expect(tngMindAddSibling(t, 'r', { id: 'x', text: 'X' })).toBe(t);

    expect(ids(tngMindRemove(t, 'b'))).toEqual(['a', 'c', 'd']);
    expect(tngMindFind(tngMindRemove(t, 'a'), 'a1')).toBeNull();
  });

  it('never removes the root and ignores unknown ids', () => {
    const t = tree();
    expect(tngMindRemove(t, 'r')).toBe(t);
    expect(tngMindRemove(t, 'nope')).toBe(t);
    expect(tngMindMove(t, 'r', 'a')).toBe(t);
  });

  it('collapses, expands and expands the parent when a child is added', () => {
    const t = tree();
    const c = tngMindSetCollapsed(t, 'a');
    expect(tngMindFind(c, 'a')!.node.collapsed).toBe(true);
    expect(tngMindSetCollapsed(c, 'a', true)).toBe(c);
    expect(tngMindFind(tngMindAddChild(c, 'a', { id: 'z', text: 'Z' }), 'a')!.node.collapsed).toBeUndefined();
    expect(tngMindSetCollapsed(t, 'b')).toBe(t);
    const all = tngMindSetAllCollapsed(t, true);
    expect(tngMindFind(all, 'a')!.node.collapsed).toBe(true);
    expect(all.collapsed).toBeUndefined();
    expect(tngMindFind(tngMindSetAllCollapsed(all, false), 'a')!.node.collapsed).toBeUndefined();
  });

  it('reparents and refuses to move a node into its own subtree', () => {
    const t = tree();
    expect(tngMindCanMove(t, 'a', 'a1')).toBe(false);
    expect(tngMindCanMove(t, 'a', 'a')).toBe(false);
    expect(tngMindMove(t, 'a', 'a2')).toBe(t);
    const m = tngMindMove(t, 'b', 'a');
    expect(ids(tngMindFind(m, 'a')!.node)).toEqual(['a1', 'a2', 'b']);
    expect(ids(m)).toEqual(['a', 'c', 'd']);
    const first = tngMindMove(t, 'd', 'a', 0);
    expect(ids(tngMindFind(first, 'a')!.node)).toEqual(['d', 'a1', 'a2']);
    // into a collapsed node expands it
    const col = tngMindSetCollapsed(t, 'c');
    expect(tngMindFind(tngMindMove(col, 'b', 'c'), 'c')!.node.collapsed).toBeUndefined();
  });

  it('shifts among siblings, indents and outdents', () => {
    const t = tree();
    expect(ids(tngMindShift(t, 'b', -1))).toEqual(['b', 'a', 'c', 'd']);
    expect(ids(tngMindShift(t, 'b', 1))).toEqual(['a', 'c', 'b', 'd']);
    expect(tngMindShift(t, 'a', -1)).toBe(t);
    expect(tngMindShift(t, 'd', 1)).toBe(t);
    const ind = tngMindIndent(t, 'b');
    expect(ids(tngMindFind(ind, 'a')!.node)).toEqual(['a1', 'a2', 'b']);
    expect(tngMindIndent(t, 'a')).toBe(t);
    const out = tngMindOutdent(t, 'a2');
    expect(ids(out)).toEqual(['a', 'a2', 'b', 'c', 'd']);
    expect(tngMindOutdent(t, 'a')).toBe(t);
  });
});

describe('mind map layout', () => {
  const opt = { mode: 'balanced' as const, nodeHeight: 36, hGap: 40, vGap: 10, minWidth: 72, maxWidth: 220 };

  it('puts the root at the centre and balances branches between the sides', () => {
    const l = tngMindLayout(tree(), opt);
    const root = l.byId.get('r')!;
    expect(root.x + root.w / 2).toBeCloseTo(0);
    expect(root.y + root.h / 2).toBeCloseTo(0);
    const right = ['a', 'b', 'c', 'd'].filter((id) => l.byId.get(id)!.side === 1);
    const left = ['a', 'b', 'c', 'd'].filter((id) => l.byId.get(id)!.side === -1);
    expect(right.length).toBeGreaterThan(0);
    expect(left.length).toBeGreaterThan(0);
    expect(right.length + left.length).toBe(4);
    for (const id of right) expect(l.byId.get(id)!.x).toBeGreaterThanOrEqual(root.x + root.w + 40 - 1e-6);
    for (const id of left) {
      const b = l.byId.get(id)!;
      expect(b.x + b.w).toBeLessThanOrEqual(root.x - 40 + 1e-6);
    }
    expect(l.edges.length).toBe(l.boxes.length - 1);
  });

  it('keeps siblings from overlapping and children beside their parent', () => {
    const l = tngMindLayout(tree(), { ...opt, mode: 'right' });
    expect(l.boxes.every((b) => b.side >= 0)).toBe(true);
    const tops = ['a', 'b', 'c', 'd'].map((id) => l.byId.get(id)!).sort((p, q) => p.y - q.y);
    for (let i = 1; i < tops.length; i++) expect(tops[i].y).toBeGreaterThanOrEqual(tops[i - 1].y + tops[i - 1].h + 10 - 1e-6);
    const a = l.byId.get('a')!;
    const a1 = l.byId.get('a1')!;
    expect(a1.x).toBeCloseTo(a.x + a.w + 40);
    expect(a1.depth).toBe(2);
    // a parent is centred on its children
    const a2 = l.byId.get('a2')!;
    expect(a.y + a.h / 2).toBeCloseTo((a1.y + a1.h / 2 + a2.y + a2.h / 2) / 2);
  });

  it('hides the children of collapsed nodes and grows to the left in left mode', () => {
    const l = tngMindLayout(tngMindSetCollapsed(tree(), 'a'), { ...opt, mode: 'left' });
    expect(l.byId.has('a1')).toBe(false);
    expect(l.byId.get('a')!.collapsed).toBe(true);
    expect(l.byId.get('a')!.hasChildren).toBe(true);
    expect(l.boxes.filter((b) => b.depth > 0).every((b) => b.side === -1)).toBe(true);
    expect(l.byId.get('c1')!.pos).toBe(1);
    expect(l.byId.get('c')!.pos).toBe(3);
    expect(l.byId.get('c')!.setSize).toBe(4);
  });

  it('lays out a lone root', () => {
    const l = tngMindLayout({ id: 'only', text: 'Only' }, opt);
    expect(l.boxes.length).toBe(1);
    expect(l.edges.length).toBe(0);
  });
});

@Component({
  imports: [TngMindMap],
  template: `<tng-mind-map id="mm" [(root)]="root" [readonly]="ro()" (nodeSelect)="picked.set($event.id)" />`,
})
class Host {
  root = signal<TngMindNode>(tree());
  ro = signal(false);
  picked = signal('');
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  document.body.appendChild(f.nativeElement);
  f.detectChanges();
  await f.whenStable();
  return f;
}
const node = (f: { nativeElement: HTMLElement }, id: string) => f.nativeElement.querySelector(`[data-id="${id}"]`) as HTMLElement;
const key = (el: HTMLElement, k: string, init: KeyboardEventInit = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));
const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
};

describe('mind map component', () => {
  it('uses ARIA tree semantics with one node in the tab order', async () => {
    const f = await setup();
    const vp = f.nativeElement.querySelector('[role="tree"]')!;
    expect(vp).toBeTruthy();
    const items = Array.from(f.nativeElement.querySelectorAll('[role="treeitem"]')) as HTMLElement[];
    expect(items.length).toBe(8);
    expect(items.filter((i) => i.getAttribute('tabindex') === '0').length).toBe(1);
    expect(node(f, 'a').getAttribute('aria-level')).toBe('2');
    expect(node(f, 'a').getAttribute('aria-expanded')).toBe('true');
    expect(node(f, 'b').getAttribute('aria-expanded')).toBeNull();
    expect(node(f, 'c').getAttribute('aria-posinset')).toBe('3');
    expect(node(f, 'c').getAttribute('aria-setsize')).toBe('4');
    f.nativeElement.remove();
  });

  it('walks the tree with arrow keys and reports selection', async () => {
    const f = await setup();
    const root = node(f, 'r');
    root.focus();
    await settle(f);
    expect(f.componentInstance.picked()).toBe('r');
    key(root, 'ArrowRight');
    await settle(f);
    const first = document.activeElement as HTMLElement;
    expect(first.getAttribute('data-id')).toBeTruthy();
    expect(first.getAttribute('aria-level')).toBe('2');
    key(first, 'Home');
    await settle(f);
    expect((document.activeElement as HTMLElement).getAttribute('data-id')).toBe('r');
    f.nativeElement.remove();
  });

  it('adds a child with Tab, starts renaming it and commits with Enter', async () => {
    const f = await setup();
    const b = node(f, 'b');
    b.focus();
    key(b, 'Tab');
    await settle(f);
    const created = f.componentInstance.root().children![1].children![0];
    expect(created.text).toBe('New idea');
    const input = f.nativeElement.querySelector('input.tng-mm__input') as HTMLInputElement;
    expect(input).toBeTruthy();
    input.value = 'Fresh';
    input.dispatchEvent(new Event('input'));
    key(input, 'Enter');
    await settle(f);
    expect(f.componentInstance.root().children![1].children![0].text).toBe('Fresh');
    expect(f.nativeElement.querySelector('input.tng-mm__input')).toBeNull();
    f.nativeElement.remove();
  });

  it('adds a sibling with Enter, renames with F2, removes with Delete but never the root', async () => {
    const f = await setup();
    const b = node(f, 'b');
    b.focus();
    key(b, 'Enter');
    await settle(f);
    expect(f.componentInstance.root().children!.length).toBe(5);
    expect(f.componentInstance.root().children![2].text).toBe('New idea');
    (f.nativeElement.querySelector('input.tng-mm__input') as HTMLInputElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle(f);

    const d = node(f, 'd');
    d.focus();
    key(d, 'F2');
    await settle(f);
    expect(f.nativeElement.querySelector('input.tng-mm__input')).toBeTruthy();
    const inp = f.nativeElement.querySelector('input.tng-mm__input') as HTMLInputElement;
    key(inp, 'Escape');
    await settle(f);

    key(node(f, 'd'), 'Delete');
    await settle(f);
    expect(f.componentInstance.root().children!.map((c) => c.id)).not.toContain('d');

    const r = node(f, 'r');
    r.focus();
    key(r, 'Delete');
    await settle(f);
    expect(f.componentInstance.root().id).toBe('r');
    expect(f.nativeElement.querySelector('[data-id="r"]')).toBeTruthy();
    f.nativeElement.remove();
  });

  it('moves with Ctrl+arrows, and undoes and redoes', async () => {
    const f = await setup();
    const c = node(f, 'c');
    c.focus();
    key(c, 'ArrowUp', { ctrlKey: true });
    await settle(f);
    expect(f.componentInstance.root().children!.map((x) => x.id)).toEqual(['a', 'c', 'b', 'd']);
    key(node(f, 'c'), 'z', { ctrlKey: true });
    await settle(f);
    expect(f.componentInstance.root().children!.map((x) => x.id)).toEqual(['a', 'b', 'c', 'd']);
    key(node(f, 'c'), 'z', { ctrlKey: true, shiftKey: true });
    await settle(f);
    expect(f.componentInstance.root().children!.map((x) => x.id)).toEqual(['a', 'c', 'b', 'd']);
    f.nativeElement.remove();
  });

  it('collapses with Space and hides the descendants', async () => {
    const f = await setup();
    const a = node(f, 'a');
    a.focus();
    key(a, ' ');
    await settle(f);
    expect(node(f, 'a1')).toBeNull();
    expect(node(f, 'a').getAttribute('aria-expanded')).toBe('false');
    f.nativeElement.remove();
  });

  it('does not edit when readonly but still collapses', async () => {
    const f = await setup();
    f.componentInstance.ro.set(true);
    await settle(f);
    const b = node(f, 'b');
    b.focus();
    key(b, 'Tab');
    key(b, 'Delete');
    key(b, 'F2');
    await settle(f);
    expect(f.componentInstance.root().children!.length).toBe(4);
    expect(f.nativeElement.querySelector('input.tng-mm__input')).toBeNull();
    const a = node(f, 'a');
    a.focus();
    key(a, ' ');
    await settle(f);
    expect(node(f, 'a1')).toBeNull();
    f.nativeElement.remove();
  });
});

describe('mind map on a narrow screen', () => {
  it('fit keeps the text legible instead of shrinking a wide map to fit', async () => {
    const f = await setup();
    const mm = f.nativeElement.querySelector('tng-mind-map') as HTMLElement;
    mm.style.display = 'block';
    mm.style.width = '240px';
    mm.style.height = '300px';
    await new Promise((r) => setTimeout(r, 80));
    (f.debugElement.children[0].componentInstance as TngMindMap).fit();
    await settle(f);
    const stage = f.nativeElement.querySelector('.tng-mm__stage') as HTMLElement;
    const scale = Number(/scale\(([\d.]+)\)/.exec(stage.style.transform)?.[1]);
    expect(scale).toBeGreaterThanOrEqual(MIND_MAP_MIN_FIT - 1e-9);
    f.nativeElement.remove();
  });
});
