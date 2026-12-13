import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngTreeTable, TngTreeTableColumn, TngTreeTableColumnResize, TngTreeTableNode } from './tree-table';

const NODES: TngTreeTableNode[] = [
  { expanded: true, data: { name: 'Website relaunch', owner: 'Dana' }, children: [{ data: { name: 'Design', owner: 'Mei' } }] },
  { data: { name: 'Billing', owner: 'Sam' } },
];

@Component({
  imports: [TngTreeTable],
  template: `<tng-tree-table [value]="nodes" [columns]="columns()" [resizableColumns]="resizable()" [minColumnWidth]="80" (columnResize)="events.push($event)" ariaLabel="Tasks" />`,
})
class Host {
  nodes = NODES;
  resizable = signal(true);
  columns = signal<TngTreeTableColumn[]>([
    { field: 'name', header: 'Name', sortable: true },
    { field: 'owner', header: 'Owner' },
    { field: 'fixed', header: 'Fixed', resizable: false },
  ]);
  events: TngTreeTableColumnResize[] = [];
}

async function settle(f: ComponentFixture<unknown>) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

describe('TngTreeTable column resizing', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    await settle(f);
    const root = f.nativeElement as HTMLElement;
    // jsdom has no layout: give every header a width the freeze step can read
    root.querySelectorAll<HTMLElement>('thead th').forEach((th) => {
      th.getBoundingClientRect = () => ({ width: 150, height: 30, top: 0, left: 0, right: 150, bottom: 30, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    });
    const th = (field: string) => root.querySelector(`thead th[data-field="${field}"]`) as HTMLElement;
    const key = async (el: HTMLElement, k: string, init: KeyboardEventInit = {}) => {
      el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));
      await settle(f);
    };
    return { f, root, host: f.componentInstance, th, key };
  }

  it('shows no handles unless resizableColumns is on, and none for a column with resizable false', async () => {
    const t = await render();
    expect(t.root.querySelectorAll('.tng-treetable__resizer').length).toBe(2);
    expect(t.th('fixed').querySelector('.tng-treetable__resizer')).toBeNull();
    t.host.resizable.set(false);
    await settle(t.f);
    expect(t.root.querySelectorAll('.tng-treetable__resizer').length).toBe(0);
  });

  it('Alt+ArrowRight and Alt+ArrowLeft change the width by the step and emit columnResize', async () => {
    const t = await render();
    await t.key(t.th('owner'), 'ArrowRight', { altKey: true });
    expect(t.th('owner').style.width).toBe('160px');
    expect(t.host.events.at(-1)).toMatchObject({ width: 160, previousWidth: 150 });
    expect(t.host.events.at(-1)!.column.field).toBe('owner');
    await t.key(t.th('owner'), 'ArrowLeft', { altKey: true, shiftKey: true });
    expect(t.th('owner').style.width).toBe('110px');
    expect(t.root.querySelector('[role="status"]')!.textContent).toBe('Owner width 110 pixels');
  });

  it('a column added after the freeze starts from its measured width, not from zero', async () => {
    const t = await render();
    await t.key(t.th('owner'), 'ArrowRight', { altKey: true });
    t.host.columns.update((c) => [...c, { field: 'late', header: 'Late' }]);
    await settle(t.f);
    t.th('late').getBoundingClientRect = () => ({ width: 200, height: 30, top: 0, left: 0, right: 200, bottom: 30, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    await t.key(t.th('late'), 'ArrowRight', { altKey: true });
    expect(t.host.events.at(-1)).toMatchObject({ width: 210, previousWidth: 200 });
  });

  it('sizes header and body cells as border boxes so a frozen width does not grow by the padding', async () => {
    const t = await render();
    expect(getComputedStyle(t.th('owner')).boxSizing).toBe('border-box');
    expect(getComputedStyle(t.root.querySelector('tbody td') as HTMLElement).boxSizing).toBe('border-box');
  });

  it('keys typed in the sort button of a header resize too, and plain arrows do nothing', async () => {
    const t = await render();
    await t.key(t.th('name').querySelector('button') as HTMLElement, 'ArrowRight', { altKey: true });
    expect(t.th('name').style.width).toBe('160px');
    const before = t.host.events.length;
    await t.key(t.th('name'), 'ArrowRight');
    expect(t.host.events.length).toBe(before);
  });

  it('never goes below the minimum width', async () => {
    const t = await render();
    for (let i = 0; i < 10; i++) await t.key(t.th('owner'), 'ArrowLeft', { altKey: true, shiftKey: true });
    expect(t.th('owner').style.width).toBe('80px');
  });

  it('freezes the other columns at their widths and makes the table fixed', async () => {
    const t = await render();
    await t.key(t.th('owner'), 'ArrowRight', { altKey: true });
    expect(t.th('name').style.width).toBe('150px');
    expect(t.root.querySelector('table')!.classList.contains('is-fixed')).toBe(true);
    expect(t.root.querySelector('table')!.style.width).toBe('460px');
  });

  it('a non-sortable resizable header is focusable and advertises its shortcuts', async () => {
    const t = await render();
    expect(t.th('owner').getAttribute('tabindex')).toBe('0');
    expect(t.th('name').getAttribute('tabindex')).toBeNull();
    expect(t.th('owner').getAttribute('aria-keyshortcuts')).toContain('Alt+ArrowRight');
  });

  it('dragging the handle resizes and emits once when the drag ends', async () => {
    const t = await render();
    const handle = t.th('owner').querySelector('.tng-treetable__resizer') as HTMLElement;
    handle.setPointerCapture = () => undefined;
    const ev = (type: string, x: number) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(e, { clientX: x, pointerId: 1, button: 0 });
      return e;
    };
    handle.dispatchEvent(ev('pointerdown', 100));
    handle.dispatchEvent(ev('pointermove', 140));
    await settle(t.f);
    expect(t.th('owner').style.width).toBe('190px');
    expect(t.host.events.length).toBe(0);
    handle.dispatchEvent(ev('pointerup', 140));
    await settle(t.f);
    expect(t.host.events.length).toBe(1);
    expect(t.host.events[0]).toMatchObject({ width: 190, previousWidth: 150 });
  });

  it('double click on the handle and Alt+Home auto-fit using the measured natural width', async () => {
    const t = await render();
    const table = t.root.querySelector('table') as HTMLElement;
    let measuring = false;
    const original = t.th('owner').getBoundingClientRect;
    t.th('owner').getBoundingClientRect = function () {
      measuring = table.classList.contains('is-measuring');
      return measuring ? ({ ...original.call(this), width: 222 } as DOMRect) : original.call(this);
    };
    (t.th('owner').querySelector('.tng-treetable__resizer') as HTMLElement).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await settle(t.f);
    expect(t.th('owner').style.width).toBe('222px');
    expect(table.classList.contains('is-measuring')).toBe(false);
    expect(t.host.events.at(-1)).toMatchObject({ width: 222 });
    await t.key(t.th('owner'), 'ArrowLeft', { altKey: true });
    await t.key(t.th('owner'), 'Home', { altKey: true });
    expect(t.th('owner').style.width).toBe('222px');
  });
});
