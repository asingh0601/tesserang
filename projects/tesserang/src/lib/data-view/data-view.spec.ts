import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDataView } from './data-view';

interface P {
  id: number;
  name: string;
  price: number | null;
  meta?: { rank: number };
}

const products = (n: number): P[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: 'P' + (i + 1), price: (n - i) * 10, meta: { rank: i } }));

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngDataView],
  template: `
    <tng-data-view
      [value]="value()"
      [(layout)]="layout"
      [(rows)]="rows"
      [(first)]="first"
      [paginator]="paginator()"
      [sortField]="sortField()"
      [sortOrder]="sortOrder()"
      [trackBy]="trackBy()"
      [showLayoutToggle]="toggle()"
      [gridMinWidth]="min()"
      [emptyMessage]="empty()"
      ariaLabel="Products"
      [rowsPerPageOptions]="[3, 6]"
    >
      <div header class="h">Head</div>
      @if (withList()) {
        <ng-template #listItem let-p let-i="index"><span class="li">L{{ i }}:{{ p?.name }}</span></ng-template>
      }
      @if (withGrid()) {
        <ng-template #gridItem let-p let-i="index"><span class="gi">G{{ i }}:{{ p?.name }}</span></ng-template>
      }
      <div footer class="f">Foot</div>
    </tng-data-view>
  `,
})
class Host {
  value = signal<unknown[]>(products(14));
  layout = signal<'list' | 'grid'>('list');
  rows = signal(5);
  first = signal(0);
  paginator = signal(true);
  sortField = signal('');
  sortOrder = signal<number>(1);
  trackBy = signal('');
  toggle = signal(true);
  min = signal('14rem');
  empty = signal('Nothing here');
  withList = signal(true);
  withGrid = signal(true);
}

