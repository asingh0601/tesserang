import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngListbox, TngListboxChange } from './listbox';

interface City {
  name: string;
  code: string;
  off?: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngListbox, FormsModule, ReactiveFormsModule],
  template: `
    <tng-listbox
      id="s"
      [options]="options()"
      optionLabel="name"
      optionValue="code"
      optionDisabled="off"
      [multiple]="multiple()"
      [checkbox]="checkbox()"
      [filter]="filter()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [fluid]="fluid()"
      [group]="group()"
      ariaLabel="Cities"
      inputId="the-id"
      [(ngModel)]="model"
      (changed)="changes.push($event)"
      (filtered)="filters.push($event)"
    />
    <tng-listbox id="r" [options]="plain" [formControl]="ctl" [multiple]="true" />
  `,
})
class Host {
  lb = viewChild.required<TngListbox>(TngListbox);
  options = signal<unknown[] | null | undefined>([
    { name: 'Paris', code: 'FR' },
    { name: 'Berlin', code: 'DE' },
    { name: 'Madrid', code: 'ES', off: true },
    { name: 'Rome', code: 'IT' },
    { name: 'Oslo', code: 'NO' },
  ]);
  multiple = signal(false);
  checkbox = signal(false);
  filter = signal(false);
  disabled = signal(false);
  invalid = signal(false);
  fluid = signal(false);
  group = signal(false);
  model = signal<unknown>(null);
  changes: TngListboxChange[] = [];
  filters: string[] = [];
  plain = ['a', 'b', 'c'];
  ctl = new FormControl<string[]>(['b'], { nonNullable: true });
}

