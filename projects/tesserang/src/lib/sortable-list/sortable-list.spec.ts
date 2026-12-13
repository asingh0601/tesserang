import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngLiveAnnouncer } from '../live-announcer/live-announcer';
import { TngSortableList } from './sortable-list';
import { tngAutoScrollStep, tngMoveItem, tngSortableIndex, tngSortableKeys, tngSortableLabel, TngSortableReorder } from './sortable-logic';

describe('tngMoveItem', () => {
  const abcd = ['a', 'b', 'c', 'd'];

  it('moves forward, backward and to the ends', () => {
    expect(tngMoveItem(abcd, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(tngMoveItem(abcd, 3, 1)).toEqual(['a', 'd', 'b', 'c']);
    expect(tngMoveItem(abcd, 1, 0)).toEqual(['b', 'a', 'c', 'd']);
    expect(tngMoveItem(abcd, 0, 3)).toEqual(['b', 'c', 'd', 'a']);
  });

  it('never changes its input', () => {
    const before = abcd.slice();
    const out = tngMoveItem(abcd, 0, 3);
    expect(abcd).toEqual(before);
    expect(out).not.toBe(abcd);
  });

  it('returns a copy for no-ops and invalid indexes', () => {
    expect(tngMoveItem(abcd, 2, 2)).toEqual(abcd);
    expect(tngMoveItem(abcd, 2, 2)).not.toBe(abcd);
    expect(tngMoveItem(abcd, -1, 1)).toEqual(abcd);
    expect(tngMoveItem(abcd, 4, 1)).toEqual(abcd);
    expect(tngMoveItem(abcd, 1.5, 0)).toEqual(abcd);
    expect(tngMoveItem(abcd, NaN, 0)).toEqual(abcd);
  });

  it('clamps the target and truncates a fraction', () => {
    expect(tngMoveItem(abcd, 0, 99)).toEqual(['b', 'c', 'd', 'a']);
    expect(tngMoveItem(abcd, 3, -5)).toEqual(['d', 'a', 'b', 'c']);
    expect(tngMoveItem(abcd, 0, 1.9)).toEqual(['b', 'a', 'c', 'd']);
    expect(tngMoveItem(abcd, 0, NaN)).toEqual(abcd);
  });

  it('handles empty and single lists', () => {
    expect(tngMoveItem([], 0, 1)).toEqual([]);
    expect(tngMoveItem(['x'], 0, 5)).toEqual(['x']);
  });

  it('keeps every item and is fast for 5,000 items', () => {
    const big = Array.from({ length: 5000 }, (_, i) => i);
    const t = performance.now();
    const out = tngMoveItem(big, 0, 4999);
    expect(performance.now() - t).toBeLessThan(50);
    expect(out.length).toBe(5000);
    expect(out[4999]).toBe(0);
    expect(out[0]).toBe(1);
    expect(new Set(out).size).toBe(5000);
  });
});

describe('tngSortableIndex', () => {
  const centers = [10, 30, 50, 70, 90];
  const at = (i: number) => centers[i];

  it('counts the items whose centre lies before the pointer', () => {
    expect(tngSortableIndex(5, at, 0)).toBe(0);
    expect(tngSortableIndex(5, at, 31)).toBe(2);
    expect(tngSortableIndex(5, at, 50)).toBe(2);
    expect(tngSortableIndex(5, at, 51)).toBe(3);
    expect(tngSortableIndex(5, at, 1000)).toBe(5);
  });

  it('works for an empty list and for a descending (right-to-left) row', () => {
    expect(tngSortableIndex(0, at, 10)).toBe(0);
    const rtl = [90, 70, 50, 30, 10];
    expect(tngSortableIndex(5, (i) => rtl[i], 60, true)).toBe(2);
    expect(tngSortableIndex(5, (i) => rtl[i], 100, true)).toBe(0);
  });

  it('measures only a few centres in a 5,000 item list', () => {
    let reads = 0;
    const idx = tngSortableIndex(5000, (i) => (reads++, i * 10 + 5), 25003);
    expect(idx).toBe(2500);
    expect(reads).toBeLessThanOrEqual(14);
  });
});

describe('small helpers', () => {
  it('auto-scroll speed grows towards the edge and is 0 beyond the edge zone', () => {
    expect(tngAutoScrollStep(100)).toBe(0);
    expect(tngAutoScrollStep(56)).toBe(0);
    expect(tngAutoScrollStep(0)).toBe(18);
    expect(tngAutoScrollStep(-20)).toBe(18);
    expect(tngAutoScrollStep(28)).toBe(9);
    expect(tngAutoScrollStep(55)).toBe(2);
  });

  it('makes repeated keys unique', () => {
    expect(tngSortableKeys(['a', 'b', 'a', 'a'], (x) => x)).toEqual(['a', 'b', 'a#2', 'a#3']);
    expect(tngSortableKeys([], (x) => x)).toEqual([]);
    expect(tngSortableKeys([{ id: 1 }, { id: 1 }], (x) => x.id)).toEqual(['1', '1#2']);
  });

  it('labels items', () => {
    expect(tngSortableLabel('x')).toBe('x');
    expect(tngSortableLabel({ title: 'T', name: 'N' })).toBe('T');
    expect(tngSortableLabel({ name: 'N' })).toBe('N');
    expect(tngSortableLabel({ id: 7 })).toBe('7');
    expect(tngSortableLabel(null)).toBe('');
    expect(tngSortableLabel(3)).toBe('3');
  });
});

interface Task {
  id: number;
  title: string;
}
const tasks = (n = 4): Task[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, title: 'Task ' + (i + 1) }));

