import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngImage } from './image';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngImage],
  template: `
    <tng-image
      id="i"
      [src]="src()"
      [previewSrc]="previewSrc()"
      [alt]="alt()"
      [width]="width()"
      [height]="height()"
      [preview]="preview()"
      [lazy]="lazy()"
      [minScale]="minScale()"
      [maxScale]="maxScale()"
      [(opened)]="opened"
      (previewClosed)="closed = closed + 1"
    />
    <tng-image id="attr" src="a.png" preview alt="Attr" />
    <tng-image id="eager" src="a.png" lazy="false" />
  `,
})
class Host {
  readonly src = signal('thumb.png');
  readonly previewSrc = signal('large.png');
  readonly alt = signal('Snowy peaks');
  readonly width = signal('240px');
  readonly height = signal('');
  readonly preview = signal(true);
  readonly lazy = signal(true);
  readonly minScale = signal<unknown>(0.5);
  readonly maxScale = signal<unknown>(4);
  readonly opened = signal(false);
  closed = 0;
}

describe('TngImage', () => {
  const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
  let saved: unknown[];
  beforeEach(() => {
    saved = [proto['setPointerCapture'], proto['releasePointerCapture']];
    proto['setPointerCapture'] = () => undefined;
    proto['releasePointerCapture'] = () => undefined;
  });
  afterEach(() => {
    proto['setPointerCapture'] = saved[0];
    proto['releasePointerCapture'] = saved[1];
  });

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const root = (fx: Fx, id = 'i') => fx.nativeElement.querySelector('#' + id) as HTMLElement;
  const dlg = (fx: Fx) => fx.nativeElement.querySelector('.tng-image__mask') as HTMLElement | null;
  const tool = (fx: Fx, label: string) =>
    Array.from(fx.nativeElement.querySelectorAll('.tng-image__tool') as NodeListOf<HTMLButtonElement>).find((b) => b.getAttribute('aria-label') === label)!;
  const zoomText = (fx: Fx) => fx.nativeElement.querySelector('.tng-image__zoom')?.textContent?.trim();
  const full = (fx: Fx) => fx.nativeElement.querySelector('.tng-image__full') as HTMLImageElement;
  const tick = () => new Promise((r) => setTimeout(r, 5));
  async function open(fx: Fx) {
    (root(fx).querySelector('.tng-image__trigger') as HTMLElement).click();
    fx.detectChanges();
    await tick();
  }
  const key = (el: HTMLElement, k: string, init: KeyboardEventInit = {}) => {
    const e = new KeyboardEvent('keydown', { key: k, cancelable: true, bubbles: true, ...init });
    el.dispatchEvent(e);
    return e;
  };
  function ptr(el: HTMLElement, type: string, x = 0, y = 0) {
    const e = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true });
    Object.defineProperty(e, 'pointerId', { value: 1 });
    el.dispatchEvent(e);
  }

  it('smoke: renders an image with src, alt, size and lazy loading', async () => {
    const fx = await render();
    const img = root(fx).querySelector('img') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('thumb.png');
    expect(img.alt).toBe('Snowy peaks');
    expect(img.style.width).toBe('240px');
    expect(img.style.height).toBe('');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(dlg(fx)).toBeNull();
  });

  it('without preview there is no trigger button; lazy can be turned off, also with the string "false"', async () => {
    const fx = await render();
    fx.componentInstance.preview.set(false);
    fx.componentInstance.lazy.set(false);
    fx.detectChanges();
    expect(root(fx).querySelector('button')).toBeNull();
    expect(root(fx).querySelector('img')!.hasAttribute('loading')).toBe(false);
    expect(root(fx, 'eager').querySelector('img')!.hasAttribute('loading')).toBe(false);
  });

  it('the bare "preview" attribute turns the preview on', async () => {
    const fx = await render();
    expect(root(fx, 'attr').querySelector('.tng-image__trigger')).toBeTruthy();
  });

  it('the trigger has an accessible name built from the label and alt text', async () => {
    const fx = await render();
    const t = root(fx).querySelector('.tng-image__trigger')!;
    expect(t.getAttribute('aria-label')).toBe('Preview: Snowy peaks');
    fx.componentInstance.alt.set('');
    fx.detectChanges();
    expect(root(fx).querySelector('.tng-image__trigger')!.getAttribute('aria-label')).toBe('Preview');
  });

  it('clicking the trigger opens a modal dialog with the large image', async () => {
    const fx = await render();
    await open(fx);
    const d = dlg(fx)!;
    expect(d).toBeTruthy();
    expect(d.getAttribute('role')).toBe('dialog');
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(d.getAttribute('aria-label')).toBe('Snowy peaks');
    expect(full(fx).getAttribute('src')).toBe('large.png');
    expect(fx.componentInstance.opened()).toBe(true);
    expect(zoomText(fx)).toBe('100%');
    expect(document.activeElement).toBe(d);
  });

  it('falls back to src when there is no previewSrc and to the preview label when there is no alt', async () => {
    const fx = await render();
    fx.componentInstance.previewSrc.set('');
    fx.componentInstance.alt.set('');
    fx.detectChanges();
    await open(fx);
    expect(full(fx).getAttribute('src')).toBe('thumb.png');
    expect(dlg(fx)!.getAttribute('aria-label')).toBe('Preview');
  });

  it('zoom buttons change the percent and disable at the limits', async () => {
    const fx = await render();
    await open(fx);
    tool(fx, 'Zoom in').click();
    fx.detectChanges();
    expect(zoomText(fx)).toBe('125%');
    for (let i = 0; i < 30; i++) tool(fx, 'Zoom in').click();
    fx.detectChanges();
    expect(zoomText(fx)).toBe('400%');
    expect(tool(fx, 'Zoom in').disabled).toBe(true);
    for (let i = 0; i < 60; i++) tool(fx, 'Zoom out').click();
    fx.detectChanges();
    expect(zoomText(fx)).toBe('50%');
    expect(tool(fx, 'Zoom out').disabled).toBe(true);
    expect(tool(fx, 'Zoom in').disabled).toBe(false);
  });

  it('rotate buttons turn the picture in 90 degree steps', async () => {
    const fx = await render();
    await open(fx);
    tool(fx, 'Rotate right').click();
    tool(fx, 'Rotate right').click();
    fx.detectChanges();
    expect(full(fx).style.transform).toContain('rotate(180deg)');
    tool(fx, 'Rotate left').click();
    fx.detectChanges();
    expect(full(fx).style.transform).toContain('rotate(90deg)');
  });

  it('keyboard: + - r R 0 work in the dialog', async () => {
    const fx = await render();
    await open(fx);
    const d = dlg(fx)!;
    key(d, '+');
    key(d, '=');
    fx.detectChanges();
    expect(zoomText(fx)).toBe('150%');
    key(d, '-');
    key(d, '_');
    fx.detectChanges();
    expect(zoomText(fx)).toBe('100%');
    key(d, 'r');
    fx.detectChanges();
    expect(full(fx).style.transform).toContain('rotate(90deg)');
    key(d, 'R', { shiftKey: true });
    fx.detectChanges();
    expect(full(fx).style.transform).toContain('rotate(0deg)');
    key(d, '+');
    key(d, 'r');
    key(d, '0');
    fx.detectChanges();
    expect(zoomText(fx)).toBe('100%');
    expect(full(fx).style.transform).toContain('rotate(0deg)');
  });

  it('Escape closes, emits previewClosed once and returns focus to the trigger', async () => {
    const fx = await render();
    await open(fx);
    const e = key(dlg(fx)!, 'Escape');
    expect(e.defaultPrevented).toBe(true);
    fx.detectChanges();
    await tick();
    expect(dlg(fx)).toBeNull();
    expect(fx.componentInstance.opened()).toBe(false);
    expect(fx.componentInstance.closed).toBe(1);
    expect(document.activeElement).toBe(root(fx).querySelector('.tng-image__trigger'));
  });

  it('the close button closes; closing twice emits once', async () => {
    const fx = await render();
    await open(fx);
    tool(fx, 'Close').click();
    tool(fx, 'Close')?.click();
    fx.detectChanges();
    expect(fx.componentInstance.closed).toBe(1);
    const cmp = fx.debugElement.children[0].componentInstance as TngImage;
    cmp.close();
    expect(fx.componentInstance.closed).toBe(1);
  });

  it('clicking the dark stage closes, clicking the picture does not', async () => {
    const fx = await render();
    await open(fx);
    full(fx).click();
    fx.detectChanges();
    expect(dlg(fx)).toBeTruthy();
    (fx.nativeElement.querySelector('.tng-image__stage') as HTMLElement).click();
    fx.detectChanges();
    expect(dlg(fx)).toBeNull();
  });

  it('wheel zooms and is prevented from scrolling the page', async () => {
    const fx = await render();
    await open(fx);
    const e = new WheelEvent('wheel', { deltaY: -100, cancelable: true, bubbles: true });
    dlg(fx)!.dispatchEvent(e);
    fx.detectChanges();
    expect(e.defaultPrevented).toBe(true);
    expect(zoomText(fx)).toBe('115%');
    dlg(fx)!.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, cancelable: true, bubbles: true }));
    dlg(fx)!.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, cancelable: true, bubbles: true }));
    fx.detectChanges();
    expect(zoomText(fx)).toBe('85%');
  });

  it('double click on the picture resets zoom and rotation', async () => {
    const fx = await render();
    await open(fx);
    key(dlg(fx)!, '+');
    key(dlg(fx)!, 'r');
    full(fx).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    fx.detectChanges();
    expect(zoomText(fx)).toBe('100%');
  });

  it('drag pans only when zoomed in', async () => {
    const fx = await render();
    await open(fx);
    ptr(full(fx), 'pointerdown', 10, 10);
    ptr(full(fx), 'pointermove', 60, 40);
    fx.detectChanges();
    expect(full(fx).style.transform).toMatch(/translate\(0px(, 0px)?\)/);
    key(dlg(fx)!, '+');
    fx.detectChanges();
    ptr(full(fx), 'pointerdown', 10, 10);
    ptr(full(fx), 'pointermove', 60, 40);
    fx.detectChanges();
    expect(full(fx).style.transform).toContain('translate(50px, 30px)');
    expect(full(fx).classList.contains('is-dragging')).toBe(true);
    ptr(full(fx), 'pointerup', 60, 40);
    fx.detectChanges();
    expect(full(fx).classList.contains('is-dragging')).toBe(false);
    key(dlg(fx)!, '-');
    fx.detectChanges();
    expect(full(fx).style.transform).toMatch(/translate\(0px(, 0px)?\)/);
  });

  it('a pointer that can no longer be captured does not throw', async () => {
    const fx = await render();
    await open(fx);
    proto['setPointerCapture'] = () => {
      throw new Error('NotFoundError');
    };
    key(dlg(fx)!, '+');
    expect(() => {
      ptr(full(fx), 'pointerdown', 0, 0);
      ptr(full(fx), 'pointermove', 5, 5);
      ptr(full(fx), 'pointerup', 5, 5);
    }).not.toThrow();
  });

  it('pointermove or up without a drag are ignored', async () => {
    const fx = await render();
    await open(fx);
    expect(() => {
      ptr(full(fx), 'pointermove', 5, 5);
      ptr(full(fx), 'pointerup', 5, 5);
      ptr(full(fx), 'pointercancel', 5, 5);
    }).not.toThrow();
  });

  it('Tab wraps inside the dialog', async () => {
    const fx = await render();
    await open(fx);
    const buttons = Array.from(dlg(fx)!.querySelectorAll('button:not(:disabled)')) as HTMLElement[];
    buttons[buttons.length - 1].focus();
    const e = key(dlg(fx)!, 'Tab');
    expect(e.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(buttons[0]);
    dlg(fx)!.focus();
    const s = key(dlg(fx)!, 'Tab', { shiftKey: true });
    expect(s.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);
  });

  it('minScale greater than maxScale, zero and junk scales do not throw', async () => {
    const fx = await render();
    fx.componentInstance.minScale.set(5);
    fx.componentInstance.maxScale.set(1);
    fx.detectChanges();
    await open(fx);
    expect(() => {
      tool(fx, 'Zoom in').click();
      tool(fx, 'Zoom out').click();
      key(dlg(fx)!, '+');
    }).not.toThrow();
    fx.componentInstance.minScale.set('abc');
    fx.componentInstance.maxScale.set(NaN);
    fx.detectChanges();
    expect(() => key(dlg(fx)!, '+')).not.toThrow();
  });

  it('the opened model can be driven from outside', async () => {
    const fx = await render();
    fx.componentInstance.opened.set(true);
    fx.detectChanges();
    expect(dlg(fx)).toBeTruthy();
    fx.componentInstance.opened.set(false);
    fx.detectChanges();
    expect(dlg(fx)).toBeNull();
  });

  it('empty src, weird alt and rapid open/close do not throw; destroy with timers pending is safe', async () => {
    const fx = await render();
    fx.componentInstance.src.set('');
    fx.componentInstance.alt.set('<b>x</b>"\'');
    fx.detectChanges();
    expect(root(fx).querySelector('b')).toBeNull();
    const cmp = fx.debugElement.children[0].componentInstance as TngImage;
    expect(() => {
      for (let i = 0; i < 50; i++) {
        cmp.open();
        cmp.close();
      }
    }).not.toThrow();
    cmp.open();
    fx.destroy();
    await tick();
  });
});
