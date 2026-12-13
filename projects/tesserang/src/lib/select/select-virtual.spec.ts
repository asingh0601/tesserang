import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TngMultiSelect } from '../multiselect/multiselect';
import { cssLengthToPx, virtualRange, virtualScrollTarget } from '../common/virtual-list';
import { TngSelect } from './select';

const BIG = Array.from({ length: 100_000 }, (_, i) => ({ id: i + 1, name: `Item ${String(i + 1).padStart(6, '0')}` }));

@Component({
  imports: [TngSelect, TngMultiSelect, FormsModule],
  template: `
    <tng-select id="one" [options]="options()" optionLabel="name" optionValue="id" virtualScroll filter [filterLocal]="local()" [(ngModel)]="value" (filterChange)="filters.push($event)" ariaLabel="Item" />
    <tng-multi-select id="many" [options]="BIG" optionLabel="name" optionValue="id" virtualScroll [(ngModel)]="many" ariaLabel="Items" />
  `,
})
class Host {
  BIG = BIG;
  options = signal(BIG);
  local = signal(true);
  value: number | null = null;
  many: number[] = [];
  filters: string[] = [];
}

async function settle(f: ComponentFixture<unknown>) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

describe('virtual scroll helpers', () => {
  it('computes the rendered window with a buffer', () => {
    expect(virtualRange(0, 224, 36, 100_000)).toEqual({ start: 0, end: 7 + 1 + 6 });
    const r = virtualRange(36 * 5000, 224, 36, 100_000);
    expect(r.start).toBe(5000 - 6);
    expect(r.end - r.start).toBeLessThan(25);
    expect(virtualRange(0, 224, 36, 0)).toEqual({ start: 0, end: 0 });
    expect(virtualRange(1e9, 224, 36, 10).end).toBe(10);
  });
  it('finds the scroll target that reveals a row', () => {
    expect(virtualScrollTarget(2, 0, 224, 36)).toBeNull();
    expect(virtualScrollTarget(10, 0, 224, 36)).toBe(10 * 36 + 36 - 224);
    expect(virtualScrollTarget(1, 360, 224, 36)).toBe(36);
  });
  it('survives a zero, negative or NaN row height and a negative scroll position', () => {
    expect(virtualRange(0, 224, 0, 100)).toEqual({ start: 0, end: 0 });
    expect(virtualRange(0, 224, -5, 100)).toEqual({ start: 0, end: 0 });
    const nan = virtualRange(0, 224, NaN, 100);
    expect(Number.isNaN(nan.start) && Number.isNaN(nan.end)).toBe(false);
    expect(virtualRange(-500, 224, 36, 100).start).toBe(0);
  });
  it('reads css lengths', () => {
    expect(cssLengthToPx('14rem')).toBe(224);
    expect(cssLengthToPx('180px')).toBe(180);
    expect(cssLengthToPx('calc(10px + 2rem)')).toBe(224);
  });
});

