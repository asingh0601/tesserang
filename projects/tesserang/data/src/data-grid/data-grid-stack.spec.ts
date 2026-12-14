import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDataGrid } from './data-grid';
import { TngGridColumn } from './grid-types';
import { TngTable } from '../table/table';

const COLS: TngGridColumn[] = [
  { field: 'name', header: 'Name' },
  { field: 'team', header: 'Team' },
];

@Component({
  imports: [TngDataGrid],
  template: `
    <div>
      <tng-data-grid [data]="rows" [columns]="columns" [paginator]="false" [stackBelow]="stackBelow()" />
    </div>
  `,
})
class Host {
  rows = [{ name: 'Asha', team: 'A' }, { name: 'Ravi', team: 'B' }];
  columns = COLS;
  stackBelow = signal(0);
}

@Component({
  imports: [TngTable],
  template: `<table tngTable><thead><tr><th>A</th></tr></thead><tbody><tr><td data-label="A">1</td></tr></tbody></table>`,
})
class TableHost {}

describe('data grid stackBelow', () => {
  let width = 300;
  let notify: (() => void)[] = [];
  const realRO = (globalThis as any).ResizeObserver;
  const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');

  beforeEach(() => {
    width = 300;
    notify = [];
    // The test runner has no layout, so fake the measured width and the observer.
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => width });
    (globalThis as any).ResizeObserver = class {
      constructor(cb: () => void) {
        notify.push(cb);
      }
      observe() {}
      disconnect() {}
    };
  });
  afterEach(() => {
    (globalThis as any).ResizeObserver = realRO;
    if (desc) Object.defineProperty(HTMLElement.prototype, 'clientWidth', desc);
    else delete (HTMLElement.prototype as any).clientWidth;
  });

  async function make(stackBelow: number) {
    const f = TestBed.configureTestingModule({ imports: [Host] }).createComponent(Host);
    f.componentInstance.stackBelow.set(stackBelow);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }

  it('keeps the table layout by default', async () => {
    const f = await make(0);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-grid--stacked')).toBeNull();
    expect(el.querySelector('td[data-label]')).toBeNull();
  });

  it('shows cards with header labels below the width and the table above it', async () => {
    const f = await make(500);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-grid--stacked')).toBeTruthy();
    const labels = Array.from(el.querySelectorAll('tbody tr:first-child td')).map((c) => c.getAttribute('data-label'));
    expect(labels).toEqual(['Name', 'Team']);
    width = 800;
    notify.forEach((cb) => cb());
    f.detectChanges();
    expect(el.querySelector('.tng-grid--stacked')).toBeNull();
    expect(el.querySelector('td[data-label]')).toBeNull();
  });
});

describe('table[tngTable]', () => {
  it('adds the tng-table class to a native table', () => {
    const f = TestBed.configureTestingModule({ imports: [TableHost] }).createComponent(TableHost);
    f.detectChanges();
    const t = (f.nativeElement as HTMLElement).querySelector('table')!;
    expect(t.classList.contains('tng-table')).toBe(true);
    expect(t.querySelector('td')?.textContent).toBe('1');
  });
});
