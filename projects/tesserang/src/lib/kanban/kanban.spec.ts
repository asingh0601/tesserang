import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { indexFromCenters, nearestRect, relocate, TngKanbanColumn, TngKanbanMove } from './kanban-logic';
import { TngKanban } from './kanban';

interface Task {
  id: number;
  title: string;
}

const board = (): TngKanbanColumn<Task>[] => [
  { id: 'todo', title: 'To do', cards: [{ id: 1, title: 'Write docs' }, { id: 2, title: 'Fix login' }] },
  { id: 'doing', title: 'In progress', limit: 1, cards: [{ id: 3, title: 'Review PR' }] },
  { id: 'done', title: 'Done', cards: [] },
];
const idOf = (t: Task) => t.id;

describe('kanban logic', () => {
  it('moves a card to another column without changing the input', () => {
    const before = board();
    const r = relocate(before, idOf, '1', 'doing', 1);
    expect(r.move).toEqual({ card: { id: 1, title: 'Write docs' }, from: 'todo', to: 'doing', index: 1, fromIndex: 0 });
    expect(r.columns[0].cards.map((c) => c.id)).toEqual([2]);
    expect(r.columns[1].cards.map((c) => c.id)).toEqual([3, 1]);
    expect(before[0].cards.length).toBe(2);
  });

  it('reorders inside a column and ignores a no-op', () => {
    const r = relocate(board(), idOf, '1', 'todo', 1);
    expect(r.columns[0].cards.map((c) => c.id)).toEqual([2, 1]);
    expect(r.move?.index).toBe(1);
    expect(relocate(board(), idOf, '1', 'todo', 0).move).toBeNull();
  });

  it('clamps the index and ignores unknown cards or columns', () => {
    expect(relocate(board(), idOf, '2', 'done', 99).columns[2].cards.length).toBe(1);
    expect(relocate(board(), idOf, '9', 'done', 0).move).toBeNull();
    expect(relocate(board(), idOf, '1', 'nope', 0).move).toBeNull();
  });

  it('finds the drop index and the nearest rectangle', () => {
    expect(indexFromCenters([10, 50, 90], 60)).toBe(2);
    expect(indexFromCenters([], 60)).toBe(0);
    const rects = [
      { left: 0, right: 100, top: 0, bottom: 100 },
      { left: 120, right: 220, top: 0, bottom: 100 },
    ];
    expect(nearestRect(rects, 50, 50)).toBe(0);
    expect(nearestRect(rects, 112, 50)).toBe(1);
    expect(nearestRect([], 0, 0)).toBe(-1);
  });
});

@Component({
  imports: [TngKanban],
  template: `
    <tng-kanban [(columns)]="cols" [cardId]="idOf" [showAdd]="true" (cardMoved)="moves.push($event)" (cardAdd)="added.push($event.id)">
      <ng-template #card let-t let-col="column"><b class="t">{{ t.title }}</b></ng-template>
    </tng-kanban>
  `,
})
class Host {
  cols = signal(board());
  idOf = idOf;
  moves: TngKanbanMove<Task>[] = [];
  added: (string | number)[] = [];
}

describe('TngKanban', () => {
  async function render() {
    const f = TestBed.configureTestingModule({ imports: [Host] }).createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const key = (f: any, k: string, el: Element) => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    return settle(f);
  };
  const card = (f: any, id: number) => f.nativeElement.querySelector(`[data-tng-key="${id}"]`) as HTMLElement;
  const live = (f: any) => (f.nativeElement.querySelector('[role="status"]') as HTMLElement).textContent!.replace(/ /g, '');

  it('renders columns, cards through the slot, counts, the limit warning and empty text', async () => {
    const f = await render();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelectorAll('[data-tng-col]').length).toBe(3);
    expect(el.querySelectorAll('.t').length).toBe(3);
    expect(el.querySelector('.tng-kanban__empty')?.textContent).toContain('No cards');
    expect(el.querySelector('.tng-kanban__warn')).toBeNull();
    expect(el.querySelectorAll('.tng-kanban__add').length).toBe(3);
  });

  it('shows the warning when a column goes over its limit', async () => {
    const f = await render();
    f.componentInstance.cols.update((c) => c.map((x) => (x.id === 'doing' ? { ...x, cards: [...x.cards, { id: 7, title: 'Extra' }] } : x)));
    await settle(f);
    expect(f.nativeElement.querySelectorAll('.tng-kanban__warn').length).toBe(1);
  });

  it('uses a roving tabindex', async () => {
    const f = await render();
    const tabbable = Array.from(f.nativeElement.querySelectorAll('[data-tng-key]')).filter((e: any) => e.tabIndex === 0);
    expect(tabbable.length).toBe(1);
  });

  it('moves a card with the keyboard, announces it and emits cardMoved on drop', async () => {
    const f = await render();
    await key(f, ' ', card(f, 2));
    expect(live(f)).toContain('Picked up Fix login, position 2 of 2 in To do');
    await key(f, 'ArrowRight', card(f, 2));
    expect(live(f)).toBe('Moved Fix login to In progress, position 2 of 2');
    // still a preview: the model is untouched until the drop
    expect(f.componentInstance.cols()[1].cards.length).toBe(1);
    await key(f, 'ArrowUp', card(f, 2));
    expect(live(f)).toBe('Moved Fix login to In progress, position 1 of 2');
    await key(f, 'Enter', card(f, 2));
    expect(live(f)).toContain('Dropped Fix login in In progress, position 1 of 2');
    const cols = f.componentInstance.cols();
    expect(cols[0].cards.map((c) => c.id)).toEqual([1]);
    expect(cols[1].cards.map((c) => c.id)).toEqual([2, 3]);
    expect(f.componentInstance.moves.length).toBe(1);
    expect(f.componentInstance.moves[0]).toMatchObject({ from: 'todo', to: 'doing', index: 0, fromIndex: 1 });
    expect(live(f)).toContain('over its limit');
  });

  it('cancels with Escape and leaves the board as it was', async () => {
    const f = await render();
    await key(f, ' ', card(f, 1));
    await key(f, 'ArrowRight', card(f, 1));
    await key(f, 'Escape', card(f, 1));
    expect(live(f)).toContain('Move cancelled');
    expect(f.componentInstance.cols()[0].cards.length).toBe(2);
    expect(f.componentInstance.moves.length).toBe(0);
  });

  it('moves focus between cards with the arrow keys when nothing is picked up', async () => {
    const f = await render();
    card(f, 1).focus();
    await key(f, 'ArrowDown', card(f, 1));
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement).toBe(card(f, 2));
  });

  it('emits cardAdd with the column', async () => {
    const f = await render();
    (f.nativeElement.querySelectorAll('.tng-kanban__add')[2] as HTMLElement).click();
    expect(f.componentInstance.added).toEqual(['done']);
  });
});
