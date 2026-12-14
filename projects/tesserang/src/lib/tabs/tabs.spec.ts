import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngTab, TngTabLabel, TngTabs } from './tabs';

interface T {
  value: string | number;
  label: string;
  disabled?: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTabs, TngTab],
  template: `
    <tng-tabs [(value)]="active" (changed)="changes.push($event)">
      @for (t of tabs(); track t.value) {
        <tng-tab [value]="t.value" [label]="t.label" [disabled]="!!t.disabled"><p class="content">content {{ t.value }}</p></tng-tab>
      }
    </tng-tabs>
  `,
})
class Host {
  active = signal<string | number | undefined>(undefined);
  changes: (string | number)[] = [];
  tabs = signal<T[]>([
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma', disabled: true },
    { value: 'd', label: 'Delta' },
  ]);
}

describe('TngTabs', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const btns = (fx: Fx) => Array.from((fx.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('[role=tab]'));
  const panel = (fx: Fx) => (fx.nativeElement as HTMLElement).querySelector('[role=tabpanel]') as HTMLElement | null;
  async function press(fx: Fx, k: string, target?: HTMLElement) {
    const t = target ?? (fx.nativeElement as HTMLElement).querySelector('[role=tablist]')!;
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    t.dispatchEvent(ev);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return ev;
  }

  it('renders a tablist with one tab per child, first tab active by default', async () => {
    const fx = await render();
    expect(btns(fx).map((b) => b.textContent!.trim())).toEqual(['Alpha', 'Beta', 'Gamma', 'Delta']);
    expect((fx.nativeElement as HTMLElement).querySelector('[role=tablist]')!.getAttribute('aria-orientation')).toBe('horizontal');
    expect(btns(fx)[0].getAttribute('aria-selected')).toBe('true');
    expect(btns(fx)[1].getAttribute('aria-selected')).toBe('false');
    expect(panel(fx)!.textContent).toContain('content a');
  });

  it('wires tab, tabpanel, aria-controls, aria-labelledby and roving tabindex', async () => {
    const fx = await render();
    const b = btns(fx);
    expect(b[0].tabIndex).toBe(0);
    expect(b[1].tabIndex).toBe(-1);
    const p = panel(fx)!;
    expect(b[0].getAttribute('aria-controls')).toBe(p.id);
    expect(p.getAttribute('aria-labelledby')).toBe(b[0].id);
    expect(b[1].getAttribute('aria-controls')).toBeNull();
    expect(new Set(b.map((x) => x.id)).size).toBe(4);
  });

  it('only the active panel exists in the DOM', async () => {
    const fx = await render();
    expect((fx.nativeElement as HTMLElement).querySelectorAll('[role=tabpanel]').length).toBe(1);
    expect((fx.nativeElement as HTMLElement).querySelectorAll('.content').length).toBe(1);
  });

  it('click selects a tab, updates the model and emits changed once', async () => {
    const fx = await render();
    btns(fx)[1].click();
    fx.detectChanges();
    expect(fx.componentInstance.active()).toBe('b');
    expect(fx.componentInstance.changes).toEqual(['b']);
    expect(panel(fx)!.textContent).toContain('content b');
    expect(btns(fx)[1].getAttribute('aria-selected')).toBe('true');
    btns(fx)[1].click();
    fx.detectChanges();
    expect(fx.componentInstance.changes).toEqual(['b']);
  });

  it('a bound value selects that tab, and changing it from outside does not emit changed', async () => {
    const fx = await render();
    fx.componentInstance.active.set('d');
    fx.detectChanges();
    expect(panel(fx)!.textContent).toContain('content d');
    expect(fx.componentInstance.changes).toEqual([]);
  });

  it('disabled tab is a disabled button and cannot be selected', async () => {
    const fx = await render();
    expect(btns(fx)[2].disabled).toBe(true);
    btns(fx)[2].click();
    fx.detectChanges();
    expect(fx.componentInstance.changes).toEqual([]);
  });

  it('ArrowRight/ArrowLeft move and skip disabled tabs, wrapping around, and focus the tab', async () => {
    const fx = await render();
    document.body.appendChild(fx.nativeElement);
    await press(fx, 'ArrowRight');
    expect(fx.componentInstance.active()).toBe('b');
    expect(document.activeElement).toBe(btns(fx)[1]);
    await press(fx, 'ArrowRight');
    expect(fx.componentInstance.active()).toBe('d');
    await press(fx, 'ArrowRight');
    expect(fx.componentInstance.active()).toBe('a');
    await press(fx, 'ArrowLeft');
    expect(fx.componentInstance.active()).toBe('d');
    await press(fx, 'ArrowLeft');
    expect(fx.componentInstance.active()).toBe('b');
    fx.nativeElement.remove();
  });

  it('Home and End jump to the first and last enabled tab', async () => {
    const fx = await render();
    const ev = await press(fx, 'End');
    expect(ev.defaultPrevented).toBe(true);
    expect(fx.componentInstance.active()).toBe('d');
    await press(fx, 'Home');
    expect(fx.componentInstance.active()).toBe('a');
  });

  it('Delete, Enter, ArrowDown and letters are not handled', async () => {
    const fx = await render();
    for (const k of ['Delete', 'Enter', 'ArrowDown', 'ArrowUp', 'x', ' ']) {
      const ev = await press(fx, k);
      expect(ev.defaultPrevented, k).toBe(false);
    }
    expect(fx.componentInstance.changes).toEqual([]);
    expect(fx.componentInstance.tabs().length).toBe(4);
  });

  describe('negative cases', () => {
    it('no tabs: empty tablist, no panel, keys do not throw', async () => {
      const fx = await render();
      fx.componentInstance.tabs.set([]);
      fx.detectChanges();
      expect(btns(fx).length).toBe(0);
      expect(panel(fx)).toBeNull();
      await press(fx, 'ArrowRight');
      await press(fx, 'Home');
    });

    it('all tabs disabled: nothing selected, no panel, keys ignored', async () => {
      const fx = await render();
      fx.componentInstance.tabs.set([
        { value: 'a', label: 'A', disabled: true },
        { value: 'b', label: 'B', disabled: true },
      ]);
      fx.detectChanges();
      expect(panel(fx)).toBeNull();
      const ev = await press(fx, 'ArrowRight');
      expect(ev.defaultPrevented).toBe(false);
      expect(fx.componentInstance.changes).toEqual([]);
    });

    it('unknown value falls back to the first enabled tab', async () => {
      const fx = await render();
      fx.componentInstance.active.set('nope');
      fx.detectChanges();
      expect(panel(fx)!.textContent).toContain('content a');
      expect(btns(fx)[0].getAttribute('aria-selected')).toBe('true');
    });

    it('first tab disabled: default selection is the first enabled one', async () => {
      const fx = await render();
      fx.componentInstance.tabs.update((t) => [{ ...t[0], disabled: true }, ...t.slice(1)]);
      fx.detectChanges();
      expect(btns(fx)[1].getAttribute('aria-selected')).toBe('true');
    });

    it('removing the active tab falls back and does not throw', async () => {
      const fx = await render();
      btns(fx)[1].click();
      fx.detectChanges();
      fx.componentInstance.tabs.update((t) => t.filter((x) => x.value !== 'b'));
      fx.detectChanges();
      expect(panel(fx)!.textContent).toContain('content a');
    });

    it('numeric values work and 0 is a valid value', async () => {
      const fx = await render();
      fx.componentInstance.tabs.set([
        { value: 0, label: 'Zero' },
        { value: 1, label: 'One' },
      ]);
      fx.componentInstance.active.set(1);
      fx.detectChanges();
      expect(panel(fx)!.textContent).toContain('content 1');
      fx.componentInstance.active.set(0);
      fx.detectChanges();
      expect(panel(fx)!.textContent).toContain('content 0');
    });

    it('rapid repeated key presses stay consistent (single active tab)', async () => {
      const fx = await render();
      for (let i = 0; i < 101; i++) await press(fx, 'ArrowRight');
      expect(btns(fx).filter((b) => b.getAttribute('aria-selected') === 'true').length).toBe(1);
      expect(btns(fx).filter((b) => b.tabIndex === 0).length).toBe(1);
    });

    it('duplicate values: the first match is shown and nothing throws', async () => {
      const fx = await render();
      fx.componentInstance.tabs.set([
        { value: 'x', label: 'One' },
        { value: 'x', label: 'Two' },
      ]);
      fx.componentInstance.active.set('x');
      expect(() => fx.detectChanges()).not.toThrow();
    });

    it('destroys cleanly', async () => {
      const fx = await render();
      fx.destroy();
    });
  });

  describe('label slot, hidden header, scrolling', () => {
    @Component({
      changeDetection: ChangeDetectionStrategy.Default,
      imports: [TngTabs, TngTab, TngTabLabel],
      template: `
        <tng-tabs [hideHeader]="hide" [value]="val">
          <tng-tab value="a"><ng-template tngTabLabel let-active="active"><i class="ic">*</i>Inbox<b class="cnt">3</b>{{ active }}</ng-template>A</tng-tab>
          <tng-tab value="b" label="Plain">B</tng-tab>
        </tng-tabs>
      `,
    })
    class Slot {
      hide = false;
      val: string | undefined = undefined;
    }
    function mk(hide = false, val?: string) {
      TestBed.configureTestingModule({ imports: [Slot] });
      const fx = TestBed.createComponent(Slot);
      fx.componentInstance.hide = hide;
      fx.componentInstance.val = val;
      fx.detectChanges();
      return fx;
    }

    it('renders a label template with context and keeps label strings working', () => {
      const el = mk().nativeElement as HTMLElement;
      const b = el.querySelectorAll('[role=tab]');
      expect(b[0].querySelector('.ic')).not.toBeNull();
      expect(b[0].querySelector('.cnt')!.textContent).toBe('3');
      expect(b[0].textContent).toContain('true');
      expect(b[1].textContent!.trim()).toBe('Plain');
    });

    it('hideHeader removes the strip but still shows the active panel', () => {
      const el = mk(true, 'b').nativeElement as HTMLElement;
      expect(el.querySelector('[role=tablist]')).toBeNull();
      const p = el.querySelector('[role=tabpanel]')!;
      expect(p.textContent).toContain('B');
      expect(p.getAttribute('aria-labelledby')).toBeNull();
    });

    it('the strip scrolls horizontally without wrapping', () => {
      const el = mk().nativeElement as HTMLElement;
      const st = getComputedStyle(el.querySelector('.tng-tabs__strip')!);
      expect(st.overflowX).toBe('auto');
    });
  });
});
