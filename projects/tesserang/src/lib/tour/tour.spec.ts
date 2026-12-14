import { ApplicationRef, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngTour, TngTourStep, tngTourCutoutPath, tngTourPlace } from './tour';

describe('tngTourPlace', () => {
  const card = { width: 300, height: 150 };
  const vp = { width: 1000, height: 800 };

  it('puts the card below the target on auto and centres the arrow on it', () => {
    const r = tngTourPlace({ left: 400, top: 100, width: 100, height: 40 }, card, vp);
    expect(r.placement).toBe('bottom');
    expect(r.top).toBe(100 + 40 + 14);
    expect(r.left).toBe(450 - 150);
    expect(r.arrow).toBe(150);
  });

  it('flips to the opposite side when the wanted one has no room', () => {
    const r = tngTourPlace({ left: 400, top: 700, width: 100, height: 40 }, card, vp, 'bottom');
    expect(r.placement).toBe('top');
    expect(r.top).toBe(700 - 14 - 150);
  });

  it('keeps the card inside the viewport and moves the arrow with the target', () => {
    const r = tngTourPlace({ left: 0, top: 100, width: 40, height: 40 }, card, vp, 'bottom');
    expect(r.left).toBe(8);
    expect(r.arrow).toBe(18);
  });

  it('uses a side placement and centres the card on the target', () => {
    const r = tngTourPlace({ left: 100, top: 300, width: 100, height: 100 }, card, vp, 'right');
    expect(r.placement).toBe('right');
    expect(r.left).toBe(100 + 100 + 14);
    expect(r.top).toBe(350 - 75);
  });

  it('centres without a target and when nothing fits', () => {
    expect(tngTourPlace(null, card, vp).placement).toBe('center');
    const big = tngTourPlace({ left: 0, top: 0, width: 1000, height: 800 }, card, vp);
    expect(big.placement).toBe('center');
    expect(big.left).toBe(350);
  });
});

describe('tngTourCutoutPath', () => {
  it('is the whole viewport without a hole and adds a second subpath with one', () => {
    expect(tngTourCutoutPath(100, 50, null)).toBe('M0 0H100V50H0Z');
    const p = tngTourCutoutPath(100, 50, { left: 10, top: 10, width: 20, height: 20 });
    expect(p.startsWith('M0 0H100V50H0Z')).toBe(true);
    expect((p.match(/M/g) ?? []).length).toBe(2);
  });
});

@Component({
  imports: [TngTour],
  template: `
    <button id="opener" type="button">Opener</button>
    <div id="a" style="width: 100px; height: 30px">A</div>
    <div id="b" style="width: 100px; height: 30px">B</div>
    <tng-tour
      [steps]="steps()"
      [(open)]="open"
      [step]="step()"
      [missingTarget]="missing()"
      (finished)="events.push('finished')"
      (skipped)="events.push('skipped' + $event)"
      (stepChange)="step.set($event); events.push('step' + $event)"
    />
  `,
})
class Host {
  open = signal(false);
  step = signal(0);
  missing = signal<'center' | 'skip'>('center');
  events: string[] = [];
  steps = signal<TngTourStep[]>([
    { target: '#a', title: 'First', content: 'About A' },
    { target: '#nope', title: 'Second', content: 'No such element' },
    { target: '#b', title: 'Third', content: 'About B', nextLabel: 'Finish up' },
  ]);
}

