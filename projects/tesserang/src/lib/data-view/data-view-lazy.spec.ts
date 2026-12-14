import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngPageEvent } from '../paginator/paginator';
import { TngDataView } from './data-view';

@Component({
  imports: [TngDataView],
  template: `
    <tng-data-view
      [value]="items()"
      [lazy]="lazy()"
      [totalRecords]="total()"
      [loading]="loading()"
      [(rows)]="rows"
      [(first)]="first"
      [itemClass]="itemClass()"
      [skeletonRows]="skeleton()"
      sortField="name"
      (pageChange)="pages.push($event)"
    >
      <ng-template #listItem let-p><span class="li">{{ p.name }}</span></ng-template>
      @if (withEmpty()) {
        <ng-template #empty><p class="custom-empty">Nothing here <button type="button">Add</button></p></ng-template>
      }
    </tng-data-view>
  `,
})
class Host {
  items = signal<{ id: number; name: string; hot?: boolean }[]>([
    { id: 1, name: 'b' },
    { id: 2, name: 'a', hot: true },
  ]);
  lazy = signal(false);
  total = signal(0);
  loading = signal(false);
  rows = signal(2);
  first = signal(0);
  skeleton = signal(0);
  withEmpty = signal(false);
  itemClass = signal<string | ((i: any, n: number) => string | string[] | Record<string, boolean>) | null>(null);
  pages: TngPageEvent[] = [];
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const all = (f: { nativeElement: HTMLElement }, sel: string) => Array.from(f.nativeElement.querySelectorAll(sel)) as HTMLElement[];

describe('data view lazy, loading, empty, itemClass', () => {
  it('client mode still sorts the list', async () => {
    const f = await setup();
    expect(all(f, '.li').map((e) => e.textContent)).toEqual(['a', 'b']);
  });

  it('lazy shows the value as given (no client sort) and pages by totalRecords', async () => {
    const f = await setup();
    f.componentInstance.lazy.set(true);
    f.componentInstance.total.set(45);
    f.detectChanges();
    expect(all(f, '.li').map((e) => e.textContent)).toEqual(['b', 'a']);
    const nav = f.nativeElement.querySelector('.tng-paginator__bar');
    expect(nav?.textContent).toContain('45');
  });

  it('lazy: going to the next page emits pageChange and does not slice the items', async () => {
    const f = await setup();
    f.componentInstance.lazy.set(true);
    f.componentInstance.total.set(10);
    f.detectChanges();
    const next = all(f, '.tng-paginator__btn[aria-label="Next page"]')[0];
    next.click();
    f.detectChanges();
    expect(f.componentInstance.pages.length).toBe(1);
    expect(f.componentInstance.pages[0].first).toBe(2);
    expect(f.componentInstance.first()).toBe(2);
    expect(all(f, '.li').length).toBe(2);
  });

  it('loading with no items draws skeletons and aria-busy; with items it dims them', async () => {
    const f = await setup();
    f.componentInstance.items.set([]);
    f.componentInstance.loading.set(true);
    f.detectChanges();
    expect(all(f, '.tng-dataview__item--skeleton').length).toBe(2);
    expect(f.nativeElement.querySelector('.tng-dataview__empty')).toBeNull();
    const body = f.nativeElement.querySelector('.tng-dataview__body')!;
    expect(body.getAttribute('aria-busy')).toBe('true');
    f.componentInstance.skeleton.set(5);
    f.detectChanges();
    expect(all(f, '.tng-dataview__item--skeleton').length).toBe(5);
    f.componentInstance.items.set([{ id: 1, name: 'x' }]);
    f.detectChanges();
    expect(all(f, '.tng-dataview__item--skeleton').length).toBe(0);
    expect(body.classList.contains('is-loading')).toBe(true);
    f.componentInstance.loading.set(false);
    f.detectChanges();
    expect(body.getAttribute('aria-busy')).toBeNull();
  });

  it('an #empty template replaces the empty message', async () => {
    const f = await setup();
    f.componentInstance.items.set([]);
    f.detectChanges();
    expect(f.nativeElement.querySelector('.tng-dataview__empty')?.textContent).toContain('No items');
    f.componentInstance.withEmpty.set(true);
    f.detectChanges();
    expect(f.nativeElement.querySelector('.custom-empty')).toBeTruthy();
    expect(f.nativeElement.querySelector('.tng-dataview__empty button')).toBeTruthy();
  });

  it('itemClass takes a string or a function', async () => {
    const f = await setup();
    f.componentInstance.itemClass.set('row-x');
    f.detectChanges();
    expect(all(f, '.tng-dataview__item.row-x').length).toBe(2);
    f.componentInstance.itemClass.set((i) => ({ 'is-hot': !!i.hot }));
    f.detectChanges();
    expect(all(f, '.tng-dataview__item.is-hot').length).toBe(1);
    f.componentInstance.itemClass.set((_i, n) => ['idx-' + n]);
    f.detectChanges();
    expect(all(f, '.idx-0').length).toBe(1);
    expect(all(f, '.tng-dataview__item').length).toBe(2);
  });
});
