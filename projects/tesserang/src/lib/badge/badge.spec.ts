import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngBadge, TngBadgeSeverity } from './badge';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngBadge],
  template: `
    <tng-badge id="b" [value]="value()" [severity]="severity()" [size]="size()" [dot]="dot()" [overlay]="overlay()" />
    <tng-badge id="proj">+<b>9</b></tng-badge>
    <tng-badge id="attrs" value="3" dot overlay />
  `,
})
class Host {
  value = signal<string | number>(5);
  severity = signal<TngBadgeSeverity>('primary');
  size = signal<'small' | 'medium' | 'large'>('medium');
  dot = signal(false);
  overlay = signal(false);
}

describe('TngBadge', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const b = (fx: { nativeElement: HTMLElement }, id = 'b') => fx.nativeElement.querySelector(`#${id}`) as HTMLElement;
  async function update(fx: Awaited<ReturnType<typeof render>>, fn: (h: Host) => void) {
    fn(fx.componentInstance);
    fx.detectChanges();
    await fx.whenStable();
  }

  it('renders the value with the base class and no modifier by default', async () => {
    const fx = await render();
    expect(b(fx).textContent!.trim()).toBe('5');
    expect(b(fx).classList.contains('tng-badge')).toBe(true);
    expect(Array.from(b(fx).classList).filter((c) => c.startsWith('tng-badge--'))).toEqual([]);
  });

  it('shows 0 (a falsy number is still a value) and strings', async () => {
    const fx = await render();
    await update(fx, (h) => h.value.set(0));
    expect(b(fx).textContent!.trim()).toBe('0');
    await update(fx, (h) => h.value.set('99+'));
    expect(b(fx).textContent!.trim()).toBe('99+');
  });

  it('an empty value renders empty without throwing', async () => {
    const fx = await render();
    await update(fx, (h) => h.value.set(''));
    expect(b(fx).textContent!.trim()).toBe('');
  });

  it('escapes markup in the value', async () => {
    const fx = await render();
    await update(fx, (h) => h.value.set('<img src=x onerror=alert(1)>'));
    expect(b(fx).querySelector('img')).toBeNull();
    expect(b(fx).textContent).toContain('<img');
  });

  it('every severity sets exactly its own class (primary has none)', async () => {
    const fx = await render();
    for (const s of ['neutral', 'success', 'warning', 'danger'] as const) {
      await update(fx, (h) => h.severity.set(s));
      expect(b(fx).classList.contains(`tng-badge--${s}`), s).toBe(true);
      expect(['neutral', 'success', 'warning', 'danger'].filter((x) => b(fx).classList.contains(`tng-badge--${x}`)).length).toBe(1);
    }
    await update(fx, (h) => h.severity.set('primary'));
    expect(['neutral', 'success', 'warning', 'danger'].some((x) => b(fx).classList.contains(`tng-badge--${x}`))).toBe(false);
  });

  it('size maps to sm and lg classes', async () => {
    const fx = await render();
    await update(fx, (h) => h.size.set('small'));
    expect(b(fx).classList.contains('tng-badge--sm')).toBe(true);
    await update(fx, (h) => h.size.set('large'));
    expect(b(fx).classList.contains('tng-badge--lg')).toBe(true);
    expect(b(fx).classList.contains('tng-badge--sm')).toBe(false);
  });

  it('dot hides the value and adds the dot class', async () => {
    const fx = await render();
    await update(fx, (h) => h.dot.set(true));
    expect(b(fx).classList.contains('tng-badge--dot')).toBe(true);
    expect(b(fx).textContent!.trim()).toBe('');
  });

  it('overlay adds the overlay class', async () => {
    const fx = await render();
    await update(fx, (h) => h.overlay.set(true));
    expect(b(fx).classList.contains('tng-badge--overlay')).toBe(true);
  });

  it('boolean attributes without a value (dot, overlay) are true', async () => {
    const fx = await render();
    expect(b(fx, 'attrs').classList.contains('tng-badge--dot')).toBe(true);
    expect(b(fx, 'attrs').classList.contains('tng-badge--overlay')).toBe(true);
  });

  it('projected content shows after the value', async () => {
    const fx = await render();
    expect(b(fx, 'proj').textContent!.trim()).toBe('+9');
    expect(b(fx, 'proj').querySelector('b')).not.toBeNull();
  });
});
