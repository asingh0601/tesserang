import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCompareSplit } from './compare-split';

@Component({
  imports: [TngCompareSplit],
  template: `
    <tng-compare-split [(position)]="pos" [keyStep]="step()" [collapsible]="false">
      <div tngCompareStart>A</div>
      <div tngCompareEnd>B</div>
    </tng-compare-split>
  `,
})
class Host {
  pos = signal(50);
  step = signal(2);
}

const press = (el: Element, key: string, shiftKey = false) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }));

describe('TngCompareSplit Shift+Arrow', () => {
  it('moves five times further than a plain arrow', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const sep = f.nativeElement.querySelector('[role="separator"]') as HTMLElement;
    press(sep, 'ArrowRight');
    f.detectChanges();
    expect(f.componentInstance.pos()).toBe(52);
    press(sep, 'ArrowRight', true);
    f.detectChanges();
    expect(f.componentInstance.pos()).toBe(62);
    press(sep, 'ArrowLeft', true);
    f.detectChanges();
    expect(f.componentInstance.pos()).toBe(52);
  });

  it('still falls back to the default step for a junk keyStep', () => {
    const f = TestBed.createComponent(Host);
    f.componentInstance.step.set(NaN);
    f.detectChanges();
    const sep = f.nativeElement.querySelector('[role="separator"]') as HTMLElement;
    press(sep, 'ArrowRight', true);
    f.detectChanges();
    expect(f.componentInstance.pos()).toBe(60);
  });
});
