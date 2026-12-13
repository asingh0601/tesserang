import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngLineItem } from './line-items-math';
import { TngLineItems } from './line-items';

@Component({
  imports: [TngLineItems],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<tng-line-items [(items)]="rows" currency="EUR" locale="en-US" [taxRates]="[0, 20]" [readonly]="ro()" [maxItems]="max()" />`,
})
class Host {
  ro = signal(false);
  max = signal(0);
  rows = signal<TngLineItem[]>([
    { id: 'a', description: 'Design', quantity: 2, unitPrice: 50, taxRate: 20, discount: null },
    { id: 'b', description: 'Hosting', quantity: 1, unitPrice: 0.1, taxRate: 0, discount: null },
  ]);
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const type = (input: HTMLInputElement, text: string) => {
    input.focus();
    input.value = text;
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
  };
  const rows = () => Array.from(el.querySelectorAll('tbody tr.tng-li__row'));
  return { f, el, type, rows };
}

describe('tng-line-items', () => {
  it('renders the rows, the line totals and the summary', () => {
    const { el, rows } = setup();
    expect(rows().length).toBe(2);
    const text = el.textContent!;
    expect(text).toContain('€100.00');
    expect(text).toContain('€100.10'); // subtotal
    expect(text).toContain('€120.10'); // total with 20 % tax
    expect(text).toContain('Tax 20% on €100.00');
  });

  it('recomputes totals while typing a quantity, with comma decimals', () => {
    const { f, el, type } = setup();
    const qty = el.querySelectorAll<HTMLInputElement>('input.tng-li__input--num')[0];
    type(qty, '2,5');
    expect(f.componentInstance.rows()[0].quantity).toBe(2.5);
    expect(el.textContent).toContain('€125.00');
  });

  it('keeps 0.1 + 0.2 exact', () => {
    const { f, el } = setup();
    f.componentInstance.rows.set([
      { id: 1, description: 'a', quantity: 1, unitPrice: 0.1, taxRate: 0, discount: null },
      { id: 2, description: 'b', quantity: 1, unitPrice: 0.2, taxRate: 0, discount: null },
    ]);
    f.detectChanges();
    expect(el.querySelector('.tng-li__sum--grand dd')!.textContent).toBe('€0.30');
  });

  it('adds, duplicates, moves and removes rows', () => {
    const { f, el, rows } = setup();
    (el.querySelector('.tng-li__add') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.rows().length).toBe(3);
    (el.querySelector('[data-act=dup]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.rows().map((r) => r.description)).toEqual(['Design', 'Design', 'Hosting', '']);
    (rows()[1].querySelector('[data-act=down]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.rows().map((r) => r.description)).toEqual(['Design', 'Hosting', 'Design', '']);
    (rows()[0].querySelector('[data-act=up]') as HTMLButtonElement).click(); // first row cannot move up
    f.detectChanges();
    expect(f.componentInstance.rows()[0].description).toBe('Design');
    (rows()[3].querySelector('[data-act=del]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.rows().length).toBe(3);
    expect(el.querySelector('[role=status]')!.textContent).toContain('removed');
  });

  it('stops adding at maxItems', () => {
    const { f, el } = setup();
    f.componentInstance.max.set(2);
    f.detectChanges();
    (el.querySelector('.tng-li__add') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.rows().length).toBe(2);
  });

  it('shows validation messages once a row was left', () => {
    const { f, el, type } = setup();
    const desc = el.querySelector<HTMLInputElement>('input[data-field=description]')!;
    type(desc, '');
    expect(el.querySelector('.tng-li__err')).toBeNull();
    desc.dispatchEvent(new Event('blur'));
    f.detectChanges();
    expect(el.querySelector('.tng-li__err')!.textContent).toContain('Enter a description.');
    expect(desc.getAttribute('aria-invalid')).toBe('true');
  });

  it('has no inputs or action buttons when read-only', () => {
    const { f, el } = setup();
    f.componentInstance.ro.set(true);
    f.detectChanges();
    expect(el.querySelectorAll('input').length).toBe(0);
    expect(el.querySelectorAll('.tng-li__btn').length).toBe(0);
    expect(el.querySelector('.tng-li__add')).toBeNull();
    expect(el.textContent).toContain('Design');
  });

  it('shows an empty message without rows', () => {
    const { f, el } = setup();
    f.componentInstance.rows.set([]);
    f.detectChanges();
    expect(el.textContent).toContain('No items yet.');
    expect(el.querySelector('.tng-li__sum--grand dd')!.textContent).toBe('€0.00');
  });
});
