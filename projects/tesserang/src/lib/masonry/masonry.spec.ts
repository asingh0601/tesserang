import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngMasonry, tngMasonryColumnCount, tngMasonryLayout } from './masonry';

describe('tngMasonryColumnCount', () => {
  it('uses a number as it is, at least 1', () => {
    expect(tngMasonryColumnCount(4, 100)).toBe(4);
    expect(tngMasonryColumnCount(0, 100)).toBe(1);
  });

  it('picks the largest breakpoint that fits', () => {
    const spec = { 0: 1, 640: 2, 1024: 3 };
    expect(tngMasonryColumnCount(spec, 320)).toBe(1);
    expect(tngMasonryColumnCount(spec, 640)).toBe(2);
    expect(tngMasonryColumnCount(spec, 1023)).toBe(2);
    expect(tngMasonryColumnCount(spec, 1500)).toBe(3);
  });

  it('uses the smallest key when the width is below all of them', () => {
    expect(tngMasonryColumnCount({ 500: 2, 900: 4 }, 100)).toBe(2);
  });
});

describe('tngMasonryLayout', () => {
  it('puts every item into the shortest column in DOM order', () => {
    const r = tngMasonryLayout([100, 50, 80, 30, 60], 2, 10, 210);
    expect(r.columnWidth).toBe(100);
    expect(r.items.map((i) => i.column)).toEqual([0, 1, 1, 0, 0]);
    // item 3 (30 high): column 0 is at 110, column 1 at 60+90 = 150 -> column 0; item 4: both at 150 -> leftmost
    expect(r.items[3]).toEqual({ column: 0, x: 0, y: 110 });
    expect(r.items[1]).toEqual({ column: 1, x: 110, y: 0 });
    expect(r.items[2]).toEqual({ column: 1, x: 110, y: 60 });
  });

  it('breaks ties toward the leftmost column', () => {
    const r = tngMasonryLayout([10, 10, 10], 3, 0, 300);
    expect(r.items.map((i) => i.column)).toEqual([0, 1, 2]);
  });

  it('reports the height of the tallest column without the trailing gap', () => {
    expect(tngMasonryLayout([100, 50], 2, 10, 210).height).toBe(100);
    expect(tngMasonryLayout([100, 50, 80], 2, 10, 210).height).toBe(140);
    expect(tngMasonryLayout([], 3, 10, 300).height).toBe(0);
  });

  it('with one column stacks everything', () => {
    const r = tngMasonryLayout([10, 20, 30], 1, 5, 200);
    expect(r.items.map((i) => i.y)).toEqual([0, 15, 40]);
    expect(r.columnWidth).toBe(200);
    expect(r.height).toBe(70);
  });
});

@Component({
  imports: [TngMasonry],
  template: `
    <tng-masonry [columns]="3" [gap]="8">
      <div class="a">1</div>
      <div class="b">2</div>
    </tng-masonry>
  `,
})
class Host {}

describe('TngMasonry', () => {
  it('renders its children untouched (single column) when there is no layout engine', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    const host = f.nativeElement.querySelector('tng-masonry') as HTMLElement;
    expect(host.classList.contains('tng-masonry')).toBe(true);
    expect(host.children.length).toBe(2);
    expect(host.style.getPropertyValue('--tng-masonry-gap')).toBe('8px');
    // jsdom has no ResizeObserver or layout: children keep their DOM order and no positions are set
    expect((host.children[0] as HTMLElement).style.transform).toBe('');
  });

  it('defers the layout of a ResizeObserver notification to the next frame (no "ResizeObserver loop" error)', async () => {
    let notify: () => void = () => undefined;
    const original = (window as any).ResizeObserver;
    (window as any).ResizeObserver = class {
      constructor(cb: () => void) {
        notify = cb;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
    try {
      TestBed.configureTestingModule({ imports: [Host] });
      const f = TestBed.createComponent(Host);
      f.detectChanges();
      await f.whenStable();
      raf.mockClear();
      notify();
      expect(raf).toHaveBeenCalledTimes(1);
    } finally {
      (window as any).ResizeObserver = original;
      raf.mockRestore();
    }
  });
});
