import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDataGrid } from './data-grid';

@Component({
  imports: [TngDataGrid],
  template: `
    <tng-data-grid id="g" [data]="rows" [columns]="cols" [rowClass]="rc" paginator="external" [(rows)]="size" [stackBelow]="9999">
      <ng-template #stackRow let-row let-index="index"><div class="card-row">{{ index }}:{{ row.name }}</div></ng-template>
    </tng-data-grid>
    <tng-data-grid id="g2" [data]="rows" [columns]="cols" [rowClass]="rc2" />
  `,
})
class Host {
  rows = [{ name: 'a', bad: true }, { name: 'b', bad: false }, { name: 'c', bad: false }];
  cols = [{ field: 'name', header: 'Name' }];
  size = signal(2);
  rc = (r: { bad: boolean }) => (r.bad ? 'tng-row--danger' : null);
  rc2 = (r: { bad: boolean }) => ({ 'tng-row--danger': r.bad, 'tng-row--muted': !r.bad });
}

describe('data grid B6', () => {
  async function make() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  it('rowClass accepts a string or an object', async () => {
    const f = await make();
    const rows = f.nativeElement.querySelectorAll('#g2 tbody tr');
    expect(rows[0].className).toContain('tng-row--danger');
    expect(rows[1].className).toContain('tng-row--muted');
  });
  it('external paginator pages the rows without drawing one', async () => {
    const f = await make();
    expect(f.nativeElement.querySelector('#g tng-paginator')).toBeNull();
    expect(f.nativeElement.querySelectorAll('#g tbody tr').length).toBe(2);
    expect(f.nativeElement.querySelector('#g2 tng-paginator')).not.toBeNull();
  });
});