describe('TngTour', () => {
  async function render(missing: 'center' | 'skip' = 'center') {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.componentInstance.missing.set(missing);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  async function open(f: Awaited<ReturnType<typeof render>>) {
    (document.getElementById('opener') as HTMLElement).focus();
    f.componentInstance.open.set(true);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    TestBed.inject(ApplicationRef).tick(); // runs the after-render hooks that place the card
  }
  const card = () => document.querySelector('.tng-tour__card') as HTMLElement | null;
  const title = () => document.querySelector('.tng-tour__title')?.textContent;
  const click = (label: string) =>
    (Array.from(document.querySelectorAll<HTMLButtonElement>('.tng-tour__btn')).find((b) => b.textContent?.trim() === label) as HTMLElement).click();

  // jsdom has no layout, so every element looks hidden; pretend the page is laid out.
  beforeEach(() => vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList));
  afterEach(() => {
    vi.restoreAllMocks();
    document.querySelectorAll('.tng-tour').forEach((e) => e.remove());
  });

  it('shows nothing while closed and a dialog with the step when open', async () => {
    const f = await render();
    expect(card()).toBeNull();
    await open(f);
    expect(card()?.getAttribute('role')).toBe('dialog');
    expect(title()).toBe('First');
    expect(document.querySelector('.tng-tour__progress')?.textContent).toContain('Step 1 of 3');
    expect(document.querySelector('[aria-live=polite]')?.textContent).toContain('First');
    expect(document.querySelectorAll('.tng-tour__dots li').length).toBe(3);
  });

  it('moves with Next and Back, updates the step model and emits stepChange', async () => {
    const f = await render();
    await open(f);
    click('Next');
    f.detectChanges();
    expect(f.componentInstance.step()).toBe(1);
    expect(title()).toBe('Second');
    click('Back');
    f.detectChanges();
    expect(f.componentInstance.step()).toBe(0);
    expect(f.componentInstance.events).toEqual(['step1', 'step0']);
  });

  it('shows a missing target centred by default', async () => {
    const f = await render();
    await open(f);
    click('Next');
    f.detectChanges();
    await f.whenStable();
    expect(card()?.getAttribute('data-placement')).toBe('center');
  });

  it('skips a missing target when told to, in both directions', async () => {
    const f = await render('skip');
    await open(f);
    click('Next');
    f.detectChanges();
    expect(title()).toBe('Third');
    // the unavailable step is dropped when the tour opens, so the index counts only the shown steps
    expect(f.componentInstance.step()).toBe(1);
    click('Back');
    f.detectChanges();
    expect(title()).toBe('First');
  });

  it('finishes on the last step with its own label and closes', async () => {
    const f = await render('skip');
    await open(f);
    click('Next');
    f.detectChanges();
    click('Finish up');
    f.detectChanges();
    expect(f.componentInstance.events).toContain('finished');
    expect(f.componentInstance.open()).toBe(false);
    expect(card()).toBeNull();
  });

  it('Skip and Escape close and report the step; focus returns to the opener', async () => {
    const f = await render();
    await open(f);
    expect(document.activeElement).toBe(card());
    click('Skip');
    f.detectChanges();
    expect(f.componentInstance.events).toEqual(['skipped0']);
    expect(document.activeElement?.id).toBe('opener');

    await open(f);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(false);
    expect(f.componentInstance.events).toEqual(['skipped0', 'skipped0']);
  });

  it('arrow keys navigate from the card', async () => {
    const f = await render();
    await open(f);
    card()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    f.detectChanges();
    expect(f.componentInstance.step()).toBe(1);
    card()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
    f.detectChanges();
    expect(f.componentInstance.step()).toBe(0);
  });

  it('closes on a mask click only when enabled', async () => {
    const f = await render();
    await open(f);
    (document.querySelector('.tng-tour__dim') as SVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(true);
  });
});

@Component({
  imports: [TngTour],
  template: `
    <div class="twin" id="hidden-twin" style="display: none">hidden</div>
    <div class="twin" id="shown-twin" style="width: 100px; height: 30px">shown</div>
    <tng-tour [steps]="steps()" [(open)]="open" [progress]="progress()" [sheetBelow]="sheetBelow()" [storageKey]="key()" [missingTarget]="'skip'" (finished)="done = done + 1" />
  `,
})
class Host2 {
  open = signal(false);
  progress = signal<'both' | 'dots' | 'text' | 'none'>('both');
  sheetBelow = signal(640);
  key = signal('');
  done = 0;
  allowed = true;
  steps = signal<TngTourStep[]>([
    { title: 'Welcome', content: 'Hi', icon: 'search' },
    { target: '.twin', title: 'Twin', content: 'First visible match' },
    { target: '#absent', title: 'Absent', content: 'Not on the page' },
    { title: 'Admin', content: 'Role only', when: () => this.allowed },
    { title: 'Bye', content: 'Done' },
  ]);
}

describe('TngTour options', () => {
  async function render2(setup?: (h: Host2) => void) {
    TestBed.configureTestingModule({ imports: [Host2] });
    const f = TestBed.createComponent(Host2);
    setup?.(f.componentInstance);
    f.detectChanges();
    await f.whenStable();
    f.componentInstance.open.set(true);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    TestBed.inject(ApplicationRef).tick();
    return f;
  }
  const q = (s: string) => document.querySelector(s) as HTMLElement | null;

  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function (this: Element) {
      return (this.id === 'hidden-twin' ? [] : [{}]) as unknown as DOMRectList;
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    document.querySelectorAll('.tng-tour').forEach((e) => e.remove());
  });

  it('draws the step icon and counts only the steps that remain after the availability filter', async () => {
    const f = await render2((h) => (h.allowed = false));
    expect(q('.tng-tour__icon')).not.toBeNull();
    // Absent target skipped, role-only step left out: Welcome, Twin, Bye
    expect(q('.tng-tour__progress')?.textContent).toContain('Step 1 of 3');
    expect(document.querySelectorAll('.tng-tour__dots li').length).toBe(3);
    f.componentInstance.open.set(false);
  });

  it('highlights the first visible match of a selector', async () => {
    const f = await render2();
    TestBed.inject(ApplicationRef).tick();
    (document.querySelectorAll('.tng-tour__btn--primary')[0] as HTMLElement).click();
    f.detectChanges();
    expect(q('.tng-tour__title')?.textContent).toBe('Twin');
    expect(q('.tng-tour__ring')).not.toBeNull();
  });

  it('shows only the chosen progress indicators', async () => {
    const f = await render2((h) => h.progress.set('dots'));
    expect(q('.tng-tour__progress')).toBeNull();
    expect(q('.tng-tour__dots')).not.toBeNull();
    f.componentInstance.progress.set('text');
    f.detectChanges();
    expect(q('.tng-tour__progress')).not.toBeNull();
    expect(q('.tng-tour__dots')).toBeNull();
  });

  it('becomes a sheet below the breakpoint and a placed card otherwise', async () => {
    const wide = await render2((h) => h.sheetBelow.set(1)); // the window is never narrower than 1px
    expect(q('.tng-tour__card')?.getAttribute('data-placement')).toBe('center');
    wide.componentInstance.open.set(false);
    wide.detectChanges();
    TestBed.resetTestingModule();
    document.querySelectorAll('.tng-tour').forEach((e) => e.remove());
    await render2((h) => h.sheetBelow.set(100000));
    expect(q('.tng-tour__card')?.getAttribute('data-placement')).toBe('sheet-bottom');
    expect(q('.tng-tour__card')?.style.left).toBe('');
  });

  it('remembers a finished tour under storageKey and hasSeen / reset read and clear it', async () => {
    const f = await render2((h) => h.key.set('tour_seen_1'));
    expect(TngTour.hasSeen('tour_seen_1')).toBe(false);
    for (let i = 0; i < 4; i++) {
      (q('.tng-tour__btn--primary') as HTMLElement).click();
      f.detectChanges();
    }
    (q('.tng-tour__btn--primary') as HTMLElement)?.click();
    f.detectChanges();
    expect(f.componentInstance.done).toBe(1);
    expect(TngTour.hasSeen('tour_seen_1')).toBe(true);
    TngTour.reset('tour_seen_1');
    expect(TngTour.hasSeen('tour_seen_1')).toBe(false);
  });
});
