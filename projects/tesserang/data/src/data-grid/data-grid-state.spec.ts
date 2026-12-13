import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngDataGrid } from './data-grid';
import { TngGridColumn } from './grid-types';

interface Row {
  id: number;
  name: string;
  team: string;
}

const ROWS: Row[] = [
  { id: 1, name: 'Asha', team: 'A' },
  { id: 2, name: 'Ravi', team: 'A' },
  { id: 3, name: 'Meera', team: 'B' },
];
const COLS: TngGridColumn<Row>[] = [
  { field: 'name', header: 'Name' },
  { field: 'team', header: 'Team', filter: 'text' },
];

@Component({
  imports: [TngDataGrid],
  template: `<tng-data-grid label="G" [data]="rows" [columns]="cols" dataKey="id" globalSearch [(groupBy)]="groupBy" [paginator]="false" />`,
})
class Host {
  rows = ROWS;
  cols = COLS;
  groupBy = signal<readonly string[]>([]);
  grid = viewChild.required(TngDataGrid<Row>);
}

@Component({
  imports: [TngDataGrid],
  template: `<tng-data-grid label="G2" [data]="rows()" [columns]="cols()" dataKey="id" [groupBy]="groupBy()" [paginator]="false" />`,
})
class Host2 {
  rows = signal<Row[]>(ROWS);
  cols = signal<TngGridColumn<Row>[]>(COLS);
  groupBy = signal<readonly string[]>([]);
}

async function settle(f: ComponentFixture<unknown>) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

describe('TngDataGrid getState and setState', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    await settle(f);
    return { f, host: f.componentInstance, grid: f.componentInstance.grid(), root: f.nativeElement as HTMLElement };
  }

  it('reads and applies filters, sort, columns, grouping and search as one JSON-safe object', async () => {
    const t = await render();
    expect(t.grid.getState()).toEqual({ filters: {}, sort: [], columns: { order: ['name', 'team'], hidden: [] }, groupBy: [], search: '' });
    t.grid.setState({ filters: {}, sort: [{ field: 'name', order: -1 }], columns: { order: ['team', 'name'], hidden: ['team'] }, groupBy: ['team'], search: 'a' });
    await settle(t.f);
    const s = t.grid.getState();
    expect(s.sort).toEqual([{ field: 'name', order: -1 }]);
    expect(s.search).toBe('a');
    expect(s.groupBy).toEqual(['team']);
    expect(s.columns).toEqual({ order: ['team', 'name'], hidden: ['team'] });
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
    expect(t.host.groupBy()).toEqual(['team']); // groupBy is two-way now
    const heads = Array.from(t.root.querySelectorAll('thead th[data-field]')).map((h) => (h as HTMLElement).dataset['field']);
    expect(heads).toEqual(['name']);
  });

  it('setState with nothing resets to the column definitions', async () => {
    const t = await render();
    t.grid.setState({ search: 'x', columns: { order: ['team', 'name'], hidden: ['name'] }, groupBy: ['team'] });
    await settle(t.f);
    t.grid.setState(null);
    await settle(t.f);
    expect(t.grid.getState()).toEqual({ filters: {}, sort: [], columns: { order: ['name', 'team'], hidden: [] }, groupBy: [], search: '' });
  });

  it('setState ignores malformed parts of a state instead of throwing', async () => {
    const t = await render();
    const junk = { filters: [1, 2], sort: 'name', search: 42, groupBy: { a: 1 }, columns: 'nope' } as unknown as Parameters<typeof t.grid.setState>[0];
    expect(() => t.grid.setState(junk)).not.toThrow();
    await settle(t.f);
    expect(t.grid.getState()).toEqual({ filters: {}, sort: [], columns: { order: ['name', 'team'], hidden: [] }, groupBy: [], search: '' });
    const mixed = { sort: [null, { field: 'name', order: -1 }, { order: 1 }], groupBy: ['team', 7], filters: JSON.parse('{"__proto__":{"x":1},"team":"A"}') } as unknown as Parameters<typeof t.grid.setState>[0];
    t.grid.setState(mixed);
    await settle(t.f);
    const s = t.grid.getState();
    expect(s.sort).toEqual([{ field: 'name', order: -1 }]);
    expect(s.groupBy).toEqual(['team']);
    expect(s.filters).toEqual({ team: 'A' });
    expect(({} as Record<string, unknown>)['x']).toBeUndefined();
  });

  it('renders with null data, empty columns and a grouping on an unknown field', async () => {
    TestBed.configureTestingModule({ imports: [Host2] });
    const f = TestBed.createComponent(Host2);
    await settle(f);
    const root = f.nativeElement as HTMLElement;
    f.componentInstance.rows.set(null as unknown as Row[]);
    await settle(f);
    expect(root.querySelectorAll('tbody tr').length).toBeLessThanOrEqual(1);
    f.componentInstance.rows.set(ROWS);
    f.componentInstance.groupBy.set(['nope']);
    await settle(f);
    expect(root.querySelectorAll('tbody tr').length).toBeGreaterThan(0);
    f.componentInstance.cols.set([]);
    await settle(f);
    expect(root.querySelector('table')).not.toBeNull();
  });

  it('keeps [groupBy] working as a plain input', async () => {
    const t = await render();
    t.host.groupBy.set(['team']);
    await settle(t.f);
    expect(t.root.querySelectorAll('.tng-grid__group, [class*="group"]').length).toBeGreaterThan(0);
  });
});
