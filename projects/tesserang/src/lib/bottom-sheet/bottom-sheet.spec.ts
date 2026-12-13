import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngBottomSheet, tngSheetSettle, tngSheetSnaps } from './bottom-sheet';

@Component({
  imports: [TngBottomSheet],
  template: `
    <button id="opener" (click)="open.set(true)">Open</button>
    <tng-bottom-sheet
      [(open)]="open"
      [(snapIndex)]="snap"
      [snapPoints]="points()"
      [modal]="modal()"
      [dismissible]="dismissible()"
      [backdrop]="backdrop()"
      (dismissed)="reasons.push($event)"
    >
      <div tngSheetHeader class="head">Header</div>
      <button id="inner">Inner</button>
    </tng-bottom-sheet>
  `,
})
class Host {
  open = signal(false);
  snap = signal(0);
  points = signal<number[]>([25, 60, 100]);
  modal = signal(true);
  dismissible = signal(true);
  backdrop = signal(true);
  reasons: string[] = [];
}

const wait = (ms = 60) => new Promise<void>((r) => setTimeout(r, ms));
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const q = <T extends Element = HTMLElement>(sel: string) => document.querySelector(sel) as T;

describe('tngSheetSnaps', () => {
  it('sorts, dedupes and clamps', () => {
    expect(tngSheetSnaps([60, 25, 25, 180, 1])).toEqual([5, 25, 60, 100]);
  });
  it('drops junk and falls back to full height', () => {
    expect(tngSheetSnaps(['a', NaN, Infinity, null, undefined])).toEqual([100]);
    expect(tngSheetSnaps([])).toEqual([100]);
    expect(tngSheetSnaps(undefined)).toEqual([100]);
    expect(tngSheetSnaps('50')).toEqual([100]);
    expect(tngSheetSnaps([-10, 0])).toEqual([5]);
  });
});

describe('tngSheetSettle', () => {
  const snaps = [200, 500, 800];
  it('settles at the nearest snap when released at rest', () => {
    expect(tngSheetSettle(260, 0, snaps, true)).toBe(0);
    expect(tngSheetSettle(420, 0, snaps, true)).toBe(1);
    expect(tngSheetSettle(799, 0, snaps, true)).toBe(2);
  });
  it('lets a flick carry it to a farther snap or closed', () => {
    expect(tngSheetSettle(500, -1.2, snaps, true)).toBe(2);
    expect(tngSheetSettle(500, 1.2, snaps, true)).toBe(0);
    expect(tngSheetSettle(220, 1.5, snaps, true)).toBe(-1);
  });
  it('never closes when not dismissible', () => {
    expect(tngSheetSettle(10, 3, snaps, false)).toBe(0);
    expect(tngSheetSettle(0, 0, snaps, false)).toBe(0);
  });
  it('treats an exact tie as staying open, and handles junk', () => {
    expect(tngSheetSettle(100, 0, [200], true)).toBe(0);
    expect(tngSheetSettle(NaN, NaN, snaps, true)).toBe(-1);
    expect(tngSheetSettle(300, 0, [], true)).toBe(-1);
  });
});

