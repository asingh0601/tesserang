import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngFlowEditor, TngFlowSelection } from './flow-editor';
import { TngFlowConnection, TngFlowEdge, TngFlowNode } from './flow-geometry';

@Component({
  imports: [TngFlowEditor],
  template: `
    <tng-flow-editor
      [(nodes)]="nodes"
      [(edges)]="edges"
      [grid]="grid()"
      [readonly]="readonly()"
      [fitOnInit]="false"
      [isValidConnection]="rule"
      (connect)="connected.push($event)"
      (selectionChange)="selections.push($event)"
    />
  `,
})
class Host {
  nodes = signal<TngFlowNode[]>([
    { id: 'a', x: 0, y: 0, label: 'Start', type: 'input' },
    { id: 'b', x: 300, y: 0, label: 'Middle' },
    { id: 'c', x: 600, y: 0, label: 'End', type: 'output' },
    { id: 'd', x: 300, y: 300, label: 'Far' },
  ]);
  edges = signal<TngFlowEdge[]>([{ id: 'e1', source: 'a', target: 'b', type: 'bezier' }]);
  grid = signal(0);
  readonly = signal(false);
  connected: TngFlowConnection[] = [];
  selections: TngFlowSelection[] = [];
  rule = (c: TngFlowConnection) => c.target !== 'd';
}

function key(el: Element, k: string, init: KeyboardEventInit = {}) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));
}

function pointer(el: Element, type: string, x: number, y: number, init: MouseEventInit = {}) {
  const ev = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, ...init });
  Object.defineProperty(ev, 'pointerId', { value: 1 });
  el.dispatchEvent(ev);
}

