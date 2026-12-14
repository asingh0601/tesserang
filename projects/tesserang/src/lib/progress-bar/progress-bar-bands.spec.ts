import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngMeterGroup } from '../meter-group/meter-group';
import { TngGauge } from '../sparkline/gauge';
import { TngProgressBar } from './progress-bar';

@Component({
  imports: [TngProgressBar, TngMeterGroup, TngGauge],
  template: `
    <tng-progress-bar id="a" [value]="v()" [thresholds]="bands" size="xs" ariaLabel="Disk" />
    <tng-progress-bar id="b" [value]="40" valueText="4 of 10 GB" />
    <tng-progress-bar id="c" [value]="40" [showValue]="true"><ng-template #label let-value let-percent="percent">{{ value }}/{{ percent }}</ng-template></tng-progress-bar>
    <tng-meter-group id="m" [value]="[{ label: 'a', value: 30 }]" size="xs" [showLegend]="false" />
    <tng-gauge id="g" [value]="72" type="circle" label="Used" width="96px"><ng-template #center let-text="text" let-fraction="fraction"><b class="mine">{{ text }}|{{ fraction }}</b></ng-template></tng-gauge>
    <tng-gauge id="h" [value]="10" centerText="Good" />
  `,
})
class Host {
  v = signal(30);
  bands = [
    { upTo: 50, color: 'green' },
    { upTo: 80, color: 'orange' },
    { upTo: 100, color: 'red' },
  ];
}

describe('progress bar bands, slots and sizes; gauge center slot', () => {
  it('colours the fill by threshold and adds the xs class', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const a = el.querySelector('#a') as HTMLElement;
    expect(a.style.getPropertyValue('--tng-progress-color')).toBe('green');
    expect(a.classList).toContain('tng-progress-bar--xs');
    f.componentInstance.v.set(65);
    f.detectChanges();
    expect(a.style.getPropertyValue('--tng-progress-color')).toBe('orange');
    f.componentInstance.v.set(999);
    f.detectChanges();
    expect(a.getAttribute('aria-valuenow')).toBe('100');
    expect(a.style.getPropertyValue('--tng-progress-color')).toBe('red');
  });

  it('prints valueText and a label template instead of the percentage', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('#b .tng-progress-bar__label')!.textContent).toBe('4 of 10 GB');
    expect(el.querySelector('#b')!.getAttribute('aria-valuetext')).toBe('4 of 10 GB');
    expect(el.querySelector('#c .tng-progress-bar__label')!.textContent!.trim()).toBe('40/40');
    expect(el.querySelector('#a')!.hasAttribute('aria-valuetext')).toBe(false);
  });

  it('makes a thin meter group', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const m = (f.nativeElement as HTMLElement).querySelector('#m')!;
    expect(m.classList).toContain('tng-meter--xs');
    expect(m.querySelector('.tng-meter__legend')).toBeNull();
  });

  it('draws the gauge center template with value, text and fraction, and keeps width', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('#g .mine')!.textContent).toBe('72|0.72');
    expect(el.querySelector('#g .tng-gauge__label')!.textContent).toBe('Used');
    expect((el.querySelector('#g') as HTMLElement).style.width).toBe('96px');
    expect(el.querySelector('#h .tng-gauge__value')!.textContent).toBe('Good');
  });
});
