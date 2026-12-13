import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDataGrid } from './data-grid';
import { TngGridCellEdit, TngGridColumn, TngGridPivot } from './grid-types';

interface Row {
  id: number;
  name: string;
  team: string;
  city: string;
  pay: number;
  on: boolean;
}

const ROWS: Row[] = [
  { id: 1, name: 'Asha', team: 'A', city: 'Delhi', pay: 100, on: true },
  { id: 2, name: 'Ravi', team: 'A', city: 'Pune', pay: 200, on: false },
  { id: 3, name: 'Meera', team: 'B', city: 'Delhi', pay: 300, on: true },
  { id: 4, name: 'Kabir', team: 'B', city: 'Delhi', pay: 50, on: true },
];

const COLS: TngGridColumn<Row>[] = [
  { field: 'name', header: 'Name', aggregate: 'count', editor: 'text', validate: (v) => (String(v).trim() ? null : 'Name is required') },
  { field: 'team', header: 'Team' },
  { field: 'city', header: 'City', editor: 'select', options: [{ value: 'Delhi', label: 'Delhi' }, { value: 'Pune', label: 'Pune' }] },
  { field: 'pay', header: 'Pay', type: 'number', aggregate: 'sum', editor: 'number' },
  { field: 'on', header: 'On', type: 'boolean', editor: 'boolean' },
];

@Component({
  imports: [TngDataGrid],
  template: `
    <tng-data-grid
      label="Test"
      [data]="rows"
      [columns]="columns"
      dataKey="id"
      columnChooser
      [stateKey]="stateKey"
      [groupBy]="groupBy()"
      [(collapsedGroups)]="collapsed"
      [footer]="footer()"
      [pivot]="pivot()"
      [(expandedRows)]="expanded"
      [paginator]="false"
      (cellEdit)="edits.push($event)"
    >
      <ng-template #rowDetail let-row><span class="detail-body">Detail {{ row.name }}</span></ng-template>
    </tng-data-grid>
  `,
})
class Host {
  rows = ROWS;
  columns = COLS;
  stateKey: string | undefined = undefined;
  groupBy = signal<string[]>([]);
  collapsed = signal<string[]>([]);
  footer = signal(false);
  pivot = signal<TngGridPivot | null>(null);
  expanded = signal<Row[]>([]);
  edits: TngGridCellEdit<Row>[] = [];
}

async function render(setup?: (h: Host) => void) {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  setup?.(f.componentInstance);
  f.detectChanges();
  await f.whenStable();
  return f;
}

async function settle(f: { detectChanges(): void; whenStable(): Promise<unknown> }) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement;
const qa = (f: { nativeElement: HTMLElement }, sel: string) => Array.from(f.nativeElement.querySelectorAll<HTMLElement>(sel));
const headers = (f: { nativeElement: HTMLElement }) => qa(f, 'thead tr:first-child th:not(.tng-grid__exp)').map((th) => th.textContent!.trim());

describe('data grid: existing behaviour is unchanged by default', () => {
  it('renders plain rows, no group headers, footer, detail column or grid role', async () => {
    const f = await render();
    expect(qa(f, 'tbody tr').length).toBe(4);
    expect(qa(f, '.tng-grid__group, tfoot').length).toBe(0);
    expect(q(f, 'table').getAttribute('role')).toBe('grid'); // only because columns declare editors
    expect(q(f, 'table').getAttribute('aria-rowcount')).toBe('4');
  });
});

