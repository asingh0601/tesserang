import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngOrderList, tngFieldValue } from './order-list';

describe('tngFieldValue', () => {
  it('reads dotted paths and returns the item itself without a field', () => {
    expect(tngFieldValue({ a: { b: 3 } }, 'a.b')).toBe(3);
    expect(tngFieldValue('x', '')).toBe('x');
  });
  it('is safe on null, undefined and missing paths', () => {
    expect(tngFieldValue(null, 'a.b')).toBeNull();
    expect(tngFieldValue(undefined, 'a')).toBeUndefined();
    expect(tngFieldValue({ a: null }, 'a.b')).toBeNull();
    expect(tngFieldValue({}, 'a.b.c')).toBeUndefined();
    expect(tngFieldValue(5, 'a')).toBeUndefined();
  });
});

interface Task {
  id: number;
  title: string;
}
const mk = (n: number): Task[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, title: 'T' + (i + 1) }));

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngOrderList],
  template: `
    <tng-order-list
      id="o"
      [(value)]="value"
      [(selection)]="selection"
      field="title"
      [header]="header()"
      [ariaLabel]="ariaLabel()"
      [emptyMessage]="empty()"
      [height]="height()"
      [controlsPosition]="pos()"
      [dragdrop]="dragdrop()"
      controlsLabel="Order"
      (reordered)="reordered.push($event)"
    />
  `,
})
class Host {
  value = signal<unknown[]>(mk(5));
  selection = signal<unknown[]>([]);
  header = signal('Tasks');
  ariaLabel = signal('Fallback');
  empty = signal('Nothing here');
  height = signal<string | null>('10rem');
  pos = signal<'start' | 'end'>('start');
  dragdrop = signal(true);
  reordered: unknown[][] = [];
}

