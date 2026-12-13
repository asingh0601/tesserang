import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngPickList } from './pick-list';

interface P {
  id: number;
  who: { name: string };
}
const person = (id: number, name: string): P => ({ id, who: { name } });

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngPickList],
  template: `
    <tng-pick-list
      id="p"
      [(source)]="source"
      [(target)]="target"
      field="who.name"
      sourceHeader="Available"
      [targetHeader]="targetHeader()"
      [emptyMessage]="empty()"
      [height]="height()"
      [dragdrop]="dragdrop()"
      controlsLabel="Transfer"
      (moved)="moved.push($event)"
    />
  `,
})
class Host {
  source = signal<unknown[]>([person(1, 'Ann'), person(2, 'Bob'), person(3, 'Cy')]);
  target = signal<unknown[]>([person(4, 'Di')]);
  targetHeader = signal('Chosen');
  empty = signal('Empty list');
  height = signal('12rem');
  dragdrop = signal(true);
  moved: { items: unknown[]; to: 'source' | 'target' }[] = [];
}

describe('TngPickList', () => {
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
  const root = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#p') as HTMLElement;
  const box = (fx: { nativeElement: HTMLElement }, side: 0 | 1) => root(fx).querySelectorAll('tng-list-box')[side] as HTMLElement;
  const items = (fx: { nativeElement: HTMLElement }, side: 0 | 1) => Array.from(box(fx, side).querySelectorAll<HTMLElement>('.tng-listbox__item'));
  const names = (fx: { nativeElement: HTMLElement }, side: 0 | 1) => items(fx, side).map((i) => i.textContent?.trim());
  const item = (fx: { nativeElement: HTMLElement }, side: 0 | 1, n: string) => items(fx, side).find((i) => i.textContent?.trim() === n)!;
  const btn = (fx: { nativeElement: HTMLElement }, label: string) => root(fx).querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;
  const src = (fx: Awaited<ReturnType<typeof render>>) => (fx.componentInstance.source() as P[]).map((p) => p.who.name);
  const tgt = (fx: Awaited<ReturnType<typeof render>>) => (fx.componentInstance.target() as P[]).map((p) => p.who.name);
  function key(el: Element, k: string, init: KeyboardEventInit = {}) {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(e);
    return e;
  }

  it('renders both lists with headers, counts, item labels from a dotted field and labelled controls', async () => {
    const fx = await render();
    const heads = Array.from(root(fx).querySelectorAll('.tng-pick__header')).map((h) => h.textContent?.replace(/\s+/g, ' ').trim());
    expect(heads).toEqual(['Available 3', 'Chosen 1']);
    expect(names(fx, 0)).toEqual(['Ann', 'Bob', 'Cy']);
    expect(names(fx, 1)).toEqual(['Di']);
    expect(root(fx).querySelector('.tng-pick__controls')?.getAttribute('aria-label')).toBe('Transfer');
    expect(box(fx, 0).querySelector('[role=listbox]')?.getAttribute('aria-label')).toBe('Available');
    expect((box(fx, 0) as HTMLElement).style.height).toBe('12rem');
  });

  it('a missing target header hides it and falls back to an accessible name', async () => {
    const fx = await render();
    fx.componentInstance.targetHeader.set('');
    await settle(fx);
    expect(root(fx).querySelectorAll('.tng-pick__header').length).toBe(1);
    expect(box(fx, 1).querySelector('[role=listbox]')?.getAttribute('aria-label')).toBe('Target');
  });

  it('move buttons reflect selection and list content', async () => {
    const fx = await render();
    expect(btn(fx, 'Move selected to target').disabled).toBe(true);
    expect(btn(fx, 'Move all to target').disabled).toBe(false);
    expect(btn(fx, 'Move selected to source').disabled).toBe(true);
    expect(btn(fx, 'Move all to source').disabled).toBe(false);
    item(fx, 0, 'Ann').click();
    await settle(fx);
    expect(btn(fx, 'Move selected to target').disabled).toBe(false);
    fx.componentInstance.source.set([]);
    fx.componentInstance.target.set([]);
    await settle(fx);
    expect(btn(fx, 'Move all to target').disabled).toBe(true);
    expect(btn(fx, 'Move all to source').disabled).toBe(true);
  });

  it('moves the selected items to the target at the end, clears their selection and emits moved', async () => {
    const fx = await render();
    item(fx, 0, 'Ann').click();
    item(fx, 0, 'Cy').click();
    await settle(fx);
    btn(fx, 'Move selected to target').click();
    await settle(fx);
    expect(src(fx)).toEqual(['Bob']);
    expect(tgt(fx)).toEqual(['Di', 'Ann', 'Cy']);
    expect(names(fx, 1)).toEqual(['Di', 'Ann', 'Cy']);
    expect(items(fx, 1).every((i) => i.getAttribute('aria-selected') === 'false')).toBe(true);
    expect(fx.componentInstance.moved.length).toBe(1);
    expect(fx.componentInstance.moved[0].to).toBe('target');
    expect(fx.componentInstance.moved[0].items.length).toBe(2);
    expect(btn(fx, 'Move selected to target').disabled).toBe(true);
  });

  it('moves selected items back to the source', async () => {
    const fx = await render();
    item(fx, 1, 'Di').click();
    await settle(fx);
    btn(fx, 'Move selected to source').click();
    await settle(fx);
    expect(src(fx)).toEqual(['Ann', 'Bob', 'Cy', 'Di']);
    expect(tgt(fx)).toEqual([]);
    expect(fx.componentInstance.moved[0].to).toBe('source');
  });

  it('move all transfers every item both ways', async () => {
    const fx = await render();
    btn(fx, 'Move all to target').click();
    await settle(fx);
    expect(src(fx)).toEqual([]);
    expect(tgt(fx)).toEqual(['Di', 'Ann', 'Bob', 'Cy']);
    btn(fx, 'Move all to source').click();
    await settle(fx);
    expect(tgt(fx)).toEqual([]);
    expect(src(fx).length).toBe(4);
    expect(fx.componentInstance.moved.length).toBe(2);
  });

  it('empty lists show the empty message', async () => {
    const fx = await render();
    btn(fx, 'Move all to target').click();
    await settle(fx);
    expect(box(fx, 0).querySelector('.tng-listbox__empty')?.textContent?.trim()).toBe('Empty list');
  });

  it('double click moves one item across', async () => {
    const fx = await render();
    item(fx, 0, 'Bob').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await settle(fx);
    expect(src(fx)).toEqual(['Ann', 'Cy']);
    expect(tgt(fx)).toEqual(['Di', 'Bob']);
    item(fx, 1, 'Di').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await settle(fx);
    expect(src(fx)).toEqual(['Ann', 'Cy', 'Di']);
  });

  it('Enter on an item moves it across', async () => {
    const fx = await render();
    const e = key(item(fx, 0, 'Ann'), 'Enter');
    await settle(fx);
    expect(e.defaultPrevented).toBe(true);
    expect(tgt(fx)).toEqual(['Di', 'Ann']);
  });

  it('keyboard navigation inside a list: arrows, Home, End, Space and Ctrl+A', async () => {
    const fx = await render();
    item(fx, 0, 'Ann').focus();
    key(item(fx, 0, 'Ann'), 'ArrowDown');
    expect(document.activeElement?.textContent?.trim()).toBe('Bob');
    key(item(fx, 0, 'Bob'), 'End');
    expect(document.activeElement?.textContent?.trim()).toBe('Cy');
    key(item(fx, 0, 'Cy'), 'Home');
    expect(document.activeElement?.textContent?.trim()).toBe('Ann');
    key(item(fx, 0, 'Ann'), ' ');
    await settle(fx);
    expect(item(fx, 0, 'Ann').getAttribute('aria-selected')).toBe('true');
    key(item(fx, 0, 'Ann'), 'a', { ctrlKey: true });
    await settle(fx);
    expect(items(fx, 0).every((i) => i.getAttribute('aria-selected') === 'true')).toBe(true);
    btn(fx, 'Move selected to target').click();
    await settle(fx);
    expect(src(fx)).toEqual([]);
  });

  it('moveSelected with a stale selection (items removed from outside) moves only what is still there', async () => {
    const fx = await render();
    const pl = fx.debugElement.children[0].componentInstance as TngPickList;
    item(fx, 0, 'Ann').click();
    await settle(fx);
    fx.componentInstance.source.set([person(9, 'Zed')]);
    await settle(fx);
    pl.moveSelected('target');
    await settle(fx);
    expect(src(fx)).toEqual(['Zed']);
    expect(tgt(fx)).toEqual(['Di']);
  });

  it('moveSelected and moveAll with nothing to move do not emit', async () => {
    const fx = await render();
    const pl = fx.debugElement.children[0].componentInstance as TngPickList;
    pl.moveSelected('target');
    pl.moveSelected('source');
    fx.componentInstance.source.set([]);
    await settle(fx);
    pl.moveAll('target');
    expect(fx.componentInstance.moved.length).toBe(0);
  });

  it('a long list moves in one go and keeps order', async () => {
    const fx = await render();
    fx.componentInstance.source.set(Array.from({ length: 2000 }, (_, i) => person(i, 'P' + i)));
    await settle(fx);
    btn(fx, 'Move all to target').click();
    await settle(fx);
    expect(fx.componentInstance.target().length).toBe(2001);
    expect(fx.componentInstance.source().length).toBe(0);
  });

  it('empty, null and undefined lists render without throwing', async () => {
    const fx = await render();
    for (const v of [[], null, undefined]) {
      fx.componentInstance.source.set(v as unknown as unknown[]);
      fx.componentInstance.target.set(v as unknown as unknown[]);
      await expect(settle(fx)).resolves.toBeUndefined();
      expect(items(fx, 0).length).toBe(0);
    }
  });

  it('the same object listed twice moves together because items are matched by reference', async () => {
    const fx = await render();
    const ann = person(1, 'Ann');
    fx.componentInstance.source.set([ann, ann, person(2, 'Bob')]);
    fx.componentInstance.target.set([]);
    await settle(fx);
    items(fx, 0)[0].click();
    await settle(fx);
    btn(fx, 'Move selected to target').click();
    await settle(fx);
    expect(src(fx)).toEqual(['Bob']);
    expect(tgt(fx)).toEqual(['Ann', 'Ann']);
  });

  it('dragdrop off removes draggable', async () => {
    const fx = await render();
    expect(items(fx, 0)[0].getAttribute('draggable')).toBe('true');
    fx.componentInstance.dragdrop.set(false);
    await settle(fx);
    expect(items(fx, 0)[0].hasAttribute('draggable')).toBe(false);
  });

  describe('drag and drop', () => {
    const ev = (type: string, y = 0) => new MouseEvent(type, { bubbles: true, cancelable: true, clientY: y });

    it('dragging from source onto an item of the target inserts at that position', async () => {
      const fx = await render();
      fx.componentInstance.target.set([person(4, 'Di'), person(5, 'Ed')]);
      await settle(fx);
      item(fx, 0, 'Bob').dispatchEvent(ev('dragstart'));
      item(fx, 1, 'Ed').dispatchEvent(ev('dragover', -5));
      await settle(fx);
      item(fx, 1, 'Ed').dispatchEvent(ev('drop', -5));
      item(fx, 0, 'Bob').dispatchEvent(ev('dragend'));
      await settle(fx);
      expect(src(fx)).toEqual(['Ann', 'Cy']);
      expect(tgt(fx)).toEqual(['Di', 'Bob', 'Ed']);
      expect(fx.componentInstance.moved.length).toBe(1);
    });

    it('dragging onto the empty target list appends', async () => {
      const fx = await render();
      fx.componentInstance.target.set([]);
      await settle(fx);
      item(fx, 0, 'Ann').dispatchEvent(ev('dragstart'));
      const list = box(fx, 1).querySelector('.tng-listbox__list') as HTMLElement;
      list.dispatchEvent(ev('dragover'));
      await settle(fx);
      expect(list.classList.contains('is-over')).toBe(true);
      list.dispatchEvent(ev('drop'));
      item(fx, 0, 'Bob').dispatchEvent(ev('dragend'));
      await settle(fx);
      expect(tgt(fx)).toEqual(['Ann']);
      expect(src(fx)).toEqual(['Bob', 'Cy']);
    });

    it('dragging within the same list reorders without emitting moved', async () => {
      const fx = await render();
      item(fx, 0, 'Ann').dispatchEvent(ev('dragstart'));
      item(fx, 0, 'Cy').dispatchEvent(ev('dragover', 5));
      item(fx, 0, 'Cy').dispatchEvent(ev('drop', 5));
      item(fx, 0, 'Ann').dispatchEvent(ev('dragend'));
      await settle(fx);
      expect(src(fx)).toEqual(['Bob', 'Cy', 'Ann']);
      expect(fx.componentInstance.moved.length).toBe(0);
    });

    it('dragging a multi selection moves all of it', async () => {
      const fx = await render();
      item(fx, 0, 'Ann').click();
      item(fx, 0, 'Bob').click();
      await settle(fx);
      item(fx, 0, 'Ann').dispatchEvent(ev('dragstart'));
      const list = box(fx, 1).querySelector('.tng-listbox__list') as HTMLElement;
      list.dispatchEvent(ev('dragover'));
      item(fx, 1, 'Di').dispatchEvent(ev('dragover', -1));
      item(fx, 1, 'Di').dispatchEvent(ev('drop', -1));
      item(fx, 0, 'Ann').dispatchEvent(ev('dragend'));
      await settle(fx);
      expect(tgt(fx)).toEqual(['Ann', 'Bob', 'Di']);
      expect(src(fx)).toEqual(['Cy']);
    });

    it('a drop with no active drag does nothing', async () => {
      const fx = await render();
      item(fx, 1, 'Di').dispatchEvent(ev('dragend'));
      item(fx, 1, 'Di').dispatchEvent(ev('drop', 5));
      expect(fx.componentInstance.moved.length).toBe(0);
      expect(tgt(fx)).toEqual(['Di']);
    });

    it('drags from an unrelated list (another pick list) are rejected', async () => {
      TestBed.resetTestingModule();
      @Component({
        changeDetection: ChangeDetectionStrategy.Default,
        imports: [TngPickList],
        template: `<tng-pick-list id="a" [(source)]="s1" [(target)]="t1" /><tng-pick-list id="b" [(source)]="s2" [(target)]="t2" />`,
      })
      class Two {
        s1 = signal<unknown[]>(['x']);
        t1 = signal<unknown[]>([]);
        s2 = signal<unknown[]>(['y']);
        t2 = signal<unknown[]>([]);
      }
      TestBed.configureTestingModule({ imports: [Two] });
      const fx = TestBed.createComponent(Two);
      fx.detectChanges();
      await fx.whenStable();
      const a = fx.nativeElement.querySelector('#a') as HTMLElement;
      const b = fx.nativeElement.querySelector('#b') as HTMLElement;
      a.querySelector('.tng-listbox__item')!.dispatchEvent(ev('dragstart'));
      const target = b.querySelectorAll('tng-list-box')[1].querySelector('.tng-listbox__list') as HTMLElement;
      const over = ev('dragover');
      target.dispatchEvent(over);
      target.dispatchEvent(ev('drop'));
      a.querySelector('.tng-listbox__item')!.dispatchEvent(ev('dragend'));
      expect(over.defaultPrevented).toBe(false);
      expect(fx.componentInstance.t2()).toEqual([]);
      expect(fx.componentInstance.s1()).toEqual(['x']);
    });
  });
});
