import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngFilterBar, TngFilterGroup } from './filter-bar';

@Component({
  imports: [TngFilterBar, TngFilterGroup],
  template: `
    <tng-filter-bar [(value)]="value" [showChips]="chips()" [collapseBelow]="collapse()" [compact]="compact()" [activeCount]="given()" label="Case filters" (reset)="resets = resets + 1" (removed)="gone.push($event)">
      <tng-filter-group label="Status" name="status" valueText="Open cases"><select id="s"></select></tng-filter-group>
      <tng-filter-group label="Agency" name="agency" [grow]="true"><input id="a" /></tng-filter-group>
      <tng-filter-group name="dates"><input id="d" /></tng-filter-group>
      <button end type="button" id="e">View</button>
    </tng-filter-bar>
  `,
})
class Host {
  value = signal<Record<string, unknown>>({});
  chips = signal(false);
  collapse = signal(0);
  compact = signal(false);
  given = signal<number | null>(null);
  resets = 0;
  gone: string[] = [];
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
const all = (f: { nativeElement: HTMLElement }, sel: string) => Array.from(f.nativeElement.querySelectorAll(sel)) as HTMLElement[];

describe('TngFilterBar', () => {
  it('is a labelled search landmark and projects groups, labels and the end slot', async () => {
    const f = await setup();
    const bar = q(f, 'tng-filter-bar')!;
    expect(bar.getAttribute('role')).toBe('search');
    expect(bar.getAttribute('aria-label')).toBe('Case filters');
    expect(all(f, '.tng-filter-group__label').map((e) => e.textContent)).toEqual(['Status', 'Agency']);
    const g = q(f, 'tng-filter-group')!;
    expect(g.getAttribute('role')).toBe('group');
    expect(g.getAttribute('aria-labelledby')).toBe(q(f, '.tng-filter-group__label')!.id);
    expect(q(f, '.tng-filter-bar__end #e')).toBeTruthy();
    expect(all(f, 'tng-filter-group')[1].classList.contains('tng-filter-group--grow')).toBe(true);
    expect(all(f, 'tng-filter-group')[2].getAttribute('aria-labelledby')).toBeNull();
  });

  it('no reset button without active filters; counts non-empty entries only', async () => {
    const f = await setup();
    expect(q(f, '.tng-filter-bar__reset')).toBeNull();
    f.componentInstance.value.set({ status: 'open', agency: '', dates: [], flag: false, n: 0 });
    f.detectChanges();
    expect(q(f, '.tng-filter-bar__reset')).toBeTruthy();
    f.componentInstance.value.set({ status: 'open', agency: 'x', dates: ['a'] });
    f.detectChanges();
    const bar = f.debugElement.query((d) => d.nativeElement.tagName === 'TNG-FILTER-BAR').componentInstance as TngFilterBar;
    expect(bar.count()).toBe(3);
  });

  it('activeCount overrides the count', async () => {
    const f = await setup();
    f.componentInstance.given.set(2);
    f.detectChanges();
    expect(q(f, '.tng-filter-bar__reset')).toBeTruthy();
    f.componentInstance.given.set(0);
    f.detectChanges();
    expect(q(f, '.tng-filter-bar__reset')).toBeNull();
  });

  it('Reset empties the value and emits reset', async () => {
    const f = await setup();
    f.componentInstance.value.set({ status: 'open' });
    f.detectChanges();
    (q(f, '.tng-filter-bar__reset') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.value()).toEqual({});
    expect(f.componentInstance.resets).toBe(1);
    expect(q(f, '.tng-filter-bar__reset')).toBeNull();
  });

  it('chips show group label and valueText, fall back to the key and the formatted value, and are removable', async () => {
    const f = await setup();
    f.componentInstance.chips.set(true);
    f.componentInstance.value.set({ status: 'open', dates: { min: 5, max: 9 }, agency: ['A', 'B'], empty: '' });
    f.detectChanges();
    const chips = all(f, '.tng-chip__label').map((e) => e.textContent);
    expect(chips).toEqual(['Status: Open cases', 'dates: 5 - 9', 'Agency: A, B']);
    expect(q(f, '.tng-filter-bar__chips')!.getAttribute('aria-label')).toBe('Active filters');
    (all(f, '.tng-chip__remove')[0] as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.gone).toEqual(['status']);
    expect('status' in f.componentInstance.value()).toBe(false);
    expect(all(f, '.tng-chip').length).toBe(2);
  });

  it('chips are off by default', async () => {
    const f = await setup();
    f.componentInstance.value.set({ status: 'open' });
    f.detectChanges();
    expect(q(f, '.tng-filter-bar__chips')).toBeNull();
  });

  it('collapseBelow folds the groups behind a Filters (n) button that toggles', async () => {
    const f = await setup();
    expect(q(f, '.tng-filter-bar__toggle')).toBeNull();
    f.componentInstance.value.set({ status: 'open', agency: 'x' });
    f.componentInstance.collapse.set(100000);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const toggle = q(f, '.tng-filter-bar__toggle') as HTMLButtonElement;
    expect(toggle).toBeTruthy();
    expect(toggle.textContent).toContain('Filters');
    expect(q(f, '.tng-filter-bar__count')!.textContent).toBe('2');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(q(f, 'tng-filter-bar')!.classList.contains('tng-filter-bar--collapsed')).toBe(true);
    expect(toggle.getAttribute('aria-controls')).toBe(q(f, '.tng-filter-bar__panel')!.id);
    toggle.click();
    f.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(q(f, 'tng-filter-bar')!.classList.contains('tng-filter-bar--collapsed')).toBe(false);
    // the controls stay in the DOM while folded
    expect(q(f, '#s')).toBeTruthy();
  });

  it('collapseBelow does nothing on a wider viewport', async () => {
    const f = await setup();
    f.componentInstance.collapse.set(1);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(q(f, '.tng-filter-bar__toggle')).toBeNull();
  });

  it('compact adds its class', async () => {
    const f = await setup();
    f.componentInstance.compact.set(true);
    f.detectChanges();
    expect(q(f, 'tng-filter-bar')!.classList.contains('tng-filter-bar--compact')).toBe(true);
  });
});
