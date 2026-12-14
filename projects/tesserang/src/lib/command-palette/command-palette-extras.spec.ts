import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCommand, TngCommandPalette } from './command-palette';

@Component({
  imports: [TngCommandPalette],
  template: `<tng-command-palette [(open)]="open" [commands]="commands()" [filter]="filter()" (query)="queries.push($event)" />`,
})
class Host {
  open = signal(true);
  filter = signal(true);
  commands = signal<TngCommand[]>([
    { id: 'a', label: 'Alpha', description: 'First letter', badge: 'New' },
    { id: 'b', label: 'Beta', description: 'Second letter' },
  ]);
  queries: string[] = [];
}

describe('TngCommandPalette description, badge and query', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const input = () => document.querySelector('.tng-cmdk__input') as HTMLInputElement;
  async function type(f: { detectChanges(): void; whenStable(): Promise<unknown> }, text: string) {
    input().value = text;
    input().dispatchEvent(new Event('input', { bubbles: true }));
    f.detectChanges();
    await f.whenStable();
  }

  afterEach(() => {
    document.querySelectorAll('.tng-cmdk__mask').forEach((e) => e.remove());
    document.body.style.overflow = '';
  });

  it('shows a description and a badge on a row', async () => {
    await render();
    const rows = document.querySelectorAll('.tng-cmdk__option');
    expect(rows[0].querySelector('.tng-cmdk__desc')?.textContent).toBe('First letter');
    expect(rows[0].querySelector('.tng-cmdk__badge')?.textContent).toBe('New');
    expect(rows[1].querySelector('.tng-cmdk__badge')).toBeNull();
  });

  it('finds a command by its description', async () => {
    const f = await render();
    await type(f, 'second');
    expect(document.querySelectorAll('.tng-cmdk__option').length).toBe(1);
  });

  it('emits query while typing', async () => {
    const f = await render();
    await type(f, 'al');
    await type(f, 'alp');
    expect(f.componentInstance.queries).toEqual(['al', 'alp']);
  });

  it('keeps every command when filter is off', async () => {
    const f = await render();
    f.componentInstance.filter.set(false);
    f.detectChanges();
    await type(f, 'zzz');
    expect(document.querySelectorAll('.tng-cmdk__option').length).toBe(2);
  });
});
