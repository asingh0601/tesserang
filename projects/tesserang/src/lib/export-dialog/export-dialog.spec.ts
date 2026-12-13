import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngExportColumn, TngExportDialog, TngExportResult } from './export-dialog';

const rows = [
  { id: 1, name: 'Ada', note: '=HYPERLINK("x")' },
  { id: 2, name: 'Bob, Jr.', note: 'ok' },
  { id: 3, name: 'Cy', note: '' },
];
const columns: TngExportColumn[] = [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'note', label: 'Note' }];

@Component({
  imports: [TngExportDialog],
  template: `<tng-export-dialog [(visible)]="open" [rows]="rows" [columns]="columns" [selectedRows]="selected()" [download]="false" filename="people" (exported)="out.push($event)" />`,
})
class Host {
  open = signal(true);
  rows = rows;
  columns = columns;
  selected = signal<any[]>([]);
  out: TngExportResult[] = [];
}

describe('TngExportDialog', () => {
  async function make() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  const doc = () => document.body;
  const flush = async (f: any) => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const primary = () => doc().querySelector('.tng-export__btn--primary') as HTMLButtonElement;

  afterEach(() => doc().querySelectorAll('.tng-dialog__mask').forEach(e => e.remove()));

  it('opens with the chosen defaults and previews the CSV with formula protection', async () => {
    const f = await make();
    expect(doc().querySelector('.tng-export')).toBeTruthy();
    const pre = doc().querySelector('.tng-export__pre')!.textContent!;
    expect(pre).toContain('ID,Name,Note');
    expect(pre).toContain('"Bob, Jr."');
    expect(pre).toContain("'=HYPERLINK");
    expect((doc().querySelector('.tng-export__input') as HTMLInputElement).value).toBe('people');
    f.destroy();
  });

  it('exports a Blob with the sanitised file name and closes', async () => {
    const f = await make();
    primary().click();
    await flush(f);
    const res = f.componentInstance.out[0];
    expect(res.filename).toBe('people.csv');
    expect(res.format).toBe('csv');
    expect(res.rowCount).toBe(3);
    expect(res.columns).toEqual(['id', 'name', 'note']);
    const bytes = new Uint8Array(await res.blob.arrayBuffer());
    expect([bytes[0], bytes[1], bytes[2]]).toEqual([0xef, 0xbb, 0xbf]);
    expect(await res.blob.text()).toContain('ID,Name,Note');
    expect(f.componentInstance.open()).toBe(false);
    f.destroy();
  });

  it('exports once when the button is clicked twice quickly', async () => {
    const f = await make();
    const b = primary();
    b.click();
    b.click();
    await flush(f);
    expect(f.componentInstance.out.length).toBe(1);
    f.destroy();
  });

  it('removes and reorders columns', async () => {
    const f = await make();
    const boxes = doc().querySelectorAll('.tng-export__cols input[type="checkbox"]');
    (boxes[0] as HTMLInputElement).click();
    (doc().querySelector('button[aria-label="Move Note up"]') as HTMLButtonElement).click();
    await flush(f);
    primary().click();
    await flush(f);
    const res = f.componentInstance.out[0];
    expect(res.columns).toEqual(['note', 'name']);
    expect((await res.blob.text()).replace(String.fromCharCode(0xfeff), '').split('\r\n')[0]).toBe('Note,Name');
    f.destroy();
  });

  it('exports only the selected rows when there are some, and JSON when chosen', async () => {
    const f = await make();
    f.componentInstance.selected.set([rows[1]]);
    await flush(f);
    expect(doc().textContent).toContain('Selected rows only (1)');
    const radio = Array.from(doc().querySelectorAll('input[type="radio"]')).find(r => r.getAttribute('name')?.includes('-format') && r.parentElement!.textContent!.includes('JSON')) as HTMLInputElement;
    radio.click();
    await flush(f);
    primary().click();
    await flush(f);
    const res = f.componentInstance.out[0];
    expect(res.format).toBe('json');
    expect(res.filename).toBe('people.json');
    expect(JSON.parse(await res.blob.text())).toEqual([{ id: 2, name: 'Bob, Jr.', note: 'ok' }]);
    f.destroy();
  });

  it('blocks the export when no column is chosen', async () => {
    const f = await make();
    (Array.from(doc().querySelectorAll('.tng-export__link')).find(b => b.textContent === 'None') as HTMLButtonElement).click();
    await flush(f);
    expect(primary().disabled).toBe(true);
    expect(doc().querySelector('.tng-export__warn')).toBeTruthy();
    f.destroy();
  });
});
