import { Component, signal } from '@angular/core';
import { TngBadge, TngKanban, TngKanbanColumn, TngKanbanMove } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

interface Task {
  id: number;
  title: string;
  who: string;
  tag: 'bug' | 'feature' | 'chore';
}

@Component({
  imports: [TngKanban, TngBadge, DemoBlock],
  template: `
    <h1>Kanban board</h1>
    <p class="lead">
      Columns of cards you move with the mouse, a finger or a pen, or with the keyboard alone. Bind
      <code>[(columns)]</code> and render a card with a <code>#card</code> template; the board updates your array and emits
      <code>cardMoved</code>.
    </p>

    <web-demo title="Board with a card template" [code]="basicCode" [ts]="basicTs">
      <tng-kanban [(columns)]="board" [cardId]="byId" (cardMoved)="log($event)">
        <ng-template #card let-task>
          <div class="task">
            <strong>{{ task.title }}</strong>
            <span class="task__row">
              <tng-badge [severity]="task.tag === 'bug' ? 'danger' : task.tag === 'feature' ? 'primary' : 'neutral'">{{ task.tag }}</tng-badge>
              <small>{{ task.who }}</small>
            </span>
          </div>
        </ng-template>
      </tng-kanban>
      <p class="muted">Last move: {{ last() }}</p>
    </web-demo>

    <web-demo title="Work-in-progress limits, empty columns and add buttons" [code]="limitCode" [ts]="limitTs">
      <tng-kanban [(columns)]="limited" [cardId]="byId" [showAdd]="true" emptyText="Drop a card here" addLabel="New task" (cardAdd)="add($event.id)">
        <ng-template #card let-task>{{ task.title }}</ng-template>
      </tng-kanban>
    </web-demo>

    <web-demo title="Custom column header and accent colours" [code]="headerCode" [ts]="headerTs">
      <tng-kanban [(columns)]="coloured" [cardId]="byId">
        <ng-template #columnHeader let-col let-count="count">
          <span class="head"><i class="dot" [style.background]="col.color"></i>{{ col.title }} <small>({{ count }})</small></span>
        </ng-template>
        <ng-template #card let-task let-column="column">
          <div class="task">
            <strong>{{ task.title }}</strong>
            <small>{{ task.who }} · in {{ column.title }}</small>
          </div>
        </ng-template>
      </tng-kanban>
    </web-demo>

    <web-demo title="Disabled" [code]="disabledCode">
      <tng-kanban [columns]="frozen" [cardId]="byId" [disabled]="true" ariaLabel="Read-only board">
        <ng-template #card let-task>{{ task.title }}</ng-template>
      </tng-kanban>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>Only one card is a tab stop at a time (roving tabindex): Tab enters the board, the arrow keys move focus between cards (Up and Down inside a column, Left and Right to the neighbouring column).</li>
      <li>Space or Enter picks a card up. Then Left and Right change column, Up and Down reorder, Space or Enter drops it, Escape or Tab cancels and returns it. The model changes only on drop.</li>
      <li>A live region announces every step, for example <em>Moved Fix login to In progress, position 2 of 4</em>, and says when a column goes over its limit. Every text is an input, and <code>messages</code> replaces the spoken sentences.</li>
      <li>Mouse and pen start a drag after 4 px of movement. On touch, press and hold a card for a moment to lift it; a quick swipe scrolls the board instead. The board scrolls by itself when you hold a card near an edge.</li>
      <li>Buttons, links and form fields inside a card keep working and do not start a drag; add <code>data-tng-no-drag</code> to any other element that must not.</li>
      <li>Below 40rem of board width the columns stack. Every colour comes from the <code>--tng-*</code> tokens, so dark mode follows the theme.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
    .task { display: flex; flex-direction: column; gap: 0.4rem; }
    .task__row { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
    .task small, .head small { color: var(--tng-text-muted); }
    .head { display: inline-flex; align-items: center; gap: 0.4rem; }
    .dot { width: 0.6rem; height: 0.6rem; border-radius: 50%; display: inline-block; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class KanbanPage {
  protected readonly byId = (t: Task) => t.id;
  protected readonly last = signal('none yet');

  protected readonly board = signal<TngKanbanColumn<Task>[]>([
    {
      id: 'todo',
      title: 'To do',
      cards: [
        { id: 1, title: 'Fix login redirect', who: 'Maya', tag: 'bug' },
        { id: 2, title: 'Invoice PDF export', who: 'Ravi', tag: 'feature' },
        { id: 3, title: 'Upgrade dependencies', who: 'Lena', tag: 'chore' },
      ],
    },
    {
      id: 'doing',
      title: 'In progress',
      cards: [
        { id: 4, title: 'Dark mode for settings', who: 'Tomas', tag: 'feature' },
        { id: 5, title: 'Flaky upload test', who: 'Maya', tag: 'bug' },
      ],
    },
    { id: 'review', title: 'In review', cards: [{ id: 6, title: 'Rate limit the API', who: 'Ravi', tag: 'chore' }] },
    { id: 'done', title: 'Done', cards: [{ id: 7, title: 'Cookie banner copy', who: 'Lena', tag: 'chore' }] },
  ]);

  protected readonly limited = signal<TngKanbanColumn<Task>[]>([
    {
      id: 'todo',
      title: 'Backlog',
      cards: [
        { id: 11, title: 'Audit log filters', who: 'Maya', tag: 'feature' },
        { id: 12, title: 'Timezone bug in reports', who: 'Ravi', tag: 'bug' },
      ],
    },
    {
      id: 'doing',
      title: 'In progress (max 2)',
      limit: 2,
      cards: [
        { id: 13, title: 'Bulk import', who: 'Tomas', tag: 'feature' },
        { id: 14, title: 'Email templates', who: 'Lena', tag: 'feature' },
      ],
    },
    { id: 'done', title: 'Done', cards: [] },
  ]);

  protected readonly coloured = signal<TngKanbanColumn<Task>[]>([
    { id: 'a', title: 'Ideas', color: '#8b5cf6', cards: [{ id: 21, title: 'Offline mode', who: 'Tomas', tag: 'feature' }] },
    { id: 'b', title: 'Building', color: '#0ea5e9', cards: [{ id: 22, title: 'Team workspaces', who: 'Maya', tag: 'feature' }] },
    { id: 'c', title: 'Shipped', color: '#16a34a', cards: [{ id: 23, title: 'CSV export', who: 'Ravi', tag: 'feature' }] },
  ]);

  protected readonly frozen: TngKanbanColumn<Task>[] = [
    { id: 'a', title: 'Open', cards: [{ id: 31, title: 'Renew certificate', who: 'Lena', tag: 'chore' }] },
    { id: 'b', title: 'Closed', cards: [{ id: 32, title: 'Rotate keys', who: 'Ravi', tag: 'chore' }] },
  ];

  private nextId = 100;

  protected log(m: TngKanbanMove<Task>): void {
    this.last.set(`"${m.card.title}" from ${m.from} (${m.fromIndex + 1}) to ${m.to} (${m.index + 1})`);
  }

  protected add(columnId: string | number): void {
    const id = ++this.nextId;
    this.limited.update((cols) =>
      cols.map((c) => (c.id === columnId ? { ...c, cards: [...c.cards, { id, title: `New task ${id - 100}`, who: 'You', tag: 'chore' as const }] } : c)),
    );
  }

  protected readonly basicCode = `<tng-kanban [(columns)]="board" [cardId]="byId" (cardMoved)="log($event)">
  <ng-template #card let-task>
    <strong>{{ task.title }}</strong>
    <tng-badge>{{ task.tag }}</tng-badge> <small>{{ task.who }}</small>
  </ng-template>
</tng-kanban>`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngBadge, TngKanban, TngKanbanColumn, TngKanbanMove } from 'tesserang';

interface Task { id: number; title: string; who: string; tag: string; }

@Component({
  imports: [TngKanban, TngBadge],
  template: \`<!-- the HTML tab -->\`,
})
export class Board {
  byId = (t: Task) => t.id;
  board = signal<TngKanbanColumn<Task>[]>([
    { id: 'todo', title: 'To do', cards: [{ id: 1, title: 'Fix login redirect', who: 'Maya', tag: 'bug' }] },
    { id: 'doing', title: 'In progress', cards: [] },
    { id: 'done', title: 'Done', cards: [] },
  ]);

  log(m: TngKanbanMove<Task>) {
    // { card, from, to, index, fromIndex }; from and to are column ids
    console.log(m.card.title, m.from, '->', m.to, 'at', m.index);
  }
}`;

  protected readonly limitCode = `<tng-kanban [(columns)]="limited" [cardId]="byId" [showAdd]="true"
  emptyText="Drop a card here" addLabel="New task" (cardAdd)="add($event.id)">
  <ng-template #card let-task>{{ task.title }}</ng-template>
</tng-kanban>`;
  protected readonly limitTs = `// A column shows a warning when cards.length > limit.
limited = signal<TngKanbanColumn<Task>[]>([
  { id: 'todo', title: 'Backlog', cards: [/* ... */] },
  { id: 'doing', title: 'In progress (max 2)', limit: 2, cards: [/* ... */] },
  { id: 'done', title: 'Done', cards: [] },
]);

add(columnId: string | number) {
  this.limited.update((cols) =>
    cols.map((c) => (c.id === columnId ? { ...c, cards: [...c.cards, newTask()] } : c)),
  );
}`;

  protected readonly headerCode = `<tng-kanban [(columns)]="coloured" [cardId]="byId">
  <ng-template #columnHeader let-col let-count="count">
    <span><i class="dot" [style.background]="col.color"></i>{{ col.title }} ({{ count }})</span>
  </ng-template>
  <ng-template #card let-task let-column="column">
    <strong>{{ task.title }}</strong> <small>{{ task.who }} in {{ column.title }}</small>
  </ng-template>
</tng-kanban>`;
  protected readonly headerTs = `coloured = signal<TngKanbanColumn<Task>[]>([
  { id: 'a', title: 'Ideas', color: '#8b5cf6', cards: [/* ... */] },
  { id: 'b', title: 'Building', color: '#0ea5e9', cards: [/* ... */] },
  { id: 'c', title: 'Shipped', color: '#16a34a', cards: [/* ... */] },
]);`;

  protected readonly disabledCode = `<tng-kanban [columns]="frozen" [cardId]="byId" [disabled]="true" ariaLabel="Read-only board">
  <ng-template #card let-task>{{ task.title }}</ng-template>
</tng-kanban>`;
}