@Component({
  imports: [TngSortableList],
  template: `
    <tng-sortable-list [(items)]="items" [handle]="handle" [direction]="direction" [disabled]="disabled" [itemDisabled]="locked" (reordered)="events.push($event)">
      <ng-template #item let-t let-i="index"><b class="t">{{ i }}:{{ t.title }}</b></ng-template>
    </tng-sortable-list>
  `,
})
class Host {
  items = signal<Task[]>(tasks());
  handle = false;
  direction: 'vertical' | 'horizontal' = 'vertical';
  disabled = false;
  locked = (t: Task) => t.id === 2;
  events: TngSortableReorder<Task>[] = [];
}

describe('TngSortableList', () => {
  afterEach(() => document.querySelectorAll('[data-tng-live-announcer]').forEach((n) => n.remove()));

  async function render(setup: (h: Host) => void = () => undefined) {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    setup(f.componentInstance);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const key = async (f: any, k: string, el: Element) => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    await settle(f);
  };
  const target = (f: any, id: number) => f.nativeElement.querySelector(`[data-tng-key="${id}"]`) as HTMLElement;
  const order = (f: any) => Array.from(f.nativeElement.querySelectorAll('.t') as NodeListOf<HTMLElement>).map((e) => e.textContent!.split(':')[1]);
  const said = () => TestBed.inject(TngLiveAnnouncer).history().map((h) => h.message);

  it('renders every item through the template with its index', async () => {
    const f = await render();
    expect(order(f)).toEqual(['Task 1', 'Task 2', 'Task 3', 'Task 4']);
    expect((f.nativeElement.querySelectorAll('.t')[2] as HTMLElement).textContent).toBe('2:Task 3');
  });

  it('has one tab stop and exposes role description and instructions', async () => {
    const f = await render();
    const stops = Array.from(f.nativeElement.querySelectorAll('[data-tng-key]')).filter((e: any) => e.tabIndex === 0);
    expect(stops.length).toBe(1);
    const first = target(f, 1);
    expect(first.getAttribute('aria-roledescription')).toBe('sortable item');
    expect(f.nativeElement.querySelector('#' + first.getAttribute('aria-describedby'))?.textContent).toContain('Space or Enter');
  });

  it('moves an item with the keyboard, previews it, announces it and commits on drop', async () => {
    const f = await render();
    await key(f, ' ', target(f, 1));
    expect(said().at(-1)).toContain('Picked up Task 1, position 1 of 4');
    await key(f, 'ArrowDown', target(f, 1));
    await key(f, 'ArrowDown', target(f, 1));
    expect(order(f)).toEqual(['Task 2', 'Task 3', 'Task 1', 'Task 4']);
    expect(said().at(-1)).toBe('Task 1, position 3 of 4');
    // still a preview: the model changes on drop
    expect(f.componentInstance.items().map((t) => t.id)).toEqual([1, 2, 3, 4]);
    await key(f, 'Enter', target(f, 1));
    expect(f.componentInstance.items().map((t) => t.id)).toEqual([2, 3, 1, 4]);
    expect(said().at(-1)).toBe('Dropped Task 1, position 3 of 4');
    expect(f.componentInstance.events.length).toBe(1);
    expect(f.componentInstance.events[0]).toMatchObject({ from: 0, to: 2 });
    expect(f.componentInstance.events[0].item.id).toBe(1);
    expect(f.componentInstance.events[0].items.map((t) => t.id)).toEqual([2, 3, 1, 4]);
  });

  it('keeps focus on the moved item after each step', async () => {
    const f = await render();
    target(f, 1).focus();
    await key(f, ' ', target(f, 1));
    await key(f, 'ArrowDown', target(f, 1));
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement).toBe(target(f, 1));
  });

  it('cancels with Escape and leaves the list and events untouched', async () => {
    const f = await render();
    await key(f, ' ', target(f, 3));
    await key(f, 'ArrowUp', target(f, 3));
    expect(order(f)[1]).toBe('Task 3');
    await key(f, 'Escape', target(f, 3));
    expect(order(f)).toEqual(['Task 1', 'Task 2', 'Task 3', 'Task 4']);
    expect(f.componentInstance.items().map((t) => t.id)).toEqual([1, 2, 3, 4]);
    expect(f.componentInstance.events.length).toBe(0);
    expect(said().at(-1)).toContain('Move cancelled. Task 3 is back at position 3 of 4');
  });

  it('stops at the ends and jumps with Home and End', async () => {
    const f = await render();
    await key(f, ' ', target(f, 1));
    await key(f, 'ArrowUp', target(f, 1));
    expect(order(f)[0]).toBe('Task 1');
    await key(f, 'End', target(f, 1));
    expect(order(f)[3]).toBe('Task 1');
    await key(f, 'ArrowDown', target(f, 1));
    expect(order(f)[3]).toBe('Task 1');
    await key(f, 'Home', target(f, 1));
    expect(order(f)[0]).toBe('Task 1');
    await key(f, ' ', target(f, 1));
    expect(f.componentInstance.events.length).toBe(0);
  });

  it('dropping in place emits nothing', async () => {
    const f = await render();
    await key(f, ' ', target(f, 2 + 2));
    await key(f, ' ', target(f, 4));
    expect(f.componentInstance.events.length).toBe(0);
    expect(f.componentInstance.items().map((t) => t.id)).toEqual([1, 2, 3, 4]);
  });

  it('moves focus between items with the arrow keys when nothing is picked up', async () => {
    const f = await render();
    target(f, 1).focus();
    await key(f, 'ArrowDown', target(f, 1));
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement).toBe(target(f, 2));
    await key(f, 'End', target(f, 2));
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement).toBe(target(f, 4));
  });

  it('does not pick up a disabled item, but others may move past it', async () => {
    const f = await render();
    await key(f, ' ', target(f, 2));
    expect(f.nativeElement.querySelector('.tng-sortable__item--grabbed')).toBeNull();
    expect(target(f, 2).getAttribute('aria-disabled')).toBe('true');
    await key(f, ' ', target(f, 1));
    await key(f, 'ArrowDown', target(f, 1));
    await key(f, ' ', target(f, 1));
    expect(f.componentInstance.items().map((t) => t.id)).toEqual([2, 1, 3, 4]);
  });

  it('ignores everything while the whole list is disabled', async () => {
    const f = await render((h) => (h.disabled = true));
    await key(f, ' ', target(f, 1));
    expect(f.nativeElement.querySelector('.tng-sortable__item--grabbed')).toBeNull();
    expect(target(f, 1).hasAttribute('tabindex')).toBe(false);
  });

  it('uses Left and Right in a horizontal list', async () => {
    const f = await render((h) => (h.direction = 'horizontal'));
    await key(f, ' ', target(f, 1));
    await key(f, 'ArrowDown', target(f, 1));
    expect(order(f)[0]).toBe('Task 1');
    await key(f, 'ArrowRight', target(f, 1));
    expect(order(f)).toEqual(['Task 2', 'Task 1', 'Task 3', 'Task 4']);
    await key(f, 'ArrowLeft', target(f, 1));
    expect(order(f)[0]).toBe('Task 1');
  });

  it('with a handle, the handle is the keyboard target and has a name', async () => {
    const f = await render((h) => (h.handle = true));
    const handle = target(f, 1);
    expect(handle.tagName).toBe('BUTTON');
    expect(handle.getAttribute('aria-label')).toBe('Drag to reorder: Task 1');
    await key(f, 'Enter', handle);
    await key(f, 'ArrowDown', handle);
    await key(f, 'Enter', handle);
    expect(f.componentInstance.items().map((t) => t.id)).toEqual([2, 1, 3, 4]);
  });

  it('moveItem reorders without dragging and announces', async () => {
    const f = await render();
    const list = f.debugElement.children[0].componentInstance as TngSortableList<Task>;
    expect(list.moveItem(3, 0)).toBe(true);
    await settle(f);
    expect(f.componentInstance.items().map((t) => t.id)).toEqual([4, 1, 2, 3]);
    expect(f.componentInstance.events[0]).toMatchObject({ from: 3, to: 0 });
    expect(list.moveItem(0, 0)).toBe(false);
    expect(list.moveItem(9, 0)).toBe(false);
    expect(list.moveItem(-1, 0)).toBe(false);
  });

  it('ends a move in progress when its item is removed from the list', async () => {
    const f = await render();
    await key(f, ' ', target(f, 3));
    f.componentInstance.items.set(tasks().filter((t) => t.id !== 3));
    await settle(f);
    expect(f.nativeElement.querySelector('.tng-sortable__item--grabbed')).toBeNull();
    expect(order(f)).toEqual(['Task 1', 'Task 2', 'Task 4']);
  });

  it('copes with repeated keys (items without ids)', async () => {
    @Component({ imports: [TngSortableList], template: `<tng-sortable-list [(items)]="items" />` })
    class Plain {
      items = signal(['x', 'y', 'x']);
    }
    const f = TestBed.createComponent(Plain);
    f.detectChanges();
    await f.whenStable();
    expect(f.nativeElement.querySelectorAll('.tng-sortable__item').length).toBe(3);
    const text = Array.from(f.nativeElement.querySelectorAll('.tng-sortable__text') as NodeListOf<HTMLElement>).map((e) => e.textContent);
    expect(text).toEqual(['x', 'y', 'x']);
  });

  it('renders and reorders 5,000 items', async () => {
    const f = await render((h) => h.items.set(tasks(5000)));
    expect(f.nativeElement.querySelectorAll('.tng-sortable__item').length).toBe(5000);
    const t = performance.now();
    const list = f.debugElement.children[0].componentInstance as TngSortableList<Task>;
    list.moveItem(4999, 0);
    await settle(f);
    expect(performance.now() - t).toBeLessThan(2000);
    expect(order(f)[0]).toBe('Task 5000');
    expect(f.componentInstance.items().length).toBe(5000);
  });
});
