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

@Component({
  imports: [TngKanban],
  template: `
    <tng-kanban
      [(columns)]="cols"
      [cardId]="idOf"
      [canDrop]="canDrop"
      [beforeMove]="guard"
      [enterAction]="enter"
      (cardMoved)="moves.push($event)"
      (cardOpened)="opened.push($event.id)"
    />
  `,
})
class Host2 {
  cols = signal<TngKanbanColumn<Task>[]>([
    { id: 'todo', title: 'To do', cards: [{ id: 1, title: 'A' }] },
    { id: 'locked', title: 'Locked', disabled: true, cards: [{ id: 5, title: 'L' }] },
    { id: 'fold', title: 'Fold', collapsible: true, collapsed: true, cards: [{ id: 6, title: 'F' }] },
    { id: 'done', title: 'Done', collapsible: true, cards: [] },
  ]);
  idOf = idOf;
  canDrop: ((c: Task, f: TngKanbanColumn<Task>, t: TngKanbanColumn<Task>) => boolean) | null = null;
  guard: ((m: TngKanbanMove<Task>) => boolean | Promise<boolean>) | null = null;
  enter: 'pickup' | 'open' = 'pickup';
  moves: TngKanbanMove<Task>[] = [];
  opened: number[] = [];
}

describe('TngKanban column rules and guards', () => {
  const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  async function mk(setup: (h: Host2) => void = () => {}) {
    const f = TestBed.configureTestingModule({ imports: [Host2] }).createComponent(Host2);
    setup(f.componentInstance);
    await settle(f);
    return f;
  }
  const key = (f: any, k: string, el: Element) => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    return settle(f);
  };
  const card = (f: any, id: number) => f.nativeElement.querySelector(`[data-tng-key="${id}"]`) as HTMLElement;
  const live = (f: any) => (f.nativeElement.querySelector('[role="status"]') as HTMLElement).textContent!.replace(/ /g, '');

  it('skips locked and collapsed columns with the keyboard and cannot pick up from a locked column', async () => {
    const f = await mk();
    await key(f, ' ', card(f, 1));
    await key(f, 'ArrowRight', card(f, 1));
    await key(f, ' ', card(f, 1));
    expect(f.componentInstance.cols()[3].cards.map((c) => c.id)).toEqual([1]);
    await key(f, ' ', card(f, 5));
    expect(live(f)).not.toContain('PickedupL');
  });

  it('honours canDrop', async () => {
    const f = await mk((h) => (h.canDrop = (_c, _f, t) => t.id !== 'done'));
    await key(f, ' ', card(f, 1));
    await key(f, 'ArrowRight', card(f, 1));
    await key(f, ' ', card(f, 1));
    expect(f.componentInstance.moves.length).toBe(0);
    expect(f.componentInstance.cols()[0].cards.length).toBe(1);
  });

  it('collapses and expands a column', async () => {
    const f = await mk();
    const toggles = f.nativeElement.querySelectorAll('.tng-kanban__toggle') as NodeListOf<HTMLElement>;
    expect(toggles.length).toBe(2);
    expect(toggles[0].getAttribute('aria-expanded')).toBe('false');
    toggles[0].click();
    await settle(f);
    expect((f.nativeElement.querySelectorAll('.tng-kanban__toggle')[0] as HTMLElement).getAttribute('aria-expanded')).toBe('true');
  });

  it('fires cardMoved only after an async guard resolves true', async () => {
    let release!: (v: boolean) => void;
    const f = await mk((h) => (h.guard = () => new Promise<boolean>((r) => (release = r))));
    await key(f, ' ', card(f, 1));
    await key(f, 'ArrowRight', card(f, 1));
    await key(f, ' ', card(f, 1));
    expect(f.componentInstance.moves.length).toBe(0);
    expect(f.componentInstance.cols()[0].cards.length).toBe(1);
    release(true);
    await settle(f);
    expect(f.componentInstance.moves.length).toBe(1);
    expect(f.componentInstance.cols()[0].cards.length).toBe(0);
  });

  it('keeps the card when the guard resolves false', async () => {
    const f = await mk((h) => (h.guard = async () => false));
    await key(f, ' ', card(f, 1));
    await key(f, 'ArrowRight', card(f, 1));
    await key(f, ' ', card(f, 1));
    await settle(f);
    expect(f.componentInstance.moves.length).toBe(0);
    expect(f.componentInstance.cols()[0].cards.length).toBe(1);
  });

  it('opens a card with Enter and picks it up with Space when enterAction is open', async () => {
    const f = await mk((h) => (h.enter = 'open'));
    await key(f, 'Enter', card(f, 1));
    expect(f.componentInstance.opened).toEqual([1]);
    expect(live(f)).not.toContain('Pickedup');
    await key(f, ' ', card(f, 1));
    expect(live(f)).toContain('PickedupA');
  });
});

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

@Component({
  imports: [TngKanban],
  template: `
    <tng-kanban [(columns)]="cols" [cardId]="idOf">
      <ng-template #columnHeader let-col let-count="count"><span class="mine">{{ col.title }} {{ count }}</span></ng-template>
    </tng-kanban>
  `,
})
class HostCustomHeader {
  cols = signal<TngKanbanColumn<Task>[]>([{ id: 'todo', title: 'To do', cards: [{ id: 1, title: 'A' }] }]);
  idOf = idOf;
}

describe('TngKanban custom column header', () => {
  it('does not add its own count badge next to the template', () => {
    const f = TestBed.createComponent(HostCustomHeader);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.mine')).toBeTruthy();
    expect(el.querySelector('.tng-kanban__count')).toBeNull();
  });
});

describe('TngKanban canReorder', () => {
  it('is an input that defaults to no restriction', () => {
    const f = TestBed.createComponent(Host2);
    f.detectChanges();
    const k = f.debugElement.children[0].componentInstance as TngKanban<Task>;
    expect(k.canReorder()).toBeNull();
  });
});
