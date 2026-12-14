import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngStat } from './stat';

@Component({
  imports: [TngStat],
  template: `
    <tng-stat id="plain" label="Revenue" value="$48,200" change="+12.4%" trend="up" />
    <tng-stat id="rich" label="Orders" [value]="1284" [delta]="delta()" [sparkline]="data()" locale="en" />
  `,
})
class Host {
  delta = signal<number | null>(12.46);
  data = signal<number[]>([3, 5, 4, 8, 9]);
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement | null;

describe('stat', () => {
  it('keeps the existing label, value and change behaviour', async () => {
    const f = await setup();
    expect(q(f, '#plain .tng-stat__label')?.textContent).toBe('Revenue');
    expect(q(f, '#plain .tng-stat__value')?.textContent).toBe('$48,200');
    expect(q(f, '#plain .tng-stat__change')?.classList.contains('is-up')).toBe(true);
    expect(q(f, '#plain tng-sparkline')).toBeNull();
    expect(q(f, '#plain .tng-stat__delta')).toBeNull();
  });

  it('shows a trend chip and a sparkline', async () => {
    const f = await setup();
    const chip = q(f, '#rich .tng-stat__delta')!;
    expect(chip.textContent?.trim()).toBe('12.5%');
    expect(chip.classList.contains('is-up')).toBe(true);
    expect(chip.getAttribute('aria-label')).toBe('Up 12.5%');
    const spark = q(f, '#rich tng-sparkline')!;
    expect(spark).toBeTruthy();
    expect(spark.getAttribute('aria-label')).toContain('Trend of 5 values');
  });

  it('turns the chip down for a negative delta and hides it for null', async () => {
    const f = await setup();
    f.componentInstance.delta.set(-3.1);
    f.detectChanges();
    const chip = q(f, '#rich .tng-stat__delta')!;
    expect(chip.classList.contains('is-down')).toBe(true);
    expect(chip.getAttribute('aria-label')).toBe('Down 3.1%');
    f.componentInstance.delta.set(null);
    f.componentInstance.data.set([]);
    f.detectChanges();
    expect(q(f, '#rich .tng-stat__delta')).toBeNull();
    expect(q(f, '#rich tng-sparkline')).toBeNull();
  });

  it('supports tone, note and accent', async () => {
    TestBed.configureTestingModule({ imports: [TngStat] });
    const f = TestBed.createComponent(TngStat);
    f.componentRef.setInput('label', 'Errors');
    f.componentRef.setInput('value', 3);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.className).not.toContain('tng-stat--toned');
    expect(el.querySelector('.tng-stat__note')).toBeNull();
    f.componentRef.setInput('tone', 'danger');
    f.componentRef.setInput('note', 'Updated now');
    f.detectChanges();
    expect(el.classList.contains('tng-stat--danger')).toBe(true);
    expect(el.querySelector('.tng-stat__note')?.textContent).toBe('Updated now');
    f.componentRef.setInput('accent', '#123456');
    f.detectChanges();
    expect(el.classList.contains('tng-stat--accented')).toBe(true);
    expect(el.style.getPropertyValue('--tng-stat-accent')).toBe('#123456');
  });
});
