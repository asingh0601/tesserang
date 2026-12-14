import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngPageEvent } from './paginator';
import { TngPaginator } from './paginator';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngPaginator],
  template: `
    <tng-paginator
      [totalRecords]="total()"
      [(rows)]="rows"
      [(first)]="first"
      [pageLinks]="links()"
      [rowsPerPageOptions]="options()"
      [showReport]="showReport()"
      [reportTemplate]="tpl()"
      [alwaysShow]="alwaysShow()"
      (pageChange)="events.push($event)"
    />
  `,
})
class Host {
  total = signal<number | string>(95);
  rows = signal(10);
  first = signal(0);
  links = signal<number | string>(5);
  options = signal<number[]>([]);
  showReport = signal(true);
  tpl = signal('Showing {first} to {last} of {total}');
  alwaysShow = signal(true);
  events: TngPageEvent[] = [];
}

describe('TngPaginator', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  async function settle(fx: Awaited<ReturnType<typeof render>>) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }
  const root = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('tng-paginator') as HTMLElement;
  const q = (fx: { nativeElement: HTMLElement }, sel: string) => root(fx).querySelector(sel) as HTMLButtonElement;
  const pages = (fx: { nativeElement: HTMLElement }) => Array.from(root(fx).querySelectorAll('.tng-paginator__page')).map((e) => e.textContent!.trim());
  const current = (fx: { nativeElement: HTMLElement }) => root(fx).querySelector('[aria-current="page"]')?.textContent?.trim();
  const byLabel = (fx: { nativeElement: HTMLElement }, label: string) => root(fx).querySelector(`[aria-label="${label}"]`) as HTMLButtonElement;
  const report = (fx: { nativeElement: HTMLElement }) => root(fx).querySelector('.tng-paginator__report')?.textContent;

  it('renders nav with report, first page current, prev/first disabled', async () => {
    const fx = await render();
    expect(q(fx, 'nav').getAttribute('aria-label')).toBe('Pagination');
    expect(report(fx)).toBe('Showing 1 to 10 of 95');
    expect(pages(fx)).toEqual(['1', '2', '3', '4', '5']);
    expect(current(fx)).toBe('1');
    expect(byLabel(fx, 'First page').disabled).toBe(true);
    expect(byLabel(fx, 'Previous page').disabled).toBe(true);
    expect(byLabel(fx, 'Next page').disabled).toBe(false);
    expect(byLabel(fx, 'Last page').disabled).toBe(false);
  });

  it('page buttons carry aria-labels and only the current one has aria-current', async () => {
    const fx = await render();
    expect(byLabel(fx, 'Page 3')).toBeTruthy();
    expect(root(fx).querySelectorAll('[aria-current]').length).toBe(1);
  });

  it('next, previous, first and last navigate, update first and emit events', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    byLabel(fx, 'Next page').click();
    await settle(fx);
    expect(h.first()).toBe(10);
    expect(current(fx)).toBe('2');
    expect(h.events.at(-1)).toEqual({ first: 10, rows: 10, page: 1, pageNumber: 2, pageCount: 10 });
    byLabel(fx, 'Last page').click();
    await settle(fx);
    expect(h.first()).toBe(90);
    expect(report(fx)).toBe('Showing 91 to 95 of 95');
    expect(byLabel(fx, 'Next page').disabled).toBe(true);
    expect(byLabel(fx, 'Last page').disabled).toBe(true);
    byLabel(fx, 'Previous page').click();
    await settle(fx);
    expect(h.first()).toBe(80);
    byLabel(fx, 'First page').click();
    await settle(fx);
    expect(h.first()).toBe(0);
    expect(h.events.length).toBe(4);
  });

  it('clicking a page number jumps there; the window of links slides and stays pageLinks wide', async () => {
    const fx = await render();
    byLabel(fx, 'Page 5').click();
    await settle(fx);
    expect(current(fx)).toBe('5');
    expect(pages(fx)).toEqual(['3', '4', '5', '6', '7']);
    byLabel(fx, 'Last page').click();
    await settle(fx);
    expect(pages(fx)).toEqual(['6', '7', '8', '9', '10']);
  });

  it('pageLinks larger than the page count shows every page; pageLinks 0 or NaN shows at least one', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.total.set(25);
    h.links.set(50);
    await settle(fx);
    expect(pages(fx)).toEqual(['1', '2', '3']);
    h.links.set(0);
    await settle(fx);
    expect(pages(fx).length).toBe(1);
    h.links.set('abc');
    await expect(settle(fx)).resolves.toBeUndefined();
  });

  it('page out of range: first beyond the data clamps the displayed page to the last', async () => {
    const fx = await render();
    fx.componentInstance.first.set(5000);
    await settle(fx);
    expect(current(fx)).toBe('10');
    expect(byLabel(fx, 'Next page').disabled).toBe(true);
    fx.componentInstance.first.set(-40);
    await settle(fx);
    expect(root(fx)).toBeTruthy();
  });

  it('a negative first index does not throw and shows a sensible current page', async () => {
    const fx = await render();
    fx.componentInstance.first.set(-40);
    await expect(settle(fx)).resolves.toBeUndefined();
    expect(pages(fx).length).toBeGreaterThan(0);
  });

  it('goTo out of range is ignored (disabled buttons and no events)', async () => {
    const fx = await render();
    byLabel(fx, 'Previous page').click();
    byLabel(fx, 'First page').click();
    expect(fx.componentInstance.events.length).toBe(0);
  });

  it('zero records: one page, report 0 to 0, both ends disabled', async () => {
    const fx = await render();
    fx.componentInstance.total.set(0);
    await settle(fx);
    expect(report(fx)).toBe('Showing 0 to 0 of 0');
    expect(pages(fx)).toEqual(['1']);
    expect(byLabel(fx, 'Next page').disabled).toBe(true);
    expect(byLabel(fx, 'Previous page').disabled).toBe(true);
  });

  it('NaN, negative or non-numeric totalRecords behave like zero records', async () => {
    const fx = await render();
    for (const bad of ['abc', -5, NaN]) {
      fx.componentInstance.total.set(bad);
      await settle(fx);
      expect(pages(fx), String(bad)).toEqual(['1']);
      expect(byLabel(fx, 'Next page').disabled, String(bad)).toBe(true);
    }
  });

  it('huge totalRecords does not hang or throw', async () => {
    const fx = await render();
    fx.componentInstance.total.set(1e9);
    await settle(fx);
    expect(pages(fx).length).toBe(5);
    byLabel(fx, 'Last page').click();
    await settle(fx);
    expect(current(fx)).toBe('100000000');
  });

  it('rows of 0 or negative is treated as 1 and does not divide by zero', async () => {
    const fx = await render();
    fx.componentInstance.rows.set(0);
    fx.componentInstance.total.set(7);
    await settle(fx);
    expect(pages(fx).length).toBe(5);
    expect(byLabel(fx, 'Last page')).toBeTruthy();
    fx.componentInstance.rows.set(-3);
    await expect(settle(fx)).resolves.toBeUndefined();
  });

  it('report template supports every placeholder, repeated', async () => {
    const fx = await render();
    fx.componentInstance.tpl.set('{page}/{pages} {first}-{last}/{total} {page}');
    fx.componentInstance.first.set(20);
    await settle(fx);
    expect(report(fx)).toBe('3/10 21-30/95 3');
  });

  it('showReport false hides the report; alwaysShow false hides the bar for a single page', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.showReport.set(false);
    await settle(fx);
    expect(report(fx)).toBeUndefined();
    h.alwaysShow.set(false);
    h.total.set(5);
    await settle(fx);
    expect(root(fx).querySelector('nav')).toBeNull();
    h.total.set(50);
    await settle(fx);
    expect(root(fx).querySelector('nav')).toBeTruthy();
  });

  it('rows per page dropdown appears only with options, preselects the current rows', async () => {
    const fx = await render();
    expect(root(fx).querySelector('select')).toBeNull();
    fx.componentInstance.options.set([5, 10, 25]);
    await settle(fx);
    const sel = root(fx).querySelector('select') as HTMLSelectElement;
    expect(sel.getAttribute('aria-label')).toBe('Rows per page');
    expect(Array.from(sel.options).map((o) => o.value)).toEqual(['5', '10', '25']);
    expect(sel.value).toBe('10');
  });

  it('changing rows emits, keeps the page within range and updates the two-way models', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.options.set([10, 50]);
    h.first.set(90);
    await settle(fx);
    const sel = root(fx).querySelector('select') as HTMLSelectElement;
    sel.value = '50';
    sel.dispatchEvent(new Event('change'));
    await settle(fx);
    expect(h.rows()).toBe(50);
    expect(h.first()).toBe(50);
    expect(h.events.at(-1)).toEqual({ first: 50, rows: 50, page: 1, pageNumber: 2, pageCount: 2 });
    expect(report(fx)).toBe('Showing 51 to 95 of 95');
  });

  it('a non-numeric rows selection is ignored', async () => {
    const fx = await render();
    fx.componentInstance.options.set([10]);
    await settle(fx);
    const sel = root(fx).querySelector('select') as HTMLSelectElement;
    const opt = sel.options[0];
    opt.value = 'x';
    sel.value = 'x';
    sel.dispatchEvent(new Event('change'));
    expect(fx.componentInstance.events.length).toBe(0);
    expect(fx.componentInstance.rows()).toBe(10);
  });

  it('custom labels are applied', async () => {
    TestBed.configureTestingModule({ imports: [TngPaginator] });
    const fx = TestBed.createComponent(TngPaginator);
    fx.componentRef.setInput('totalRecords', 30);
    fx.componentRef.setInput('label', 'Seiten');
    fx.componentRef.setInput('nextLabel', 'Weiter');
    fx.componentRef.setInput('pageLabel', 'Seite');
    fx.detectChanges();
    const el = fx.nativeElement as HTMLElement;
    expect(el.querySelector('nav')?.getAttribute('aria-label')).toBe('Seiten');
    expect(el.querySelector('[aria-label="Weiter"]')).toBeTruthy();
    expect(el.querySelector('[aria-label="Seite 2"]')).toBeTruthy();
  });

  it('rapid next clicks never go past the last page', async () => {
    const fx = await render();
    const next = byLabel(fx, 'Next page');
    for (let i = 0; i < 40; i++) {
      next.click();
      fx.detectChanges();
    }
    expect(fx.componentInstance.first()).toBe(90);
    expect(fx.componentInstance.events.length).toBe(9);
  });
});
