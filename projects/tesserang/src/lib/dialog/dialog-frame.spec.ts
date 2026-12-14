import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TngDialog } from './dialog';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TngDialog],
  template: `
    <tng-dialog
      [(visible)]="open"
      header="Title"
      [density]="density()"
      [radius]="radius()"
      [headerIcon]="icon()"
      [headerTone]="'danger'"
      [maxHeight]="maxHeight()"
      [footerStack]="stack()"
    >
      body
      <div tngFooter><button>OK</button></div>
    </tng-dialog>
  `,
})
class Host {
  readonly open = signal(true);
  readonly density = signal<'comfortable' | 'compact' | 'flush'>('comfortable');
  readonly radius = signal<'md' | 'lg' | 'xl'>('md');
  readonly icon = signal('');
  readonly maxHeight = signal('');
  readonly stack = signal<'never' | 'phone'>('never');
}

describe('TngDialog density, radius, header icon, max height, footer stack', () => {
  let rects: { mockRestore(): void };
  beforeEach(() => {
    rects = vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
  });
  afterEach(() => {
    rects.mockRestore();
    document.body.querySelectorAll('.tng-dialog__mask').forEach((e) => e.remove());
    document.body.removeAttribute('style');
  });

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const flush = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    return { host: fx.componentInstance, flush };
  }
  const panel = () => document.body.querySelector('.tng-dialog') as HTMLElement;

  it('defaults add none of the option classes', async () => {
    await render();
    const c = panel().classList;
    for (const k of ['compact', 'flush', 'r-lg', 'r-xl', 'stack-phone']) expect(c.contains('tng-dialog--' + k)).toBe(false);
    expect(document.body.querySelector('.tng-dialog__icon')).toBeNull();
  });

  it('density compact and flush set their classes', async () => {
    const { host, flush } = await render();
    host.density.set('compact');
    await flush();
    expect(panel().classList.contains('tng-dialog--compact')).toBe(true);
    host.density.set('flush');
    await flush();
    expect(panel().classList.contains('tng-dialog--flush')).toBe(true);
    expect(panel().classList.contains('tng-dialog--compact')).toBe(false);
  });

  it('radius lg and xl set their classes', async () => {
    const { host, flush } = await render();
    host.radius.set('lg');
    await flush();
    expect(panel().classList.contains('tng-dialog--r-lg')).toBe(true);
    host.radius.set('xl');
    await flush();
    expect(panel().classList.contains('tng-dialog--r-xl')).toBe(true);
  });

  it('headerIcon draws a toned badge before the title', async () => {
    const { host, flush } = await render();
    host.icon.set('trash');
    await flush();
    const b = document.body.querySelector('.tng-dialog__icon');
    expect(b?.classList.contains('tng-dialog__icon--danger')).toBe(true);
    expect(b?.getAttribute('aria-hidden')).toBe('true');
  });

  it('maxHeight sets the panel max-height and an empty value leaves the default', async () => {
    const { host, flush } = await render();
    host.maxHeight.set('60vh');
    await flush();
    expect(panel().style.maxHeight).toBe('60vh');
    host.maxHeight.set('');
    await flush();
    expect(panel().style.maxHeight).toBe('');
  });

  it('footerStack phone sets its class', async () => {
    const { host, flush } = await render();
    host.stack.set('phone');
    await flush();
    expect(panel().classList.contains('tng-dialog--stack-phone')).toBe(true);
  });
});
