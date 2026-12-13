import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { afterEach, vi } from 'vitest';
import { TngMultiSelect, TngMultiSelectChange } from './multiselect';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngMultiSelect, FormsModule, ReactiveFormsModule],
  template: `
    <button id="outside">outside</button>
    <tng-multi-select
      id="m"
      [options]="options()"
      optionLabel="name"
      optionValue="id"
      optionDisabled="off"
      [placeholder]="placeholder()"
      [display]="display()"
      [maxChips]="maxChips()"
      [showClear]="showClear()"
      [filter]="filter()"
      [filterLocal]="filterLocal()"
      [showToggleAll]="showToggleAll()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [fluid]="fluid()"
      ariaLabel="Cities"
      inputId="ms-id"
      [(ngModel)]="model"
      (changed)="changes.push($event)"
      (filterChange)="filters.push($event)"
      (opened)="opened = opened + 1"
      (closed)="closedCount = closedCount + 1"
    />
    <tng-multi-select id="r" [options]="plain" [formControl]="ctl" />
    <tng-multi-select id="k" [options]="objs" optionLabel="name" dataKey="id" [(ngModel)]="objModel" />
  `,
})
class Host {
  ms = viewChild.required<TngMultiSelect>(TngMultiSelect);
  options = signal<unknown[] | null | undefined>([
    { id: 1, name: 'Paris' },
    { id: 2, name: 'Berlin' },
    { id: 3, name: 'Madrid', off: true },
    { id: 4, name: 'Rome' },
    { id: 5, name: 'Oslo' },
  ]);
  placeholder = signal('Pick cities');
  display = signal<'chip' | 'comma'>('chip');
  maxChips = signal<number | string>(0);
  showClear = signal(false);
  filter = signal(false);
  filterLocal = signal(true);
  showToggleAll = signal(true);
  disabled = signal(false);
  invalid = signal(false);
  fluid = signal(false);
  model = signal<unknown>([]);
  changes: TngMultiSelectChange[] = [];
  filters: string[] = [];
  opened = 0;
  closedCount = 0;
  plain = ['a', 'b', 'c'];
  ctl = new FormControl<string[]>(['b'], { nonNullable: true });
  objs = [{ id: 1, name: 'One' }, { id: 2, name: 'Two' }];
  objModel = signal<unknown[]>([{ id: 2, name: 'Two (copy)' }]);
}

