import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngFilterBuilder } from './filter-builder';
import { TngFilterField, TngFilterGroup } from './filter-utils';

const fields: TngFilterField[] = [
  { name: 'name', label: 'Name', type: 'text' },
  { name: 'age', label: 'Age', type: 'number' },
];

@Component({
  imports: [TngFilterBuilder, ReactiveFormsModule],
  template: `
    <tng-filter-builder id="a" [fields]="fields" [(value)]="query" [maxDepth]="2" />
    <tng-filter-builder id="b" [fields]="fields" [formControl]="control" />
  `,
})
class Host {
  fields = fields;
  query = signal<TngFilterGroup>({ combinator: 'and', rules: [{ field: 'name', operator: 'contains', value: 'ann' }] });
  control = new FormControl<TngFilterGroup>({ combinator: 'or', rules: [] }, { nonNullable: true });
}

async function render() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}

describe('tng-filter-builder', () => {
  it('renders an ARIA tree with levels for the groups and rules', async () => {
    const f = await render();
    const root = f.nativeElement.querySelector('#a') as HTMLElement;
    expect(root.querySelector('[role="tree"]')).toBeTruthy();
    const items = root.querySelectorAll('[role="treeitem"]');
    expect(items.length).toBe(2);
    expect(items[0].getAttribute('aria-level')).toBe('1');
    expect(items[1].getAttribute('aria-level')).toBe('2');
    expect(items[1].getAttribute('aria-label')).toContain('Name contains "ann"');
  });

  it('adds a rule and a group, and hides add group at the maximum depth', async () => {
    const f = await render();
    const root = f.nativeElement.querySelector('#a') as HTMLElement;
    const buttons = () => Array.from(root.querySelectorAll<HTMLButtonElement>('button[tng-button]'));
    const find = (t: string) => buttons().find((b) => b.textContent?.includes(t));
    find('Add rule')!.click();
    f.detectChanges();
    expect(f.componentInstance.query().rules.length).toBe(2);
    find('Add group')!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(f.componentInstance.query().rules.length).toBe(3);
    // the nested group is at depth 2 = maxDepth, so only the root offers "Add group"
    expect(buttons().filter((b) => b.textContent?.includes('Add group')).length).toBe(1);
  });

  it('toggles and/or and not', async () => {
    const f = await render();
    const root = f.nativeElement.querySelector('#a') as HTMLElement;
    const seg = Array.from(root.querySelectorAll<HTMLButtonElement>('.tng-filter__seg'));
    seg[1].click();
    f.detectChanges();
    expect(f.componentInstance.query().combinator).toBe('or');
    (root.querySelector('.tng-filter__not') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.query().not).toBe(true);
  });

  it('reorders and removes rules with the buttons', async () => {
    const f = await render();
    f.componentInstance.query.set({
      combinator: 'and',
      rules: [
        { field: 'name', operator: 'contains', value: 'a' },
        { field: 'age', operator: 'gt', value: 3 },
      ],
    });
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const root = f.nativeElement.querySelector('#a') as HTMLElement;
    const down = root.querySelectorAll<HTMLButtonElement>('button[aria-label^="Move down"]');
    expect(down[0].disabled).toBe(false);
    down[0].click();
    f.detectChanges();
    expect((f.componentInstance.query().rules[0] as { field: string }).field).toBe('age');
    const remove = root.querySelectorAll<HTMLButtonElement>('button[aria-label^="Remove"]');
    remove[0].click();
    f.detectChanges();
    expect(f.componentInstance.query().rules.length).toBe(1);
  });

  it('works with a reactive form control and can be disabled', async () => {
    const f = await render();
    const root = f.nativeElement.querySelector('#b') as HTMLElement;
    (Array.from(root.querySelectorAll<HTMLButtonElement>('button[tng-button]')).find((b) => b.textContent?.includes('Add rule')) as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.control.value.rules.length).toBe(1);
    expect(f.componentInstance.control.value.combinator).toBe('or');
    f.componentInstance.control.disable();
    f.detectChanges();
    expect((root.querySelector('.tng-filter__seg') as HTMLButtonElement).disabled).toBe(true);
  });

  it('moves focus with the arrow keys on tree items', async () => {
    const f = await render();
    const root = f.nativeElement.querySelector('#a') as HTMLElement;
    const items = root.querySelectorAll<HTMLElement>('[role="treeitem"]');
    items[0].focus();
    items[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(items[1]);
    items[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(document.activeElement).toBe(items[0]);
  });
});