describe('TngListbox', () => {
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
  const root = (fx: { nativeElement: HTMLElement }, id = 's') => fx.nativeElement.querySelector('#' + id) as HTMLElement;
  const list = (fx: { nativeElement: HTMLElement }, id = 's') => root(fx, id).querySelector('[role=listbox]') as HTMLElement;
  const opts = (fx: { nativeElement: HTMLElement }, id = 's') => Array.from(root(fx, id).querySelectorAll<HTMLElement>('[role=option]:not(.tng-list-panel__empty)'));
  const labels = (fx: { nativeElement: HTMLElement }, id = 's') => opts(fx, id).map((o) => o.textContent?.trim());
  const selected = (fx: { nativeElement: HTMLElement }, id = 's') => opts(fx, id).filter((o) => o.getAttribute('aria-selected') === 'true').map((o) => o.textContent?.trim());
  const opt = (fx: { nativeElement: HTMLElement }, label: string, id = 's') => opts(fx, id).find((o) => o.textContent?.trim() === label)!;
  function key(fx: Awaited<ReturnType<typeof render>>, k: string, init: KeyboardEventInit = {}, id = 's') {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    list(fx, id).dispatchEvent(e);
    fx.detectChanges();
    return e;
  }
  const activeLabel = (fx: { nativeElement: HTMLElement }, id = 's') => {
    const a = list(fx, id).getAttribute('aria-activedescendant');
    return a ? document.getElementById(a)?.textContent?.trim() : null;
  };

  it('renders options as a labelled listbox with ARIA wiring', async () => {
    const fx = await render();
    expect(labels(fx)).toEqual(['Paris', 'Berlin', 'Madrid', 'Rome', 'Oslo']);
    expect(list(fx).getAttribute('aria-label')).toBe('Cities');
    expect(list(fx).id).toBe('the-id');
    expect(list(fx).tabIndex).toBe(0);
    expect(list(fx).hasAttribute('aria-multiselectable')).toBe(false);
    expect(opt(fx, 'Madrid').getAttribute('aria-disabled')).toBe('true');
    expect(selected(fx)).toEqual([]);
  });

  it('host classes follow invalid and fluid; focus class follows focus and blur', async () => {
    const fx = await render();
    fx.componentInstance.invalid.set(true);
    fx.componentInstance.fluid.set(true);
    await settle(fx);
    expect(root(fx).classList.contains('tng-invalid')).toBe(true);
    expect(root(fx).classList.contains('tng-fluid')).toBe(true);
    list(fx).dispatchEvent(new FocusEvent('focus'));
    await settle(fx);
    expect(root(fx).classList.contains('tng-focus')).toBe(true);
    list(fx).dispatchEvent(new FocusEvent('blur'));
    await settle(fx);
    expect(root(fx).classList.contains('tng-focus')).toBe(false);
  });

  it('single select: click selects, writes the value to ngModel and emits changed; clicking again keeps it', async () => {
    const fx = await render();
    opt(fx, 'Berlin').click();
    await settle(fx);
    expect(fx.componentInstance.model()).toBe('DE');
    expect(selected(fx)).toEqual(['Berlin']);
    expect(fx.componentInstance.changes.map((c) => c.value)).toEqual(['DE']);
    opt(fx, 'Berlin').click();
    expect(fx.componentInstance.changes.length).toBe(1);
    opt(fx, 'Rome').click();
    await settle(fx);
    expect(selected(fx)).toEqual(['Rome']);
  });

  it('a disabled option cannot be selected by click or keyboard', async () => {
    const fx = await render();
    opt(fx, 'Madrid').click();
    expect(fx.componentInstance.changes.length).toBe(0);
    opt(fx, 'Berlin').click();
    key(fx, 'ArrowDown');
    expect(activeLabel(fx)).toBe('Rome'); // Madrid skipped
  });

  it('ngModel writes select the matching option; unknown, null and undefined values select nothing', async () => {
    const fx = await render();
    fx.componentInstance.model.set('IT');
    await settle(fx);
    await settle(fx);
    expect(selected(fx)).toEqual(['Rome']);
    for (const v of ['nope', null, undefined]) {
      fx.componentInstance.model.set(v);
      await settle(fx);
      await settle(fx);
      expect(selected(fx), String(v)).toEqual([]);
    }
  });

  it('multiple: clicks toggle, model is an array, aria-multiselectable is set', async () => {
    const fx = await render();
    fx.componentInstance.multiple.set(true);
    await settle(fx);
    expect(list(fx).getAttribute('aria-multiselectable')).toBe('true');
    opt(fx, 'Paris').click();
    opt(fx, 'Rome').click();
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual(['FR', 'IT']);
    opt(fx, 'Paris').click();
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual(['IT']);
    expect(selected(fx)).toEqual(['Rome']);
  });

  it('multiple: shift click selects a range and skips disabled options', async () => {
    const fx = await render();
    fx.componentInstance.multiple.set(true);
    await settle(fx);
    opt(fx, 'Paris').click();
    opt(fx, 'Rome').dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual(['FR', 'DE', 'IT']);
  });

  it('multiple: Shift+Arrow extends the selection, Ctrl+A selects all enabled then clears', async () => {
    const fx = await render();
    fx.componentInstance.multiple.set(true);
    await settle(fx);
    key(fx, 'ArrowDown');
    key(fx, 'ArrowDown', { shiftKey: true });
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual(['FR', 'DE']);
    key(fx, 'a', { ctrlKey: true });
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual(['FR', 'DE', 'IT', 'NO']);
    key(fx, 'A', { metaKey: true });
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual([]);
  });

  it('Ctrl+A in single mode does nothing', async () => {
    const fx = await render();
    expect(key(fx, 'a', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(fx.componentInstance.changes.length).toBe(0);
  });

  it('keyboard: arrows move the active descendant and clamp at the ends, Home and End jump, Enter and Space select', async () => {
    const fx = await render();
    expect(key(fx, 'ArrowDown').defaultPrevented).toBe(true);
    expect(activeLabel(fx)).toBe('Paris');
    key(fx, 'ArrowDown');
    expect(activeLabel(fx)).toBe('Berlin');
    key(fx, 'End');
    expect(activeLabel(fx)).toBe('Oslo');
    key(fx, 'ArrowDown');
    expect(activeLabel(fx)).toBe('Oslo');
    key(fx, 'Home');
    expect(activeLabel(fx)).toBe('Paris');
    key(fx, 'ArrowUp');
    expect(activeLabel(fx)).toBe('Paris');
    key(fx, 'Enter');
    await settle(fx);
    expect(fx.componentInstance.model()).toBe('FR');
    key(fx, 'ArrowDown');
    key(fx, ' ');
    await settle(fx);
    expect(fx.componentInstance.model()).toBe('DE');
  });

  it('Enter with nothing active does nothing and does not throw', async () => {
    const fx = await render();
    expect(() => key(fx, 'Enter')).not.toThrow();
    expect(fx.componentInstance.changes.length).toBe(0);
  });

  it('hovering an enabled option makes it active, a disabled one does not', async () => {
    const fx = await render();
    opt(fx, 'Rome').dispatchEvent(new MouseEvent('mouseenter'));
    await settle(fx);
    expect(activeLabel(fx)).toBe('Rome');
    opt(fx, 'Madrid').dispatchEvent(new MouseEvent('mouseenter'));
    await settle(fx);
    expect(activeLabel(fx)).toBe('Rome');
  });

  it('checkbox mode shows boxes only with multiple, and does not use the selected row class', async () => {
    const fx = await render();
    fx.componentInstance.checkbox.set(true);
    await settle(fx);
    expect(root(fx).querySelectorAll('.tng-list-panel__box').length).toBe(0);
    fx.componentInstance.multiple.set(true);
    await settle(fx);
    expect(root(fx).querySelectorAll('.tng-list-panel__box').length).toBe(5);
    opt(fx, 'Paris').click();
    await settle(fx);
    expect(opt(fx, 'Paris').querySelector('.tng-list-panel__box--on')).toBeTruthy();
    expect(opt(fx, 'Paris').classList.contains('tng-list-panel__option--selected')).toBe(false);
  });

  it('filter shows a searchbox, narrows options case-insensitively, emits filtered and shows the empty-filter message', async () => {
    const fx = await render();
    fx.componentInstance.filter.set(true);
    await settle(fx);
    const input = root(fx).querySelector('input[role=searchbox]') as HTMLInputElement;
    expect(input.getAttribute('aria-label')).toBe('Search');
    input.value = 'RO';
    input.dispatchEvent(new Event('input'));
    await settle(fx);
    expect(labels(fx)).toEqual(['Rome']);
    expect(fx.componentInstance.filters).toEqual(['RO']);
    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    await settle(fx);
    expect(labels(fx)).toEqual([]);
    expect(root(fx).querySelector('.tng-list-panel__empty')?.textContent?.trim()).toBe('No results found');
    input.value = '';
    input.dispatchEvent(new Event('input'));
    await settle(fx);
    expect(labels(fx).length).toBe(5);
  });

  it('ArrowDown in the filter box moves focus to the list and activates the first option', async () => {
    const fx = await render();
    fx.componentInstance.filter.set(true);
    await settle(fx);
    const input = root(fx).querySelector('input[role=searchbox]') as HTMLInputElement;
    const e = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    input.dispatchEvent(e);
    await settle(fx);
    expect(e.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(list(fx));
    expect(activeLabel(fx)).toBe('Paris');
  });

  it('groups render headings that are not options, and the filter drops empty groups', async () => {
    const fx = await render();
    fx.componentInstance.options.set([
      { label: 'Europe', items: [{ name: 'Paris', code: 'FR' }, { name: 'Rome', code: 'IT' }] },
      { label: 'Asia', items: [{ name: 'Tokyo', code: 'JP' }] },
    ]);
    fx.componentInstance.group.set(true);
    fx.componentInstance.filter.set(true);
    await settle(fx);
    expect(Array.from(root(fx).querySelectorAll('.tng-list-panel__group')).map((g) => g.textContent?.trim())).toEqual(['Europe', 'Asia']);
    expect(labels(fx)).toEqual(['Paris', 'Rome', 'Tokyo']);
    const input = root(fx).querySelector('input[role=searchbox]') as HTMLInputElement;
    input.value = 'tok';
    input.dispatchEvent(new Event('input'));
    await settle(fx);
    expect(Array.from(root(fx).querySelectorAll('.tng-list-panel__group')).map((g) => g.textContent?.trim())).toEqual(['Asia']);
    key(fx, 'ArrowDown');
    expect(activeLabel(fx)).toBe('Tokyo');
  });

  it('a group without children does not throw', async () => {
    const fx = await render();
    fx.componentInstance.options.set([{ label: 'Empty' }, { label: 'Null', items: null }]);
    fx.componentInstance.group.set(true);
    await expect(settle(fx)).resolves.toBeUndefined();
    expect(labels(fx)).toEqual([]);
  });

  it('empty, null and undefined options show the empty message without throwing', async () => {
    const fx = await render();
    for (const v of [[], null, undefined]) {
      fx.componentInstance.options.set(v as unknown[]);
      await settle(fx);
      expect(root(fx).querySelector('.tng-list-panel__empty')?.textContent?.trim()).toBe('No options available');
      expect(() => key(fx, 'ArrowDown')).not.toThrow();
      expect(() => key(fx, 'End')).not.toThrow();
    }
  });

  it('duplicate option values select every match; objects without the label field show an empty label', async () => {
    const fx = await render();
    fx.componentInstance.options.set([{ name: 'A', code: 'X' }, { name: 'B', code: 'X' }, { code: 'Y' }]);
    await settle(fx);
    opt(fx, 'A').click();
    await settle(fx);
    expect(selected(fx)).toEqual(['A', 'B']);
    expect(labels(fx)[2]).toBe('');
  });

  it('huge option lists render without throwing', async () => {
    const fx = await render();
    fx.componentInstance.options.set(Array.from({ length: 3000 }, (_, i) => ({ name: 'N' + i, code: String(i) })));
    await settle(fx);
    expect(opts(fx).length).toBe(3000);
  });

  it('disabled input blocks clicks and keys, drops the tab stop and sets aria-disabled', async () => {
    const fx = await render();
    fx.componentInstance.disabled.set(true);
    await settle(fx);
    expect(list(fx).tabIndex).toBe(-1);
    expect(list(fx).getAttribute('aria-disabled')).toBe('true');
    expect(root(fx).classList.contains('tng-disabled')).toBe(true);
    opt(fx, 'Berlin').click();
    key(fx, 'ArrowDown');
    key(fx, 'Enter');
    expect(fx.componentInstance.changes.length).toBe(0);
  });

  it('reactive forms: initial value, user change, setValue, disable and enable, touched on blur', async () => {
    const fx = await render();
    const c = fx.componentInstance.ctl;
    expect(selected(fx, 'r')).toEqual(['b']);
    opt(fx, 'a', 'r').click();
    await settle(fx);
    expect(c.value).toEqual(['b', 'a']);
    c.setValue(['c']);
    await settle(fx);
    expect(selected(fx, 'r')).toEqual(['c']);
    expect(c.touched).toBe(false);
    list(fx, 'r').dispatchEvent(new FocusEvent('blur'));
    expect(c.touched).toBe(true);
    c.disable();
    await settle(fx);
    expect(root(fx, 'r').classList.contains('tng-disabled')).toBe(true);
    opt(fx, 'b', 'r').click();
    expect(c.value).toEqual(['c']);
    c.enable();
    await settle(fx);
    expect(root(fx, 'r').classList.contains('tng-disabled')).toBe(false);
  });

  it('reactive forms: non-array writes to a multiple listbox are treated as empty', async () => {
    const fx = await render();
    for (const v of [null, 'a', 5, undefined]) {
      fx.componentInstance.ctl.setValue(v as unknown as string[]);
      await settle(fx);
      expect(selected(fx, 'r'), String(v)).toEqual([]);
    }
  });

  it('focus() focuses the listbox element', async () => {
    const fx = await render();
    fx.componentInstance.lb().focus();
    expect(document.activeElement).toBe(list(fx));
  });

  it('rapid repeated clicks toggle consistently in multiple mode', async () => {
    const fx = await render();
    fx.componentInstance.multiple.set(true);
    await settle(fx);
    for (let i = 0; i < 31; i++) opt(fx, 'Oslo').click();
    await settle(fx);
    expect(fx.componentInstance.model()).toEqual(['NO']);
    expect(fx.componentInstance.changes.length).toBe(31);
  });

  it('options replaced while a value is selected keep the model but show nothing selected when it is gone', async () => {
    const fx = await render();
    opt(fx, 'Rome').click();
    await settle(fx);
    fx.componentInstance.options.set([{ name: 'Only', code: 'ZZ' }]);
    await settle(fx);
    expect(selected(fx)).toEqual([]);
    expect(fx.componentInstance.model()).toBe('IT');
  });
});
