import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngStep, TngStepper } from './stepper';

@Component({
  imports: [TngStepper, TngStep],
  template: `
    <tng-stepper [(value)]="active" [hidePanels]="hide()" [showProgress]="progress()" [progressLabel]="label()" [compactBelow]="compact()" [orientation]="orientation()">
      <tng-step value="a" label="One" [done]="true"><p class="pa">A</p></tng-step>
      <tng-step value="b" label="Two" [warning]="warn()" [invalid]="bad()"><p class="pb">B</p></tng-step>
      <tng-step value="c" label="Three" [invalid]="invalid()"><p class="pc">C</p></tng-step>
    </tng-stepper>
  `,
})
class Host {
  active = signal<string | number | undefined>('b');
  hide = signal(false);
  progress = signal(false);
  label = signal('Step {current} of {total}');
  compact = signal(0);
  warn = signal(false);
  invalid = signal(false);
  bad = signal(false);
  orientation = signal<'horizontal' | 'vertical'>('horizontal');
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

describe('stepper extras', () => {
  it('a step flagged done shows the check even when out of order (existing done input)', async () => {
    const f = await setup();
    expect(q(f, '.tng-stepper__item--done')).toBeTruthy();
  });

  it('warning marks the step with its own class, a "!" and a screen reader hint', async () => {
    const f = await setup();
    expect(q(f, '.tng-stepper__item--warning')).toBeNull();
    f.componentInstance.warn.set(true);
    f.detectChanges();
    const item = q(f, '.tng-stepper__item--warning')!;
    expect(item).toBeTruthy();
    expect(item.textContent).toContain('needs attention');
    expect(item.querySelector('.tng-stepper__marker svg')).toBeTruthy();
  });

  it('an error wins over a warning', async () => {
    const f = await setup();
    f.componentInstance.warn.set(true);
    f.componentInstance.bad.set(true);
    f.detectChanges();
    expect(q(f, '.tng-stepper__item--warning')).toBeNull();
    expect(q(f, '.tng-stepper__item--invalid')).toBeTruthy();
  });

  it('hidePanels draws only the headers, horizontal and vertical', async () => {
    const f = await setup();
    expect(q(f, '.pb')).toBeTruthy();
    f.componentInstance.hide.set(true);
    f.detectChanges();
    expect(q(f, '.tng-stepper__panel')).toBeNull();
    expect(q(f, '.pb')).toBeNull();
    f.componentInstance.hide.set(false);
    f.componentInstance.orientation.set('vertical');
    f.detectChanges();
    expect(q(f, '.pb')).toBeTruthy();
    f.componentInstance.hide.set(true);
    f.detectChanges();
    expect(q(f, '.pb')).toBeNull();
  });

  it('showProgress draws "Step 2 of 3" and a bar, with a custom label', async () => {
    const f = await setup();
    expect(q(f, '.tng-stepper__progress')).toBeNull();
    f.componentInstance.progress.set(true);
    f.detectChanges();
    expect(q(f, '.tng-stepper__progress-text')!.textContent).toBe('Step 2 of 3');
    const bar = q(f, '.tng-stepper__progress')!;
    expect(bar.getAttribute('role')).toBe('progressbar');
    expect(bar.getAttribute('aria-valuenow')).toBe('2');
    expect(bar.getAttribute('aria-valuemax')).toBe('3');
    expect(q(f, '.tng-stepper__progress-fill')!.style.width).toBe('66.6667%');
    f.componentInstance.label.set('Paso {current} de {total}');
    f.detectChanges();
    expect(q(f, '.tng-stepper__progress-text')!.textContent).toBe('Paso 2 de 3');
    f.componentInstance.active.set('c');
    f.detectChanges();
    expect(q(f, '.tng-stepper__progress-text')!.textContent).toBe('Paso 3 de 3');
  });

  it('compactBelow adds the compact class while the viewport is narrower, never for vertical', async () => {
    const f = await setup();
    const root = q(f, 'tng-stepper')!;
    expect(root.classList.contains('tng-stepper--compact')).toBe(false);
    f.componentInstance.compact.set(100000);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(root.classList.contains('tng-stepper--compact')).toBe(true);
    f.componentInstance.orientation.set('vertical');
    f.detectChanges();
    expect(root.classList.contains('tng-stepper--compact')).toBe(false);
    f.componentInstance.orientation.set('horizontal');
    f.componentInstance.compact.set(1);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(root.classList.contains('tng-stepper--compact')).toBe(false);
  });
});
