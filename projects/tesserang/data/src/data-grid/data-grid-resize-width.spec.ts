import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDataGrid } from './data-grid';

@Component({
  imports: [TngDataGrid],
  template: `<div style="width: 900px"><tng-data-grid label="G" [data]="rows" [columns]="cols" /></div>`,
})
class Host {
  rows = [
    { a: 'x', b: 'y', c: 'z' },
    { a: 'p', b: 'q', c: 'r' },
  ];
  cols = [
    { field: 'a', header: 'A', resizable: true },
    { field: 'b', header: 'B', resizable: true },
    { field: 'c', header: 'C', resizable: true },
  ];
}

describe('TngDataGrid column resize keeps the table full width', () => {
  async function frozenGrid() {
    TestBed.configureTestingModule({});
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    const grid = f.debugElement.query((d) => d.name === 'tng-data-grid').componentInstance as { frozen: { set(v: boolean): void }; widths: { set(v: Record<string, number>): void } };
    // what the first drag does: freeze every column at a width
    grid.widths.set({ a: 80, b: 80, c: 80 });
    grid.frozen.set(true);
    f.detectChanges();
    await f.whenStable();
    return f;
  }

  it('sets a min-width instead of a fixed width, so the table never ends short of its container', async () => {
    const f = await frozenGrid();
    const table: HTMLTableElement = f.nativeElement.querySelector('table');
    expect(table.style.minWidth).not.toBe('');
    expect(table.style.width).toBe('');
    expect(table.getBoundingClientRect().width).toBeGreaterThanOrEqual(table.parentElement!.clientWidth - 1);
  });

  it('leaves the last column automatic so it takes up the slack', async () => {
    const f = await frozenGrid();
    const cols = Array.from<HTMLElement>(f.nativeElement.querySelectorAll('col')).filter((c) => c.style.width !== '' || true);
    const widths = cols.map((c) => c.style.width);
    expect(widths).toContain('80px');
    expect(widths[widths.length - 1]).toBe('');
  });
});
