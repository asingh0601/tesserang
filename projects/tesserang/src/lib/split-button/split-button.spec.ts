import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngSplitButton } from './split-button';
import { TngMenuItem } from '../menu/menu';

@Component({
  imports: [TngSplitButton],
  template: `<tng-split-button label="Save" [items]="items" [disabled]="off()" (clicked)="clicks = clicks + 1" />`,
})
class Host {
  clicks = 0;
  off = signal(false);
  chosen = '';
  items: TngMenuItem[] = [
    { label: 'Save as draft', command: () => (this.chosen = 'draft') },
    { separator: true },
    { label: 'Save and close', command: () => (this.chosen = 'close') },
  ];
}

describe('TngSplitButton', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const trigger = (f: { nativeElement: HTMLElement }) => f.nativeElement.querySelector('.tng-split-button__trigger') as HTMLButtonElement;
  const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    f.detectChanges();
    await f.whenStable();
    await new Promise((r) => setTimeout(r));
    f.detectChanges();
  };

  it('emits clicked from the primary button only', async () => {
    const f = await render();
    (f.nativeElement.querySelector('.tng-split-button__main') as HTMLButtonElement).click();
    expect(f.componentInstance.clicks).toBe(1);
    expect(document.querySelector('[role=menu]')).toBeNull();
  });

  it('exposes menu semantics on the trigger', async () => {
    const f = await render();
    const t = trigger(f);
    expect(t.getAttribute('aria-haspopup')).toBe('menu');
    expect(t.getAttribute('aria-expanded')).toBe('false');
    expect(t.getAttribute('aria-label')).toBe('More actions');
  });

  it('opens with ArrowDown, runs an item and closes', async () => {
    const f = await render();
    const t = trigger(f);
    t.focus();
    t.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    await settle(f);
    expect(t.getAttribute('aria-expanded')).toBe('true');
    const items = document.querySelectorAll<HTMLElement>('.tng-overlay-pane [role=menuitem]');
    expect(items.length).toBe(2);
    items[1].click();
    await settle(f);
    expect(f.componentInstance.chosen).toBe('close');
    expect(t.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('.tng-overlay-pane')).toBeNull();
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    const f = await render();
    const t = trigger(f);
    t.focus();
    t.click();
    await settle(f);
    expect(t.getAttribute('aria-expanded')).toBe('true');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle(f);
    expect(t.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(t);
  });

  it('does nothing when disabled', async () => {
    const f = await render();
    f.componentInstance.off.set(true);
    f.detectChanges();
    await f.whenStable();
    const t = trigger(f);
    expect(t.disabled).toBe(true);
    t.click();
    await settle(f);
    expect(document.querySelector('.tng-overlay-pane')).toBeNull();
  });
});
