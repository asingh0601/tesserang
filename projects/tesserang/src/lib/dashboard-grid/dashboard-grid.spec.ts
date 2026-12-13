import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngDashboardGrid, TngDashboardWidgetDef } from './dashboard-grid';
import { TngDashboardItem } from './dashboard-grid-engine';

@Component({
  imports: [TngDashboardGrid, TngDashboardWidgetDef],
  template: `
    <tng-dashboard-grid #g [(layout)]="layout" [(editing)]="editing" [storageKey]="key" (widgetRemoved)="removed.push($event)">
      <ng-template tngDashboardWidget="a" let-item><b class="content-a">A {{ item.w }}</b></ng-template>
      <ng-template tngDashboardWidget="b">B</ng-template>
    </tng-dashboard-grid>
  `,
})
class Host {
  readonly g = viewChild.required<TngDashboardGrid>('g');
  layout = signal<TngDashboardItem[]>([
    { id: 'a', x: 0, y: 0, w: 4, h: 2, title: 'Alpha' },
    { id: 'b', x: 4, y: 0, w: 4, h: 2, title: 'Beta' },
    { id: 'lock', x: 8, y: 0, w: 4, h: 2, locked: true },
  ]);
  editing = signal(true);
  key = '';
  removed: (string | number)[] = [];
}

const key = (el: Element, k: string, shift = false) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey: shift, bubbles: true, cancelable: true }));
const item = (f: ComponentFixture<Host>, id: string) => f.nativeElement.querySelector(`[data-tng-id="${id}"]`) as HTMLElement;
const style = (el: HTMLElement, v: string) => el.style.getPropertyValue(v);
const live = (f: ComponentFixture<Host>) => (f.nativeElement.querySelector('[role="status"]') as HTMLElement).textContent!.trim();