describe('data grid: column chooser', () => {
  beforeEach(() => localStorage.removeItem('tng-test-cols'));
  afterEach(() => localStorage.removeItem('tng-test-cols'));

  it('moves a column with the Down button, hides one, and resets', async () => {
    const f = await render();
    q(f, '.tng-grid__toolbar button[aria-haspopup]').click();
    await settle(f);
    q(f, 'button[data-move="down"][data-f="name"]').click();
    await settle(f);
    expect(headers(f).slice(0, 2)).toEqual(['Team', 'Name']);
    const boxes = qa(f, '.tng-grid__chooser-item input[type="checkbox"]') as HTMLInputElement[];
    boxes[0].click(); // Team
    await settle(f);
    expect(headers(f)[0]).toBe('Name');
    (qa(f, '.tng-grid__link')[0] as HTMLButtonElement).click();
    await settle(f);
    expect(headers(f)).toEqual(['Name', 'Team', 'City', 'Pay', 'On']);
  });

  it('stores the state under stateKey and restores it', async () => {
    const f = await render((h) => (h.stateKey = 'tng-test-cols'));
    q(f, '.tng-grid__toolbar button[aria-haspopup]').click();
    await settle(f);
    q(f, 'button[data-move="up"][data-f="pay"]').click();
    await settle(f);
    const saved = JSON.parse(localStorage.getItem('tng-test-cols')!);
    expect(saved.order.slice(0, 5)).toEqual(['name', 'team', 'pay', 'city', 'on']);
    TestBed.resetTestingModule();
    const g = await render((h) => (h.stateKey = 'tng-test-cols'));
    expect(headers(g)).toEqual(['Name', 'Team', 'Pay', 'City', 'On']);
  });

  it('survives a storage that throws', async () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const f = await render((h) => (h.stateKey = 'tng-test-cols'));
    q(f, '.tng-grid__toolbar button[aria-haspopup]').click();
    await settle(f);
    q(f, 'button[data-move="down"][data-f="name"]').click();
    await settle(f);
    expect(headers(f).slice(0, 2)).toEqual(['Team', 'Name']);
    spy.mockRestore();
  });
});

describe('data grid: grouping and aggregates', () => {
  it('adds group headers with aggregates, collapses a group and shows a footer', async () => {
    const f = await render((h) => {
      h.groupBy.set(['team']);
      h.footer.set(true);
    });
    const groups = qa(f, 'tr.tng-grid__group');
    expect(groups.length).toBe(2);
    expect(groups[0].textContent).toContain('Team: A');
    expect(groups[0].textContent).toContain('300'); // sum of 100 + 200
    expect(groups[1].textContent).toContain('350');
    expect(q(f, 'tfoot').textContent).toContain('650');
    expect(qa(f, 'tbody tr:not(.tng-grid__group)').length).toBe(4);
    const toggle = q(f, 'tr.tng-grid__group button');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    toggle.click();
    await settle(f);
    expect(qa(f, 'tbody tr:not(.tng-grid__group)').length).toBe(2);
    expect(q(f, 'tr.tng-grid__group button').getAttribute('aria-expanded')).toBe('false');
  });

  it('nests two levels', async () => {
    const f = await render((h) => h.groupBy.set(['team', 'city']));
    expect(qa(f, 'tr.tng-grid__group').map((r) => r.getAttribute('aria-level'))).toEqual(['1', '2', '2', '1', '2']);
  });
});

describe('data grid: row expansion', () => {
  it('toggles a detail row with aria-expanded and updates the model', async () => {
    const f = await render();
    const btn = q(f, 'tbody .tng-grid__exp button');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(qa(f, '.detail-body').length).toBe(0);
    btn.click();
    await settle(f);
    expect(q(f, 'tbody .tng-grid__exp button').getAttribute('aria-expanded')).toBe('true');
    expect(q(f, '.detail-body').textContent).toBe('Detail Asha');
    expect(f.componentInstance.expanded().length).toBe(1);
    q(f, 'tbody .tng-grid__exp button').click();
    await settle(f);
    expect(qa(f, '.detail-body').length).toBe(0);
  });
});

