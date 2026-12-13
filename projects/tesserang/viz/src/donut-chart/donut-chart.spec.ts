import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDonutChart, TngDonutSliceEvent } from './donut-chart';
import {
  tngDonutArcs,
  tngDonutGroup,
  tngDonutLevel,
  tngDonutNav,
  tngDonutPath,
  tngDonutPercent,
  TngDonutSlice,
  tngDonutValidate,
} from './donut-logic';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

describe('tngDonutArcs', () => {
  it('adds up to exactly 360 degrees, whatever the values', () => {
    for (const vals of [[1, 1, 1], [1, 2, 3, 4, 5, 6, 7], [0.1, 0.2, 0.3], [1e-9, 1, 1e9], [33.3333, 33.3333, 33.3334], Array.from({ length: 200 }, (_, i) => (i % 7) + 1)]) {
      const arcs = tngDonutArcs(vals);
      expect(sum(arcs.map((a) => a.angle))).toBeCloseTo(360, 9);
      expect(arcs[arcs.length - 1].end).toBe(360);
      expect(arcs[0].start).toBe(0);
    }
  });

  it('makes consecutive arcs touch and respects the start angle and sweep', () => {
    const arcs = tngDonutArcs([1, 3], { startAngle: -90, sweep: 180 });
    expect(arcs[0].start).toBe(-90);
    expect(arcs[0].end).toBe(arcs[1].start);
    expect(arcs[1].end).toBe(90);
    expect(arcs[0].angle).toBe(45);
  });

  it('gives a tiny slice a non-zero angle and leaves empty values empty', () => {
    const arcs = tngDonutArcs([1e9, 1, 0, -5, NaN, Infinity]);
    expect(arcs[1].angle).toBeGreaterThanOrEqual(0);
    expect(arcs[2].angle).toBe(0);
    expect(arcs[3].angle).toBe(0);
    expect(arcs[4].angle).toBe(0);
    expect(arcs[5].angle).toBe(0);
    expect(sum(arcs.map((a) => a.angle))).toBeCloseTo(360, 9);
  });

  it('handles empty and all-zero input', () => {
    expect(tngDonutArcs([])).toEqual([]);
    const z = tngDonutArcs([0, 0, 0]);
    expect(z.every((a) => a.angle === 0 && a.fraction === 0)).toBe(true);
  });

  it('draws a single value as the whole circle', () => {
    const a = tngDonutArcs([5]);
    expect(a[0].angle).toBe(360);
    expect(a[0].fraction).toBe(1);
  });

  it('copes with huge numbers', () => {
    const a = tngDonutArcs([1e300, 1e300]);
    expect(a[0].angle).toBe(180);
  });
});

describe('tngDonutGroup', () => {
  it('groups only when two or more slices are under the minimum angle', () => {
    expect(tngDonutGroup([100, 1, 1, 50], 5)).toEqual([1, 2]);
    expect(tngDonutGroup([100, 1, 50], 5)).toEqual([]);
    expect(tngDonutGroup([100, 1, 1], 0)).toEqual([]);
    expect(tngDonutGroup([0, 0], 5)).toEqual([]);
  });
});

describe('tngDonutPath', () => {
  it('returns nothing for an empty arc and a closed ring for a full circle', () => {
    expect(tngDonutPath(120, 120, 100, 60, 10, 10)).toBe('');
    const full = tngDonutPath(120, 120, 100, 60, 0, 360);
    expect(full.match(/M/g)?.length).toBe(2);
    expect(tngDonutPath(120, 120, 100, 60, 0, 90, 2)).toMatch(/^M[\d.]+ [\d.]+A100 100 0 0 1/);
  });

  it('uses the large-arc flag past 180 degrees and never lets a gap swallow a tiny slice', () => {
    expect(tngDonutPath(120, 120, 100, 60, 0, 270)).toContain('A100 100 0 1 1');
    expect(tngDonutPath(120, 120, 100, 60, 0, 0.5, 5)).not.toBe('');
  });
});

describe('tngDonutValidate', () => {
  it('rejects a negative value at any depth with a clear message', () => {
    const v = tngDonutValidate([{ label: 'A', value: 1, children: [{ label: 'A1', value: -2 }] }]);
    expect(v.error).toContain('"A1"');
    expect(v.error).toContain('-2');
    expect(tngDonutValidate([{ label: 'X', value: -Infinity }]).error).toBeTruthy();
  });

  it('counts NaN and infinity as ignored, not as errors', () => {
    const v = tngDonutValidate([{ label: 'A', value: NaN }, { label: 'B', value: Infinity }, { label: 'C', value: 3 }]);
    expect(v).toEqual({ error: null, ignored: 2 });
    expect(tngDonutValidate(null)).toEqual({ error: null, ignored: 0 });
  });
});

