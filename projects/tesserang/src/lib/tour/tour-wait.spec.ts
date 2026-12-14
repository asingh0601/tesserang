import { ApplicationRef, ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, vi } from 'vitest';
import { TngTour, TngTourStep } from './tour';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTour],
  template: `
    <div id="a" style="width: 100px; height: 30px">A</div>
    <tng-tour [steps]="steps()" [(open)]="open" [missingTarget]="'skip'" [waitForTarget]="wait()" (targetsMissing)="missing.push($event.length)" />
  `,
})
class Host {
  open = signal(false);
  wait = signal(1000);
  missing: number[] = [];
  steps = signal<TngTourStep[]>([
    { target: '#a', title: 'First', content: 'A' },
    { target: '#late', title: 'Late', content: 'Appears later' },
  ]);
}

describe('TngTour waitForTarget and targetsMissing', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom has no layout: report a box for every element that is in the document
    vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function (this: Element) {
      return (this.isConnected ? [{}] : []) as unknown as DOMRectList;
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.getElementById('late')?.remove();
    document.querySelectorAll('.tng-tour').forEach((e) => e.remove());
  });

  const setup = () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    return f;
  };
  const addLate = () => {
    const el = document.createElement('div');
    el.id = 'late';
    el.style.cssText = 'width:80px;height:20px';
    el.textContent = 'late';
    document.body.appendChild(el);
  };
  const step = (f: ReturnType<typeof setup>) => {
    f.componentInstance.open.set(true);
    f.detectChanges();
    TestBed.inject(ApplicationRef).tick();
  };
  const count = () => document.querySelectorAll('.tng-tour__dot, .tng-tour__dots > *').length;

  it('waits for a late target and then keeps the step', async () => {
    const f = setup();
    step(f);
    expect(f.componentInstance.missing).toEqual([]); // still waiting: nothing decided yet
    addLate();
    await vi.advanceTimersByTimeAsync(250);
    f.detectChanges();
    TestBed.inject(ApplicationRef).tick();
    expect(f.componentInstance.missing).toEqual([]);
    expect(count()).toBe(2);
  });

  it('gives up after the time and reports what is missing, dropping it with skip', async () => {
    const f = setup();
    f.componentInstance.wait.set(300);
    f.detectChanges();
    step(f);
    await vi.advanceTimersByTimeAsync(500);
    f.detectChanges();
    TestBed.inject(ApplicationRef).tick();
    expect(f.componentInstance.missing).toEqual([1]);
    expect(count()).toBe(1);
  });

  it('does not wait when waitForTarget is 0', async () => {
    const f = setup();
    f.componentInstance.wait.set(0);
    f.detectChanges();
    step(f);
    expect(f.componentInstance.missing).toEqual([1]);
  });
});
