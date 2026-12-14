import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { TngMenuItem } from 'tesserang';
import { TngDataGrid } from './data-grid';
import { TngGridColumn, TngGridSelectAllEvent } from './grid-types';

interface Row {
  id: number;
  name: string;
}

@Component({
  imports: [TngDataGrid],
  template: `
    <tng-data-grid
      label="Cases"
      [data]="rows"
      [columns]="columns"
      dataKey="id"
      selectionMode="multiple"
      [selectAllScope]="scope()"
      [lazy]="true"
      [totalRecords]="250"
      [rows]="3"
      [paginator]="true"
      [(selection)]="selection"
      [(allRowsSelected)]="all"
      (selectAllRequested)="requests.push($event)"
      [rowMenu]="menu"
      (rowMenuSelected)="picked.push($event.item.label ?? '')"
    />
  `,
})
class Host {
  rows: Row[] = [
    { id: 1, name: 'Asha' },
    { id: 2, name: 'Ravi' },
    { id: 3, name: 'Meera' },
  ];
  columns: TngGridColumn<Row>[] = [{ field: 'name', header: 'Name' }];
  scope = signal<'page' | 'all'>('all');
  selection = signal<Row[]>([]);
  all = signal(false);
  requests: TngGridSelectAllEvent[] = [];
  picked: string[] = [];
  menu = (row: Row): TngMenuItem[] => (row.id === 2 ? [] : [{ label: 'Open ' + row.name }]);
}

async function settle(f: { detectChanges(): void; whenStable(): Promise<unknown> }) {
  f.detectChanges();
  await f.whenStable();
  await new Promise((r) => setTimeout(r));
  f.detectChanges();
}

describe('TngDataGrid select all across the set and row menu', () => {
  it('offers to select the whole lazy set once the page is selected, then reports it', async () => {
    const f = TestBed.createComponent(Host);
    await settle(f);
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('.tng-grid__selectbar')).toBeNull();
    (el.querySelector('thead .tng-grid__check') as HTMLInputElement).click();
    await settle(f);
    const bar = el.querySelector('.tng-grid__selectbar') as HTMLElement;
    expect(bar.textContent).toContain('All 3 rows on this page are selected.');
    (bar.querySelector('button') as HTMLButtonElement).click();
    await settle(f);
    expect(f.componentInstance.all()).toBe(true);
    expect(f.componentInstance.requests.length).toBe(1);
    expect(f.componentInstance.requests[0].total).toBe(250);
    expect(el.querySelector('.tng-grid__selectbar')!.textContent).toContain('All 250 rows are selected.');
    // editing the selection by hand ends the whole-set choice
    (el.querySelector('tbody .tng-grid__check') as HTMLInputElement).click();
    await settle(f);
    expect(f.componentInstance.all()).toBe(false);
  });

  it('clear selection empties the selection and the flag', async () => {
    const f = TestBed.createComponent(Host);
    await settle(f);
    const el: HTMLElement = f.nativeElement;
    (el.querySelector('thead .tng-grid__check') as HTMLInputElement).click();
    await settle(f);
    (el.querySelector('.tng-grid__selectbar button') as HTMLButtonElement).click();
    await settle(f);
    (el.querySelector('.tng-grid__selectbar button') as HTMLButtonElement).click();
    await settle(f);
    expect(f.componentInstance.all()).toBe(false);
    expect(f.componentInstance.selection()).toEqual([]);
  });

  it('does not offer it with the default page scope', async () => {
    const f = TestBed.createComponent(Host);
    f.componentInstance.scope.set('page');
    await settle(f);
    (f.nativeElement.querySelector('thead .tng-grid__check') as HTMLInputElement).click();
    await settle(f);
    expect(f.nativeElement.querySelector('.tng-grid__selectbar')).toBeNull();
  });

  it('opens the row menu on contextmenu and leaves rows with no items alone', async () => {
    const f = TestBed.createComponent(Host);
    await settle(f);
    const rows = Array.from((f.nativeElement as HTMLElement).querySelectorAll('tbody tr')) as HTMLElement[];
    const empty = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 10, clientY: 10 });
    rows[1].dispatchEvent(empty);
    expect(empty.defaultPrevented).toBe(false);
    const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 10, clientY: 10 });
    rows[0].dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    await settle(f);
    await settle(f);
    const item = Array.from(document.querySelectorAll('[role=menuitem]')).find((i) => i.textContent!.includes('Open Asha')) as HTMLElement | undefined;
    expect(item).toBeTruthy();
    item!.click();
    await settle(f);
    expect(f.componentInstance.picked).toEqual(['Open Asha']);
  });
});
