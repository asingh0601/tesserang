import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCompareGroup, TngComparePlan, TngCompareTable } from './compare-table';

@Component({
  imports: [TngCompareTable],
  template: `<tng-compare-table [plans]="plans()" [groups]="groups()" [highlight]="highlight()" label="Plans compared" currency="USD" locale="en-US" [stackBelow]="stack()" />`,
})
class Host {
  plans = signal<TngComparePlan[]>([
    { id: 'free', name: 'Free' },
    { id: 'pro', name: 'Pro', badge: 'Popular', description: 'For teams', highlighted: true },
    { id: 'biz', name: 'Business' },
  ]);
  groups = signal<TngCompareGroup[]>([
    {
      label: 'Cases',
      icon: 'file',
      rows: [
        { label: 'Divorce', hint: 'Uncontested', cells: { free: false, pro: true, biz: true } },
        { label: 'Filing fee', cells: { free: { free: true }, pro: { price: 49, unit: '/ case' }, biz: { price: 'Custom' } } },
      ],
    },
    {
      label: 'Support',
      rows: [
        { label: 'Response', cells: ['48 h', '12 h', { text: 'Same day', included: true }] },
        { label: 'Phone', cells: { pro: { included: false } } },
      ],
    },
  ]);
  highlight = signal('');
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
const all = (f: { nativeElement: HTMLElement }, sel: string) => Array.from(f.nativeElement.querySelectorAll(sel)) as HTMLElement[];

describe('TngCompareTable', () => {
  it('draws a headed table: plan columns, group rows and row headings with scopes', async () => {
    const f = await setup();
    expect(all(f, 'thead th[scope=col].tng-compare__plan').map((e) => e.querySelector('.tng-compare__name')!.textContent)).toEqual(['Free', 'Pro', 'Business']);
    expect(all(f, 'tr.tng-compare__group th').map((e) => e.getAttribute('scope'))).toEqual(['rowgroup', 'rowgroup']);
    expect(all(f, 'th[scope=row] .tng-compare__row-label').map((e) => e.textContent)).toEqual(['Divorce', 'Filing fee', 'Response', 'Phone']);
    expect(q(f, '.tng-compare__row-hint')!.textContent).toBe('Uncontested');
    expect(q(f, '.tng-compare__caption')!.textContent).toBe('Plans compared');
    expect(q(f, '.tng-compare__badge')!.textContent).toBe('Popular');
    expect(q(f, '.tng-compare__desc')!.textContent).toBe('For teams');
  });

  it('cells: tick, cross, free, price (number and string), text, empty', async () => {
    const f = await setup();
    const rows = all(f, 'tbody tr:not(.tng-compare__group)');
    const cell = (r: number, c: number) => rows[r].querySelectorAll('td')[c] as HTMLElement;
    expect(cell(0, 0).querySelector('.tng-compare__no')).toBeTruthy();
    expect(cell(0, 0).textContent).toContain('Not included');
    expect(cell(0, 1).querySelector('.tng-compare__yes')).toBeTruthy();
    expect(cell(0, 1).textContent).toContain('Included');
    expect(cell(1, 0).querySelector('.tng-compare__free')!.textContent).toBe('Free');
    expect(cell(1, 1).querySelector('.tng-compare__price')!.textContent).toBe('$49');
    expect(cell(1, 1).querySelector('.tng-compare__unit')!.textContent).toBe('/ case');
    expect(cell(1, 2).querySelector('.tng-compare__price')!.textContent).toBe('Custom');
    expect(cell(2, 0).textContent?.trim()).toBe('48 h');
    expect(cell(2, 2).textContent).toContain('Same day');
    expect(cell(2, 2).querySelector('.tng-compare__yes')).toBeTruthy();
    expect(cell(3, 0).querySelector('.tng-compare__dash')).toBeTruthy();
    expect(cell(3, 1).querySelector('.tng-compare__no')).toBeTruthy();
  });

  it('every body cell carries its plan name as data-label', async () => {
    const f = await setup();
    const labels = all(f, 'tbody tr:not(.tng-compare__group)')[0].querySelectorAll('td');
    expect(Array.from(labels).map((c) => c.getAttribute('data-label'))).toEqual(['Free', 'Pro', 'Business']);
  });

  it('highlights the plan flagged on the plan, and the highlight input wins', async () => {
    const f = await setup();
    const heads = () => all(f, 'thead .tng-compare__plan').map((e) => e.classList.contains('is-highlight'));
    expect(heads()).toEqual([false, true, false]);
    expect(all(f, 'tbody tr:not(.tng-compare__group)')[0].querySelectorAll('td')[1].classList.contains('is-highlight')).toBe(true);
    f.componentInstance.highlight.set('biz');
    f.detectChanges();
    expect(heads()).toEqual([false, false, true]);
  });

  it('the first column is sticky and the scroll area is a focusable region', async () => {
    const f = await setup();
    const scroll = q(f, '.tng-compare__scroll')!;
    expect(scroll.getAttribute('role')).toBe('region');
    expect(scroll.getAttribute('tabindex')).toBe('0');
    const css = Array.from(document.querySelectorAll('style')).map((s) => s.textContent).join('\n');
    expect(css).toContain('.tng-compare__row-head');
    expect(css).toContain('position: sticky');
  });

  it('stackBelow switches to cards (no scroll region) only when the viewport is narrower', async () => {
    const f = await setup();
    const host = q(f, 'tng-compare-table')!;
    f.componentInstance.stack.set(1);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(host.classList.contains('tng-compare--stacked')).toBe(false);
    f.componentInstance.stack.set(100000);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(host.classList.contains('tng-compare--stacked')).toBe(true);
    expect(q(f, '.tng-compare__scroll')!.getAttribute('role')).toBeNull();
  });

  it('empty plans and groups render without throwing', async () => {
    const f = await setup();
    f.componentInstance.plans.set([]);
    f.componentInstance.groups.set([]);
    expect(() => f.detectChanges()).not.toThrow();
    expect(all(f, 'tbody').length).toBe(0);
  });
});
