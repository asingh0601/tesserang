import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngFluid } from './fluid';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngFluid],
  template: `
    <tng-fluid id="el"><input class="tng-inputtext" /></tng-fluid>
    <form tngFluid id="attr"><input class="tng-inputtext" /></form>
    @if (more()) {
      <div tngFluid id="late"></div>
    }
  `,
})
class Host {
  readonly more = signal(false);
}

describe('TngFluid', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const styles = () => document.head.querySelectorAll('style#tng-fluid-style, style[id="tng-fluid-style"]');

  it('adds the scope class on the element form and the attribute form', async () => {
    const fx = await render();
    expect(fx.nativeElement.querySelector('#el').classList.contains('tng-fluid-scope')).toBe(true);
    expect(fx.nativeElement.querySelector('#attr').classList.contains('tng-fluid-scope')).toBe(true);
  });

  it('injects its stylesheet once even with several instances', async () => {
    const fx = await render();
    fx.componentInstance.more.set(true);
    fx.detectChanges();
    expect(fx.nativeElement.querySelector('#late').classList.contains('tng-fluid-scope')).toBe(true);
    const all = Array.from(document.querySelectorAll('style')).filter((s) => (s.textContent ?? '').includes('.tng-fluid-scope'));
    expect(all.length).toBe(1);
    expect(styles().length).toBeLessThanOrEqual(1);
  });

  it('the stylesheet targets the form controls full width', async () => {
    await render();
    const css = Array.from(document.querySelectorAll('style')).map((s) => s.textContent ?? '').find((t) => t.includes('.tng-fluid-scope')) ?? '';
    expect(css).toContain('width: 100%');
    expect(css).toContain('.tng-inputtext');
  });

  it('tears down without throwing', async () => {
    const fx = await render();
    expect(() => fx.destroy()).not.toThrow();
  });
});