describe('select and multi-select with 100,000 options', () => {
  afterEach(() => document.querySelectorAll('.tng-overlay-pane').forEach((e) => e.remove()));

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    await settle(f);
    const root = f.nativeElement as HTMLElement;
    const trigger = (id: string) => root.querySelector(`#${id} [role="combobox"]`) as HTMLElement;
    const optionEls = () => Array.from(document.querySelectorAll<HTMLElement>('.tng-list-panel [role="option"]'));
    const key = async (el: HTMLElement, k: string) => {
      el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
      await settle(f);
    };
    const open = async (id: string) => {
      (root.querySelector(`#${id}`) as HTMLElement).click();
      await settle(f);
      await settle(f);
    };
    return { f, root, host: f.componentInstance, trigger, optionEls, key, open };
  }

  it('renders only a window of options with aria-setsize and aria-posinset', async () => {
    const t = await render();
    await t.open('one');
    const els = t.optionEls();
    expect(els.length).toBeGreaterThan(0);
    expect(els.length).toBeLessThan(30);
    expect(els[0].getAttribute('aria-setsize')).toBe('100000');
    expect(els[0].getAttribute('aria-posinset')).toBe('1');
    expect(els[0].style.top).toBe('0px');
    const list = document.querySelector('.tng-list-panel__list') as HTMLElement;
    expect(list.style.height).toBe(`${100_000 * 36}px`);
  });

  it('jumps to the end with End and back with Home, rendering the last rows', async () => {
    const t = await render();
    await t.open('one');
    await t.key(t.trigger('one'), 'End');
    let els = t.optionEls();
    expect(els.length).toBeLessThan(30);
    expect(els[els.length - 1].getAttribute('aria-posinset')).toBe('100000');
    expect(els.some((e) => e.classList.contains('tng-focus'))).toBe(true);
    expect(t.trigger('one').getAttribute('aria-activedescendant')).toBe(els[els.length - 1].id);
    await t.key(t.trigger('one'), 'Home');
    els = t.optionEls();
    expect(els[0].getAttribute('aria-posinset')).toBe('1');
  });

  it('moves with the arrow keys over the window edge and selects with Enter', async () => {
    const t = await render();
    await t.open('one');
    for (let i = 0; i < 12; i++) await t.key(t.trigger('one'), 'ArrowDown');
    const focused = t.optionEls().find((e) => e.classList.contains('tng-focus'))!;
    expect(focused.getAttribute('aria-posinset')).toBe('13');
    await t.key(t.trigger('one'), 'Enter');
    expect(t.host.value).toBe(13);
  });

  it('jumps by type-ahead through the whole list', async () => {
    const t = await render();
    await t.open('one');
    for (const ch of 'item 05') await t.key(t.trigger('one'), ch);
    const focused = t.optionEls().find((e) => e.classList.contains('tng-focus'))!;
    expect(focused.textContent).toContain('Item 05');
    expect(focused.getAttribute('aria-posinset')).toBe('50000');
  });

  it('with filterLocal off it only emits filterChange and leaves the options to the app', async () => {
    const t = await render();
    t.host.local.set(false);
    await settle(t.f);
    await t.open('one');
    const input = document.querySelector('.tng-list-panel__filter') as HTMLInputElement;
    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    await settle(t.f);
    expect(t.host.filters).toEqual(['zzz']);
    expect(t.optionEls()[0].getAttribute('aria-setsize')).toBe('100000');
    // the app answers with its own (server side) result
    t.host.options.set(BIG.slice(0, 3));
    await settle(t.f);
    expect(t.optionEls().length).toBe(3);
  });

  it('with the default local filter it narrows the 100,000 options', async () => {
    const t = await render();
    await t.open('one');
    const input = document.querySelector('.tng-list-panel__filter') as HTMLInputElement;
    input.value = 'item 09999';
    input.dispatchEvent(new Event('input'));
    await settle(t.f);
    expect(t.host.filters).toEqual(['item 09999']);
    const els = t.optionEls();
    expect(els.length).toBe(10);
    expect(els[0].getAttribute('aria-setsize')).toBe('10');
  });

  it('keeps the picked label when a server side result no longer contains it', async () => {
    const t = await render();
    t.host.local.set(false);
    await settle(t.f);
    await t.open('one');
    (t.optionEls()[2] as HTMLElement).click();
    await settle(t.f);
    expect(t.host.value).toBe(3);
    t.host.options.set(BIG.slice(500, 510));
    await settle(t.f);
    expect(t.trigger('one').textContent).toContain('Item 000003');
  });

  it('multi-select renders a window, selects with Enter and handles select all quickly', async () => {
    const t = await render();
    await t.open('many');
    const els = t.optionEls();
    expect(els.length).toBeLessThan(30);
    expect(els[0].getAttribute('aria-setsize')).toBe('100000');
    await t.key(t.trigger('many'), 'Enter');
    expect(t.host.many).toEqual([1]);
    await t.key(t.trigger('many'), 'End');
    const last = t.optionEls();
    expect(last[last.length - 1].getAttribute('aria-posinset')).toBe('100000');
    const start = performance.now();
    (document.querySelector('.tng-multiselect__head .tng-list-panel__box') as HTMLElement).click();
    await settle(t.f);
    expect(t.host.many.length).toBe(100_000);
    expect(performance.now() - start).toBeLessThan(20000); // jsdom under parallel load; a real browser needs about 90 ms
  }, 30_000);

  it('multi-select type-ahead jumps to a matching option', async () => {
    const t = await render();
    await t.open('many');
    for (const ch of 'item 0700') await t.key(t.trigger('many'), ch);
    const focused = t.optionEls().find((e) => e.classList.contains('tng-focus'))!;
    expect(focused.textContent).toContain('Item 0700');
  });
});
