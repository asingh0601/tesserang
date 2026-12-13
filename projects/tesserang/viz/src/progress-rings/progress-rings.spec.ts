import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngProgressRings } from './progress-rings';
import { TngRingGoal, tngRingsDash, tngRingsGeometry, tngRingsOverall, tngRingsPercentText, tngRingsProgress } from './rings-logic';

describe('tngRingsGeometry', () => {
  it('lays out rings from the outside in, each inside the previous, within the square', () => {
    for (let n = 1; n <= 8; n++) {
      const g = tngRingsGeometry(n, 240);
      expect(g.length).toBe(n);
      for (let i = 0; i < n; i++) {
        expect(g[i].radius + g[i].stroke / 2).toBeLessThanOrEqual(120);
        expect(g[i].radius - g[i].stroke / 2).toBeGreaterThan(0);
        if (i) expect(g[i].radius + g[i].stroke / 2).toBeLessThan(g[i - 1].radius - g[i - 1].stroke / 2 + 0.01);
        expect(g[i].circumference).toBeCloseTo(2 * Math.PI * g[i].radius, 1);
      }
    }
  });

  it('keeps the middle free for up to 6 rings and thins the stroke as rings are added', () => {
    const one = tngRingsGeometry(1, 240);
    const six = tngRingsGeometry(6, 240);
    expect(one[0].stroke).toBe(16);
    expect(six[0].stroke).toBeLessThan(one[0].stroke);
    const innerEdge = six[5].radius - six[5].stroke / 2;
    expect(innerEdge).toBeGreaterThanOrEqual(120 * 0.3 - 2);
  });

  it('returns nothing for no rings or no size', () => {
    expect(tngRingsGeometry(0, 240)).toEqual([]);
    expect(tngRingsGeometry(3, 0)).toEqual([]);
    expect(tngRingsGeometry(-2, 240)).toEqual([]);
    expect(tngRingsGeometry(NaN, 240)).toEqual([]);
  });

  it('honours the stroke, gap and hole options', () => {
    const g = tngRingsGeometry(2, 240, { maxStroke: 8, gap: 10 });
    expect(g[0].stroke).toBe(8);
    expect(g[0].radius - g[1].radius).toBeCloseTo(18, 1);
  });
});

describe('tngRingsProgress', () => {
  it('computes laps and the shares drawn for each lap', () => {
    expect(tngRingsProgress(50, 100)).toMatchObject({ valid: true, fraction: 0.5, percent: 50, first: 0.5, second: 0, over: false, laps: 1 });
    expect(tngRingsProgress(100, 100)).toMatchObject({ first: 1, second: 0, over: false });
    expect(tngRingsProgress(125, 100)).toMatchObject({ first: 1, second: 0.25, over: true, laps: 2, percent: 125 });
    expect(tngRingsProgress(250, 100)).toMatchObject({ first: 1, second: 1, over: true, laps: 3 });
    expect(tngRingsProgress(0, 100)).toMatchObject({ valid: true, first: 0, percent: 0 });
  });

  it('rejects unusable input without throwing', () => {
    for (const [v, t] of [[NaN, 10], [5, NaN], [Infinity, 10], [5, Infinity], [-1, 10], [5, 0], [5, -3]] as const) {
      expect(tngRingsProgress(v, t)).toMatchObject({ valid: false, first: 0, second: 0, percent: 0 });
    }
    expect(tngRingsProgress(undefined as any, 10).valid).toBe(false);
  });

  it('copes with huge ratios', () => {
    const p = tngRingsProgress(1e300, 1e-300);
    expect(p.valid).toBe(true);
    expect(Number.isFinite(p.fraction)).toBe(true);
    expect(tngRingsPercentText(p)).toBe('>9999%');
    expect(tngRingsPercentText(tngRingsProgress(3, 4))).toBe('75%');
    expect(tngRingsPercentText(tngRingsProgress(NaN, 4))).toBe('—');
  });
});

describe('tngRingsDash and tngRingsOverall', () => {
  it('builds a dash array for a share of the circle', () => {
    expect(tngRingsDash(0.5, 100)).toBe('50 100');
    expect(tngRingsDash(0, 100)).toBe('0 100');
    expect(tngRingsDash(2, 100)).toBe('100 100');
    expect(tngRingsDash(-1, 100)).toBe('0 100');
    expect(tngRingsDash(NaN, 100)).toBe('0 100');
  });

  it('averages the valid goals, each capped at 100 percent', () => {
    expect(tngRingsOverall([{ value: 50, target: 100 }, { value: 300, target: 100 }])).toBe(75);
    expect(tngRingsOverall([{ value: NaN, target: 100 }, { value: 50, target: 100 }])).toBe(50);
    expect(tngRingsOverall([])).toBe(0);
    expect(tngRingsOverall([{ value: 1, target: 0 }])).toBe(0);
  });
});