describe('TngDashboardGrid', () => {
  let f: ComponentFixture<Host>;
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    f = TestBed.createComponent(Host);
    f.detectChanges();
  });

  it('renders widget templates by id and positions them with cell variables', () => {
    expect(f.nativeElement.querySelector('.content-a').textContent).toBe('A 4');
    expect(item(f, 'b').textContent).toContain('B');
    expect(style(item(f, 'b'), '--tng-x')).toBe('4');
    expect(style(item(f, 'b'), '--tng-w')).toBe('4');
  });

  it('falls back to the title when no template matches', () => {
    expect(item(f, 'lock').textContent).toContain('Widget lock');
  });

  it('is read-only until edit mode is on', () => {
    f.componentInstance.editing.set(false);
    f.detectChanges();
    expect(item(f, 'a').getAttribute('tabindex')).toBeNull();
    expect(f.nativeElement.querySelector('.tng-dgrid__tools')).toBeNull();
    key(item(f, 'a'), 'Enter');
    key(item(f, 'a'), 'ArrowRight');
    f.detectChanges();
    expect(f.componentInstance.layout()[0].x).toBe(0);
  });

  it('makes only unlocked widgets focusable and gives no handles to locked ones', () => {
    expect(item(f, 'a').getAttribute('tabindex')).toBe('0');
    expect(item(f, 'lock').getAttribute('tabindex')).toBeNull();
    expect(item(f, 'lock').querySelector('.tng-dgrid__tools')).toBeNull();
    expect(item(f, 'a').querySelectorAll('.tng-dgrid__resize').length).toBe(8);
  });

  it('moves with arrows after Enter and commits on Enter', () => {
    f.componentInstance.layout.set([
      { id: 'a', x: 0, y: 0, w: 4, h: 2, title: 'Alpha' },
      { id: 'b', x: 0, y: 2, w: 4, h: 2, title: 'Beta' },
    ]);
    f.detectChanges();
    const a = item(f, 'a');
    key(a, 'Enter');
    f.detectChanges();
    expect(live(f)).toContain('picked up');
    key(a, 'ArrowDown');
    key(a, 'ArrowDown');
    f.detectChanges();
    expect(f.componentInstance.layout()[0].y).toBe(0); // not committed yet
    expect(style(item(f, 'a'), '--tng-y')).toBe('2'); // but shown at the draft position
    key(a, 'Enter');
    f.detectChanges();
    const out = f.componentInstance.layout();
    expect(out.find((i) => i.id === 'a')!.y).toBe(2);
    expect(out.find((i) => i.id === 'b')!.y).toBe(0);
    expect(live(f)).toContain('placed');
  });

  it('says so when compaction makes a move impossible', () => {
    const a = item(f, 'a');
    key(a, 'Enter');
    key(a, 'ArrowDown');
    f.detectChanges();
    expect(live(f)).toContain('cannot go further');
  });

  it('moves right and pushes the neighbour down; Escape cancels', () => {
    const a = item(f, 'a');
    key(a, 'Enter');
    for (let i = 0; i < 4; i++) key(a, 'ArrowRight');
    f.detectChanges();
    key(a, 'Escape');
    f.detectChanges();
    expect(f.componentInstance.layout().find((i) => i.id === 'a')!.x).toBe(0);
    expect(live(f)).toContain('Cancelled');

    key(a, 'Enter');
    for (let i = 0; i < 4; i++) key(a, 'ArrowRight');
    key(a, 'Enter');
    f.detectChanges();
    const out = f.componentInstance.layout();
    expect(out.find((i) => i.id === 'a')!.x).toBe(4);
    expect(out.find((i) => i.id === 'b')!.y).toBe(2);
  });

  it('resizes with Shift and arrows and pushes the neighbour', () => {
    const a = item(f, 'a');
    key(a, 'Enter');
    key(a, 'ArrowRight', true);
    f.detectChanges();
    expect(live(f)).toContain('5 columns');
    key(a, 'Enter');
    f.detectChanges();
    const out = f.componentInstance.layout();
    expect(out.find((i) => i.id === 'a')!.w).toBe(5);
    expect(out.find((i) => i.id === 'b')!.y).toBe(2);
  });

  it('refuses a resize into a locked widget', () => {
    const b = item(f, 'b');
    key(b, 'Enter');
    key(b, 'ArrowRight', true);
    f.detectChanges();
    expect(live(f)).toContain('cannot go further');
  });

  it('does not walk through a locked widget and says so', () => {
    const b = item(f, 'b');
    key(b, 'Enter');
    for (let i = 0; i < 4; i++) key(b, 'ArrowRight');
    f.detectChanges();
    expect(live(f)).toContain('cannot go further');
  });

  it('ignores keys that come from inside the widget content', () => {
    const inner = item(f, 'a').querySelector('.content-a')!;
    key(inner, 'Enter');
    key(inner, 'ArrowRight');
    f.detectChanges();
    expect(f.componentInstance.layout()[0].x).toBe(0);
  });

  it('adds widgets in free space, refuses duplicates, and removes with an event', () => {
    const g = f.componentInstance.g();
    expect(g.addWidget({ id: 'c', w: 4, h: 2 })).toBe(true);
    f.detectChanges();
    expect(f.componentInstance.layout().length).toBe(4);
    expect(g.addWidget({ id: 'c', w: 4, h: 2 })).toBe(false);
    expect(g.removeWidget('c')).toBe(true);
    expect(g.removeWidget('nope')).toBe(false);
    expect(f.componentInstance.removed).toEqual(['c']);
    expect(f.componentInstance.layout().length).toBe(3);
  });

  it('removes through the remove button', () => {
    (item(f, 'a').querySelector('.tng-dgrid__remove') as HTMLButtonElement).click();
    f.detectChanges();
    expect(item(f, 'a')).toBeNull();
    expect(f.componentInstance.removed).toEqual(['a']);
  });

  it('serializes and restores, repairing bad saved data', () => {
    const g = f.componentInstance.g();
    const json = g.serialize();
    g.restore('{ broken');
    f.detectChanges();
    expect(f.componentInstance.layout()).toEqual([]);
    g.restore(json);
    f.detectChanges();
    expect(f.componentInstance.layout().length).toBe(3);
    g.restore([{ id: 'x', x: -5, y: 'a', w: 0, h: 0 }, null, { id: 'x' }]);
    f.detectChanges();
    expect(f.componentInstance.layout()).toEqual([{ id: 'x', x: 0, y: 0, w: 1, h: 1 }]);
  });

  it('shows a cleaned layout even when the bound data has overlaps, without rewriting the model', () => {
    f.componentInstance.layout.set([
      { id: 'a', x: 0, y: 0, w: 4, h: 2 },
      { id: 'b', x: 0, y: 0, w: 4, h: 2 },
    ]);
    f.detectChanges();
    expect(style(item(f, 'b'), '--tng-y')).toBe('2');
    expect(f.componentInstance.layout()[1].y).toBe(0);
  });

  it('survives an empty layout and a layout with no matching templates', () => {
    f.componentInstance.layout.set([]);
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('[data-tng-id]').length).toBe(0);
    f.componentInstance.layout.set([{ id: 'zzz', x: 0, y: 0, w: 2, h: 2 }]);
    f.detectChanges();
    expect(item(f, 'zzz').textContent).toContain('Widget zzz');
  });

  it('persists to localStorage when a key is set', () => {
    const g = TestBed.createComponent(Host);
    g.componentInstance.key = 'tng-test-dash';
    g.detectChanges();
    g.componentInstance.g().addWidget({ id: 'p', w: 2, h: 2 });
    expect(JSON.parse(localStorage.getItem('tng-test-dash')!).some((i: TngDashboardItem) => i.id === 'p')).toBe(true);
  });

  it('exposes the drag handles with touch-action none via the stylesheet class', () => {
    expect(item(f, 'a').querySelector('.tng-dgrid__grip')).toBeTruthy();
    expect(f.nativeElement.querySelector('.tng-dgrid__sr[role="status"]')).toBeTruthy();
  });
});
