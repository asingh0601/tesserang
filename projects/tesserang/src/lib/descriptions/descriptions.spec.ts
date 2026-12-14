import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { TngDescription, TngDescriptionItem, TngDescriptions } from './descriptions';

@Component({
  imports: [TngDescriptions, TngDescription],
  template: `
    <tng-descriptions
      title="Case"
      [items]="items()"
      [columns]="columns()"
      [layout]="layout()"
      [bordered]="bordered()"
      [size]="size()"
      [copyable]="copyable()"
      labelWidth="7rem"
    >
      <tng-description label="Status" [span]="2"><b class="rich">Paid</b></tng-description>
      <tng-description label="Hidden" [hidden]="true">nope</tng-description>
    </tng-descriptions>
  `,
})
class Host {
  items = signal<TngDescriptionItem[]>([
    { label: 'Reference', value: 'DV-1042', copyable: true },
    { label: 'Court', value: 'Kings County' },
    { label: 'Notes', value: '' },
    { label: 'Zero', value: 0 },
    { label: 'Gone', value: 'x', hidden: true },
  ]);
  columns = signal(2);
  layout = signal<'horizontal' | 'vertical' | 'stacked'>('horizontal');
  bordered = signal(false);
  size = signal<'sm' | 'md'>('md');
  copyable = signal(false);
}

describe('TngDescriptions', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    const host = root.querySelector('tng-descriptions') as HTMLElement;
    return { f, root, host, rows: () => Array.from(root.querySelectorAll<HTMLElement>('.tng-desc__row')) };
  }

  it('renders a dl with a dt and dd per visible pair, hidden ones left out', async () => {
    const { root, rows } = await render();
    expect(root.querySelector('dl.tng-desc__list')).not.toBeNull();
    expect(rows().length).toBe(5);
    expect(rows().map((r) => r.querySelector('dt')!.textContent)).toEqual(['Reference', 'Court', 'Notes', 'Zero', 'Status']);
    expect(root.querySelector('.tng-desc__title')?.textContent).toBe('Case');
  });

  it('an empty value shows the empty text and a numeric zero is kept', async () => {
    const { rows } = await render();
    const dd = (i: number) => rows()[i].querySelector('dd')!;
    expect(dd(2).textContent?.trim()).toBe('-');
    expect(dd(2).classList.contains('tng-desc__value--empty')).toBe(true);
    expect(dd(3).textContent?.trim()).toBe('0');
  });

  it('child pairs render their projected markup and honour span', async () => {
    const { root, rows } = await render();
    expect(root.querySelector('.rich')?.textContent).toBe('Paid');
    expect(rows()[4].style.gridColumn).toContain('span 2');
    expect(rows()[0].style.gridColumn).toBe('');
  });

  it('copyable shows a copy button for the flagged item only, and for all text values with copyable on', async () => {
    const { f, root } = await render();
    expect(root.querySelectorAll('tng-copy-button').length).toBe(1);
    f.componentInstance.copyable.set(true);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    // Reference, Court and Zero have values; the empty one and the child (no copy text) do not.
    expect(root.querySelectorAll('tng-copy-button').length).toBe(3);
  });

  it('layout, bordered and size set host classes; columns and label width set variables', async () => {
    const { f, host } = await render();
    expect(host.classList.contains('tng-desc--horizontal')).toBe(true);
    expect(host.style.getPropertyValue('--tng-desc-cols')).toBe('2');
    expect(host.style.getPropertyValue('--tng-desc-label-width')).toBe('7rem');
    f.componentInstance.layout.set('stacked');
    f.componentInstance.bordered.set(true);
    f.componentInstance.size.set('sm');
    f.componentInstance.columns.set(9);
    f.detectChanges();
    expect(host.classList.contains('tng-desc--stacked')).toBe(true);
    expect(host.classList.contains('tng-desc--bordered')).toBe(true);
    expect(host.classList.contains('tng-desc--sm')).toBe(true);
    expect(host.style.getPropertyValue('--tng-desc-cols')).toBe('6');
  });

  it('a span larger than the column count is cut to the columns', async () => {
    const { f, rows } = await render();
    f.componentInstance.columns.set(1);
    f.detectChanges();
    expect(rows()[4].style.gridColumn).toBe('');
  });

  it('null or empty items do not throw', async () => {
    const { f, rows } = await render();
    f.componentInstance.items.set(null as unknown as TngDescriptionItem[]);
    f.detectChanges();
    expect(rows().length).toBe(1);
  });
});
