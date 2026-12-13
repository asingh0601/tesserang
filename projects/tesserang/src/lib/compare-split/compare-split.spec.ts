import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngCompareSplit, tngCompareClampPosition } from './compare-split';

@Component({
  imports: [TngCompareSplit],
  template: `
    <tng-compare-split [(position)]="pos" [(collapsed)]="collapsed" [orientation]="orientation()" [minSize]="min()" [collapsible]="collapsible()" [storageKey]="key" (positionCommitted)="committed.push($event)">
      <div tngCompareStart class="left">Left text</div>
      <div tngCompareEnd class="right">Right text</div>
    </tng-compare-split>
  `,
})
class Host {
  pos = signal(50);
  collapsed = signal<'start' | 'end' | null>(null);
  orientation = signal<'horizontal' | 'vertical'>('horizontal');
  min = signal(10);
  collapsible = signal(true);
  key = '';
  committed: number[] = [];
}

const sep = (f: ComponentFixture<Host>) => f.nativeElement.querySelector('[role="separator"]') as HTMLElement;
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const attr = (el: Element, n: string) => el.getAttribute(n);

describe('tngCompareClampPosition', () => {
  it('keeps the value within the minimums', () => {
    expect(tngCompareClampPosition(3, 10)).toBe(10);
    expect(tngCompareClampPosition(99, 10)).toBe(90);
    expect(tngCompareClampPosition(40, 10)).toBe(40);
  });
  it('turns junk into 50 and limits an absurd minimum', () => {
    for (const bad of [NaN, Infinity, undefined, null, 'x', {}]) expect(tngCompareClampPosition(bad, 10)).toBe(50);
    expect(tngCompareClampPosition(0, 80)).toBe(49);
    expect(tngCompareClampPosition(100, -5)).toBe(100);
    expect(tngCompareClampPosition(50, NaN)).toBe(50);
  });
});

