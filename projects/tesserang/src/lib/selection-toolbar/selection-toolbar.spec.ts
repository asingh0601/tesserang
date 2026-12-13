import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngSelectionToolbar } from './selection-toolbar';

@Component({
  imports: [TngSelectionToolbar],
  template: `
    <tng-selection-toolbar [count]="count()" [total]="total()" [position]="position()" [inline]="inline()" (selectAll)="all = all + 1" (clear)="cleared = cleared + 1">
      <button type="button" class="act">Delete</button>
    </tng-selection-toolbar>
  `,
})
class Host {
  count = signal(0);
  total = signal<number | null>(10);
  position = signal<'top' | 'bottom'>('bottom');
  inline = signal(false);
  all = 0;
  cleared = 0;
}

describe('TngSelectionToolbar', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    return { f, root, host: f.componentInstance, bar: () => root.querySelector('.tng-selection-toolbar__bar') as HTMLElement };
  }
  async function set(f: { detectChanges(): void; whenStable(): Promise<unknown> }, fn: () => void) {
    fn();
    f.detectChanges();
    await f.whenStable();
  }

  it('is hidden and inert with nothing selected, shown with a count otherwise', async () => {
    const { f, host, root, bar } = await render();
    expect(root.querySelector('.tng-selection-toolbar--visible')).toBeNull();
    expect(bar().hasAttribute('inert')).toBe(true);
    await set(f, () => host.count.set(3));
    expect(root.querySelector('.tng-selection-toolbar--visible')).not.toBeNull();
    expect(bar().hasAttribute('inert')).toBe(false);
    expect(root.querySelector('.tng-selection-toolbar__count')!.textContent).toBe('3 selected');
  });

  it('stays hidden for a negative, NaN or null count and a junk total', async () => {
    const { f, host, root } = await render();
    for (const bad of [-3, NaN, null as unknown as number, undefined as unknown as number]) {
      await set(f, () => host.count.set(bad));
      expect(root.querySelector('.tng-selection-toolbar--visible')).toBeNull();
    }
    await set(f, () => {
      host.count.set(2);
      host.total.set(NaN);
    });
    expect(root.querySelector('.tng-selection-toolbar--visible')).not.toBeNull();
    expect(root.textContent).not.toContain('Select all');
  });

  it('announces the count in a live region', async () => {
    const { f, host, root } = await render();
    const live = root.querySelector('[role="status"]') as HTMLElement;
    expect(live.textContent).toBe('');
    await set(f, () => host.count.set(2));
    expect(live.textContent).toBe('2 selected');
    expect(live.getAttribute('aria-live')).toBe('polite');
  });

  it('offers select all only while the total is larger, and emits', async () => {
    const { f, host, root } = await render();
    await set(f, () => host.count.set(3));
    const btns = root.querySelectorAll<HTMLButtonElement>('.tng-selection-toolbar__btn');
    expect(btns.length).toBe(2);
    expect(btns[0].textContent).toContain('Select all 10');
    btns[0].click();
    expect(host.all).toBe(1);
    await set(f, () => host.count.set(10));
    expect(root.querySelectorAll('.tng-selection-toolbar__btn').length).toBe(1);
  });

  it('emits clear from the button and from Escape inside the bar', async () => {
    const { f, host, root } = await render();
    await set(f, () => host.count.set(1));
    (root.querySelector('.tng-selection-toolbar__btn--clear') as HTMLButtonElement).click();
    expect(host.cleared).toBe(1);
    (root.querySelector('.act') as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(host.cleared).toBe(2);
  });

  it('does not clear on Escape when nothing is selected', async () => {
    const { root, host } = await render();
    (root.querySelector('.act') as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(host.cleared).toBe(0);
  });

  it('sticks to the chosen edge or stays inline', async () => {
    const { f, host, root } = await render();
    expect(root.querySelector('.tng-selection-toolbar--bottom')).not.toBeNull();
    await set(f, () => host.position.set('top'));
    expect(root.querySelector('.tng-selection-toolbar--top')).not.toBeNull();
    await set(f, () => host.inline.set(true));
    expect(root.querySelector('.tng-selection-toolbar--inline')).not.toBeNull();
    expect(root.querySelector('.tng-selection-toolbar--top')).toBeNull();
  });

  it('projects the actions', async () => {
    const { root } = await render();
    expect(root.querySelector('.tng-selection-toolbar__actions .act')).not.toBeNull();
  });
});