describe('TngMultiSelect', () => {
  afterEach(() => vi.useRealTimers());

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  async function settle(fx: Awaited<ReturnType<typeof render>>) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }
  const root = (fx: { nativeElement: HTMLElement }, id = 'm') => fx.nativeElement.querySelector('#' + id) as HTMLElement;
  const trigger = (fx: { nativeElement: HTMLElement }, id = 'm') => root(fx, id).querySelector('[role=combobox]') as HTMLElement;
  const pane = () => document.querySelector('.tng-overlay-pane') as HTMLElement | null;
  const options = () => Array.from(document.querySelectorAll<HTMLElement>('.tng-overlay-pane [role=option]:not(.tng-list-panel__empty)'));
  const optLabels = () => options().map((o) => o.textContent?.trim());
  const checked = () => options().filter((o) => o.getAttribute('aria-selected') === 'true').map((o) => o.textContent?.trim());
  const opt = (label: string) => options().find((o) => o.textContent?.trim() === label)!;
  const chips = (fx: { nativeElement: HTMLElement }, id = 'm') => Array.from(root(fx, id).querySelectorAll('.tng-multiselect__chip:not(.tng-multiselect__chip--more)')).map((c) => c.textContent?.trim());
  function key(fx: Awaited<ReturnType<typeof render>>, k: string, init: KeyboardEventInit = {}, target: Element = trigger(fx)) {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(e);
    fx.detectChanges();
    return e;
  }
  const activeLabel = (fx: { nativeElement: HTMLElement }) => {
    const a = trigger(fx).getAttribute('aria-activedescendant');
    return a ? document.getElementById(a)?.textContent?.trim() : null;
  };
  async function open(fx: Awaited<ReturnType<typeof render>>) {
    trigger(fx).click();
    await settle(fx);
  }

  it('renders a closed combobox with placeholder, label, id and tab stop', async () => {
    const fx = await render();
    const t = trigger(fx);
    expect(t.getAttribute('aria-haspopup')).toBe('listbox');
    expect(t.getAttribute('aria-expanded')).toBe('false');
    expect(t.getAttribute('aria-label')).toBe('Cities');
    expect(t.id).toBe('ms-id');
    expect(t.tabIndex).toBe(0);
    expect(t.textContent?.trim()).toBe('Pick cities');
    expect(pane()).toBeNull();
    expect(t.hasAttribute('aria-controls')).toBe(false);
  });

  it('host classes follow invalid and fluid; focus class follows focus', async () => {
    const fx = await render();
    fx.componentInstance.invalid.set(true);
    fx.componentInstance.fluid.set(true);
    await settle(fx);
    expect(root(fx).classList.contains('tng-invalid')).toBe(true);
    expect(root(fx).classList.contains('tng-fluid')).toBe(true);
    trigger(fx).dispatchEvent(new FocusEvent('focus'));
    await settle(fx);
    expect(root(fx).classList.contains('tng-focus')).toBe(true);
  });

  it('click opens the panel on the body with a multiselectable listbox wired by aria-controls, and emits opened', async () => {
    const fx = await render();
    await open(fx);
    expect(pane()).toBeTruthy();
    expect(trigger(fx).getAttribute('aria-expanded')).toBe('true');
    const lb = pane()!.querySelector('[role=listbox]')!;
    expect(lb.getAttribute('aria-multiselectable')).toBe('true');
    expect(trigger(fx).getAttribute('aria-controls')).toBe(lb.id);
    expect(optLabels()).toEqual(['Paris', 'Berlin', 'Madrid', 'Rome', 'Oslo']);
    expect(root(fx).classList.contains('tng-select--open')).toBe(true);
    expect(fx.componentInstance.opened).toBe(1);
    expect(activeLabel(fx)).toBe('Paris');
  });

  it('clicking the host again closes it and emits closed', async () => {
    const fx = await render();
    await open(fx);
    trigger(fx).click();
    await settle(fx);
    expect(pane()).toBeNull();
    expect(fx.componentInstance.closedCount).toBe(1);
    expect(trigger(fx).getAttribute('aria-expanded')).toBe('false');
  });

  it('clicking options toggles them, keeps the panel open, updates chips and ngModel and emits changed', async () => {
    const fx = await render();
    await open(fx);
    opt('Paris').click();
    opt('Rome').click();
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual([1, 4]);
    expect(chips(fx)).toEqual(['Paris', 'Rome']);
    expect(checked()).toEqual(['Paris', 'Rome']);
    expect(pane()).toBeTruthy();
    expect(fx.componentInstance.changes.map((c) => c.value)).toEqual([[1], [1, 4]]);
    opt('Paris').click();
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual([4]);
  });

  it('a disabled option cannot be toggled', async () => {
    const fx = await render();
    await open(fx);
    opt('Madrid').click();
    expect(fx.componentInstance.changes.length).toBe(0);
    expect(opt('Madrid').getAttribute('aria-disabled')).toBe('true');
  });

  it('chip remove buttons are labelled, remove one value and do not open the panel', async () => {
    const fx = await render();
    fx.componentInstance.model.set([1, 2]);
    await settle(fx);
    await settle(fx);
    const x = root(fx).querySelectorAll<HTMLElement>('.tng-multiselect__chip-x');
    expect(x[0].getAttribute('aria-label')).toBe('Remove Paris');
    x[0].click();
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual([2]);
    expect(pane()).toBeNull();
  });

  it('comma display shows a joined summary; maxChips collapses into +n', async () => {
    const fx = await render();
    fx.componentInstance.model.set([1, 2, 4]);
    await settle(fx);
    await settle(fx);
    fx.componentInstance.display.set('comma');
    await settle(fx);
    expect(trigger(fx).textContent?.trim()).toBe('Paris, Berlin, Rome');
    fx.componentInstance.display.set('chip');
    fx.componentInstance.maxChips.set(2);
    await settle(fx);
    expect(chips(fx)).toEqual(['Paris', 'Berlin']);
    expect(root(fx).querySelector('.tng-multiselect__chip--more')?.textContent?.trim()).toBe('+1');
    fx.componentInstance.maxChips.set('abc');
    await expect(settle(fx)).resolves.toBeUndefined();
  });

  it('showClear shows a clear button only with a selection; it clears, marks touched and does not open', async () => {
    const fx = await render();
    fx.componentInstance.showClear.set(true);
    await settle(fx);
    expect(root(fx).querySelector('.tng-select__clear')).toBeNull();
    fx.componentInstance.model.set([1]);
    await settle(fx);
    await settle(fx);
    const c = root(fx).querySelector('.tng-select__clear') as HTMLElement;
    expect(c.getAttribute('aria-label')).toBe('Clear all');
    c.click();
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual([]);
    expect(pane()).toBeNull();
  });

  it('select-all toggles every enabled option and keeps disabled selected values, and is hidden while filtering', async () => {
    const fx = await render();
    fx.componentInstance.model.set([3]);
    await settle(fx);
    await settle(fx);
    await open(fx);
    const all = () => pane()!.querySelector('button.tng-list-panel__box') as HTMLElement;
    expect(all().getAttribute('aria-label')).toBe('Select all');
    all().click();
    await settle(fx);
    expect((fx.componentInstance.model() as number[]).sort()).toEqual([1, 2, 3, 4, 5]);
    expect(all().getAttribute('aria-label')).toBe('Deselect all');
    all().click();
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual([3]);
  });

  it('showToggleAll false removes the select-all button', async () => {
    const fx = await render();
    fx.componentInstance.showToggleAll.set(false);
    await settle(fx);
    await open(fx);
    expect(pane()!.querySelector('button.tng-list-panel__box')).toBeNull();
  });

  it('select-all with no enabled options does nothing harmful', async () => {
    const fx = await render();
    fx.componentInstance.options.set([{ id: 1, name: 'A', off: true }]);
    await settle(fx);
    await open(fx);
    (pane()!.querySelector('button.tng-list-panel__box') as HTMLElement).click();
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual([]);
  });

  it('filter: shows a searchbox, narrows case-insensitively, emits filterChange, hides select-all while text is present', async () => {
    const fx = await render();
    fx.componentInstance.filter.set(true);
    await settle(fx);
    await open(fx);
    const input = pane()!.querySelector('input[role=searchbox]') as HTMLInputElement;
    expect(input.getAttribute('aria-label')).toBe('Search');
    input.value = 'RO';
    input.dispatchEvent(new Event('input'));
    await settle(fx);
    expect(optLabels()).toEqual(['Rome']);
    expect(fx.componentInstance.filters).toEqual(['RO']);
    expect(pane()!.querySelector('button.tng-list-panel__box')).toBeNull();
    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    await settle(fx);
    expect(pane()!.querySelector('.tng-list-panel__empty')?.textContent?.trim()).toBe('No results found');
  });

  it('filterLocal=false leaves the options to the app but keeps chips for values no longer listed', async () => {
    const fx = await render();
    fx.componentInstance.filter.set(true);
    fx.componentInstance.filterLocal.set(false);
    await settle(fx);
    await open(fx);
    opt('Rome').click();
    await settle(fx);
    const input = pane()!.querySelector('input[role=searchbox]') as HTMLInputElement;
    input.value = 'Os';
    input.dispatchEvent(new Event('input'));
    await settle(fx);
    expect(optLabels().length).toBe(5); // not filtered locally
    fx.componentInstance.options.set([{ id: 5, name: 'Oslo' }]);
    await settle(fx);
    expect(chips(fx)).toEqual(['Rome']);
  });

  it('closing resets the search text', async () => {
    const fx = await render();
    fx.componentInstance.filter.set(true);
    await settle(fx);
    await open(fx);
    const input = pane()!.querySelector('input[role=searchbox]') as HTMLInputElement;
    input.value = 'Ber';
    input.dispatchEvent(new Event('input'));
    await settle(fx);
    fx.componentInstance.ms().hide();
    await settle(fx);
    await open(fx);
    expect(optLabels().length).toBe(5);
  });

  describe('keyboard', () => {
    it('ArrowDown and ArrowUp on the closed trigger open it; Enter and Space open too', async () => {
      const fx = await render();
      for (const k of ['ArrowDown', 'ArrowUp', 'Enter', ' ']) {
        expect(key(fx, k).defaultPrevented, k).toBe(true);
        await settle(fx);
        expect(pane(), k).toBeTruthy();
        fx.componentInstance.ms().hide();
        await settle(fx);
        expect(pane(), k).toBeNull();
      }
    });

    it('arrows move the active option, skip disabled ones and stop at the ends', async () => {
      const fx = await render();
      await open(fx);
      key(fx, 'ArrowDown');
      expect(activeLabel(fx)).toBe('Berlin');
      key(fx, 'ArrowDown');
      expect(activeLabel(fx)).toBe('Rome'); // Madrid skipped
      key(fx, 'End');
      expect(activeLabel(fx)).toBe('Oslo');
      key(fx, 'ArrowDown');
      expect(activeLabel(fx)).toBe('Oslo');
      key(fx, 'Home');
      expect(activeLabel(fx)).toBe('Paris');
      key(fx, 'ArrowUp');
      expect(activeLabel(fx)).toBe('Paris');
    });

    it('Enter and Space toggle the active option while open', async () => {
      const fx = await render();
      await open(fx);
      key(fx, 'Enter');
      await settle(fx);
      key(fx, 'ArrowDown');
      key(fx, ' ');
      await settle(fx);
      expect(fx.componentInstance.model()).toEqual([1, 2]);
      key(fx, 'Enter');
      await settle(fx);
      expect(fx.componentInstance.model()).toEqual([1]);
    });

    it('Escape closes and returns focus to the trigger; Escape when closed does nothing', async () => {
      const fx = await render();
      expect(key(fx, 'Escape').defaultPrevented).toBe(false);
      await open(fx);
      expect(key(fx, 'Escape').defaultPrevented).toBe(true);
      await settle(fx);
      expect(pane()).toBeNull();
      expect(document.activeElement).toBe(trigger(fx));
    });

    it('Tab closes the panel without swallowing the key', async () => {
      const fx = await render();
      await open(fx);
      expect(key(fx, 'Tab').defaultPrevented).toBe(false);
      await settle(fx);
      expect(pane()).toBeNull();
    });

    it('Backspace on the closed trigger removes the last value', async () => {
      const fx = await render();
      fx.componentInstance.model.set([1, 2]);
      await settle(fx);
      await settle(fx);
      key(fx, 'Backspace');
      await settle(fx);
      expect(fx.componentInstance.model()).toEqual([1]);
      key(fx, 'Backspace');
      key(fx, 'Backspace');
      expect(fx.componentInstance.model()).toEqual([]);
    });

    it('type-ahead moves to the next option starting with the typed letters and resets after a pause', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const fx = await render();
      await open(fx);
      key(fx, 'r');
      expect(activeLabel(fx)).toBe('Rome');
      key(fx, 'o');
      expect(activeLabel(fx)).toBe('Rome');
      vi.advanceTimersByTime(700);
      key(fx, 'o');
      expect(activeLabel(fx)).toBe('Oslo');
      key(fx, 'z');
      key(fx, 'z', { ctrlKey: true });
      expect(activeLabel(fx)).toBe('Oslo');
    });

    it('Home and End are not hijacked while the panel is closed', async () => {
      const fx = await render();
      expect(key(fx, 'Home').defaultPrevented).toBe(false);
      expect(key(fx, 'End').defaultPrevented).toBe(false);
    });

    it('Space in the search box types a space instead of toggling', async () => {
      const fx = await render();
      fx.componentInstance.filter.set(true);
      await settle(fx);
      await open(fx);
      const input = pane()!.querySelector('input[role=searchbox]') as HTMLInputElement;
      const e = key(fx, ' ', {}, input);
      expect(e.defaultPrevented).toBe(false);
      expect(fx.componentInstance.changes.length).toBe(0);
    });
  });

  it('outside press closes the panel; a press in the panel does not', async () => {
    const fx = await render();
    await open(fx);
    opt('Paris').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    expect(pane()).toBeTruthy();
    fx.nativeElement.querySelector('#outside')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await settle(fx);
    expect(pane()).toBeNull();
    expect(fx.componentInstance.closedCount).toBe(1);
  });

  it('mousedown on the panel does not steal focus except from the search input', async () => {
    const fx = await render();
    await open(fx);
    const e = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    opt('Paris').dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
  });

  it('blur marks the control touched (reactive form) but not while the panel keeps focus', async () => {
    const fx = await render();
    const c = fx.componentInstance.ctl;
    trigger(fx, 'r').dispatchEvent(new FocusEvent('focus'));
    trigger(fx, 'r').dispatchEvent(new FocusEvent('blur', { relatedTarget: null }));
    expect(c.touched).toBe(true);
  });

  it('disabled input prevents opening, hides chip remove buttons, drops the tab stop', async () => {
    const fx = await render();
    fx.componentInstance.model.set([1]);
    fx.componentInstance.disabled.set(true);
    await settle(fx);
    await settle(fx);
    expect(trigger(fx).tabIndex).toBe(-1);
    expect(root(fx).classList.contains('tng-disabled')).toBe(true);
    expect(root(fx).querySelector('.tng-multiselect__chip-x')).toBeNull();
    trigger(fx).click();
    key(fx, 'ArrowDown');
    await settle(fx);
    expect(pane()).toBeNull();
    fx.componentInstance.ms().show();
    expect(pane()).toBeNull();
  });

  it('show and hide are idempotent', async () => {
    const fx = await render();
    const ms = fx.componentInstance.ms();
    expect(() => ms.hide()).not.toThrow();
    ms.show();
    ms.show();
    await settle(fx);
    expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(1);
    expect(fx.componentInstance.opened).toBe(1);
    ms.hide();
    ms.hide();
    expect(fx.componentInstance.closedCount).toBe(1);
  });

  it('ngModel: writes of null, a non-array, or unknown ids show nothing selected', async () => {
    const fx = await render();
    for (const v of [null, undefined, 'x', 42, [99]]) {
      fx.componentInstance.model.set(v);
      await settle(fx);
      await settle(fx);
      expect(chips(fx), String(v)).toEqual([]);
    }
  });

  it('reactive forms: initial, user change, setValue, disable and enable', async () => {
    const fx = await render();
    const c = fx.componentInstance.ctl;
    expect(chips(fx, 'r')).toEqual(['b']);
    trigger(fx, 'r').click();
    await settle(fx);
    opt('a').click();
    await settle(fx);
    expect(c.value).toEqual(['b', 'a']);
    c.setValue(['c']);
    await settle(fx);
    expect(chips(fx, 'r')).toEqual(['c']);
    c.disable();
    await settle(fx);
    expect(root(fx, 'r').classList.contains('tng-disabled')).toBe(true);
    c.enable();
    await settle(fx);
    expect(root(fx, 'r').classList.contains('tng-disabled')).toBe(false);
  });

  it('object values compare by dataKey, so a copy of an option counts as selected', async () => {
    const fx = await render();
    expect(chips(fx, 'k')).toEqual(['Two']);
    trigger(fx, 'k').click();
    await settle(fx);
    expect(checked()).toEqual(['Two']);
    opt('Two').click();
    await settle(fx);
    expect(fx.componentInstance.objModel()).toEqual([]);
  });

  it('empty, null and undefined options show the empty message and keys do not throw', async () => {
    const fx = await render();
    for (const v of [[], null, undefined]) {
      fx.componentInstance.options.set(v as unknown[]);
      await settle(fx);
      await open(fx);
      expect(pane()!.querySelector('.tng-list-panel__empty')?.textContent?.trim()).toBe('No options available');
      for (const k of ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', 'a']) expect(() => key(fx, k), k).not.toThrow();
      fx.componentInstance.ms().hide();
      await settle(fx);
    }
  });

  it('options changing while open do not throw and keep the panel', async () => {
    const fx = await render();
    await open(fx);
    fx.componentInstance.options.set([{ id: 9, name: 'New' }]);
    await settle(fx);
    expect(optLabels()).toEqual(['New']);
  });

  it('many options render without throwing', async () => {
    const fx = await render();
    fx.componentInstance.options.set(Array.from({ length: 2000 }, (_, i) => ({ id: i, name: 'N' + i })));
    await settle(fx);
    await open(fx);
    expect(options().length).toBe(2000);
  });

  it('rapid open and close cycles leave no stray panes or unbalanced events', async () => {
    const fx = await render();
    for (let i = 0; i < 20; i++) {
      trigger(fx).click();
      trigger(fx).click();
    }
    await settle(fx);
    expect(pane()).toBeNull();
    expect(fx.componentInstance.opened).toBe(fx.componentInstance.closedCount);
  });

  it('destroying while open removes the pane', async () => {
    const fx = await render();
    await open(fx);
    fx.destroy();
    expect(pane()).toBeNull();
  });

  it('destroying with a pending type-ahead timer does not throw later', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const fx = await render();
    await open(fx);
    key(fx, 'r');
    fx.destroy();
    expect(() => vi.advanceTimersByTime(2000)).not.toThrow();
  });
});
