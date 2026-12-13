import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { inkWidth, segmentAt, strokeToSvg } from './signature-logic';
import { TngSignaturePad } from './signature-pad';

describe('signature logic', () => {
  const pts = [
    { x: 0, y: 0, w: 2 },
    { x: 10, y: 0, w: 2 },
    { x: 20, y: 10, w: 2 },
  ];

  it('builds a smooth line: half line, curve between midpoints, half line', () => {
    expect(segmentAt(pts, 0)).toMatchObject({ x0: 0, y0: 0, x1: 5, y1: 0 });
    expect(segmentAt(pts, 1)).toMatchObject({ x0: 5, y0: 0, cx: 10, cy: 0, x1: 15, y1: 5 });
    expect(segmentAt(pts, 2)).toMatchObject({ x0: 15, y0: 5, x1: 20, y1: 10 });
  });

  it('varies the width with pen pressure only', () => {
    expect(inkWidth(2, 'mouse', 1)).toBe(2);
    expect(inkWidth(2, 'touch', 0.9)).toBe(2);
    expect(inkWidth(2, 'pen', 1)).toBeGreaterThan(inkWidth(2, 'pen', 0.1));
  });

  it('writes one path for an even stroke, a dot for a tap and escapes colours', () => {
    expect(strokeToSvg({ points: pts, color: null }, '#123')).toMatch(/^<path d="M0 0L5 0Q10 0 15 5L20 10" stroke="#123" stroke-width="2"\/>$/);
    expect(strokeToSvg({ points: [pts[0]], color: null }, 'red')).toContain('<circle');
    expect(strokeToSvg({ points: pts, color: null }, 'a"b')).toContain('a&quot;b');
  });
});

function fakeContext() {
  const calls: string[] = [];
  const ctx: any = new Proxy({}, {
    get: (_t, name: string) => {
      if (name === 'calls') return calls;
      return (...a: unknown[]) => {
        calls.push(name);
        return a;
      };
    },
    set: () => true,
  });
  return ctx;
}

@Component({
  imports: [TngSignaturePad, ReactiveFormsModule],
  template: `<tng-signature-pad [formControl]="control" [width]="300" [height]="120" (changed)="seen.push($event)" />`,
})
class Host {
  control = new FormControl('', { nonNullable: true });
  seen: string[] = [];
}

describe('TngSignaturePad', () => {
  let ctx: any;
  beforeEach(() => {
    ctx = fakeContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AAAA');
  });
  afterEach(() => vi.restoreAllMocks());

  async function render() {
    const f = TestBed.configureTestingModule({ imports: [Host] }).createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    const canvas = el.querySelector('canvas') as HTMLCanvasElement;
    const pad = f.debugElement.children[0].componentInstance as TngSignaturePad;
    return { f, el, canvas, pad };
  }

  const fire = (target: Element, type: string, x: number, y: number, extra: object = {}) => {
    const e = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true });
    Object.assign(e, { pointerId: 1, isPrimary: true, pointerType: 'mouse', pressure: 0.5 }, extra);
    target.dispatchEvent(e);
  };
  const stroke = (canvas: HTMLCanvasElement, from = 10) => {
    fire(canvas, 'pointerdown', from, from);
    fire(canvas, 'pointermove', from + 10, from + 5);
    fire(canvas, 'pointermove', from + 20, from + 15);
    fire(canvas, 'pointerup', from + 30, from + 15);
  };

  it('starts empty with the placeholder, and sizes the canvas', async () => {
    const { el, canvas, pad } = await render();
    expect(pad.isEmpty()).toBe(true);
    expect(el.querySelector('.tng-sigpad__placeholder')?.textContent).toContain('Sign here');
    expect(canvas.width).toBeGreaterThan(0);
    expect((el.querySelector('.tng-sigpad__wrap') as HTMLElement).style.width).toBe('300px');
  });

  it('draws a stroke, updates the form control and emits the PNG data URL', async () => {
    const { f, canvas, pad } = await render();
    stroke(canvas);
    f.detectChanges();
    expect(pad.isEmpty()).toBe(false);
    expect(f.componentInstance.control.value).toBe('data:image/png;base64,AAAA');
    expect(f.componentInstance.seen).toEqual(['data:image/png;base64,AAAA']);
    expect(ctx.calls).toContain('quadraticCurveTo');
    expect(f.nativeElement.querySelector('.tng-sigpad__placeholder')).toBeNull();
  });

  it('draws a dot for a tap', async () => {
    const { canvas, pad } = await render();
    fire(canvas, 'pointerdown', 5, 5);
    fire(canvas, 'pointerup', 5, 5);
    expect(pad.isEmpty()).toBe(false);
    expect(ctx.calls).toContain('arc');
  });

  it('undoes one stroke at a time and clears', async () => {
    const { f, el, canvas, pad } = await render();
    stroke(canvas, 10);
    stroke(canvas, 40);
    pad.undo();
    f.detectChanges();
    expect(pad.isEmpty()).toBe(false);
    expect(f.componentInstance.control.value).not.toBe('');
    expect(el.querySelector('[role="status"]')?.textContent).toContain('1 stroke left');
    pad.undo();
    f.detectChanges();
    expect(pad.isEmpty()).toBe(true);
    expect(f.componentInstance.control.value).toBe('');
    stroke(canvas);
    f.detectChanges();
    (el.querySelector('[data-action="clear"]') as HTMLElement).click();
    f.detectChanges();
    expect(pad.isEmpty()).toBe(true);
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Signature cleared');
  });

  it('ignores a second pointer while one is drawing, and releases capture at the end', async () => {
    const { canvas, pad } = await render();
    const set = vi.fn();
    const release = vi.fn();
    (canvas as any).setPointerCapture = set;
    (canvas as any).hasPointerCapture = () => true;
    (canvas as any).releasePointerCapture = release;
    fire(canvas, 'pointerdown', 5, 5);
    fire(canvas, 'pointerdown', 50, 50, { pointerId: 2 });
    expect(set).toHaveBeenCalledTimes(1);
    fire(canvas, 'pointerup', 5, 5);
    expect(release).toHaveBeenCalledWith(1);
    expect(pad.isEmpty()).toBe(false);
  });

  it('does not draw when disabled and disables the buttons', async () => {
    const { f, el, canvas, pad } = await render();
    f.componentInstance.control.disable();
    f.detectChanges();
    stroke(canvas);
    expect(pad.isEmpty()).toBe(true);
    expect(Array.from(el.querySelectorAll<HTMLButtonElement>('.tng-sigpad__btn')).every((b) => b.disabled)).toBe(true);
  });

  it('exports an SVG with the strokes', async () => {
    const { canvas, pad } = await render();
    stroke(canvas);
    const svg = pad.toSVG();
    expect(svg).toContain('<svg');
    expect(svg).toContain('<path');
    expect(pad.toDataURL('image/png')).toBe('data:image/png;base64,AAAA');
  });

  it('resets the drawing when the control value is cleared', async () => {
    const { f, canvas, pad } = await render();
    stroke(canvas);
    f.componentInstance.control.setValue('');
    f.detectChanges();
    expect(pad.isEmpty()).toBe(true);
  });
});
