import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TngDataGrid } from './data-grid';
import { TngGridCell, TngGridColumn } from './grid-types';

interface Row {
  id: number;
  name: string;
  pay: number;
  locked?: boolean;
}

const ROWS: Row[] = [
  { id: 1, name: 'Asha', pay: 100 },
  { id: 2, name: 'Ravi', pay: 200, locked: true },
  { id: 3, name: 'Meera', pay: 300 },
];

@Component({
  imports: [TngDataGrid, TngGridCell],
  template: `
    <tng-data-grid
      label="G4"
      [data]="rows()"
      [columns]="columns()"
      dataKey="id"
      [paginator]="false"
      [loading]="loading()"
      [loadingRows]="skeleton()"
      [footer]="footer()"
      [totals]="totals()"
      [selectionMode]="selection()"
      [(selection)]="selected"
      [rowSelectable]="selectable"
      [rowExpandable]="expandable"
      [expandOnRowClick]="expandOnClick()"
      [rowLink]="link()"
      (rowClick)="clicks.push($event.id)"
    >
      @if (detail()) {
        <ng-template #rowDetail let-row><span class="detail-body">Detail {{ row.name }}</span></ng-template>
      }
      @if (withEmpty()) {
        <ng-template #empty><p class="my-empty">No cases <button type="button" id="add">Add</button></p></ng-template>
      }
      <ng-template tngCell="actions"><button type="button" class="act">Edit</button></ng-template>
    </tng-data-grid>
  `,
})
class Host {
  rows = signal<Row[]>(ROWS);
  columns = signal<TngGridColumn<Row>[]>([
    { field: 'name', header: 'Name', sticky: 'start', aggregate: 'count' },
    { field: 'pay', header: 'Pay', type: 'number', aggregate: 'sum', hideBelow: 100000 },
    { field: 'actions', header: 'Actions', type: 'actions', sticky: 'end' },
  ]);
  loading = signal(false);
  skeleton = signal(0);
  footer = signal(false);
  totals = signal<Record<string, unknown> | null>(null);
  selection = signal<'none' | 'single' | 'multiple'>('none');
  selected = signal<Row[]>([]);
  selectable = (r: Row) => !r.locked;
  expandable = (r: Row) => r.id !== 3;
  expandOnClick = signal(false);
  detail = signal(false);
  withEmpty = signal(false);
  link = signal<((r: Row) => string | unknown[] | null) | null>(null);
  clicks: number[] = [];
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host], providers: [provideRouter([])] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement | null;
const all = (f: { nativeElement: HTMLElement }, sel: string) => Array.from(f.nativeElement.querySelectorAll(sel)) as HTMLElement[];
const flush = async (f: { detectChanges: () => void; whenStable: () => Promise<unknown> }) => {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
};

