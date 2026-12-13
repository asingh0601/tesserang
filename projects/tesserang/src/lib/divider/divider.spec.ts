import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDivider } from './divider';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngDivider],
  template: `<tng-divider [layout]="layout()" [type]="type()" [align]="align()">{{ label() }}</tng-divider>`,
})
class Host {
  layout = signal<'horizontal' | 'vertical'>('horizontal');
  type = signal<'solid' | 'dashed' | 'dotted'>('solid');
  align = signal<'start' | 'center' | 'end'>('center');
  label = signal('OR');
}

describe('TngDivider', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    const el = () => fx.nativeElement.querySelector('tng-divider') as HTMLElement;
    return { fx, el };
  }

  it('renders a horizontal solid separator with projected content', async () => {
    const { el } = await render();
    expect(el().getAttribute('role')).toBe('separator');
    expect(el().getAttribute('aria-orientation')).toBe('horizontal');
    expect(el().classList.contains('tng-divider')).toBe(true);
    expect(el().querySelector('.tng-divider__content')?.textContent).toBe('OR');
    for (const c of ['vertical', 'dashed', 'dotted', 'start', 'end']) expect(el().classList.contains('tng-divider--' + c), c).toBe(false);
  });

  it('layout vertical sets the class and aria-orientation', async () => {
    const { fx, el } = await render();
    fx.componentInstance.layout.set('vertical');
    fx.detectChanges();
    expect(el().classList.contains('tng-divider--vertical')).toBe(true);
    expect(el().getAttribute('aria-orientation')).toBe('vertical');
  });

  it('type dashed and dotted are exclusive', async () => {
    const { fx, el } = await render();
    fx.componentInstance.type.set('dashed');
    fx.detectChanges();
    expect(el().classList.contains('tng-divider--dashed')).toBe(true);
    expect(el().classList.contains('tng-divider--dotted')).toBe(false);
    fx.componentInstance.type.set('dotted');
    fx.detectChanges();
    expect(el().classList.contains('tng-divider--dashed')).toBe(false);
    expect(el().classList.contains('tng-divider--dotted')).toBe(true);
  });

  it('align start and end set their classes, center sets none', async () => {
    const { fx, el } = await render();
    fx.componentInstance.align.set('start');
    fx.detectChanges();
    expect(el().classList.contains('tng-divider--start')).toBe(true);
    fx.componentInstance.align.set('end');
    fx.detectChanges();
    expect(el().classList.contains('tng-divider--start')).toBe(false);
    expect(el().classList.contains('tng-divider--end')).toBe(true);
    fx.componentInstance.align.set('center');
    fx.detectChanges();
    expect(el().classList.contains('tng-divider--end')).toBe(false);
  });

  it('works without content', async () => {
    const { fx, el } = await render();
    fx.componentInstance.label.set('');
    fx.detectChanges();
    expect(el().querySelector('.tng-divider__content')?.textContent).toBe('');
  });

  it('survives an unknown layout value at runtime without throwing', async () => {
    const { fx, el } = await render();
    fx.componentInstance.layout.set(null as never);
    fx.componentInstance.type.set(undefined as never);
    expect(() => fx.detectChanges()).not.toThrow();
    expect(el().classList.contains('tng-divider--vertical')).toBe(false);
  });
});