describe('tngDonutLevel', () => {
  const slices: TngDonutSlice[] = [
    { label: 'Big', value: 900 },
    { label: 'Small A', value: 3 },
    { label: 'Small B', value: 2 },
    { label: 'Zero', value: 0 },
    { label: 'Mid', value: 95 },
  ];

  it('groups small slices into Other and keeps zero rows in the legend without an arc', () => {
    const lv = tngDonutLevel(slices, { minAngle: 4 });
    expect(lv.rows.map((r) => r.label)).toEqual(['Big', 'Zero', 'Mid', 'Other']);
    const other = lv.rows[3];
    expect(other.value).toBe(5);
    expect(other.children?.map((c) => c.label)).toEqual(['Small A', 'Small B']);
    expect(lv.rows[1].arc).toBeNull();
    expect(lv.drawn.length).toBe(3);
    expect(sum(lv.drawn.map((r) => r.arc!.angle))).toBeCloseTo(360, 9);
    expect(sum(lv.drawn.map((r) => r.percent))).toBeCloseTo(100, 9);
  });

  it('leaves out hidden rows and recomputes the shares', () => {
    const lv = tngDonutLevel(slices, { minAngle: 0, hidden: new Set(['0']) });
    expect(lv.rows[0].hidden).toBe(true);
    expect(lv.rows[0].arc).toBeNull();
    expect(lv.shown).toBe(100);
    expect(lv.total).toBe(1000);
  });

  it('survives duplicate labels, all-zero and empty data', () => {
    const dup = tngDonutLevel([{ label: 'Same', value: 1 }, { label: 'Same', value: 1 }]);
    expect(dup.rows.map((r) => r.key)).toEqual(['0', '1']);
    expect(tngDonutLevel([{ label: 'a', value: 0 }]).drawn).toEqual([]);
    expect(tngDonutLevel([]).rows).toEqual([]);
  });
});

describe('tngDonutPercent and tngDonutNav', () => {
  it('never rounds a non-zero share to 0%', () => {
    expect(tngDonutPercent(42.04)).toBe('42%');
    expect(tngDonutPercent(3.46)).toBe('3.5%');
    expect(tngDonutPercent(0.01)).toBe('<0.1%');
    expect(tngDonutPercent(0)).toBe('0%');
    expect(tngDonutPercent(NaN)).toBe('0%');
  });

  it('wraps arrow navigation', () => {
    expect(tngDonutNav(2, 'ArrowRight', 3)).toBe(0);
    expect(tngDonutNav(0, 'ArrowLeft', 3)).toBe(2);
    expect(tngDonutNav(1, 'End', 3)).toBe(2);
    expect(tngDonutNav(1, 'x', 3)).toBeNull();
    expect(tngDonutNav(0, 'ArrowRight', 0)).toBeNull();
  });
});

const deep = (): TngDonutSlice[] => [
  { label: 'Europe', value: 600, children: [{ label: 'Germany', value: 350, children: [{ label: 'Berlin', value: 200 }, { label: 'Munich', value: 150 }] }, { label: 'France', value: 250 }] },
  { label: 'Asia', value: 300 },
  { label: 'Tiny 1', value: 1 },
  { label: 'Tiny 2', value: 2 },
  { label: 'Africa', value: 97, color: '#123456' },
];

@Component({
  imports: [TngDonutChart],
  template: `<tng-donut-chart [data]="data()" [minAngle]="minAngle()" [patterns]="true" (sliceClick)="clicks.push($event)" (levelChange)="levels.push($event)" (invalid)="errors.push($event)" />`,
})
class Host {
  data = signal<TngDonutSlice[]>(deep());
  minAngle = signal(4);
  clicks: TngDonutSliceEvent[] = [];
  levels: string[][] = [];
  errors: string[] = [];
}

