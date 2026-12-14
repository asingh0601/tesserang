import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngSparkline } from './sparkline';
import { TngGauge, TngGaugeThreshold } from './gauge';

@Component({
  imports: [TngSparkline, TngGauge],
  template: `
    <tng-sparkline id="a" [data]="data()" [type]="type()" [width]="120" tone="auto" />
    <tng-sparkline id="k" [data]="[1, 3, 2]" [width]="90" interactive />
    <tng-gauge id="g" [value]="value()" [min]="0" [max]="200" unit="%" label="Load" [thresholds]="bands" type="arc" />
  `,
})
class Host {
  data = signal<(number | null)[]>([4, 6, 5, 9, 19]);
  type = signal<'line' | 'area' | 'bar' | 'winloss'>('line');
  value = signal(50);
  bands: TngGaugeThreshold[] = [
    { upTo: 60, color: 'rgb(1, 2, 3)' },
    { upTo: 200, color: 'rgb(9, 9, 9)' },
  ];
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  return f;
}

const el = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement;

describe('sparkline', () => {
  it('summarises the data for assistive technology and picks the up tone', async () => {
    const f = await setup();
    const a = el(f, '#a');
    expect(a.getAttribute('role')).toBe('img');
    expect(a.getAttribute('aria-label')).toBe('Trend of 5 values, from 4 to 19, up 375%');
    expect(a.classList.contains('tng-sparkline--up')).toBe(true);
    expect(a.querySelector('path.tng-sparkline__line')).not.toBeNull();
  });

  it('flips to the down tone and handles bars, win/loss, empty, single and constant data', async () => {
    const f = await setup();
    const h = f.componentInstance;
    h.data.set([9, 5, 2]);
    f.detectChanges();
    expect(el(f, '#a').classList.contains('tng-sparkline--down')).toBe(true);
    h.type.set('bar');
    f.detectChanges();
    expect(el(f, '#a').querySelectorAll('rect').length).toBe(3);
    h.type.set('winloss');
    h.data.set([1, -1, 0, 1]);
    f.detectChanges();
    expect(el(f, '#a').querySelectorAll('.tng-sparkline__bar--win').length).toBe(2);
    expect(el(f, '#a').getAttribute('aria-label')).toBe('4 results: 2 wins, 1 loss, 1 draw');
    h.type.set('line');
    h.data.set([]);
    f.detectChanges();
    expect(el(f, '#a').getAttribute('aria-label')).toBe('No data');
    h.data.set([NaN, null, Number.POSITIVE_INFINITY]);
    f.detectChanges();
    expect(el(f, '#a').getAttribute('aria-label')).toBe('No data');
    h.data.set([7]);
    f.detectChanges();
    expect(el(f, '#a').getAttribute('aria-label')).toBe('Single value: 7');
    expect(el(f, '#a').querySelectorAll('circle').length).toBe(1);
    h.data.set([5, 5, 5, 5]);
    f.detectChanges();
    const d = el(f, '#a path.tng-sparkline__line').getAttribute('d') as string;
    expect(d).not.toContain('NaN');
    expect(new Set(d.match(/ (\d+\.?\d*)/g)).size).toBe(1);
  });

  it('breaks the line at gaps', async () => {
    const f = await setup();
    f.componentInstance.data.set([1, 2, null, 4, 5]);
    f.detectChanges();
    const d = el(f, '#a path.tng-sparkline__line').getAttribute('d') as string;
    expect(d.match(/M/g)?.length).toBe(2);
  });

  it('steps through points with the keyboard when interactive', async () => {
    const f = await setup();
    const k = el(f, '#k');
    expect(k.getAttribute('tabindex')).toBe('0');
    k.dispatchEvent(new Event('focus'));
    f.detectChanges();
    expect(k.querySelector('.tng-sparkline__live')?.textContent).toBe('2');
    k.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    f.detectChanges();
    expect(k.querySelector('.tng-sparkline__live')?.textContent).toBe('1');
    expect(k.querySelector('.tng-sparkline__tip')?.textContent).toBe('1');
    k.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    f.detectChanges();
    expect(k.querySelector('.tng-sparkline__tip')).toBeNull();
  });
});

describe('gauge', () => {
  it('is a meter with value, range and text alternative', async () => {
    const f = await setup();
    const g = el(f, '#g');
    expect(g.getAttribute('role')).toBe('meter');
    expect(g.getAttribute('aria-valuenow')).toBe('50');
    expect(g.getAttribute('aria-valuemin')).toBe('0');
    expect(g.getAttribute('aria-valuemax')).toBe('200');
    expect(g.getAttribute('aria-valuetext')).toBe('50 %, Load');
    expect(g.getAttribute('aria-label')).toBe('Load');
  });

  it('colours by threshold and clamps out-of-range values', async () => {
    const f = await setup();
    const g = el(f, '#g');
    expect(g.style.getPropertyValue('--tng-gauge-color')).toBe('rgb(1, 2, 3)');
    f.componentInstance.value.set(150);
    f.detectChanges();
    expect(g.style.getPropertyValue('--tng-gauge-color')).toBe('rgb(9, 9, 9)');
    f.componentInstance.value.set(900);
    f.detectChanges();
    expect(g.getAttribute('aria-valuenow')).toBe('200');
  });
});

describe('gauge centre text and sub-label', () => {
  it('shows the centre text instead of the value and a separate sub-label', () => {
    TestBed.configureTestingModule({ imports: [TngGauge] });
    const f = TestBed.createComponent(TngGauge);
    f.componentRef.setInput('value', 42);
    f.componentRef.setInput('label', 'Disk');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-gauge__value')?.textContent).toContain('42');
    expect(el.querySelector('.tng-gauge__sub-label')).toBeNull();
    f.componentRef.setInput('centerText', 'Good');
    f.componentRef.setInput('subLabel', 'of 4 GB');
    f.detectChanges();
    expect(el.querySelector('.tng-gauge__value')?.textContent).toBe('Good');
    expect(el.querySelector('.tng-gauge__sub-label')?.textContent).toBe('of 4 GB');
    expect(el.getAttribute('aria-valuetext')).toContain('of 4 GB');
  });
});

describe('gauge ring, names, tone and bare mode', () => {
  const make = (inputs: Record<string, unknown>) => {
    TestBed.configureTestingModule({ imports: [TngGauge] });
    const f = TestBed.createComponent(TngGauge);
    for (const [k, v] of Object.entries(inputs)) f.componentRef.setInput(k, v);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  };

  it('draws a full ring with arc=360', () => {
    const el = make({ type: 'circle', arc: 360, value: 50 });
    const d = el.querySelector('.tng-gauge__track')!.getAttribute('d')!;
    expect(d.match(/A/g)!.length).toBe(2);
  });

  it('ariaLabel and valueText replace the spoken name and value', () => {
    const el = make({ value: 73, label: '73 %', ariaLabel: 'Storage', valueText: '73% used, 4.1 GB free' });
    expect(el.getAttribute('aria-label')).toBe('Storage');
    expect(el.getAttribute('aria-valuetext')).toBe('73% used, 4.1 GB free');
  });

  it('tone colours the fill and showValue=false prints nothing', () => {
    const el = make({ type: 'meter', value: 30, tone: 'danger', showValue: false, label: 'CPU', ariaLabel: 'CPU' });
    expect(el.style.getPropertyValue('--tng-gauge-color')).toContain('--tng-danger');
    expect(el.querySelector('.tng-gauge__value')).toBeNull();
    expect(el.querySelector('.tng-gauge__label')).toBeNull();
  });
});