describe('TngFlowEditor', () => {
  let f: ComponentFixture<Host>;
  let root: HTMLElement;
  let canvas: HTMLElement;

  const node = (id: string) => root.querySelector(`[data-node][data-node-id="${id}"]`) as HTMLElement;
  const tick = async () => {
    f.detectChanges();
    await f.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    f = TestBed.createComponent(Host);
    await tick();
    root = f.nativeElement;
    canvas = root.querySelector('.tng-flow__canvas') as HTMLElement;
  });

  it('renders every node with its ports and every edge with a path', () => {
    expect(root.querySelectorAll('[data-node]').length).toBe(4);
    // a has an output only, c an input only, b and d both.
    expect(node('a').querySelectorAll('[data-port]').length).toBe(1);
    expect(node('b').querySelectorAll('[data-port]').length).toBe(2);
    expect(node('c').querySelectorAll('[data-port]').length).toBe(1);
    expect(root.querySelectorAll('.tng-flow__edge-line').length).toBe(1);
    expect(node('b').getAttribute('aria-label')).toBe('Middle');
  });

  it('selects with a click, adds with ctrl and reports the selection', async () => {
    pointer(node('b'), 'pointerdown', 320, 20);
    pointer(canvas, 'pointerup', 320, 20);
    await tick();
    expect(node('b').classList.contains('tng-flow__node--selected')).toBe(true);
    pointer(node('d'), 'pointerdown', 320, 320, { ctrlKey: true });
    pointer(canvas, 'pointerup', 320, 320);
    await tick();
    expect(f.componentInstance.selections.at(-1)?.nodes.sort()).toEqual(['b', 'd']);
  });

  it('box selects with shift and drag on the background', async () => {
    pointer(canvas, 'pointerdown', 250, -50, { shiftKey: true });
    pointer(canvas, 'pointermove', 700, 80);
    pointer(canvas, 'pointerup', 700, 80);
    await tick();
    expect(f.componentInstance.selections.at(-1)?.nodes.sort()).toEqual(['b', 'c']);
  });

  it('drags a node, snapping to the grid, and undoes the drag', async () => {
    f.componentInstance.grid.set(20);
    await tick();
    pointer(node('b'), 'pointerdown', 310, 10);
    pointer(canvas, 'pointermove', 345, 33);
    pointer(canvas, 'pointerup', 345, 33);
    await tick();
    const moved = f.componentInstance.nodes().find((n) => n.id === 'b')!;
    expect([moved.x, moved.y]).toEqual([340, 20]);
    key(canvas, 'z', { ctrlKey: true });
    await tick();
    const back = f.componentInstance.nodes().find((n) => n.id === 'b')!;
    expect([back.x, back.y]).toEqual([300, 0]);
    key(canvas, 'y', { ctrlKey: true });
    await tick();
    expect(f.componentInstance.nodes().find((n) => n.id === 'b')!.x).toBe(340);
  });

  it('deletes the selected node together with its edges, and undo brings both back', async () => {
    node('b').focus();
    key(node('b'), ' ');
    key(node('b'), 'Delete');
    await tick();
    expect(f.componentInstance.nodes().map((n) => n.id)).toEqual(['a', 'c', 'd']);
    expect(f.componentInstance.edges()).toEqual([]);
    key(canvas, 'z', { ctrlKey: true });
    await tick();
    expect(f.componentInstance.nodes().length).toBe(4);
    expect(f.componentInstance.edges().length).toBe(1);
  });

  it('duplicates the selection with new ids and the edges between copies', async () => {
    key(node('a'), ' ');
    key(node('b'), ' ');
    await tick();
    key(canvas, 'd', { ctrlKey: true });
    await tick();
    const ids = f.componentInstance.nodes().map((n) => n.id);
    expect(ids).toEqual(['a', 'b', 'c', 'd', 'a-copy', 'b-copy']);
    const copyEdge = f.componentInstance.edges().find((e) => e.id === 'e1-copy')!;
    expect([copyEdge.source, copyEdge.target]).toEqual(['a-copy', 'b-copy']);
    expect(f.componentInstance.nodes().find((n) => n.id === 'b-copy')!.x).toBe(324);
  });

  it('moves the focused node with the arrow keys by the grid step', async () => {
    f.componentInstance.grid.set(20);
    await tick();
    key(node('d'), 'ArrowRight');
    key(node('d'), 'ArrowDown', { shiftKey: true });
    await tick();
    const d = f.componentInstance.nodes().find((n) => n.id === 'd')!;
    expect([d.x, d.y]).toEqual([320, 400]);
    // Both arrows came within the coalescing time, so one undo restores the start.
    key(canvas, 'z', { ctrlKey: true });
    await tick();
    expect(f.componentInstance.nodes().find((n) => n.id === 'd')!.x).toBe(300);
  });

  it('connects from the keyboard: Enter, Tab to the target, Enter', async () => {
    key(node('b'), 'Enter');
    await tick();
    // The candidates are the nodes b can still connect to and the app allows: c (d is refused by the rule, a has no input).
    key(node('b'), 'Tab');
    await tick();
    expect(node('c').classList.contains('tng-flow__node--target')).toBe(true);
    key(node('c'), 'Enter');
    await tick();
    expect(f.componentInstance.connected).toEqual([{ source: 'b', sourcePort: 'out', target: 'c', targetPort: 'in' }]);
    expect(f.componentInstance.edges().length).toBe(2);
    expect(root.querySelector('.tng-flow__sr')!.textContent).toContain('Connected Middle to End');
  });

  it('cancels a keyboard connection with Escape', async () => {
    key(node('b'), 'Enter');
    key(node('b'), 'Tab');
    key(node('c'), 'Escape');
    await tick();
    expect(f.componentInstance.edges().length).toBe(1);
    expect(root.querySelector('.tng-flow__node--target')).toBeNull();
  });

  it('refuses to start a connection when nothing can be connected', async () => {
    // a already connects to b; c has no output; the rule refuses d. Nothing is left for a.
    f.componentInstance.edges.set([{ id: 'x', source: 'a', target: 'b' }]);
    f.componentInstance.nodes.update((l) => l.filter((n) => n.id !== 'c'));
    await tick();
    key(node('a'), 'Enter');
    await tick();
    expect(root.querySelector('.tng-flow__sr')!.textContent).toContain('No node can be connected to Start');
  });

  it('is read only: no delete, no move, no duplicate', async () => {
    f.componentInstance.readonly.set(true);
    await tick();
    key(node('b'), ' ');
    key(node('b'), 'Delete');
    key(node('b'), 'ArrowRight');
    key(canvas, 'd', { ctrlKey: true });
    await tick();
    expect(f.componentInstance.nodes().length).toBe(4);
    expect(f.componentInstance.nodes().find((n) => n.id === 'b')!.x).toBe(300);
    expect(node('b').classList.contains('tng-flow__node--selected')).toBe(true);
  });

  it('keeps a bounded history', async () => {
    const editor = f.debugElement.children[0].componentInstance as TngFlowEditor;
    for (let i = 0; i < 120; i++) {
      key(node('d'), 'ArrowRight');
      // Space the steps apart so each is its own history entry.
      (editor as unknown as { lastKeyMove: number }).lastKeyMove = 0;
    }
    await tick();
    let undone = 0;
    while (editor.canUndo()) {
      editor.undo();
      undone++;
      if (undone > 500) break;
    }
    expect(undone).toBe(100);
  });

  it('zooms from the controls within the limits', async () => {
    const editor = f.debugElement.children[0].componentInstance as TngFlowEditor;
    for (let i = 0; i < 20; i++) editor.zoomIn();
    expect(editor.viewport().zoom).toBe(2);
    for (let i = 0; i < 40; i++) editor.zoomOut();
    expect(editor.viewport().zoom).toBe(0.2);
  });
});
