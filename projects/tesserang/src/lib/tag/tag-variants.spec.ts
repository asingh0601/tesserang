import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngSeverity, TngTag, TngTagVariant } from './tag';

@Component({
  imports: [TngTag],
  template: `<tng-tag [severity]="severity()" [variant]="variant()" [uppercase]="upper()" [interactive]="interactive()" [pressed]="pressed()" (activated)="count = count + 1">Locked</tng-tag>`,
})
class Host {
  severity = signal<TngSeverity>('danger');
  variant = signal<TngTagVariant>('soft');
  upper = signal(false);
  interactive = signal(false);
  pressed = signal<boolean | null>(null);
  count = 0;
}

function render() {
  TestBed.configureTestingModule({ imports: [Host] });
  const fx = TestBed.createComponent(Host);
  fx.detectChanges();
  return fx;
}
const tag = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('tng-tag') as HTMLElement;

describe('TngTag variants', () => {
  it('soft is the default and adds no variant class', () => {
    const fx = render();
    expect(tag(fx).classList.contains('tng-tag--outlined')).toBe(false);
    expect(tag(fx).classList.contains('tng-tag--solid')).toBe(false);
    expect(tag(fx).getAttribute('role')).toBeNull();
    expect(tag(fx).getAttribute('tabindex')).toBeNull();
  });

  it('outlined and solid set their class', () => {
    const fx = render();
    fx.componentInstance.variant.set('outlined');
    fx.detectChanges();
    expect(tag(fx).classList.contains('tng-tag--outlined')).toBe(true);
    fx.componentInstance.variant.set('solid');
    fx.detectChanges();
    expect(tag(fx).classList.contains('tng-tag--solid')).toBe(true);
    expect(tag(fx).classList.contains('tng-tag--outlined')).toBe(false);
  });

  it('secondary and dark severities map to a class', () => {
    const fx = render();
    for (const s of ['secondary', 'dark'] as TngSeverity[]) {
      fx.componentInstance.severity.set(s);
      fx.detectChanges();
      expect(tag(fx).classList.contains(`tng-tag--${s}`)).toBe(true);
    }
  });

  it('uppercase sets the micro-text class', () => {
    const fx = render();
    fx.componentInstance.upper.set(true);
    fx.detectChanges();
    expect(tag(fx).classList.contains('tng-tag--upper')).toBe(true);
  });

  it('interactive is a focusable button that emits on click, Enter and Space', () => {
    const fx = render();
    fx.componentInstance.interactive.set(true);
    fx.detectChanges();
    const t = tag(fx);
    expect(t.getAttribute('role')).toBe('button');
    expect(t.getAttribute('tabindex')).toBe('0');
    expect(t.getAttribute('aria-pressed')).toBeNull();
    t.click();
    t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    t.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(fx.componentInstance.count).toBe(3);
  });

  it('pressed shows as aria-pressed on an interactive tag only', () => {
    const fx = render();
    fx.componentInstance.pressed.set(true);
    fx.detectChanges();
    expect(tag(fx).getAttribute('aria-pressed')).toBeNull();
    fx.componentInstance.interactive.set(true);
    fx.detectChanges();
    expect(tag(fx).getAttribute('aria-pressed')).toBe('true');
    fx.componentInstance.pressed.set(false);
    fx.detectChanges();
    expect(tag(fx).getAttribute('aria-pressed')).toBe('false');
  });

  it('a non-interactive tag does not emit', () => {
    const fx = render();
    tag(fx).click();
    expect(fx.componentInstance.count).toBe(0);
  });
});
