import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngInputGroup, TngInputGroupAddon } from './input-group';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngInputGroup, TngInputGroupAddon],
  template: `
    <tng-input-group id="g">
      <tng-input-group-addon id="a">$</tng-input-group-addon>
      <input id="in" />
      @if (second()) {
        <tng-input-group-addon id="b">.00</tng-input-group-addon>
      }
    </tng-input-group>
    <tng-input-group id="empty" />
    <tng-input-group-addon id="lone" />
  `,
})
class Host {
  readonly second = signal(false);
}

describe('TngInputGroup / TngInputGroupAddon', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const q = (fx: { nativeElement: HTMLElement }, s: string) => fx.nativeElement.querySelector(s) as HTMLElement;

  it('renders the group with its class and keeps child order', async () => {
    const fx = await render();
    const g = q(fx, '#g');
    expect(g.classList.contains('tng-input-group')).toBe(true);
    expect(Array.from(g.children).map((c) => c.id)).toEqual(['a', 'in']);
  });

  it('addons carry their class and project text', async () => {
    const fx = await render();
    expect(q(fx, '#a').classList.contains('tng-input-group-addon')).toBe(true);
    expect(q(fx, '#a').textContent).toBe('$');
  });

  it('adds and removes children dynamically', async () => {
    const fx = await render();
    fx.componentInstance.second.set(true);
    fx.detectChanges();
    expect(Array.from(q(fx, '#g').children).map((c) => c.id)).toEqual(['a', 'in', 'b']);
    fx.componentInstance.second.set(false);
    fx.detectChanges();
    expect(Array.from(q(fx, '#g').children).map((c) => c.id)).toEqual(['a', 'in']);
  });

  it('empty group and lone addon render without error', async () => {
    const fx = await render();
    expect(q(fx, '#empty').children.length).toBe(0);
    expect(q(fx, '#lone').textContent).toBe('');
  });
});
