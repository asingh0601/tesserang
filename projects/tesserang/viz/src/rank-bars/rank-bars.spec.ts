import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngRankBars } from './rank-bars';
import { tngRankRows, TngRankItem } from './rank-bars-logic';

const items: TngRankItem[] = [
  { label: 'Web', value: 50 },
  { label: 'Phone', value: 200, valueText: '200 calls' },
  { label: 'Walk-in', value: 100, color: 'danger' },
  { label: 'Bad', value: -5 },
];

describe('tngRankRows', () => {
  it('measures against the largest value and treats bad values as zero', () => {
    const r = tngRankRows(items);
    expect(r.map((x) => x.percent)).toEqual([25, 100, 50, 0]);
  });

  it('sorts, limits and uses a fixed max', () => {
    expect(tngRankRows(items, 'desc', 2).map((x) => x.item.label)).toEqual(['Phone', 'Walk-in']);
    expect(tngRankRows(items, 'asc').map((x) => x.item.label)[0]).toBe('Bad');
    expect(tngRankRows(items, 'none', 0, 400)[1].percent).toBe(50);
    expect(tngRankRows(items, 'none', 0, 10)[1].percent).toBe(100);
    expect(tngRankRows([], 'desc')).toEqual([]);
    expect(tngRankRows([{ label: 'x', value: 0 }])[0].percent).toBe(0);
  });
});

@Component({ imports: [TngRankBars], template: `<tng-rank-bars [items]="items" sort="desc" [interactive]="true" [showRank]="true" (itemClick)="got = $event" />` })
class Host {
  items = items;
  got: TngRankItem | null = null;
}

describe('TngRankBars', () => {
  it('prints names, amounts and bar widths in rank order and reports clicks', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const names = Array.from(el.querySelectorAll('.tng-rank-bars__name')).map((n) => n.textContent);
    expect(names).toEqual(['Phone', 'Walk-in', 'Web', 'Bad']);
    expect(el.querySelector('.tng-rank-bars__value')!.textContent).toBe('200 calls');
    expect((el.querySelector('.tng-rank-bars__fill') as HTMLElement).style.width).toBe('100%');
    expect(el.querySelector('tng-rank-bars')!.classList).toContain('tng-rank-bars--ranked');
    (el.querySelectorAll('button.tng-rank-bars__btn')[1] as HTMLButtonElement).click();
    expect(f.componentInstance.got!.label).toBe('Walk-in');
  });

  it('shows the empty text', () => {
    const f = TestBed.createComponent(Host);
    f.componentInstance.items = [];
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.tng-rank-bars__empty')!.textContent).toContain('No data');
  });
});