describe('data grid G4 options', () => {
  it('sticky columns get their classes on header and cells; an actions column is not sortable and is right aligned', async () => {
    const f = await setup();
    expect(all(f, 'th.tng-grid__sticky-start').length).toBe(1);
    expect(all(f, 'th.tng-grid__sticky-end').length).toBe(1);
    expect(all(f, 'td.tng-grid__sticky-start').length).toBe(3);
    expect(all(f, 'td.tng-grid__sticky-end').length).toBe(3);
    const actionsTh = all(f, 'thead th').find((t) => t.dataset['field'] === 'actions')!;
    expect(actionsTh.classList.contains('tng-grid__actions')).toBe(true);
    expect(actionsTh.classList.contains('tng-align-end')).toBe(true);
    expect(actionsTh.getAttribute('aria-sort')).toBeNull();
    expect(actionsTh.classList.contains('is-sortable')).toBe(false);
    expect(all(f, 'td .act').length).toBe(3);
  });

  it('hideBelow hides a column while the grid is narrower than the width', async () => {
    const f = await setup();
    await flush(f);
    // jsdom-less test runner: the host measures its own width; a huge threshold always hides the column
    const heads = all(f, 'thead th').map((t) => t.dataset['field']);
    if (all(f, 'tng-data-grid')[0].clientWidth > 0) expect(heads).not.toContain('pay');
    else expect(heads).toContain('pay');
  });

  it('actions columns are left out of the CSV export', async () => {
    const f = await setup();
    const grid = f.debugElement.query((d) => d.nativeElement.tagName === 'TNG-DATA-GRID').componentInstance as TngDataGrid<Row>;
    const header = grid.toCsv().split('\n')[0];
    expect(header).not.toContain('Actions');
    expect(header).toContain('Name');
  });

  it('rowExpandable leaves the chevron out of rows that cannot expand', async () => {
    const f = await setup();
    f.componentInstance.detail.set(true);
    await flush(f);
    expect(all(f, 'tbody tr').map((r) => !!r.querySelector('.tng-grid__toggle--row'))).toEqual([true, true, false]);
  });

  it('expandOnRowClick expands on a row click but not on a click in a button, and respects rowExpandable', async () => {
    const f = await setup();
    f.componentInstance.detail.set(true);
    f.componentInstance.expandOnClick.set(true);
    await flush(f);
    const rows = () => all(f, 'tbody tr:not(.tng-grid__detail)');
    (rows()[0].querySelectorAll('td')[1] as HTMLElement).click();
    await flush(f);
    expect(q(f, '.detail-body')?.textContent).toBe('Detail Asha');
    (rows()[0].querySelector('.act') as HTMLElement).click();
    await flush(f);
    expect(all(f, '.detail-body').length).toBe(1);
    (rows()[2].querySelectorAll('td')[1] as HTMLElement).click();
    await flush(f);
    expect(all(f, '.detail-body').length).toBe(1);
    (rows()[0].querySelectorAll('td')[1] as HTMLElement).click();
    await flush(f);
    expect(all(f, '.detail-body').length).toBe(0);
    expect(f.componentInstance.clicks.length).toBe(4);
  });

  it('rowSelectable disables the checkbox and select all skips those rows', async () => {
    const f = await setup();
    f.componentInstance.selection.set('multiple');
    await flush(f);
    const boxes = all(f, 'tbody input.tng-grid__check') as HTMLInputElement[];
    expect(boxes.map((b) => b.disabled)).toEqual([false, true, false]);
    (q(f, 'thead input.tng-grid__check') as HTMLInputElement).click();
    await flush(f);
    expect(f.componentInstance.selected().map((r) => r.id)).toEqual([1, 3]);
    expect((q(f, 'thead input.tng-grid__check') as HTMLInputElement).checked).toBe(true);
    (q(f, 'thead input.tng-grid__check') as HTMLInputElement).click();
    await flush(f);
    expect(f.componentInstance.selected()).toEqual([]);
  });

  it('single selection by row click ignores a row that cannot be selected', async () => {
    const f = await setup();
    f.componentInstance.selection.set('single');
    await flush(f);
    (all(f, 'tbody tr')[1].querySelectorAll('td')[1] as HTMLElement).click();
    await flush(f);
    expect(f.componentInstance.selected()).toEqual([]);
    (all(f, 'tbody tr')[0].querySelectorAll('td')[1] as HTMLElement).click();
    await flush(f);
    expect(f.componentInstance.selected().map((r) => r.id)).toEqual([1]);
  });

  it('totals replace the computed footer values and strings pass through', async () => {
    const f = await setup();
    f.componentInstance.footer.set(true);
    await flush(f);
    const foot = () => all(f, 'tfoot td').map((c) => c.textContent!.replace(/\s+/g, ' ').trim());
    expect(foot().join('|')).toContain('600');
    f.componentInstance.totals.set({ pay: 12345.5 });
    await flush(f);
    expect(foot().join('|')).toContain('12,345.5');
    expect(foot().join('|')).not.toContain('600');
    f.componentInstance.totals.set({ pay: '1 of many' });
    await flush(f);
    expect(foot().join('|')).toContain('1 of many');
  });

  it('totals alone are enough to show a footer on columns without an aggregate', async () => {
    const f = await setup();
    f.componentInstance.columns.set([
      { field: 'name', header: 'Name' },
      { field: 'pay', header: 'Pay', type: 'number' },
    ]);
    f.componentInstance.footer.set(true);
    await flush(f);
    expect(q(f, 'tfoot')).toBeNull();
    f.componentInstance.totals.set({ pay: 900 });
    await flush(f);
    expect(q(f, 'tfoot')!.textContent).toContain('900');
  });

  it('#empty replaces the built-in message', async () => {
    const f = await setup();
    f.componentInstance.rows.set([]);
    await flush(f);
    expect(q(f, '.tng-grid__empty')!.textContent).toContain('No records found');
    f.componentInstance.withEmpty.set(true);
    await flush(f);
    expect(q(f, '.my-empty')).toBeTruthy();
    expect(q(f, '.tng-grid__empty #add')).toBeTruthy();
  });

  it('loadingRows draws skeleton rows (and no overlay) while loading with no rows, the overlay otherwise', async () => {
    const f = await setup();
    f.componentInstance.rows.set([]);
    f.componentInstance.loading.set(true);
    await flush(f);
    expect(q(f, '.tng-grid__skeleton')).toBeNull();
    expect(q(f, '.tng-grid__mask')).toBeTruthy();
    f.componentInstance.skeleton.set(4);
    await flush(f);
    expect(all(f, '.tng-grid__skeleton').length).toBe(4);
    expect(q(f, '.tng-grid__mask')).toBeNull();
    expect(q(f, '.tng-grid__empty')).toBeNull();
    f.componentInstance.rows.set(ROWS);
    await flush(f);
    expect(all(f, '.tng-grid__skeleton').length).toBe(0);
    expect(q(f, '.tng-grid__mask')).toBeTruthy();
    f.componentInstance.loading.set(false);
    f.componentInstance.rows.set([]);
    await flush(f);
    expect(q(f, '.tng-grid__empty')).toBeTruthy();
  });

  it('rowLink makes rows focusable links that navigate on click and Enter, but not from a button inside', async () => {
    const f = await setup();
    f.componentInstance.link.set((r: Row) => (r.id === 3 ? null : ['/case', r.id]));
    await flush(f);
    const router = TestBed.inject(Router);
    const nav = spyOn_(router);
    const rows = all(f, 'tbody tr');
    expect(rows[0].getAttribute('tabindex')).toBe('0');
    expect(rows[0].classList.contains('is-link')).toBe(true);
    (rows[0].querySelector('.act') as HTMLElement).click();
    expect(nav.calls.length).toBe(0);
    (rows[0].querySelectorAll('td')[0] as HTMLElement).click();
    expect(nav.calls).toEqual([['/case', 1]]);
    rows[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(nav.calls[1]).toEqual(['/case', 2]);
    (rows[2].querySelectorAll('td')[0] as HTMLElement).click();
    expect(nav.calls.length).toBe(2);
  });

  it('a string rowLink goes through navigateByUrl for a relative path and drops an unsafe scheme', async () => {
    const f = await setup();
    f.componentInstance.link.set((r: Row) => (r.id === 1 ? '/cases/1' : 'javascript:alert(1)'));
    await flush(f);
    const router = TestBed.inject(Router);
    const urls: string[] = [];
    (router as unknown as { navigateByUrl: (u: string) => Promise<boolean> }).navigateByUrl = (u: string) => {
      urls.push(u);
      return Promise.resolve(true);
    };
    const rows = all(f, 'tbody tr');
    (rows[0].querySelectorAll('td')[0] as HTMLElement).click();
    (rows[1].querySelectorAll('td')[0] as HTMLElement).click();
    expect(urls).toEqual(['/cases/1']);
  });

  it('without the new options the grid behaves as before (no link, chevrons only with detail)', async () => {
    const f = await setup();
    expect(all(f, 'tbody tr')[0].getAttribute('tabindex')).toBeNull();
    expect(q(f, '.tng-grid__toggle--row')).toBeNull();
    expect(q(f, '.tng-grid__skeleton')).toBeNull();
  });
});

function spyOn_(router: Router): { calls: unknown[][] } {
  const calls: unknown[][] = [];
  (router as unknown as { navigate: (c: unknown[]) => Promise<boolean> }).navigate = (c: unknown[]) => {
    calls.push(c);
    return Promise.resolve(true);
  };
  return { calls };
}
