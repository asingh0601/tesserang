import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngWindow, TngWindowManager } from './window';
import {
  tngWindowClamp,
  tngWindowFitSize,
  tngWindowKeyboard,
  tngWindowMove,
  tngWindowResize,
  TngWindowLimits,
  TngWindowRect,
} from './window-math';

const vp = { width: 1000, height: 700 };
const limits: TngWindowLimits = { minWidth: 200, minHeight: 100, maxWidth: 800, maxHeight: 600 };
const start: TngWindowRect = { x: 100, y: 100, width: 400, height: 300 };

describe('window maths', () => {
  it('moves by the pointer delta', () => {
    expect(tngWindowMove(start, 30, -20, vp)).toEqual({ x: 130, y: 80, width: 400, height: 300 });
  });

  it('keeps a dragged window inside the viewport on every side', () => {
    expect(tngWindowMove(start, -500, -500, vp)).toMatchObject({ x: 0, y: 0 });
    expect(tngWindowMove(start, 900, 900, vp)).toMatchObject({ x: 600, y: 400 });
  });

  it('anchors a window larger than the viewport at the top left', () => {
    expect(tngWindowClamp({ x: 50, y: 50, width: 1200, height: 900 }, vp)).toMatchObject({ x: 0, y: 0 });
  });

  it('resizes from the south east corner and keeps the north west corner', () => {
    const r = tngWindowResize(start, 'se', 50, 40, limits, vp);
    expect(r).toEqual({ x: 100, y: 100, width: 450, height: 340 });
  });

  it('resizes from the north west corner and keeps the south east corner', () => {
    const r = tngWindowResize(start, 'nw', -50, -30, limits, vp);
    expect(r).toEqual({ x: 50, y: 70, width: 450, height: 330 });
    expect(r.x + r.width).toBe(500);
    expect(r.y + r.height).toBe(400);
  });

  it('changes one dimension only from an edge handle', () => {
    expect(tngWindowResize(start, 'e', 60, 99, limits, vp)).toEqual({ x: 100, y: 100, width: 460, height: 300 });
    expect(tngWindowResize(start, 's', 99, 60, limits, vp)).toEqual({ x: 100, y: 100, width: 400, height: 360 });
    expect(tngWindowResize(start, 'w', -40, 99, limits, vp)).toEqual({ x: 60, y: 100, width: 440, height: 300 });
    expect(tngWindowResize(start, 'n', 99, -40, limits, vp)).toEqual({ x: 100, y: 60, width: 400, height: 340 });
  });

  it('stops at the minimum size without moving the fixed edge', () => {
    const r = tngWindowResize(start, 'w', 900, 0, limits, vp);
    expect(r.width).toBe(200);
    expect(r.x + r.width).toBe(500);
    const s = tngWindowResize(start, 'se', -900, -900, limits, vp);
    expect(s).toMatchObject({ width: 200, height: 100, x: 100, y: 100 });
  });

  it('stops at the maximum size and at the viewport edge', () => {
    expect(tngWindowResize(start, 'e', 900, 0, limits, vp).width).toBe(800);
    const r = tngWindowResize({ x: 600, y: 100, width: 300, height: 300 }, 'e', 500, 0, limits, vp);
    expect(r.x + r.width).toBe(1000);
  });

  it('fits a size into the limits and the viewport', () => {
    expect(tngWindowFitSize(2000, 50, limits, vp)).toEqual({ width: 800, height: 100 });
    expect(tngWindowFitSize(300, 300, limits, { width: 250, height: 250 })).toEqual({ width: 250, height: 250 });
  });

  it('moves with Alt+arrows and resizes with Alt+Shift+arrows', () => {
    expect(tngWindowKeyboard(start, 'ArrowRight', false, 16, limits, vp)).toMatchObject({ x: 116, y: 100, width: 400 });
    expect(tngWindowKeyboard(start, 'ArrowUp', false, 16, limits, vp)).toMatchObject({ x: 100, y: 84 });
    expect(tngWindowKeyboard(start, 'ArrowRight', true, 16, limits, vp)).toMatchObject({ x: 100, width: 416 });
    expect(tngWindowKeyboard(start, 'ArrowUp', true, 16, limits, vp)).toMatchObject({ height: 284 });
    expect(tngWindowKeyboard(start, 'a', false, 16, limits, vp)).toBeNull();
  });
});