describe('TngBottomSheet', () => {
  let f: ComponentFixture<Host>;
  const scrollLocked = () => document.body.style.overflow === 'hidden';

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
  });
  afterEach(() => {
    f.destroy();
    document.querySelectorAll('.tng-sheet-layer').forEach((n) => n.remove());
    document.body.style.overflow = '';
  });

  const openIt = async () => {
    f.componentInstance.open.set(true);
    f.detectChanges();
    await wait();
    f.detectChanges();
  };

  it('is hidden and inert while closed, and moves its layer to the body', () => {
    const layer = q('.tng-sheet-layer');
    expect(layer.parentElement).toBe(document.body);
    expect(layer.hasAttribute('inert')).toBe(true);
    expect(q('.tng-sheet').getAttribute('aria-hidden')).toBe('true');
  });

  it('opens as a modal dialog with the first snap, a backdrop and a locked page', async () => {
    await openIt();
    const sheet = q('.tng-sheet');
    expect(sheet.getAttribute('role')).toBe('dialog');
    expect(sheet.getAttribute('aria-modal')).toBe('true');
    expect(q('.tng-sheet-layer').hasAttribute('inert')).toBe(false);
    expect(q('.tng-sheet-layer--open')).toBeTruthy();
    expect(q('.tng-sheet-layer').style.getPropertyValue('--tng-sheet-snap')).toBe('25');
    expect(q('.tng-sheet-layer').style.getPropertyValue('--tng-sheet-max')).toBe('100');
    expect(q('.tng-sheet__backdrop--dim')).toBeTruthy();
    expect(scrollLocked()).toBe(true);
  });

  it('puts focus inside and returns it to the opener on close', async () => {
    const opener = document.getElementById('opener') as HTMLElement;
    opener.focus();
    await openIt();
    expect(q('.tng-sheet').contains(document.activeElement)).toBe(true); // jsdom has no layout, so the first control found is the handle
    f.componentInstance.open.set(false);
    f.detectChanges();
    await wait(350);
    expect(document.activeElement).toBe(opener);
    expect(scrollLocked()).toBe(false);
    expect(q('.tng-sheet-layer').hasAttribute('inert')).toBe(true);
  });

  it('closes on Escape and on a backdrop click and reports why', async () => {
    await openIt();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(false);
    await openIt();
    q('.tng-sheet__backdrop').click();
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(false);
    expect(f.componentInstance.reasons).toEqual(['escape', 'backdrop']);
  });

  it('ignores Escape and backdrop clicks when not dismissible', async () => {
    f.componentInstance.dismissible.set(false);
    await openIt();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    q('.tng-sheet__backdrop').click();
    expect(f.componentInstance.open()).toBe(true);
    key(q('.tng-sheet__handle'), 'ArrowDown');
    expect(f.componentInstance.open()).toBe(true);
    expect(f.componentInstance.reasons).toEqual([]);
  });

  it('changes snap with the handle keys, Home and End, clamping at the top', async () => {
    await openIt();
    const h = q('.tng-sheet__handle');
    key(h, 'ArrowUp');
    expect(f.componentInstance.snap()).toBe(1);
    key(h, 'ArrowUp');
    key(h, 'ArrowUp');
    expect(f.componentInstance.snap()).toBe(2);
    key(h, 'ArrowDown');
    expect(f.componentInstance.snap()).toBe(1);
    key(h, 'Home');
    expect(f.componentInstance.snap()).toBe(0);
    key(h, 'End');
    expect(f.componentInstance.snap()).toBe(2);
    f.detectChanges();
    expect(q('[role="status"]').textContent).toContain('step 3 of 3');
  });

  it('closes with Down on the lowest snap and cycles with click', async () => {
    await openIt();
    const h = q('.tng-sheet__handle');
    h.click();
    expect(f.componentInstance.snap()).toBe(1);
    h.click();
    h.click();
    expect(f.componentInstance.snap()).toBe(0);
    key(h, 'ArrowDown');
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(false);
    expect(f.componentInstance.reasons).toEqual(['handle']);
  });

  it('keeps a snap index that is out of range inside the list and sorts unsorted points', async () => {
    f.componentInstance.points.set([100, 30, 60]);
    f.componentInstance.snap.set(99);
    await openIt();
    expect(q('.tng-sheet-layer').style.getPropertyValue('--tng-sheet-snap')).toBe('100');
    f.componentInstance.snap.set(-4);
    f.detectChanges();
    expect(q('.tng-sheet-layer').style.getPropertyValue('--tng-sheet-snap')).toBe('30');
    f.componentInstance.snap.set(NaN);
    f.detectChanges();
    expect(q('.tng-sheet-layer').style.getPropertyValue('--tng-sheet-snap')).toBe('30');
  });

  it('works with a single snap point and with junk points', async () => {
    f.componentInstance.points.set([40]);
    await openIt();
    key(q('.tng-sheet__handle'), 'ArrowUp');
    expect(f.componentInstance.snap()).toBe(0);
    f.componentInstance.points.set([]);
    f.detectChanges();
    expect(q('.tng-sheet-layer').style.getPropertyValue('--tng-sheet-max')).toBe('100');
  });

  it('non-modal: no scroll lock, no focus theft, no backdrop, Escape only from inside', async () => {
    f.componentInstance.modal.set(false);
    f.detectChanges();
    const opener = document.getElementById('opener') as HTMLElement;
    opener.focus();
    await openIt();
    expect(scrollLocked()).toBe(false);
    expect(document.activeElement).toBe(opener);
    expect(q('.tng-sheet__backdrop')).toBeNull();
    expect(q('.tng-sheet').getAttribute('aria-modal')).toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(f.componentInstance.open()).toBe(true);
    key(q('#inner'), 'Escape');
    q('#inner').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(f.componentInstance.open()).toBe(false);
  });

  it('a transparent blocking layer replaces the dim backdrop when backdrop is off', async () => {
    f.componentInstance.backdrop.set(false);
    await openIt();
    expect(q('.tng-sheet__backdrop')).toBeTruthy();
    expect(q('.tng-sheet__backdrop--dim')).toBeNull();
  });

  it('survives rapid open and close without leaking the scroll lock', async () => {
    for (let i = 0; i < 8; i++) {
      f.componentInstance.open.set(true);
      f.detectChanges();
      f.componentInstance.open.set(false);
      f.detectChanges();
    }
    await wait(350);
    expect(scrollLocked()).toBe(false);
    expect(q('.tng-sheet-layer').hasAttribute('inert')).toBe(true);
    f.componentInstance.open.set(true);
    f.detectChanges();
    f.componentInstance.open.set(false);
    f.detectChanges();
    f.componentInstance.open.set(true);
    f.detectChanges();
    await wait();
    f.detectChanges();
    expect(q('.tng-sheet-layer--open')).toBeTruthy();
    expect(scrollLocked()).toBe(true);
  });

  it('releases the scroll lock and removes its layer when destroyed while open', async () => {
    await openIt();
    f.destroy();
    expect(scrollLocked()).toBe(false);
    expect(document.querySelector('.tng-sheet-layer')).toBeNull();
  });

  it('traps Tab inside the sheet when modal', async () => {
    await openIt();
    const inner = q('#inner');
    inner.focus();
    const e = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    inner.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(q('.tng-sheet').contains(document.activeElement)).toBe(true);
  });

  it('drags the handle: a long pull down closes it, a small pull springs back', async () => {
    await openIt();
    const top = q('.tng-sheet__top');
    const fire = (type: string, y: number) => {
      const e = new MouseEvent(type, { clientY: y, button: 0, bubbles: true, cancelable: true });
      Object.defineProperty(e, 'pointerId', { value: 3 });
      top.dispatchEvent(e);
    };
    fire('pointerdown', 100);
    f.detectChanges();
    expect(q('.tng-sheet-layer--dragging')).toBeTruthy();
    fire('pointermove', 110);
    fire('pointerup', 110);
    await wait(150); // let the velocity window pass
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(true);
    expect(q('.tng-sheet-layer--dragging')).toBeNull();

    fire('pointerdown', 100);
    fire('pointermove', 400);
    await wait(150);
    fire('pointerup', 400);
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(false);
    expect(f.componentInstance.reasons).toEqual(['drag']);
  });

  it('dragging up moves to a higher snap', async () => {
    await openIt();
    const top = q('.tng-sheet__top');
    const fire = (type: string, y: number) => {
      const e = new MouseEvent(type, { clientY: y, button: 0, bubbles: true, cancelable: true });
      Object.defineProperty(e, 'pointerId', { value: 4 });
      top.dispatchEvent(e);
    };
    const vh = window.innerHeight || 800;
    fire('pointerdown', 700);
    fire('pointermove', 700 - vh * 0.35);
    await wait(150);
    fire('pointerup', 700 - vh * 0.35);
    f.detectChanges();
    expect(f.componentInstance.snap()).toBe(1);
  });
});