describe('data grid: editable cells', () => {
  async function startEdit(f: Awaited<ReturnType<typeof render>>, field: string, ri = 0) {
    const td = qa(f, `td[data-ri="${ri}"]`).find((c) => c.dataset['f'] === field)!;
    td.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await settle(f);
    return td;
  }
  const key = (el: HTMLElement, k: string, init: KeyboardEventInit = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));

  it('commits with Enter, emits cellEdit, and does not mutate the row', async () => {
    const f = await render();
    const td = await startEdit(f, 'name');
    const input = td.querySelector('input') as HTMLInputElement;
    expect(input).toBeTruthy();
    input.value = 'Asha K';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    key(td, 'Enter');
    await settle(f);
    expect(f.componentInstance.edits.length).toBe(1);
    expect(f.componentInstance.edits[0]).toMatchObject({ field: 'name', oldValue: 'Asha', value: 'Asha K' });
    expect(f.componentInstance.edits[0].row).toBe(ROWS[0]);
    expect(ROWS[0].name).toBe('Asha');
    expect(td.querySelector('input')).toBeNull();
  });

  it('cancels with Escape and announces edit mode', async () => {
    const f = await render();
    const td = await startEdit(f, 'name');
    expect(q(f, '[role="status"]').textContent).toContain('Editing Name');
    const input = td.querySelector('input') as HTMLInputElement;
    input.value = 'Zed';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    key(td, 'Escape');
    await settle(f);
    expect(f.componentInstance.edits.length).toBe(0);
    expect(td.querySelector('input')).toBeNull();
    expect(td.textContent).toContain('Asha');
  });

  it('rejects an invalid value with a message and keeps the editor open', async () => {
    const f = await render();
    const td = await startEdit(f, 'name');
    const input = td.querySelector('input') as HTMLInputElement;
    input.value = '   ';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    key(td, 'Enter');
    await settle(f);
    expect(f.componentInstance.edits.length).toBe(0);
    expect(td.querySelector('input')!.getAttribute('aria-invalid')).toBe('true');
    expect(td.querySelector('[role="alert"]')!.textContent).toBe('Name is required');
  });

  it('parses a number editor and a select editor', async () => {
    const f = await render();
    let td = await startEdit(f, 'pay');
    const num = td.querySelector('input') as HTMLInputElement;
    expect(num.type).toBe('number');
    num.value = '175.5';
    num.dispatchEvent(new Event('input', { bubbles: true }));
    key(td, 'Enter');
    await settle(f);
    td = await startEdit(f, 'city', 1);
    const sel = td.querySelector('select') as HTMLSelectElement;
    sel.value = 'Delhi';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    key(td, 'Enter');
    await settle(f);
    expect(f.componentInstance.edits.map((e) => e.value)).toEqual([175.5, 'Delhi']);
  });

  it('Tab commits and opens the next editable cell', async () => {
    const f = await render();
    const td = await startEdit(f, 'name');
    const input = td.querySelector('input') as HTMLInputElement;
    input.value = 'Asha Q';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    key(td, 'Tab');
    await settle(f);
    expect(f.componentInstance.edits[0].value).toBe('Asha Q');
    const next = qa(f, 'td[data-ri="0"]').find((c) => c.dataset['f'] === 'city')!; // Team has no editor
    expect(next.querySelector('select')).toBeTruthy();
  });

  it('a column without an editor does not edit', async () => {
    const f = await render();
    const td = await startEdit(f, 'team');
    expect(td.querySelector('input, select')).toBeNull();
  });
});

describe('data grid: pivot', () => {
  it('builds a cross-tab with row and column totals', async () => {
    const f = await render((h) => h.pivot.set({ rows: ['team'], columns: 'city', value: 'pay', aggregate: 'sum' }));
    expect(headers(f)).toEqual(['Team', 'Delhi', 'Pune', 'Total']);
    const rows = qa(f, 'tbody tr').map((r) => Array.from(r.children).map((c) => c.textContent!.trim()));
    expect(rows).toEqual([
      ['A', '100', '200', '300'],
      ['B', '350', '', '350'],
    ]);
    const foot = Array.from(q(f, 'tfoot tr').children).map((c) => c.textContent!.trim());
    expect(foot).toEqual(['Total', '450', '200', '650']);
    expect(qa(f, '.tng-grid__group, .tng-grid__exp, .tng-paginator').length).toBe(0);
  });

  it('uses the true average for totals, not an average of averages', async () => {
    const f = await render((h) => h.pivot.set({ rows: ['team'], columns: 'city', value: 'pay', aggregate: 'avg' }));
    const foot = Array.from(q(f, 'tfoot tr').children).map((c) => c.textContent!.trim());
    expect(foot).toEqual(['Total', '150', '200', '162.5']);
  });
});
