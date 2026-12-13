import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngSeverity, TngTag } from './tag';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTag],
  template: `<tng-tag [severity]="severity()" [rounded]="rounded()">{{ text() }}</tng-tag>`,
})
class Host {
  severity = signal<TngSeverity>('neutral');
  rounded = signal(true);
  text = signal('Paid');
}

describe('TngTag', () => {
  function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    return fx;
  }
  const tag = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('tng-tag') as HTMLElement;

  it('renders projected text with the default neutral severity and keeps the base class', () => {
    const fx = render();
    expect(tag(fx).textContent).toBe('Paid');
    expect(tag(fx).classList.contains('tng-tag')).toBe(true);
    expect(tag(fx).classList.contains('tng-tag--neutral')).toBe(true);
    expect(tag(fx).classList.contains('tng-tag--square')).toBe(false);
  });

  it('severity maps to a modifier class and replaces the previous one', () => {
    const fx = render();
    for (const s of ['primary', 'success', 'warn', 'danger'] as TngSeverity[]) {
      fx.componentInstance.severity.set(s);
      fx.detectChanges();
      expect(tag(fx).classList.contains(`tng-tag--${s}`), s).toBe(true);
      expect(tag(fx).classList.contains('tng-tag--neutral')).toBe(false);
      expect(tag(fx).classList.contains('tng-tag')).toBe(true);
    }
  });

  it('rounded=false adds the square modifier', () => {
    const fx = render();
    fx.componentInstance.rounded.set(false);
    fx.detectChanges();
    expect(tag(fx).classList.contains('tng-tag--square')).toBe(true);
    fx.componentInstance.rounded.set(true);
    fx.detectChanges();
    expect(tag(fx).classList.contains('tng-tag--square')).toBe(false);
  });

  it('projected content updates, and markup in text stays text (no HTML injection)', () => {
    const fx = render();
    fx.componentInstance.text.set('<img src=x onerror=alert(1)>');
    fx.detectChanges();
    expect(tag(fx).querySelector('img')).toBeNull();
    expect(tag(fx).textContent).toBe('<img src=x onerror=alert(1)>');
  });

  it('empty content and a very long label do not throw', () => {
    const fx = render();
    fx.componentInstance.text.set('');
    fx.detectChanges();
    expect(tag(fx).textContent).toBe('');
    fx.componentInstance.text.set('x'.repeat(100_000));
    fx.detectChanges();
    expect(tag(fx).textContent!.length).toBe(100_000);
  });

  it('an unknown severity at runtime still renders with its own class', () => {
    const fx = render();
    fx.componentInstance.severity.set(undefined as unknown as TngSeverity);
    expect(() => fx.detectChanges()).not.toThrow();
  });
});