describe('TngCompareSplit', () => {
  let f: ComponentFixture<Host>;
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    f = TestBed.createComponent(Host);
    f.detectChanges();
  });

  it('projects both panes and exposes a separator with its values', () => {
    expect(f.nativeElement.querySelector('.left').textContent).toBe('Left text');
    expect(f.nativeElement.querySelector('.right').textContent).toBe('Right text');
    const s = sep(f);
    expect(attr(s, 'aria-valuenow')).toBe('50');
    expect(attr(s, 'aria-orientation')).toBe('vertical');
    expect(attr(s, 'aria-valuemin')).toBe('10');
    expect(attr(s, 'aria-valuemax')).toBe('90');
    expect(attr(s, 'aria-valuetext')).toBe('50% and 50%');
    expect(s.tabIndex).toBe(0);
  });

  it('lays out columns for horizontal and rows for vertical', () => {
    const host = f.nativeElement.querySelector('tng-compare-split') as HTMLElement;
    expect(host.style.gridTemplateColumns).toContain('50fr');
    f.componentInstance.orientation.set('vertical');
    f.detectChanges();
    expect(host.style.gridTemplateRows).toContain('50fr');
    expect(attr(sep(f), 'aria-orientation')).toBe('horizontal');
  });

  it('moves with arrow keys, Home and End and emits the committed position', () => {
    key(sep(f), 'ArrowRight');
    f.detectChanges();
    expect(f.componentInstance.pos()).toBe(52);
    key(sep(f), 'ArrowLeft');
    key(sep(f), 'ArrowLeft');
    expect(f.componentInstance.pos()).toBe(48);
    key(sep(f), 'Home');
    expect(f.componentInstance.pos()).toBe(10);
    key(sep(f), 'End');
    expect(f.componentInstance.pos()).toBe(90);
    key(sep(f), 'ArrowRight');
    expect(f.componentInstance.pos()).toBe(90);
    expect(f.componentInstance.committed.length).toBe(6);
  });

  it('uses Up and Down in a vertical split and ignores the other arrows', () => {
    f.componentInstance.orientation.set('vertical');
    f.detectChanges();
    key(sep(f), 'ArrowDown');
    expect(f.componentInstance.pos()).toBe(52);
    key(sep(f), 'ArrowUp');
    key(sep(f), 'ArrowUp');
    expect(f.componentInstance.pos()).toBe(48);
    key(sep(f), 'ArrowRight');
    expect(f.componentInstance.pos()).toBe(48);
  });

  it('ignores unrelated keys without preventing them', () => {
    const e = new KeyboardEvent('keydown', { key: 'a', bubbles: true, cancelable: true });
    sep(f).dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
    expect(f.componentInstance.pos()).toBe(50);
  });

  it('collapses the smaller side on double click and Enter, and restores', () => {
    f.componentInstance.pos.set(30);
    f.detectChanges();
    sep(f).dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
    f.detectChanges();
    expect(f.componentInstance.collapsed()).toBe('start');
    expect(attr(sep(f), 'aria-valuenow')).toBe('0');
    expect(f.nativeElement.querySelector('.tng-cmp__pane--start').hasAttribute('inert')).toBe(true);
    key(sep(f), 'Enter');
    f.detectChanges();
    expect(f.componentInstance.collapsed()).toBeNull();
    expect(attr(sep(f), 'aria-valuenow')).toBe('30');
    f.componentInstance.pos.set(80);
    f.detectChanges();
    key(sep(f), 'Enter');
    expect(f.componentInstance.collapsed()).toBe('end');
    f.detectChanges();
    expect(attr(sep(f), 'aria-valuenow')).toBe('100');
  });

  it('does not collapse when collapsible is off', () => {
    f.componentInstance.collapsible.set(false);
    f.detectChanges();
    key(sep(f), 'Enter');
    expect(f.componentInstance.collapsed()).toBeNull();
  });

  it('an arrow key leaves the collapsed state', () => {
    f.componentInstance.collapsed.set('start');
    f.detectChanges();
    key(sep(f), 'ArrowRight');
    expect(f.componentInstance.collapsed()).toBeNull();
  });

  it('dragging moves the divider using the container size and clamps it', () => {
    const host = f.nativeElement.querySelector('tng-compare-split') as HTMLElement;
    host.getBoundingClientRect = () => ({ width: 400, height: 200, left: 0, top: 0, right: 400, bottom: 200, x: 0, y: 0, toJSON: () => ({}) });
    const fire = (type: string, x: number) => {
      const e = new MouseEvent(type, { clientX: x, clientY: 0, button: 0, bubbles: true, cancelable: true });
      Object.defineProperty(e, 'pointerId', { value: 1 });
      sep(f).dispatchEvent(e);
    };
    fire('pointerdown', 200);
    fire('pointermove', 240);
    expect(f.componentInstance.pos()).toBeCloseTo(60, 5);
    fire('pointermove', 5000);
    expect(f.componentInstance.pos()).toBe(90);
    fire('pointermove', -5000);
    expect(f.componentInstance.pos()).toBe(10);
    fire('pointerup', -5000);
    expect(f.componentInstance.committed.at(-1)).toBe(10);
    fire('pointermove', 100); // not dragging any more
    expect(f.componentInstance.pos()).toBe(10);
  });

  it('survives a bad bound position and a minimum larger than half', () => {
    f.componentInstance.pos.set(NaN);
    f.detectChanges();
    expect(attr(sep(f), 'aria-valuenow')).toBe('50');
    f.componentInstance.min.set(80);
    f.componentInstance.pos.set(0);
    f.detectChanges();
    expect(attr(sep(f), 'aria-valuenow')).toBe('49');
  });

  it('remembers position and collapsed side in storage and restores them, ignoring junk', () => {
    const a = TestBed.createComponent(Host);
    a.componentInstance.key = 'tng-cmp-test';
    a.detectChanges();
    key(sep(a), 'End');
    expect(JSON.parse(localStorage.getItem('tng-cmp-test')!)).toEqual({ p: 90, c: null });
    const b = TestBed.createComponent(Host);
    b.componentInstance.key = 'tng-cmp-test';
    b.detectChanges();
    expect(b.componentInstance.pos()).toBe(90);

    localStorage.setItem('tng-cmp-test', '{broken');
    const c = TestBed.createComponent(Host);
    c.componentInstance.key = 'tng-cmp-test';
    c.detectChanges();
    expect(c.componentInstance.pos()).toBe(50);
    localStorage.setItem('tng-cmp-test', JSON.stringify({ p: 'x', c: 'bogus' }));
    const d = TestBed.createComponent(Host);
    d.componentInstance.key = 'tng-cmp-test';
    d.detectChanges();
    expect(d.componentInstance.pos()).toBe(50);
    expect(d.componentInstance.collapsed()).toBeNull();
  });
});