@Component({
  imports: [TngWindow],
  template: `
    <button id="opener" (click)="a.set(true)">open</button>
    <tng-window id="wa" header="Alpha" [(open)]="a" [closeOnEscape]="true" [position]="{ x: 40, y: 40 }" (closed)="closed = closed + 1" (maximised)="max.push($event)" (minimised)="min.push($event)">
      <input id="ia" />
      <div tngFooter><button id="fa">Save</button></div>
    </tng-window>
    <tng-window id="wb" header="Beta" [(open)]="b" [position]="{ x: 80, y: 80 }"><input id="ib" /></tng-window>
  `,
})
class Host {
  a = signal(false);
  b = signal(false);
  closed = 0;
  max: boolean[] = [];
  min: boolean[] = [];
}

describe('TngWindow', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const flush = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const box = (f: { nativeElement: HTMLElement }, id: string) => f.nativeElement.querySelector(`#${id} .tng-window`) as HTMLElement;

  it('renders nothing while closed and a non-modal dialog when open', async () => {
    const f = await render();
    expect(box(f, 'wa')).toBeNull();
    f.componentInstance.a.set(true);
    await flush(f);
    const w = box(f, 'wa');
    expect(w.getAttribute('role')).toBe('dialog');
    expect(w.getAttribute('aria-modal')).toBe('false');
    expect(w.getAttribute('aria-label')).toBe('Alpha');
    expect(w.style.left).toBe('40px');
    expect(w.querySelectorAll('.tng-window__handle').length).toBe(8);
    expect(w.querySelector('.tng-window__footer #fa')).toBeTruthy();
  });

  it('moves focus in on open and closes on Escape only when closeOnEscape is set', async () => {
    const f = await render();
    f.componentInstance.a.set(true);
    f.componentInstance.b.set(true);
    await flush(f);
    await new Promise((r) => setTimeout(r, 0));
    const ia = f.nativeElement.querySelector('#ia') as HTMLElement;
    const ib = f.nativeElement.querySelector('#ib') as HTMLElement;
    ib.focus();
    ib.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await flush(f);
    expect(f.componentInstance.b()).toBe(true);
    ia.focus();
    ia.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await flush(f);
    expect(f.componentInstance.a()).toBe(false);
    expect(f.componentInstance.b()).toBe(true);
    expect(f.componentInstance.closed).toBe(1);
  });

  it('stacks the clicked window on top', async () => {
    const f = await render();
    f.componentInstance.a.set(true);
    f.componentInstance.b.set(true);
    await flush(f);
    const za = () => Number(box(f, 'wa').style.zIndex);
    const zb = () => Number(box(f, 'wb').style.zIndex);
    expect(zb()).toBeGreaterThan(za());
    box(f, 'wa').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush(f);
    expect(za()).toBeGreaterThan(zb());
    expect(TestBed.inject(TngWindowManager).count()).toBe(2);
    f.componentInstance.a.set(false);
    f.componentInstance.b.set(false);
    await flush(f);
    expect(TestBed.inject(TngWindowManager).count()).toBe(0);
  });

  it('maximises and restores by double click and the button, and minimises to a chip', async () => {
    const f = await render();
    f.componentInstance.a.set(true);
    await flush(f);
    const header = box(f, 'wa').querySelector('.tng-window__header') as HTMLElement;
    header.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await flush(f);
    expect(box(f, 'wa').classList.contains('tng-window--max')).toBe(true);
    expect(box(f, 'wa').querySelectorAll('.tng-window__handle').length).toBe(0);
    header.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await flush(f);
    expect(box(f, 'wa').classList.contains('tng-window--max')).toBe(false);
    expect(f.componentInstance.max).toEqual([true, false]);

    (box(f, 'wa').querySelector('[aria-label="Minimise"]') as HTMLElement).click();
    await flush(f);
    expect(box(f, 'wa').classList.contains('tng-window--min')).toBe(true);
    const chip = f.nativeElement.querySelector('#wa .tng-window__chip') as HTMLElement;
    expect(chip).toBeTruthy();
    chip.click();
    await flush(f);
    expect(box(f, 'wa').classList.contains('tng-window--min')).toBe(false);
    expect(f.componentInstance.min).toEqual([true, false]);
  });

  it('moves with Alt+arrows and writes the model back', async () => {
    const f = await render();
    f.componentInstance.a.set(true);
    await flush(f);
    const input = f.nativeElement.querySelector('#ia') as HTMLElement;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', altKey: true, bubbles: true, cancelable: true }));
    await flush(f);
    expect(box(f, 'wa').style.left).toBe('56px');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, shiftKey: true, bubbles: true, cancelable: true }));
    await flush(f);
    expect(box(f, 'wa').style.height).toBe('336px');
  });

  it('returns focus to the opener when it closes', async () => {
    const f = await render();
    const opener = f.nativeElement.querySelector('#opener') as HTMLElement;
    opener.focus();
    opener.click();
    await flush(f);
    f.componentInstance.a.set(false);
    await flush(f);
    expect(document.activeElement).toBe(opener);
  });
});
