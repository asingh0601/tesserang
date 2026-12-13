import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngFloatLabel } from './float-label';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngFloatLabel],
  template: `
    <tng-float-label id="d"><input id="a" /><label for="a">Name</label></tng-float-label>
    <tng-float-label id="v" [variant]="variant()"><input id="b" /><label for="b">Mail</label></tng-float-label>
  `,
})
class Host {
  readonly variant = signal<'over' | 'in' | 'on'>('in');
}

describe('TngFloatLabel', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const el = (fx: { nativeElement: HTMLElement }, id: string) => fx.nativeElement.querySelector('#' + id) as HTMLElement;

  it('renders with the default variant "over" and projects its content', async () => {
    const fx = await render();
    const d = el(fx, 'd');
    expect(d.classList.contains('tng-float-label')).toBe(true);
    expect(d.classList.contains('tng-float-label--over')).toBe(true);
    expect(d.classList.contains('tng-float-label--in')).toBe(false);
    expect(d.querySelector('input')).toBeTruthy();
    expect(d.querySelector('label')?.textContent).toBe('Name');
  });

  it('applies exactly one variant class and follows changes', async () => {
    const fx = await render();
    const v = el(fx, 'v');
    const variants = () => ['over', 'in', 'on'].filter((x) => v.classList.contains('tng-float-label--' + x));
    expect(variants()).toEqual(['in']);
    for (const x of ['on', 'over', 'in'] as const) {
      fx.componentInstance.variant.set(x);
      fx.detectChanges();
      expect(variants()).toEqual([x]);
    }
  });

  it('keeps the label association intact (label for matches the input id)', async () => {
    const fx = await render();
    const v = el(fx, 'v');
    expect(v.querySelector('label')?.getAttribute('for')).toBe(v.querySelector('input')?.id);
  });

  it('an unknown variant value adds no variant class and does not throw', async () => {
    const fx = await render();
    fx.componentInstance.variant.set('bogus' as never);
    expect(() => fx.detectChanges()).not.toThrow();
    const v = el(fx, 'v');
    expect(['over', 'in', 'on'].some((x) => v.classList.contains('tng-float-label--' + x))).toBe(false);
  });
});
