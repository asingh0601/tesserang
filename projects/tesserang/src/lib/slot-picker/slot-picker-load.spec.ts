import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { TngSlotPicker, TngSlotVisibleRange } from './slot-picker';

@Component({
  imports: [TngSlotPicker],
  template: `
    <tng-slot-picker
      view="month"
      [naive]="true"
      now="2026-12-14T08:00"
      [loading]="loading()"
      [error]="error()"
      [disablePast]="false"
      [slots]="[]"
      (visibleRangeChange)="ranges.push($event)"
      (retry)="retries = retries + 1"
    />
  `,
})
class Host {
  loading = signal(false);
  error = signal<string | boolean>(false);
  ranges: TngSlotVisibleRange[] = [];
  retries = 0;
}

@Component({
  imports: [TngSlotPicker],
  template: `
    <tng-slot-picker [naive]="true" now="2026-12-14T08:00" [error]="true" [slots]="[]">
      <ng-template #error let-e let-retry="retry"><span class="mine">custom {{ e }}</span><button class="again" (click)="retry()">go</button></ng-template>
    </tng-slot-picker>
  `,
})
class CustomErr {}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const q = (f: { nativeElement: unknown }, s: string) => (f.nativeElement as HTMLElement).querySelector(s) as HTMLElement | null;

describe('TngSlotPicker visible range, loading and error', () => {
  it('emits the visible range once on first render', async () => {
    const f = await setup();
    const r = f.componentInstance.ranges;
    expect(r.length).toBe(1);
    expect(r[0].view).toBe('month');
    expect(r[0].anchor).toBe('2026-12');
    expect(r[0].start <= '2026-12-01').toBe(true);
    expect(r[0].end >= '2026-12-31').toBe(true);
  });

  it('emits again when the month changes, not on unrelated changes', async () => {
    const f = await setup();
    (q(f, '.tng-slots__navbtn:last-of-type') as HTMLElement).click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const r = f.componentInstance.ranges;
    expect(r.length).toBe(2);
    expect(r[1].anchor).toBe('2027-01');
    f.componentInstance.loading.set(true);
    f.detectChanges();
    expect(f.componentInstance.ranges.length).toBe(2);
  });

  it('loading shows the loading text and marks the host busy', async () => {
    const f = await setup();
    f.componentInstance.loading.set(true);
    f.detectChanges();
    expect(q(f, '.tng-slots__loading')?.textContent).toContain('Loading times');
    expect(q(f, 'tng-slot-picker')?.getAttribute('aria-busy')).toBe('true');
    expect(q(f, '.tng-slots__retry')).toBeNull();
  });

  it('error true shows the default message and a Retry button that emits retry', async () => {
    const f = await setup();
    f.componentInstance.error.set(true);
    f.detectChanges();
    expect(q(f, '.tng-slots__error')?.textContent).toContain('Could not load times.');
    q(f, '.tng-slots__retry')!.click();
    expect(f.componentInstance.retries).toBe(1);
  });

  it('error as a string shows that text; loading wins over error', async () => {
    const f = await setup();
    f.componentInstance.error.set('Server down');
    f.detectChanges();
    expect(q(f, '.tng-slots__error')?.textContent).toContain('Server down');
    f.componentInstance.loading.set(true);
    f.detectChanges();
    expect(q(f, '.tng-slots__error')).toBeNull();
  });

  it('without error or loading the normal empty text shows', async () => {
    const f = await setup();
    expect(q(f, '.tng-slots__error')).toBeNull();
    expect(q(f, '.tng-slots__empty')?.textContent).toContain('No times');
  });

  it('an #error template replaces the default and can call retry', async () => {
    TestBed.configureTestingModule({ imports: [CustomErr] });
    const f = TestBed.createComponent(CustomErr);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(q(f, '.mine')?.textContent).toBe('custom true');
    expect(q(f, '.tng-slots__retry')).toBeNull();
    expect(() => q(f, '.again')!.click()).not.toThrow();
  });
});
