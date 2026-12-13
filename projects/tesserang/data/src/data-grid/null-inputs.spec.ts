import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDataGrid } from './data-grid';
import { TngFilterBuilder } from 'tesserang/forms';
import { TngTreeTable } from 'tesserang';
import { TngFileManager } from 'tesserang/files';

@Component({
  imports: [TngDataGrid],
  template: `<tng-data-grid label="G" [data]="v()" [columns]="[]" />`,
})
class GridHost {
  v = signal<any>([]);
}
@Component({
  imports: [TngFilterBuilder],
  template: `<tng-filter-builder [value]="v()" [fields]="f()" />`,
})
class FilterHost {
  v = signal<any>({ combinator: 'and', rules: [] });
  f = signal<any>([]);
}
@Component({
  imports: [TngTreeTable],
  template: `<tng-tree-table [value]="v()" [columns]="c()" ariaLabel="T" />`,
})
class TreeHost {
  v = signal<any>([]);
  c = signal<any>([]);
}
@Component({
  imports: [TngFileManager],
  template: `<tng-file-manager [items]="v()" />`,
})
class FilesHost {
  v = signal<any>([]);
}

async function run(host: any, apply: (c: any) => void, reset: (c: any) => void) {
  TestBed.configureTestingModule({ imports: [host] });
  const f = TestBed.createComponent(host);
  f.detectChanges();
  await f.whenStable();
  apply(f.componentInstance);
  expect(() => f.detectChanges()).not.toThrow();
  await f.whenStable();
  reset(f.componentInstance);
  expect(() => f.detectChanges()).not.toThrow();
}

describe('null and undefined inputs (async data arrives late)', () => {
  for (const bad of [null, undefined]) {
    const name = String(bad);
    it(`data grid data ${name}`, () => run(GridHost, (c) => c.v.set(bad), (c) => c.v.set([])));
    it(`filter builder value and fields ${name}`, () => run(FilterHost, (c) => (c.v.set(bad), c.f.set(bad)), (c) => (c.v.set({ combinator: 'and', rules: [] }), c.f.set([]))));
    it(`tree table value and columns ${name}`, () => run(TreeHost, (c) => (c.v.set(bad), c.c.set(bad)), (c) => (c.v.set([]), c.c.set([]))));
    it(`file manager items ${name}`, () => run(FilesHost, (c) => c.v.set(bad), (c) => c.v.set([])));
  }
});