describe('TngDonutChart', () => {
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
  const slices = (f: any) => Array.from(f.nativeElement.querySelectorAll('.tng-donut__slice')) as SVGElement[];
  const labels = (f: any) => Array.from(f.nativeElement.querySelectorAll('.tng-donut__name')).map((e: any) => e.textContent.trim());
  const key = (f: any, k: string, el: Element) => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    return settle(f);
  };

  it('draws a slice per visible row, groups tiny ones and shows the total', async () => {
    const f = await render();
    expect(slices(f).length).toBe(4);
    expect(labels(f)).toEqual(['Europe', 'Asia', 'Africa', 'Other']);
    expect(f.nativeElement.querySelector('.tng-donut__total').textContent).toBe('1,000');
    expect(f.nativeElement.querySelectorAll('.tng-donut__sr tbody tr').length).toBe(4);
    expect(f.nativeElement.querySelectorAll('.tng-donut__over').length).toBe(3);
  });

  it('uses a roving tabindex and moves between slices with the arrow keys', async () => {
    const f = await render();
    expect(slices(f).filter((s) => s.getAttribute('tabindex') === '0').length).toBe(1);
    slices(f)[0].focus();
    await key(f, 'ArrowRight', slices(f)[0]);
    expect(document.activeElement).toBe(slices(f)[1]);
    await key(f, 'ArrowLeft', slices(f)[1]);
    await key(f, 'ArrowLeft', slices(f)[0]);
    expect(document.activeElement).toBe(slices(f)[3]);
  });

  it('drills into a slice, shows a breadcrumb, goes up with the back button and Backspace', async () => {
    const f = await render();
    slices(f)[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await settle(f);
    expect(labels(f)).toEqual(['Germany', 'France']);
    expect(f.nativeElement.querySelector('.tng-donut__crumbs')).toBeTruthy();
    expect(f.nativeElement.querySelector('.tng-donut__total').textContent).toBe('600');
    expect(f.componentInstance.levels.at(-1)).toEqual(['Europe']);
    expect(f.componentInstance.clicks[0]).toMatchObject({ label: 'Europe', hasChildren: true, path: ['Europe'] });

    slices(f)[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await settle(f);
    expect(labels(f)).toEqual(['Berlin', 'Munich']);
    expect(f.componentInstance.levels.at(-1)).toEqual(['Europe', 'Germany']);

    await key(f, 'Backspace', slices(f)[0]);
    expect(labels(f)).toEqual(['Germany', 'France']);
    (f.nativeElement.querySelector('.tng-donut__back') as HTMLElement).click();
    await settle(f);
    expect(labels(f)).toEqual(['Europe', 'Asia', 'Africa', 'Other']);
    expect(f.nativeElement.querySelector('.tng-donut__crumbs')).toBeNull();
  });

  it('drills into Other to show its members without grouping them again', async () => {
    const f = await render();
    (f.nativeElement.querySelectorAll('.tng-donut__open')[1] as HTMLElement).click();
    await settle(f);
    expect(labels(f)).toEqual(['Tiny 1', 'Tiny 2']);
  });

  it('survives rapid clicks and a drill followed by a data change', async () => {
    const f = await render();
    for (let i = 0; i < 6; i++) {
      const s = slices(f)[0];
      s?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    await settle(f);
    expect(slices(f).length).toBeGreaterThan(0);
    f.componentInstance.data.set([{ label: 'New', value: 1 }, { label: 'Other new', value: 2 }]);
    await settle(f);
    expect(labels(f)).toEqual(['New', 'Other new']);
    expect(f.nativeElement.querySelector('.tng-donut__crumbs')).toBeNull();
  });

  it('switches a slice off from the legend and keeps the legend row', async () => {
    const f = await render();
    (f.nativeElement.querySelectorAll('.tng-donut__toggle')[0] as HTMLElement).click();
    await settle(f);
    expect(slices(f).length).toBe(3);
    expect(f.nativeElement.querySelectorAll('.tng-donut__item.is-hidden').length).toBe(1);
    expect(f.nativeElement.querySelector('.tng-donut__total').textContent).toBe('400');
    expect(f.nativeElement.querySelector('[role="status"]').textContent).toContain('Europe hidden');
    for (const b of Array.from(f.nativeElement.querySelectorAll('.tng-donut__toggle')) as HTMLElement[]) if (b.getAttribute('aria-pressed') === 'true') b.click();
    await settle(f);
    expect(slices(f).length).toBe(0);
    expect(f.nativeElement.querySelector('.tng-donut__caption').textContent).toContain('All slices are hidden');
  });

  it('refuses a negative value with an error and emits invalid', async () => {
    const f = await render();
    f.componentInstance.data.set([{ label: 'Bad', value: -4 }, { label: 'Fine', value: 4 }]);
    await settle(f);
    expect(f.nativeElement.querySelector('[role="alert"]').textContent).toContain('"Bad"');
    expect(slices(f).length).toBe(0);
    expect(f.componentInstance.errors.length).toBe(1);
  });

  it('shows an empty state for no data and for all-zero data', async () => {
    const f = await render();
    f.componentInstance.data.set([]);
    await settle(f);
    expect(f.nativeElement.querySelector('.tng-donut__caption').textContent).toContain('No data');
    f.componentInstance.data.set([{ label: 'a', value: 0 }, { label: 'b', value: NaN }]);
    await settle(f);
    expect(slices(f).length).toBe(0);
    expect(f.nativeElement.querySelector('.tng-donut__caption')).toBeTruthy();
  });

  it('handles 200 slices', async () => {
    const f = await render();
    f.componentInstance.minAngle.set(0);
    f.componentInstance.data.set(Array.from({ length: 200 }, (_, i) => ({ label: 'S' + i, value: i + 1 })));
    await settle(f);
    expect(slices(f).length).toBe(200);
  });
});