const goals = (): TngRingGoal[] => [
  { label: 'Move', value: 450, target: 600, unit: 'kcal' },
  { label: 'Exercise', value: 45, target: 30, unit: 'min' },
  { label: 'Stand', value: 8, target: 12, unit: 'h', color: '#ff0066' },
];

@Component({
  imports: [TngProgressRings],
  template: `<tng-progress-rings [rings]="rings()" [animate]="false" (ringSelect)="picked.push($event.label)" />`,
})
class Host {
  rings = signal<TngRingGoal[]>(goals());
  picked: string[] = [];
}

describe('TngProgressRings', () => {
  async function render() {
    const f = TestBed.configureTestingModule({ imports: [Host] }).createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const rings = (f: any) => Array.from(f.nativeElement.querySelectorAll('.tng-rings__ring')) as SVGElement[];

  it('renders a ring per goal with a text alternative and a legend', async () => {
    const f = await render();
    expect(rings(f).length).toBe(3);
    expect(rings(f)[0].getAttribute('aria-label')).toBe('Move: 450 of 600 kcal, 75%');
    expect(rings(f)[1].getAttribute('aria-label')).toContain('150%');
    expect(rings(f)[1].getAttribute('aria-label')).toContain('over target');
    expect(f.nativeElement.querySelectorAll('.tng-rings__item').length).toBe(3);
    expect(f.nativeElement.querySelector('.tng-rings__total').textContent).toContain('81');
  });

  it('draws a second lap and a tick only for a goal that went over', async () => {
    const f = await render();
    expect(rings(f)[0].querySelector('.tng-rings__lap--two')).toBeNull();
    expect(rings(f)[1].querySelector('.tng-rings__lap--two')).toBeTruthy();
    expect(rings(f)[1].querySelector('.tng-rings__tick')).toBeTruthy();
    expect(rings(f)[0].querySelector('.tng-rings__tick')).toBeNull();
  });

  it('uses a roving tabindex, arrow keys and selects with Enter', async () => {
    const f = await render();
    expect(rings(f).filter((r) => r.getAttribute('tabindex') === '0').length).toBe(1);
    rings(f)[0].focus();
    rings(f)[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    await settle(f);
    expect(document.activeElement).toBe(rings(f)[1]);
    rings(f)[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(f.componentInstance.picked).toEqual(['Exercise']);
  });

  it('shows invalid goals as text without breaking the others', async () => {
    const f = await render();
    f.componentInstance.rings.set([{ label: 'Bad', value: NaN, target: 10 }, { label: 'Zero target', value: 4, target: 0 }, { label: 'Fine', value: 5, target: 10 }]);
    await settle(f);
    expect(rings(f).length).toBe(3);
    expect(rings(f)[0].getAttribute('aria-label')).toContain('no valid value or target');
    expect(f.nativeElement.querySelector('.tng-rings__total').textContent).toContain('50');
  });

  it('handles no goals, one goal and six goals', async () => {
    const f = await render();
    f.componentInstance.rings.set([]);
    await settle(f);
    expect(rings(f).length).toBe(0);
    f.componentInstance.rings.set(Array.from({ length: 6 }, (_, i) => ({ label: 'G' + i, value: i * 20, target: 100 })));
    await settle(f);
    expect(rings(f).length).toBe(6);
    f.componentInstance.rings.set([{ label: 'Only', value: 1, target: 1 }]);
    await settle(f);
    expect(rings(f).length).toBe(1);
  });

  it('keeps duplicate labels apart', async () => {
    const f = await render();
    f.componentInstance.rings.set([{ label: 'Same', value: 1, target: 2 }, { label: 'Same', value: 2, target: 2 }]);
    await settle(f);
    expect(rings(f).map((r) => r.getAttribute('aria-label'))).toEqual(['Same: 1 of 2 , 50%'.replace(' ,', ','), 'Same: 2 of 2 , 100%'.replace(' ,', ',')]);
  });
});
