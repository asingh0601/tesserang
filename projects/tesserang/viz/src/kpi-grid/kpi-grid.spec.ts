import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngKpiGrid } from './kpi-grid';
import {
  tngKpiColumns,
  tngKpiDelta,
  tngKpiFill,
  tngKpiFormat,
  TngKpiItem,
  tngKpiMove,
  tngKpiNormalizeOrder,
  tngKpiStep,
  tngKpiUniqueIds,
} from './kpi-grid-logic';

describe('kpi grid logic', () => {
  it('formats numbers, currency, percent and compact notation', () => {
    expect(tngKpiFormat(1234.5, { locale: 'en-US' })).toBe('1,234.5');
    expect(tngKpiFormat(48200, { locale: 'en-US', style: 'currency', currency: 'USD', maximumFractionDigits: 0 })).toBe('$48,200');
    expect(tngKpiFormat(0.256, { locale: 'en-US', style: 'percent', maximumFractionDigits: 1 })).toBe('25.6%');
    expect(tngKpiFormat(1_250_000, { locale: 'en-US', compact: true })).toBe('1.3M');
    expect(tngKpiFormat(999, { locale: 'en-US', compact: true })).toBe('999');
  });

  it('handles missing, NaN, infinite, huge and string values', () => {
    expect(tngKpiFormat(null)).toBe('—');
    expect(tngKpiFormat(undefined)).toBe('—');
    expect(tngKpiFormat(NaN)).toBe('—');
    expect(tngKpiFormat(Infinity)).toBe('—');
    expect(tngKpiFormat('n/a')).toBe('n/a');
    expect(tngKpiFormat(1e21, { locale: 'en-US' }).length).toBeGreaterThan(10);
    expect(tngKpiFormat(5, { locale: 'not a locale!!' })).toBe('5');
    expect(tngKpiFormat(5, { style: 'currency', currency: 'XX' })).toContain('5');
  });

  it('judges a change as good or bad by the metric, not only by its sign', () => {
    expect(tngKpiDelta(4.2)).toEqual({ direction: 'up', tone: 'good', text: '+4.2%' });
    expect(tngKpiDelta(-3, 'up')).toMatchObject({ direction: 'down', tone: 'bad', text: '−3%' });
    expect(tngKpiDelta(-3, 'down')).toMatchObject({ direction: 'down', tone: 'good' });
    expect(tngKpiDelta(5, 'down')).toMatchObject({ direction: 'up', tone: 'bad' });
    expect(tngKpiDelta(5, 'neutral')).toMatchObject({ tone: 'neutral' });
    expect(tngKpiDelta(0)).toMatchObject({ direction: 'flat', tone: 'neutral', text: '0%' });
    expect(tngKpiDelta(12, 'up', ' ms')?.text).toBe('+12 ms');
  });

  it('returns no change for missing or non-finite input', () => {
    expect(tngKpiDelta(null)).toBeNull();
    expect(tngKpiDelta(undefined)).toBeNull();
    expect(tngKpiDelta(NaN)).toBeNull();
    expect(tngKpiDelta(Infinity)).toBeNull();
  });

  it('computes the column count from width, minimum card width and gap', () => {
    expect(tngKpiColumns(375 - 32, 160, 12)).toBe(2);
    expect(tngKpiColumns(320, 160, 12)).toBe(1);
    expect(tngKpiColumns(1200, 200, 12)).toBe(5);
    expect(tngKpiColumns(5000, 100, 0, 6)).toBe(6);
    expect(tngKpiColumns(0, 160, 12)).toBe(1);
    expect(tngKpiColumns(NaN, 160, 12)).toBe(1);
    expect(tngKpiColumns(500, 0, 12)).toBeGreaterThan(0);
  });

  it('makes ids unique and normalises a saved order', () => {
    expect(tngKpiUniqueIds(['a', 'b', 'a', 'a'])).toEqual(['a', 'b', 'a#2', 'a#3']);
    expect(tngKpiNormalizeOrder(['a', 'b', 'c'], ['c', 'x', 'c', 'a'])).toEqual(['c', 'a', 'b']);
    expect(tngKpiNormalizeOrder(['a', 'b'], null)).toEqual(['a', 'b']);
    expect(tngKpiNormalizeOrder([], ['a'])).toEqual([]);
  });

  it('moves an id without touching the input and clamps the index', () => {
    const o = ['a', 'b', 'c', 'd'];
    expect(tngKpiMove(o, 'a', 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(tngKpiMove(o, 'd', 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(tngKpiMove(o, 'b', 99)).toEqual(['a', 'c', 'd', 'b']);
    expect(tngKpiMove(o, 'b', -5)).toEqual(['b', 'a', 'c', 'd']);
    expect(tngKpiMove(o, 'zz', 1)).toEqual(o);
    expect(tngKpiMove(o, 'b', NaN)).toEqual(o);
    expect(o).toEqual(['a', 'b', 'c', 'd']);
  });

  it('steps through a grid with the arrow keys and stops at the edges', () => {
    expect(tngKpiStep(0, 'ArrowRight', 3, 7)).toBe(1);
    expect(tngKpiStep(0, 'ArrowLeft', 3, 7)).toBeNull();
    expect(tngKpiStep(1, 'ArrowDown', 3, 7)).toBe(4);
    expect(tngKpiStep(5, 'ArrowDown', 3, 7)).toBe(6);
    expect(tngKpiStep(6, 'ArrowDown', 3, 7)).toBeNull();
    expect(tngKpiStep(4, 'ArrowUp', 3, 7)).toBe(1);
    expect(tngKpiStep(4, 'Home', 3, 7)).toBe(0);
    expect(tngKpiStep(4, 'End', 3, 7)).toBe(6);
    expect(tngKpiStep(4, 'x', 3, 7)).toBeNull();
    expect(tngKpiStep(0, 'ArrowDown', 3, 0)).toBeNull();
  });

  it('fills placeholders', () => {
    expect(tngKpiFill('{a} of {b} {c}', { a: 1, b: 'x' })).toBe('1 of x {c}');
  });
});

const items = (): TngKpiItem[] => [
  { id: 'rev', title: 'Revenue', value: 48200, format: 'currency', currency: 'USD', delta: 12.4, deltaLabel: 'vs last month', spark: [1, 3, 2, 5, 6] },
  { id: 'churn', title: 'Churn', value: 2.1, unit: '%', delta: -0.4, goodWhen: 'down' },
  { id: 'users', title: 'Users', value: 12840, delta: 3, link: '/users' },
  { id: 'load', title: 'Latency', value: 120, loading: true },
  { id: 'err', title: 'Errors', value: null, error: 'Could not load' },
];

@Component({
  imports: [TngKpiGrid],
  template: `<tng-kpi-grid [items]="items()" [(order)]="order" [columns]="cols()" [loading]="loading()" (reordered)="moves.push($event)" (retry)="retried = $event.id ?? ''" />`,
})
class Host {
  items = signal<TngKpiItem[]>(items());
  order = signal<string[]>([]);
  cols = signal(0);
  loading = signal(false);
  moves: any[] = [];
  retried = '';
}

describe('TngKpiGrid', () => {
  async function render() {
    const f = TestBed.configureTestingModule({ imports: [Host] }).createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const key = (f: any, k: string, el: Element) => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    return settle(f);
  };
  const card = (f: any, id: string) => f.nativeElement.querySelector(`[data-kpi-card="${id}"]`) as HTMLElement;
  const ids = (f: any) => Array.from(f.nativeElement.querySelectorAll('[data-kpi-card]')).map((e: any) => e.getAttribute('data-kpi-card'));
  const live = (f: any) => (f.nativeElement.querySelector('[role="status"]') as HTMLElement).textContent!;

  it('renders a card per item with formatted value, change, link, loading and error', async () => {
    const f = await render();
    const el: HTMLElement = f.nativeElement;
    expect(ids(f)).toEqual(['rev', 'churn', 'users', 'load', 'err']);
    expect(card(f, 'rev').textContent).toContain('$48,200');
    expect(card(f, 'rev').textContent).toContain('+12.4%');
    expect(card(f, 'rev').textContent).toContain('vs last month');
    expect(card(f, 'rev').querySelector('tng-sparkline')).toBeTruthy();
    expect(card(f, 'users').querySelector('a')?.getAttribute('href')).toBe('/users');
    expect(card(f, 'load').querySelector('.tng-kpi__skel')).toBeTruthy();
    expect(card(f, 'load').getAttribute('aria-busy')).toBe('true');
    expect(card(f, 'err').textContent).toContain('Could not load');
    expect(el.querySelectorAll('li').length).toBe(5);
  });

  it('colours a change by whether it is good for the metric', async () => {
    const f = await render();
    expect(card(f, 'rev').querySelector('.tng-kpi__delta')?.classList.contains('is-good')).toBe(true);
    // churn fell, and a fall is good
    const churn = card(f, 'churn').querySelector('.tng-kpi__delta') as HTMLElement;
    expect(churn.classList.contains('is-good')).toBe(true);
    expect(churn.textContent).toContain('down 0.4');
    expect(churn.textContent).toContain('good');
  });

  it('supports tone, note and accent on a card', async () => {
    const f = await render();
    f.componentInstance.items.set([
      { id: 'a', title: 'A', value: 1, tone: 'danger', note: 'Updated now' },
      { id: 'b', title: 'B', value: 2, accent: '#123456' },
      { id: 'c', title: 'C', value: 3 },
    ]);
    await settle(f);
    expect(card(f, 'a').classList.contains('is-danger')).toBe(true);
    expect(card(f, 'a').querySelector('.tng-kpi__note')?.textContent).toBe('Updated now');
    expect(card(f, 'b').classList.contains('is-accented')).toBe(true);
    expect(card(f, 'b').style.getPropertyValue('--tng-kpi-accent')).toBe('#123456');
    expect(card(f, 'c').classList.contains('is-toned')).toBe(false);
    expect(card(f, 'c').querySelector('.tng-kpi__note')).toBeNull();
  });

  it('emits retry for a card in error', async () => {
    const f = await render();
    (card(f, 'err').querySelector('.tng-kpi__retry') as HTMLElement).click();
    expect(f.componentInstance.retried).toBe('err');
  });

  it('shows skeleton cards while loading without items, and the empty text without loading', async () => {
    const f = await render();
    f.componentInstance.items.set([]);
    f.componentInstance.loading.set(true);
    await settle(f);
    expect(f.nativeElement.querySelectorAll('.tng-kpi__skel').length).toBe(4);
    f.componentInstance.loading.set(false);
    await settle(f);
    expect(f.nativeElement.querySelector('.tng-kpi-grid__empty')).toBeTruthy();
  });

  it('uses a roving tabindex', async () => {
    const f = await render();
    const tabbable = Array.from(f.nativeElement.querySelectorAll('[data-kpi-card]')).filter((e: any) => e.tabIndex === 0);
    expect(tabbable.length).toBe(1);
  });

  it('moves a card with the keyboard, announces each step and writes the order model on drop', async () => {
    const f = await render();
    f.componentInstance.cols.set(5);
    await settle(f);
    await key(f, ' ', card(f, 'rev'));
    expect(live(f)).toContain('Picked up Revenue, position 1 of 5');
    await key(f, 'ArrowRight', card(f, 'rev'));
    await key(f, 'ArrowRight', card(f, 'rev'));
    expect(live(f)).toContain('Revenue, position 3 of 5');
    // preview only: the model is untouched until the drop
    expect(f.componentInstance.order()).toEqual([]);
    await key(f, ' ', card(f, 'rev'));
    expect(live(f)).toContain('Dropped Revenue at position 3 of 5');
    expect(f.componentInstance.order()).toEqual(['churn', 'users', 'rev', 'load', 'err']);
    expect(ids(f)).toEqual(['churn', 'users', 'rev', 'load', 'err']);
    expect(f.componentInstance.moves.length).toBe(1);
    expect(f.componentInstance.moves[0]).toMatchObject({ id: 'rev', from: 0, to: 2 });
  });

  it('cancels with Escape and leaves the order alone', async () => {
    const f = await render();
    await key(f, ' ', card(f, 'rev'));
    await key(f, 'ArrowRight', card(f, 'rev'));
    await key(f, 'Escape', card(f, 'rev'));
    expect(live(f)).toContain('Move cancelled');
    expect(f.componentInstance.order()).toEqual([]);
    expect(f.componentInstance.moves.length).toBe(0);
  });

  it('uses the number of columns for Up and Down', async () => {
    const f = await render();
    f.componentInstance.cols.set(2);
    await settle(f);
    await key(f, ' ', card(f, 'rev'));
    await key(f, 'ArrowDown', card(f, 'rev'));
    await key(f, ' ', card(f, 'rev'));
    expect(f.componentInstance.order()).toEqual(['churn', 'users', 'rev', 'load', 'err']);
  });

  it('moves focus between cards with the arrow keys when nothing is picked up', async () => {
    const f = await render();
    f.componentInstance.cols.set(5);
    await settle(f);
    card(f, 'rev').focus();
    await key(f, 'ArrowRight', card(f, 'rev'));
    expect(document.activeElement).toBe(card(f, 'churn'));
    await key(f, 'End', card(f, 'churn'));
    expect(document.activeElement).toBe(card(f, 'err'));
  });

  it('applies a saved order and ignores unknown or repeated ids', async () => {
    const f = await render();
    f.componentInstance.order.set(['err', 'ghost', 'err', 'rev']);
    await settle(f);
    expect(ids(f)).toEqual(['err', 'rev', 'churn', 'users', 'load']);
  });

  it('survives duplicate ids, empty items and 200 cards', async () => {
    const f = await render();
    f.componentInstance.items.set([
      { id: 'a', title: 'One', value: 1 },
      { id: 'a', title: 'Two', value: 2 },
    ]);
    await settle(f);
    expect(ids(f)).toEqual(['a', 'a#2']);
    f.componentInstance.items.set(Array.from({ length: 200 }, (_, i) => ({ id: 'k' + i, title: 'KPI ' + i, value: i * 1000, delta: i % 2 ? 1 : -1, spark: [1, 2, 3] })));
    await settle(f);
    expect(f.nativeElement.querySelectorAll('[data-kpi-card]').length).toBe(200);
    f.componentInstance.items.set([]);
    await settle(f);
    expect(f.nativeElement.querySelectorAll('[data-kpi-card]').length).toBe(0);
  });

  it('does not offer reordering for a single card', async () => {
    const f = await render();
    f.componentInstance.items.set([{ id: 'only', title: 'Only', value: 1 }]);
    await settle(f);
    expect(card(f, 'only').getAttribute('tabindex')).toBeNull();
    expect(f.nativeElement.querySelector('.tng-kpi__grip')).toBeNull();
  });
});

describe('tngKpiFormat fraction digits (22.0.1)', () => {
  it('prints cents when asked and keeps whole dollars by default', async () => {
    const { tngKpiFormat } = await import('./kpi-grid-logic');
    expect(tngKpiFormat(1200, { style: 'currency', currency: 'USD', locale: 'en-US' })).toBe('$1,200');
    expect(tngKpiFormat(1200, { style: 'currency', currency: 'USD', locale: 'en-US', minimumFractionDigits: 2, maximumFractionDigits: 2 })).toBe('$1,200.00');
    expect(tngKpiFormat(1200, { style: 'currency', currency: 'USD', locale: 'en-US', minimumFractionDigits: 3 })).toBe('$1,200.000');
  });
});
