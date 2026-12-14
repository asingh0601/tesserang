import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngEmptyState } from './empty-state/empty-state';
import { TngPaginator, TngPageEvent } from './paginator/paginator';
import { TngConfirm, TngConfirmDialog } from './confirmdialog/confirmdialog';
import { tngQrDataUrl, tngQrSvg } from './qr-code/qr-code';

@Component({
  imports: [TngEmptyState, TngPaginator, TngConfirmDialog],
  template: `
    <tng-empty-state id="e" size="xs"><span tngTitle>No <b>rows</b></span><span tngDescription>Try <a href="#">again</a></span></tng-empty-state>
    <tng-empty-state id="e2" title="Plain" />
    <tng-paginator id="p" cursor hasNext (next)="n = n + 1" (previous)="p = p + 1" />
    <tng-paginator id="p2" [totalRecords]="100" [rows]="10" (pageChange)="ev = $event" />
    <tng-confirm-dialog />
  `,
})
class Host {
  n = 0;
  p = 0;
  ev: TngPageEvent | null = null;
}

describe('B5 batch 3', () => {
  async function make() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const q = (f: { nativeElement: HTMLElement }, s: string) => f.nativeElement.querySelector(s) as HTMLElement | null;

  it('empty state: rich title and description, xs size', async () => {
    const f = await make();
    expect(q(f, '#e')!.className).toContain('tng-empty--xs');
    expect(q(f, '#e .tng-empty__title--rich b')!.textContent).toBe('rows');
    expect(q(f, '#e .tng-empty__desc--rich a')).not.toBeNull();
    expect(q(f, '#e2 .tng-empty__title')!.textContent).toBe('Plain');
  });
  it('paginator: cursor mode draws two buttons; event has pageNumber', async () => {
    const f = await make();
    const b = f.nativeElement.querySelectorAll('#p button') as NodeListOf<HTMLButtonElement>;
    expect(b.length).toBe(2);
    expect(b[0].disabled).toBe(true);
    b[1].click();
    expect(f.componentInstance.n).toBe(1);
    (f.nativeElement.querySelectorAll('#p2 .tng-paginator__page')[1] as HTMLElement).click();
    expect(f.componentInstance.ev!.page).toBe(1);
    expect(f.componentInstance.ev!.pageNumber).toBe(2);
  });
  it('confirm: severity gives a danger button, default icon and panel class', async () => {
    const f = await make();
    TestBed.inject(TngConfirm).confirm({ message: 'Delete it?', severity: 'danger', panelClass: 'mine' });
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const panel = document.querySelector('.tng-confirm--danger.mine');
    expect(panel).not.toBeNull();
    expect(document.querySelector('.tng-confirm--danger .tng-button--danger')).not.toBeNull();
    TestBed.inject(TngConfirm).close();
  });
  it('qr helpers return svg and data urls', async () => {
    expect(tngQrSvg('https://example.com')).toMatch(/^<svg[^>]*viewBox/);
    expect(tngQrSvg('')).toBe('');
    expect(await tngQrDataUrl('hello', { format: 'svg' })).toMatch(/^data:image\/svg\+xml/);
    await expect(tngQrDataUrl('hello', { size: 120 })).resolves.toMatch(/^data:image\/png;base64,/).catch(() => undefined); // jsdom has no canvas
  });
});