describe('TngOrderList', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  async function settle(fx: Awaited<ReturnType<typeof render>>) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }
  const root = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#o') as HTMLElement;
  const items = (fx: { nativeElement: HTMLElement }) => Array.from(root(fx).querySelectorAll<HTMLElement>('.tng-listbox__item'));
  const texts = (fx: { nativeElement: HTMLElement }) => items(fx).map((i) => i.textContent?.trim());
  const sel = (fx: { nativeElement: HTMLElement }) => items(fx).filter((i) => i.getAttribute('aria-selected') === 'true').map((i) => i.textContent?.trim());
  const btn = (fx: { nativeElement: HTMLElement }, label: string) => root(fx).querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;
  const row = (fx: { nativeElement: HTMLElement }, t: string) => items(fx).find((i) => i.textContent?.trim() === t)!;
  async function pick(fx: Awaited<ReturnType<typeof render>>, ...t: string[]) {
    for (const x of t) row(fx, x).click();
    await settle(fx);
  }
  function key(el: Element, k: string, init: KeyboardEventInit = {}) {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(e);
    return e;
  }
  const order = (fx: Awaited<ReturnType<typeof render>>) => (fx.componentInstance.value() as Task[]).map((t) => t.title);

  it('renders header, labelled listbox, labelled controls and items by field', async () => {
    const fx = await render();
    expect(root(fx).querySelector('.tng-order__header')?.textContent?.trim()).toBe('Tasks');
    expect(root(fx).querySelector('[role=listbox]')?.getAttribute('aria-label')).toBe('Tasks');
    expect(root(fx).querySelector('[role=listbox]')?.getAttribute('aria-multiselectable')).toBe('true');
    expect(root(fx).querySelector('.tng-order__controls')?.getAttribute('aria-label')).toBe('Order');
    expect(texts(fx)).toEqual(['T1', 'T2', 'T3', 'T4', 'T5']);
    expect(root(fx).querySelectorAll('[role=option]').length).toBe(5);
    expect(btn(fx, 'Move up').title).toBe('Move up');
  });

  it('aria-label falls back to ariaLabel without a header, and the header is omitted', async () => {
    const fx = await render();
    fx.componentInstance.header.set('');
    await settle(fx);
    expect(root(fx).querySelector('.tng-order__header')).toBeNull();
    expect(root(fx).querySelector('[role=listbox]')?.getAttribute('aria-label')).toBe('Fallback');
  });

  it('height maps to max-height, controlsPosition to a class', async () => {
    const fx = await render();
    expect((root(fx).querySelector('tng-list-box') as HTMLElement).style.maxHeight).toBe('10rem');
    fx.componentInstance.height.set(null);
    fx.componentInstance.pos.set('end');
    await settle(fx);
    expect((root(fx).querySelector('tng-list-box') as HTMLElement).style.maxHeight).toBe('');
    expect(root(fx).classList.contains('tng-order--controls-end')).toBe(true);
  });

  it('shows the empty message for an empty list', async () => {
    const fx = await render();
    fx.componentInstance.value.set([]);
    await settle(fx);
    expect(root(fx).querySelector('.tng-listbox__empty')?.textContent?.trim()).toBe('Nothing here');
  });

  it('all four buttons are disabled with no selection', async () => {
    const fx = await render();
    for (const l of ['Move to top', 'Move up', 'Move down', 'Move to bottom']) expect(btn(fx, l).disabled, l).toBe(true);
  });

  it('buttons reflect position: the first item cannot go up, the last cannot go down', async () => {
    const fx = await render();
    await pick(fx, 'T1');
    expect(btn(fx, 'Move up').disabled).toBe(true);
    expect(btn(fx, 'Move to top').disabled).toBe(true);
    expect(btn(fx, 'Move down').disabled).toBe(false);
    await pick(fx, 'T1');
    await pick(fx, 'T5');
    expect(btn(fx, 'Move down').disabled).toBe(true);
    expect(btn(fx, 'Move to bottom').disabled).toBe(true);
    expect(btn(fx, 'Move up').disabled).toBe(false);
  });

  it('click toggles selection, mirrored in aria-selected and the two-way model', async () => {
    const fx = await render();
    await pick(fx, 'T2', 'T4');
    expect(sel(fx)).toEqual(['T2', 'T4']);
    expect((fx.componentInstance.selection() as Task[]).map((t) => t.id)).toEqual([2, 4]);
    await pick(fx, 'T2');
    expect(sel(fx)).toEqual(['T4']);
  });

  it('shift click selects a range from the last plain click', async () => {
    const fx = await render();
    await pick(fx, 'T2');
    row(fx, 'T4').dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    await settle(fx);
    expect(sel(fx)).toEqual(['T2', 'T3', 'T4']);
  });

  it('move up and down shift the selected item and emit reordered with the new array', async () => {
    const fx = await render();
    await pick(fx, 'T3');
    btn(fx, 'Move up').click();
    await settle(fx);
    expect(order(fx)).toEqual(['T1', 'T3', 'T2', 'T4', 'T5']);
    expect(fx.componentInstance.reordered.length).toBe(1);
    expect((fx.componentInstance.reordered[0] as Task[]).map((t) => t.title)).toEqual(order(fx));
    expect(texts(fx)).toEqual(order(fx));
    btn(fx, 'Move down').click();
    btn(fx, 'Move down').click();
    await settle(fx);
    expect(order(fx)).toEqual(['T1', 'T2', 'T4', 'T3', 'T5']);
  });

  it('move to top and bottom keep the relative order of several selected items', async () => {
    const fx = await render();
    await pick(fx, 'T2', 'T4');
    btn(fx, 'Move to top').click();
    await settle(fx);
    expect(order(fx)).toEqual(['T2', 'T4', 'T1', 'T3', 'T5']);
    btn(fx, 'Move to bottom').click();
    await settle(fx);
    expect(order(fx)).toEqual(['T1', 'T3', 'T5', 'T2', 'T4']);
  });

  it('moving a block against an edge moves only the items that can move', async () => {
    const fx = await render();
    await pick(fx, 'T1', 'T3');
    btn(fx, 'Move up').click();
    await settle(fx);
    expect(order(fx)).toEqual(['T1', 'T3', 'T2', 'T4', 'T5']);
  });

  it('the original array is not mutated by a move', async () => {
    const fx = await render();
    const before = fx.componentInstance.value();
    const copy = [...before];
    await pick(fx, 'T2');
    btn(fx, 'Move down').click();
    expect(before).toEqual(copy);
    expect(fx.componentInstance.value()).not.toBe(before);
  });

  it('move() with an empty selection or a stale selection is a no-op', async () => {
    const fx = await render();
    const ol = fx.debugElement.children[0].componentInstance as TngOrderList;
    ol.move('up');
    expect(fx.componentInstance.reordered.length).toBe(0);
    fx.componentInstance.selection.set([{ id: 99, title: 'ghost' }]);
    await settle(fx);
    expect(btn(fx, 'Move up').disabled).toBe(true);
    ol.move('down');
    expect(order(fx)).toEqual(['T1', 'T2', 'T3', 'T4', 'T5']);
  });

  it('move() on a single-item or empty list does not throw', async () => {
    const fx = await render();
    const ol = fx.debugElement.children[0].componentInstance as TngOrderList;
    const only = mk(1);
    fx.componentInstance.value.set(only);
    fx.componentInstance.selection.set(only);
    await settle(fx);
    for (const d of ['top', 'up', 'down', 'bottom'] as const) expect(() => ol.move(d), d).not.toThrow();
    fx.componentInstance.value.set([]);
    await settle(fx);
    expect(() => ol.move('up')).not.toThrow();
  });

  it('keyboard: arrows move focus, Home and End jump, Space toggles, Ctrl+A selects all', async () => {
    const fx = await render();
    const first = items(fx)[0];
    first.focus();
    key(first, 'ArrowDown');
    expect(document.activeElement?.textContent?.trim()).toBe('T2');
    key(items(fx)[1], 'End');
    expect(document.activeElement?.textContent?.trim()).toBe('T5');
    key(items(fx)[4], 'ArrowDown');
    expect(document.activeElement?.textContent?.trim()).toBe('T5');
    key(items(fx)[4], 'Home');
    expect(document.activeElement?.textContent?.trim()).toBe('T1');
    key(items(fx)[0], 'ArrowUp');
    expect(document.activeElement?.textContent?.trim()).toBe('T1');
    key(items(fx)[0], ' ');
    await settle(fx);
    expect(sel(fx)).toEqual(['T1']);
    key(items(fx)[0], 'a', { ctrlKey: true });
    await settle(fx);
    expect(sel(fx).length).toBe(5);
  });

  it('Shift+Arrow extends the selection', async () => {
    const fx = await render();
    items(fx)[1].focus();
    await pick(fx, 'T2');
    key(items(fx)[1], 'ArrowDown', { shiftKey: true });
    await settle(fx);
    expect(sel(fx)).toEqual(['T2', 'T3']);
  });

  it('Alt+ArrowUp and Alt+ArrowDown move the selection', async () => {
    const fx = await render();
    await pick(fx, 'T3');
    const e = key(row(fx, 'T3'), 'ArrowUp', { altKey: true });
    await settle(fx);
    expect(e.defaultPrevented).toBe(true);
    expect(order(fx)).toEqual(['T1', 'T3', 'T2', 'T4', 'T5']);
    key(row(fx, 'T3'), 'ArrowDown', { altKey: true });
    await settle(fx);
    expect(order(fx)).toEqual(['T1', 'T2', 'T3', 'T4', 'T5']);
  });

  it('exactly one item is the tab stop', async () => {
    const fx = await render();
    expect(items(fx).filter((i) => i.tabIndex === 0).length).toBe(1);
  });

  it('dragdrop on makes items draggable, off removes it', async () => {
    const fx = await render();
    expect(items(fx)[0].getAttribute('draggable')).toBe('true');
    fx.componentInstance.dragdrop.set(false);
    await settle(fx);
    expect(items(fx)[0].hasAttribute('draggable')).toBe(false);
  });

  describe('drag and drop', () => {
    const ev = (type: string, y = 0) => new MouseEvent(type, { bubbles: true, cancelable: true, clientY: y });
    async function drag(fx: Awaited<ReturnType<typeof render>>, from: string, to: string, y: number) {
      row(fx, from).dispatchEvent(ev('dragstart'));
      row(fx, to).dispatchEvent(ev('dragover', y));
      await settle(fx);
      row(fx, to).dispatchEvent(ev('drop', y));
      row(fx, from).dispatchEvent(ev('dragend'));
      await settle(fx);
    }

    it('dropping on the lower half of another item places the dragged item after it', async () => {
      const fx = await render();
      await drag(fx, 'T1', 'T3', 5); // item rects are 0 high in jsdom, so any positive y is the lower half
      expect(order(fx)).toEqual(['T2', 'T3', 'T1', 'T4', 'T5']);
      expect(fx.componentInstance.reordered.length).toBe(1);
    });

    it('dropping on the upper half places it before', async () => {
      const fx = await render();
      await drag(fx, 'T5', 'T2', -5);
      expect(order(fx)).toEqual(['T1', 'T5', 'T2', 'T3', 'T4']);
    });

    it('dragging a selected item drags the whole selection in order', async () => {
      const fx = await render();
      await pick(fx, 'T1', 'T2');
      await drag(fx, 'T1', 'T5', 5);
      expect(order(fx)).toEqual(['T3', 'T4', 'T5', 'T1', 'T2']);
    });

    it('dragging an unselected item replaces the selection with it', async () => {
      const fx = await render();
      await pick(fx, 'T1');
      await drag(fx, 'T3', 'T4', 5);
      expect(order(fx)).toEqual(['T1', 'T2', 'T4', 'T3', 'T5']);
    });

    it('shows a drop marker while hovering and clears it at dragend', async () => {
      const fx = await render();
      row(fx, 'T1').dispatchEvent(ev('dragstart'));
      row(fx, 'T4').dispatchEvent(ev('dragover', -1));
      await settle(fx);
      expect(root(fx).querySelectorAll('.is-drop-before').length).toBe(1);
      row(fx, 'T1').dispatchEvent(ev('dragend'));
      await settle(fx);
      expect(root(fx).querySelectorAll('.is-drop-before').length).toBe(0);
    });

    it('drags from another list are ignored', async () => {
      const fx = await render();
      const e = ev('dragover', 5);
      row(fx, 'T1').dispatchEvent(e);
      expect(e.defaultPrevented).toBe(false);
      const d = ev('drop', 5);
      row(fx, 'T1').dispatchEvent(d);
      expect(fx.componentInstance.reordered.length).toBe(0);
    });

    it('dropping onto the empty area of the list appends', async () => {
      const fx = await render();
      row(fx, 'T1').dispatchEvent(ev('dragstart'));
      const list = root(fx).querySelector('.tng-listbox__list') as HTMLElement;
      list.dispatchEvent(ev('dragover'));
      list.dispatchEvent(ev('drop'));
      await settle(fx);
      expect(order(fx)).toEqual(['T2', 'T3', 'T4', 'T5', 'T1']);
      row(fx, 'T2').dispatchEvent(ev('dragend'));
    });

    it('a drop event without a prior dragstart is ignored', async () => {
      const fx = await render();
      row(fx, 'T1').dispatchEvent(ev('dragend')); // clears any module level drag state
      row(fx, 'T1').dispatchEvent(ev('drop', 5));
      expect(fx.componentInstance.reordered.length).toBe(0);
    });
  });

  it('empty, null and undefined values render an empty list without throwing', async () => {
    const fx = await render();
    for (const v of [[], null, undefined]) {
      fx.componentInstance.value.set(v as unknown as unknown[]);
      await expect(settle(fx)).resolves.toBeUndefined();
      expect(items(fx).length).toBe(0);
      for (const l of ['Move up', 'Move to bottom']) expect(btn(fx, l).disabled).toBe(true);
    }
  });

  it('primitive items, null items and duplicates render', async () => {
    const fx = await render();
    fx.componentInstance.value.set(['a', 'a', null, 3]);
    await settle(fx);
    expect(items(fx).length).toBe(4);
  });

  it('items without the field render an empty label', async () => {
    const fx = await render();
    fx.componentInstance.value.set([{ other: 1 }, null]);
    await settle(fx);
    expect(texts(fx)).toEqual(['', '']);
  });

  it('a very long list renders and moves without throwing', async () => {
    const fx = await render();
    const big = mk(1500);
    fx.componentInstance.value.set(big);
    fx.componentInstance.selection.set([big[700]]);
    await settle(fx);
    btn(fx, 'Move to top').click();
    await settle(fx);
    expect((fx.componentInstance.value() as Task[])[0].id).toBe(701);
  });

  it('rapid repeated moves end at the edge and then stop emitting', async () => {
    const fx = await render();
    await pick(fx, 'T3');
    for (let i = 0; i < 10; i++) {
      const b = btn(fx, 'Move up');
      if (!b.disabled) b.click();
      fx.detectChanges();
    }
    expect(order(fx)[0]).toBe('T3');
    expect(fx.componentInstance.reordered.length).toBe(2);
  });

  it('double click and Enter on an item do not reorder', async () => {
    const fx = await render();
    row(fx, 'T2').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    key(row(fx, 'T2'), 'Enter');
    expect(order(fx)).toEqual(['T1', 'T2', 'T3', 'T4', 'T5']);
  });
});
