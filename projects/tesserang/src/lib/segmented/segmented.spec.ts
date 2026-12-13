import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngSegmentOption, TngSegmented } from './segmented';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngSegmented],
  template: `<tng-segmented [options]="options()" [(value)]="value" [label]="label()" />`,
})
class Host {
  readonly options = signal<TngSegmentOption<string>[]>([
    { label: 'Day', value: 'day' },
    { label: 'Week', value: 'week' },
    { label: 'Month', value: 'month', disabled: true },
    { label: 'Year', value: 'year' },
  ]);
  readonly value = signal<string | undefined>('week');
  readonly label = signal('View');
}

describe('TngSegmented', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const root = () => fx.nativeElement.querySelector('tng-segmented') as HTMLElement;
    const btns = () => Array.from(root().querySelectorAll('button')) as HTMLButtonElement[];
    const sync = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const key = async (el: Element, k: string) => {
      const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
      el.dispatchEvent(e);
      await sync();
      return e;
    };
    return { fx, host, root, btns, sync, key };
  }

  afterEach(() => document.body.querySelectorAll('tng-segmented').forEach((n) => n.parentElement?.remove()));

  it('renders a radiogroup of radio buttons named by label', async () => {
    const { root, btns } = await render();
    expect(root().getAttribute('role')).toBe('radiogroup');
    expect(root().getAttribute('aria-label')).toBe('View');
    expect(root().classList.contains('tng-segmented')).toBe(true);
    expect(btns().map((b) => b.textContent!.trim())).toEqual(['Day', 'Week', 'Month', 'Year']);
    expect(btns().every((b) => b.getAttribute('role') === 'radio' && b.type === 'button')).toBe(true);
  });

  it('marks only the selected segment with aria-checked and is-on', async () => {
    const { btns } = await render();
    expect(btns().map((b) => b.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false', 'false']);
    expect(btns().map((b) => b.classList.contains('is-on'))).toEqual([false, true, false, false]);
  });

  it('roving tabindex: the selected segment is the single tab stop', async () => {
    const { btns } = await render();
    expect(btns().map((b) => b.tabIndex)).toEqual([-1, 0, -1, -1]);
  });

  it('without a selection the first enabled segment is the tab stop; a selected disabled one is skipped', async () => {
    const { host, btns, sync } = await render();
    host.value.set(undefined);
    await sync();
    expect(btns().map((b) => b.tabIndex)).toEqual([0, -1, -1, -1]);
    host.value.set('month');
    await sync();
    expect(btns().map((b) => b.tabIndex)).toEqual([0, -1, -1, -1]);
  });

  it('clicking a segment updates the two-way value', async () => {
    const { host, btns, sync } = await render();
    btns()[3].click();
    await sync();
    expect(host.value()).toBe('year');
    expect(btns()[3].getAttribute('aria-checked')).toBe('true');
    expect(btns()[1].getAttribute('aria-checked')).toBe('false');
  });

  it('clicking the selected segment keeps it selected', async () => {
    const { host, btns, sync } = await render();
    btns()[1].click();
    await sync();
    expect(host.value()).toBe('week');
  });

  it('a disabled segment is a disabled button and ignores clicks', async () => {
    const { host, btns, sync } = await render();
    expect(btns()[2].disabled).toBe(true);
    btns()[2].click();
    await sync();
    expect(host.value()).toBe('week');
  });

  it('an external value change moves the selection', async () => {
    const { host, btns, sync } = await render();
    host.value.set('day');
    await sync();
    expect(btns()[0].getAttribute('aria-checked')).toBe('true');
    expect(btns()[0].tabIndex).toBe(0);
  });

  describe('keyboard', () => {
    it('ArrowRight and ArrowDown select and focus the next enabled segment, skipping disabled', async () => {
      const { host, btns, key } = await render();
      btns()[1].focus();
      const e = await key(btns()[1], 'ArrowRight');
      expect(e.defaultPrevented).toBe(true);
      expect(host.value()).toBe('year');
      expect(document.activeElement).toBe(btns()[3]);
      await key(btns()[3], 'ArrowDown');
      expect(host.value()).toBe('day'); // wraps
      expect(document.activeElement).toBe(btns()[0]);
    });

    it('ArrowLeft and ArrowUp go back and wrap', async () => {
      const { host, btns, key } = await render();
      btns()[1].focus();
      await key(btns()[1], 'ArrowLeft');
      expect(host.value()).toBe('day');
      await key(btns()[0], 'ArrowUp');
      expect(host.value()).toBe('year');
      expect(document.activeElement).toBe(btns()[3]);
    });

    it('Home and End jump to the first and last enabled segment', async () => {
      const { host, btns, key } = await render();
      await key(btns()[1], 'End');
      expect(host.value()).toBe('year');
      await key(btns()[3], 'Home');
      expect(host.value()).toBe('day');
    });

    it('other keys are not handled', async () => {
      const { host, btns, key } = await render();
      for (const k of ['a', 'Tab', 'PageDown', 'Escape']) {
        const e = await key(btns()[1], k);
        expect(e.defaultPrevented, k).toBe(false);
      }
      expect(host.value()).toBe('week');
    });

    it('Enter and Space are left to the native button click', async () => {
      const { btns, key } = await render();
      expect((await key(btns()[0], 'Enter')).defaultPrevented).toBe(false);
      expect((await key(btns()[0], ' ')).defaultPrevented).toBe(false);
    });
  });

  describe('negative cases', () => {
    it('an empty options list renders no buttons and ignores nothing', async () => {
      const { host, btns, sync } = await render();
      host.options.set([]);
      await sync();
      expect(btns().length).toBe(0);
    });

    it('a value that matches no option selects nothing and keeps a tab stop', async () => {
      const { host, btns, sync } = await render();
      host.value.set('nope');
      await sync();
      expect(btns().every((b) => b.getAttribute('aria-checked') === 'false')).toBe(true);
      expect(btns().filter((b) => b.tabIndex === 0).length).toBe(1);
    });

    it('when every option is disabled arrows and Home do nothing but still do not throw', async () => {
      const { host, btns, sync, key } = await render();
      host.options.set([
        { label: 'A', value: 'a', disabled: true },
        { label: 'B', value: 'b', disabled: true },
      ]);
      host.value.set(undefined);
      await sync();
      expect(btns().every((b) => b.tabIndex === -1)).toBe(true);
      await key(btns()[0], 'ArrowRight');
      await key(btns()[0], 'Home');
      await key(btns()[0], 'End');
      expect(host.value()).toBeUndefined();
    });

    it('a single option with arrows stays on that option', async () => {
      const { host, btns, sync, key } = await render();
      host.options.set([{ label: 'Only', value: 'only' }]);
      await sync();
      await key(btns()[0], 'ArrowRight');
      expect(host.value()).toBe('only');
    });

    it('a null or undefined value or an empty label does not throw', async () => {
      const { host, sync } = await render();
      host.value.set(null as unknown as undefined);
      host.label.set('');
      await expect(sync()).resolves.toBeUndefined();
    });

    it('options replaced while a segment is selected keep the model value untouched', async () => {
      const { host, btns, sync } = await render();
      host.options.set([{ label: 'X', value: 'x' }]);
      await sync();
      expect(host.value()).toBe('week');
      expect(btns().length).toBe(1);
    });

    it('rapid arrow presses end on a defined, enabled option', async () => {
      const { host, btns, key } = await render();
      for (let i = 0; i < 25; i++) await key(document.activeElement ?? btns()[1], 'ArrowRight');
      expect(['day', 'week', 'year']).toContain(host.value());
    });

    it('destroys without throwing', async () => {
      const { fx } = await render();
      expect(() => fx.destroy()).not.toThrow();
    });
  });
});
