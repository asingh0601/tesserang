import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngTable } from './table';
import { TngRowToggle } from './table-row';
import { TngSortableHeader, TngTableSort } from './table-sort';

@Component({
  imports: [TngTable, TngSortableHeader, TngRowToggle],
  template: `
    <table tngTable class="tng-table--cards" [loading]="loading()" [stackBelow]="stack()">
      <thead>
        <tr>
          <th tngSortable="name" [(sort)]="sort" [clearable]="clearable()" id="h-name">Name</th>
          <th tngSortable="age" [(sort)]="sort" class="tng-cell-num" id="h-age">Age</th>
          <th>Plain</th>
        </tr>
      </thead>
      <tbody>
        <tr [tngRowToggle]="'d1'" [(expanded)]="open" id="r1">
          <td class="tng-cell-title">Ada</td>
          <td class="tng-cell-status"><button type="button" id="inner">x</button></td>
          <td class="tng-cell-wide">wide</td>
        </tr>
        @if (open()) {
          <tr class="tng-row-detail" id="d1"><td colspan="3">detail</td></tr>
        }
      </tbody>
      <tfoot><tr><td>Total</td><td class="tng-cell-num">3</td><td></td></tr></tfoot>
    </table>
  `,
})
class Host {
  sort = signal<TngTableSort | null>(null);
  clearable = signal(false);
  open = signal(false);
  loading = signal(false);
  stack = signal(0);
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement | null;

describe('plain table additions', () => {
  it('sortable header: none, ascending, descending, and aria-sort', async () => {
    const f = await setup();
    const name = q(f, '#h-name')!;
    expect(name.getAttribute('aria-sort')).toBe('none');
    (name.querySelector('button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.sort()).toEqual({ field: 'name', direction: 'asc' });
    expect(name.getAttribute('aria-sort')).toBe('ascending');
    expect(name.classList.contains('tng-th--asc')).toBe(true);
    expect(q(f, '#h-age')!.getAttribute('aria-sort')).toBe('none');
    (name.querySelector('button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(name.getAttribute('aria-sort')).toBe('descending');
    // not clearable: back to ascending
    (name.querySelector('button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.sort()).toEqual({ field: 'name', direction: 'asc' });
  });

  it('a second header takes over the shared sort, and clearable removes it', async () => {
    const f = await setup();
    f.componentInstance.clearable.set(true);
    f.detectChanges();
    (q(f, '#h-age button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.sort()?.field).toBe('age');
    expect(q(f, '#h-name')!.getAttribute('aria-sort')).toBe('none');
  });

  it('clearable: third click removes the sort', async () => {
    const f = await setup();
    f.componentInstance.clearable.set(true);
    f.detectChanges();
    const b = q(f, '#h-name button') as HTMLButtonElement;
    b.click();
    f.detectChanges();
    b.click();
    f.detectChanges();
    b.click();
    f.detectChanges();
    expect(f.componentInstance.sort()).toBeNull();
  });

  it('row toggle opens the detail row, sets aria and ignores clicks on inner buttons', async () => {
    const f = await setup();
    const row = q(f, '#r1')!;
    expect(row.getAttribute('aria-expanded')).toBe('false');
    expect(row.getAttribute('tabindex')).toBe('0');
    expect(row.getAttribute('aria-controls')).toBeNull();
    (q(f, '#inner') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(false);
    (row.querySelector('td') as HTMLElement).click();
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(true);
    expect(row.getAttribute('aria-expanded')).toBe('true');
    expect(row.getAttribute('aria-controls')).toBe('d1');
    expect(row.classList.contains('tng-row--open')).toBe(true);
    expect(q(f, '#d1')).toBeTruthy();
  });

  it('row toggle answers Enter and Space on the row', async () => {
    const f = await setup();
    const row = q(f, '#r1')!;
    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(true);
    row.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(false);
  });

  it('loading sets the class and aria-busy', async () => {
    const f = await setup();
    const t = q(f, 'table')!;
    expect(t.classList.contains('tng-table--loading')).toBe(false);
    expect(t.getAttribute('aria-busy')).toBeNull();
    f.componentInstance.loading.set(true);
    f.detectChanges();
    expect(t.classList.contains('tng-table--loading')).toBe(true);
    expect(t.getAttribute('aria-busy')).toBe('true');
  });

  it('stackBelow marks the table as custom and follows the viewport', async () => {
    const f = await setup();
    const t = q(f, 'table')!;
    expect(t.classList.contains('tng-table--custom-stack')).toBe(false);
    f.componentInstance.stack.set(100000);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(t.classList.contains('tng-table--custom-stack')).toBe(true);
    expect(t.classList.contains('tng-table--stack-on')).toBe(true);
    f.componentInstance.stack.set(1);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(t.classList.contains('tng-table--stack-on')).toBe(false);
  });

  it('ships the card slot rules (status, wide, order, label width) in its styles', async () => {
    const f = await setup();
    const css = Array.from(document.querySelectorAll('style')).map((s) => s.textContent).join('\n');
    expect(css).toContain('tng-cell-status');
    expect(css).toContain('tng-cell-wide');
    expect(css).toContain('tng-cell-order-3');
    expect(css).toContain('--tng-table-card-label-width');
    expect(css).toContain('tng-cell-sticky-end');
    expect(css).toContain('tng-table--custom-stack.tng-table--stack-on');
    expect(f).toBeTruthy();
  });
});
