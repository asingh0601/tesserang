import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngRatingSummary } from './rating-summary';
import { MAX_STARS, computeRatingStats } from './rating-summary-math';

describe('rating statistics', () => {
  it('computes average, total and percentages from counts', () => {
    const s = computeRatingStats({ 1: 10, 2: 0, 3: 20, 4: 30, 5: 40 }, null);
    expect(s.total).toBe(100);
    expect(s.average).toBeCloseTo((10 + 60 + 120 + 200) / 100, 5);
    expect(s.percents).toEqual([10, 0, 20, 30, 40]);
  });

  it('counts a list of ratings and ignores bad ones', () => {
    const s = computeRatingStats(null, [5, 5, 4, 4.6, 0, 6, 'x', NaN, 1]);
    expect(s.counts).toEqual([1, 0, 0, 1, 3]);
    expect(s.total).toBe(5);
  });

  it('cleans bad counts', () => {
    const s = computeRatingStats({ 1: -4, 2: 'abc', 3: 2.9, 4: NaN, 5: '7' }, null);
    expect(s.counts).toEqual([0, 0, 2, 0, 7]);
  });

  it('handles no ratings without dividing by zero', () => {
    const s = computeRatingStats({}, null);
    expect(s.total).toBe(0);
    expect(s.average).toBe(0);
    expect(s.percents.every((p) => p === 0)).toBe(true);
    expect(computeRatingStats(null, null).total).toBe(0);
  });
});

@Component({
  imports: [TngRatingSummary],
  template: `<tng-rating-summary [counts]="counts()" [(filter)]="filter" (filterChange)="log.push($event)" [interactive]="interactive()" />`,
})
class Host {
  counts = signal<Record<number, number>>({ 1: 20, 2: 20, 3: 100, 4: 360, 5: 704 });
  filter = signal<number | null>(null);
  interactive = signal(true);
  log: (number | null)[] = [];
}

describe('TngRatingSummary', () => {
  function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    return f;
  }

  it('describes the rating in words', () => {
    const f = render();
    const label = (f.nativeElement.querySelector('.tng-rsum__head') as HTMLElement).getAttribute('aria-label');
    expect(label).toBe('4.4 out of 5 from 1,204 ratings; 58% five star');
  });

  it('shows five bars, top star first, with percentages', () => {
    const f = render();
    const bars = Array.from(f.nativeElement.querySelectorAll('.tng-rsum__bar')) as HTMLElement[];
    expect(bars.length).toBe(5);
    expect(bars[0].getAttribute('aria-label')).toBe('5 stars: 704 ratings, 58%');
    expect(bars[0].querySelector('.tng-rsum__pct')?.textContent).toBe('58%');
    expect((bars[0].querySelector('.tng-rsum__fill') as HTMLElement).style.width).toContain('58.4');
  });

  it('toggles the filter with aria-pressed and emits null when cleared', () => {
    const f = render();
    const bars = Array.from(f.nativeElement.querySelectorAll('.tng-rsum__bar')) as HTMLButtonElement[];
    bars[1].click();
    f.detectChanges();
    expect(f.componentInstance.filter()).toBe(4);
    expect(bars[1].getAttribute('aria-pressed')).toBe('true');
    expect(bars[0].getAttribute('aria-pressed')).toBe('false');
    bars[1].click();
    f.detectChanges();
    expect(f.componentInstance.filter()).toBeNull();
    expect(f.componentInstance.log).toEqual([4, null]);
  });

  it('handles zero ratings and disables empty bars', () => {
    const f = render();
    f.componentInstance.counts.set({});
    f.detectChanges();
    const el = f.nativeElement.querySelector('tng-rating-summary') as HTMLElement;
    expect(el.querySelector('.tng-rsum__head')?.getAttribute('aria-label')).toBe('No ratings yet');
    expect(el.textContent).toContain('No ratings yet');
    expect((el.querySelector('.tng-rsum__bar') as HTMLButtonElement).disabled).toBe(true);
  });

  it('is not pressable when not interactive', () => {
    const f = render();
    f.componentInstance.interactive.set(false);
    f.detectChanges();
    const b = f.nativeElement.querySelector('.tng-rsum__bar') as HTMLButtonElement;
    expect(b.disabled).toBe(true);
    expect(b.hasAttribute('aria-pressed')).toBe(false);
  });
});

@Component({ imports: [TngRatingSummary], template: `<tng-rating-summary [counts]="c" [max]="m" locale="not a locale!!" ratingLabel="<b>x</b>" />` })
/* eslint-disable @typescript-eslint/no-explicit-any */
class HostileHost {
  c: any = { 1: 1e308, 2: 1e308, 5: Infinity, __proto__: { 3: 9 } } as never;
  m: unknown = 1e9;
}

describe('TngRatingSummary hostile input', () => {
  it('caps the star count, keeps totals finite and survives a malformed locale', () => {
    expect(computeRatingStats({ 1: 1e308, 2: 1e308 }, null).total).toBeLessThan(1e13);
    expect(computeRatingStats(null, [], 1e9).counts.length).toBe(MAX_STARS);
    TestBed.configureTestingModule({ imports: [HostileHost] });
    const f = TestBed.createComponent(HostileHost);
    expect(() => f.detectChanges()).not.toThrow();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.tng-rsum__row--fg svg').length).toBe(MAX_STARS);
    expect(el.querySelectorAll('b').length).toBe(0);
    expect(el.textContent).not.toContain('NaN');
  });
});