describe('TngDataView', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const flush = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const q = (s: string) => fx.nativeElement.querySelector(s) as HTMLElement | null;
    const qa = (s: string) => Array.from(fx.nativeElement.querySelectorAll(s)) as HTMLElement[];
    const names = () => qa('.tng-dataview__item').map((e) => e.textContent!.trim());
    return { fx, host, flush, q, qa, names };
  }

  it('renders the first page in list layout with an index in the template context', async () => {
    const { names, q } = await render();
    expect(names()).toEqual(['L0:P1', 'L1:P2', 'L2:P3', 'L3:P4', 'L4:P5']);
    expect(q('.tng-dataview__body')!.getAttribute('role')).toBe('list');
    expect(q('.tng-dataview__body')!.getAttribute('aria-label')).toBe('Products');
    expect(q('.tng-dataview__item')!.getAttribute('role')).toBe('listitem');
    expect(q('.h')!.textContent).toBe('Head');
    expect(q('.f')!.textContent).toBe('Foot');
  });

  it('layout buttons switch layout, reflect aria-pressed and use the grid template', async () => {
    const { q, qa, flush, host, names } = await render();
    const [listBtn, gridBtn] = qa('.tng-dataview__lbtn');
    expect(listBtn.getAttribute('aria-pressed')).toBe('true');
    expect(gridBtn.getAttribute('aria-pressed')).toBe('false');
    expect(q('.tng-dataview__toggle')!.getAttribute('role')).toBe('group');
    expect(listBtn.getAttribute('aria-label')).toBe('List view');
    expect(gridBtn.getAttribute('aria-label')).toBe('Grid view');
    gridBtn.click();
    await flush();
    expect(host.layout()).toBe('grid');
    expect(names()[0]).toBe('G0:P1');
    expect(q('.tng-dataview__body')!.classList.contains('is-grid')).toBe(true);
    expect(gridBtn.getAttribute('aria-pressed')).toBe('true');
    listBtn.click();
    await flush();
    expect(host.layout()).toBe('list');
  });

  it('falls back to the other template when one is missing', async () => {
    const { host, flush, names } = await render();
    host.withGrid.set(false);
    host.layout.set('grid');
    await flush();
    expect(names()[0]).toBe('L0:P1');
    host.withGrid.set(true);
    host.withList.set(false);
    host.layout.set('list');
    await flush();
    expect(names()[0]).toBe('G0:P1');
  });

  it('with no template at all the items are empty but the view does not throw', async () => {
    const { host, flush, names } = await render();
    host.withGrid.set(false);
    host.withList.set(false);
    await flush();
    expect(names().every((n) => n === '')).toBe(true);
  });

  it('showLayoutToggle false hides the toggle', async () => {
    const { host, flush, q } = await render();
    host.toggle.set(false);
    await flush();
    expect(q('.tng-dataview__toggle')).toBeNull();
  });

  it('gridMinWidth feeds the CSS variable', async () => {
    const { host, flush, q } = await render();
    host.min.set('20rem');
    await flush();
    expect(q('.tng-dataview__body')!.style.getPropertyValue('--tng-dv-min')).toBe('20rem');
  });

  it('paginates: the next page button shows the next rows and updates first', async () => {
    const { q, qa, flush, host, names } = await render();
    expect(q('tng-paginator')).not.toBeNull();
    (qa('.tng-paginator__btn').find((b) => b.getAttribute('aria-label') === 'Next page') as HTMLElement).click();
    await flush();
    expect(host.first()).toBe(5);
    expect(names()[0]).toBe('L5:P6');
    (qa('.tng-paginator__btn').find((b) => b.getAttribute('aria-label') === 'Last page') as HTMLElement).click();
    await flush();
    expect(names()).toEqual(['L10:P11', 'L11:P12', 'L12:P13', 'L13:P14']);
  });

  it('paginator false shows everything and no pager', async () => {
    const { host, flush, names, q } = await render();
    host.paginator.set(false);
    await flush();
    expect(names().length).toBe(14);
    expect(q('tng-paginator')).toBeNull();
  });

  it('rows 0 (or negative) shows everything and no pager', async () => {
    const { host, flush, names, q } = await render();
    host.rows.set(0);
    await flush();
    expect(names().length).toBe(14);
    expect(q('tng-paginator')).toBeNull();
    host.rows.set(-3);
    await flush();
    expect(names().length).toBe(14);
  });

  it('changing rows from outside re-pages', async () => {
    const { host, flush, names } = await render();
    host.rows.set(3);
    await flush();
    expect(names().length).toBe(3);
  });

  it('pulls back to the last page when the list shrinks below the current page', async () => {
    const { fx, host, flush, names } = await render();
    const fxQ = (sel: string) => (fx.nativeElement.querySelector(sel) as HTMLElement | null)?.textContent;
    host.first.set(10);
    await flush();
    expect(names().length).toBe(4);
    host.value.set(products(7));
    await flush();
    expect(names()).toEqual(['L5:P6', 'L6:P7']);
    host.value.set(products(0));
    await flush();
    expect(names()).toEqual([]);
    expect(fxQ('.tng-dataview__empty')).toBe('Nothing here');
  });

  it('a first beyond the list or negative never throws', async () => {
    const { host, flush, names } = await render();
    host.first.set(9999);
    await flush();
    expect(names().length).toBe(4);
    host.first.set(-5);
    await flush();
    expect(() => names()).not.toThrow();
  });

  describe('sorting', () => {
    it('sorts by a numeric field ascending and descending', async () => {
      const { host, flush, names } = await render();
      host.paginator.set(false);
      host.sortField.set('price');
      await flush();
      expect(names().slice(0, 2)).toEqual(['L0:P14', 'L1:P13']);
      host.sortOrder.set(-1);
      await flush();
      expect(names().slice(0, 2)).toEqual(['L0:P1', 'L1:P2']);
    });

    it('sorts strings naturally (P2 before P10) and follows dotted paths', async () => {
      const { host, flush, names } = await render();
      host.paginator.set(false);
      host.sortField.set('name');
      await flush();
      expect(names().slice(0, 3)).toEqual(['L0:P1', 'L1:P2', 'L2:P3']);
      host.sortField.set('meta.rank');
      host.sortOrder.set(-1);
      await flush();
      expect(names()[0]).toBe('L0:P14');
    });

    it('puts null, undefined and missing values last and survives a missing path', async () => {
      const { host, flush, names } = await render();
      host.paginator.set(false);
      host.value.set([{ name: 'n', price: null }, { name: 'a', price: 5 }, { name: 'u' }, { name: 'b', price: 1 }]);
      host.sortField.set('price');
      await flush();
      expect(names().slice(0, 2)).toEqual(['L0:b', 'L1:a']);
      host.sortField.set('no.such.path');
      await flush();
      expect(names().length).toBe(4);
    });

    it('does not mutate the input array', async () => {
      const { host, flush } = await render();
      const original = products(5).reverse();
      const snapshot = original.map((p) => p.id);
      host.value.set(original);
      host.sortField.set('id');
      await flush();
      expect(original.map((p) => p.id)).toEqual(snapshot);
    });

    it('sortOrder 0 sorts ascending', async () => {
      const { host, flush, names } = await render();
      host.paginator.set(false);
      host.sortField.set('price');
      host.sortOrder.set(0);
      await flush();
      expect(names()[0]).toBe('L0:P14');
    });
  });

  describe('empty and bad input', () => {
    it('shows the empty message and keeps the list role', async () => {
      const { host, flush, q } = await render();
      host.value.set([]);
      host.empty.set('Empty!');
      await flush();
      expect(q('.tng-dataview__empty')!.textContent).toBe('Empty!');
      expect(q('.tng-dataview__body')!.getAttribute('role')).toBe('list');
    });

    it('trackBy by id keeps DOM nodes when the order changes', async () => {
      const { host, flush, qa } = await render();
      host.trackBy.set('id');
      host.paginator.set(false);
      await flush();
      const before = qa('.tng-dataview__item');
      host.value.set(products(14).reverse());
      await flush();
      const after = qa('.tng-dataview__item');
      expect(after[0]).toBe(before[13]);
    });

    it('null items inside the list render without throwing', async () => {
      const { host, flush, names } = await render();
      host.paginator.set(false);
      host.value.set([null, undefined, { name: 'x' }]);
      await flush();
      expect(names()).toEqual(['L0:', 'L1:', 'L2:x']);
    });

    it('a huge list only renders one page', async () => {
      const { host, flush, qa } = await render();
      host.value.set(products(20000));
      await flush();
      expect(qa('.tng-dataview__item').length).toBe(5);
    });
  });
});
