import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TngBadge, TngButton, TngSortableList, TngSortableReorder } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

interface Task {
  id: number;
  title: string;
  owner: string;
  pinned?: boolean;
}

@Component({
  imports: [RouterLink, TngSortableList, TngBadge, TngButton, DemoBlock],
  template: `
    <h1>Sortable list</h1>
    <p class="lead">
      A list you reorder by dragging with a mouse, finger or pen, or with the keyboard alone. Bind <code>[(items)]</code>, render each item with an
      <code>#item</code> template and listen to <code>(reordered)</code> for the from and to indexes. Every keyboard step is spoken through the
      <a routerLink="/live-announcer">live announcer</a>.
    </p>

    <web-demo title="With a drag handle and a template" [code]="handleCode" [ts]="handleTs">
      <tng-sortable-list [(items)]="tasks" [handle]="true" [itemKey]="byId" ariaLabel="Release checklist" (reordered)="log($event)">
        <ng-template #item let-task let-i="index">
          <span class="task">
            <span class="task__n">{{ i + 1 }}</span>
            <span class="task__title">{{ task.title }}</span>
            <tng-badge severity="neutral">{{ task.owner }}</tng-badge>
          </span>
        </ng-template>
      </tng-sortable-list>
      <p class="muted" aria-live="off">Last move: {{ last() }}</p>
    </web-demo>

    <web-demo title="No handle: the whole row drags (long press on touch)" [code]="plainCode" [ts]="plainTs">
      <tng-sortable-list [(items)]="fruit" ariaLabel="Favourite fruit, in order" />
    </web-demo>

    <web-demo title="Horizontal, and a pinned item that cannot be picked up" [code]="rowCode" [ts]="rowTs">
      <tng-sortable-list [(items)]="steps" direction="horizontal" [itemKey]="byId" [itemDisabled]="isPinned" ariaLabel="Checkout steps">
        <ng-template #item let-step>
          <span class="step">{{ step.title }}</span>
        </ng-template>
      </tng-sortable-list>
    </web-demo>

    <web-demo title="Move up and down buttons for people who do not drag" [code]="buttonCode" [ts]="buttonTs">
      <tng-sortable-list #withButtons [(items)]="queue" [itemKey]="byId" ariaLabel="Print queue">
        <ng-template #item let-job let-i="index" let-first="first" let-last="last">
          <span class="job">
            <span class="job__title">{{ job.title }}</span>
            <span class="job__btns">
              <button tng-button variant="outline" size="sm" [disabled]="first" [attr.aria-label]="'Move ' + job.title + ' up'" (click)="withButtons.moveItem(i, i - 1)">Up</button>
              <button tng-button variant="outline" size="sm" [disabled]="last" [attr.aria-label]="'Move ' + job.title + ' down'" (click)="withButtons.moveItem(i, i + 1)">Down</button>
            </span>
          </span>
        </ng-template>
      </tng-sortable-list>
    </web-demo>

    <web-demo title="5,000 items" [code]="bigCode" [ts]="bigTs">
      <p class="muted">Drag near the top or bottom edge and the list scrolls by itself. The drop position is found with a binary search, so a long list stays smooth.</p>
      <div class="big">
        <tng-sortable-list [(items)]="big" [itemKey]="byId" [handle]="true" ariaLabel="Large list" (reordered)="bigLast.set($event)" />
      </div>
      <p class="muted">{{ bigText() }}</p>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>One item (or one handle) is a tab stop; <kbd>Up</kbd> and <kbd>Down</kbd> (<kbd>Left</kbd> and <kbd>Right</kbd> in a horizontal list), <kbd>Home</kbd> and <kbd>End</kbd> move focus between items.</li>
      <li><kbd>Space</kbd> or <kbd>Enter</kbd> picks the focused item up. Then the arrow keys move it one place, <kbd>Home</kbd> and <kbd>End</kbd> jump to the ends, <kbd>Space</kbd> or <kbd>Enter</kbd> drops it, <kbd>Escape</kbd> or <kbd>Tab</kbd> puts it back. Your array changes only on drop.</li>
      <li>Each step is announced through <code>TngLiveAnnouncer</code>, for example <em>Dropped Write release notes, position 3 of 5</em>. Every sentence can be replaced with <code>messages</code>, and <code>[announce]="false"</code> turns it off.</li>
      <li>Mouse and pen start a drag after 4 px of movement. With a handle, touch drags from the handle at once; without one, press and hold for 240 ms so a swipe still scrolls the page.</li>
      <li>Buttons, links and fields inside an item keep working. Mark anything else with <code>data-tng-no-drag</code>. A placeholder shows where the item will land.</li>
      <li>Pointer drags are not the only way: provide buttons that call <code>moveItem</code> (third demo) when users cannot drag at all.</li>
      <li>All colours are <code>--tng-*</code> tokens, so dark mode follows the theme. Set <code>--tng-sortable-max-height</code> to give the list its own scroll area.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
    .task { display: flex; align-items: center; gap: 0.6rem; min-width: 0; }
    .task__n { flex: none; width: 1.5rem; height: 1.5rem; border-radius: 50%; background: color-mix(in srgb, var(--tng-primary) 16%, transparent); font-size: 0.8rem; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
    .task__title { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    .step { display: block; padding: 0.1rem 0.5rem; white-space: nowrap; }
    .job { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
    .job__btns { display: inline-flex; gap: 0.4rem; }
    .big { --tng-sortable-max-height: 18rem; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
    kbd { padding: 0 0.35rem; border: 1px solid var(--tng-border-strong); border-radius: 4px; font-family: ui-monospace, Consolas, monospace; font-size: 0.85em; }
  `,
})
export class SortableListPage {
  protected readonly byId = (t: { id: number }) => t.id;
  protected readonly isPinned = (t: Task) => !!t.pinned;
  protected readonly last = signal('none yet');

  protected readonly tasks = signal<Task[]>([
    { id: 1, title: 'Freeze the release branch', owner: 'Maya' },
    { id: 2, title: 'Run the end-to-end suite', owner: 'Ravi' },
    { id: 3, title: 'Write the release notes', owner: 'Lena' },
    { id: 4, title: 'Tag and publish to npm', owner: 'Tomas' },
    { id: 5, title: 'Announce on the blog', owner: 'Lena' },
  ]);

  protected readonly fruit = signal(['Apricot', 'Blueberry', 'Cherry', 'Dragon fruit', 'Elderberry', 'Fig']);

  protected readonly steps = signal<Task[]>([
    { id: 1, title: 'Cart', owner: '', pinned: true },
    { id: 2, title: 'Shipping', owner: '' },
    { id: 3, title: 'Payment', owner: '' },
    { id: 4, title: 'Review', owner: '' },
    { id: 5, title: 'Confirmation', owner: '', pinned: true },
  ]);

  protected readonly queue = signal<Task[]>([
    { id: 1, title: 'Invoice 2041.pdf', owner: '' },
    { id: 2, title: 'Shipping labels.pdf', owner: '' },
    { id: 3, title: 'Quarterly report.pdf', owner: '' },
  ]);

  protected readonly big = signal<Task[]>(Array.from({ length: 5000 }, (_, i) => ({ id: i + 1, title: `Row ${i + 1}`, owner: '' })));
  protected readonly bigLast = signal<TngSortableReorder<Task> | null>(null);
  protected readonly bigText = computed(() => {
    const r = this.bigLast();
    return r ? `"${r.item.title}" moved from ${r.from + 1} to ${r.to + 1}.` : 'Drag a row by its handle, or focus a handle and press Space.';
  });

  protected log(r: TngSortableReorder<Task>): void {
    this.last.set(`"${r.item.title}" from ${r.from + 1} to ${r.to + 1}`);
  }

  protected readonly handleCode = `<tng-sortable-list [(items)]="tasks" [handle]="true" [itemKey]="byId" ariaLabel="Release checklist" (reordered)="log($event)">
  <ng-template #item let-task let-i="index">
    <span>{{ i + 1 }}</span> {{ task.title }} <tng-badge>{{ task.owner }}</tng-badge>
  </ng-template>
</tng-sortable-list>`;
  protected readonly handleTs = `import { TngSortableList, TngSortableReorder } from 'tesserang';

byId = (t: Task) => t.id;
tasks = signal<Task[]>([
  { id: 1, title: 'Freeze the release branch', owner: 'Maya' },
  { id: 2, title: 'Run the end-to-end suite', owner: 'Ravi' },
]);

log(r: TngSortableReorder<Task>) {
  // { item, from, to, items }
  console.log(r.item.title, r.from, '->', r.to);
}`;

  protected readonly plainCode = `<tng-sortable-list [(items)]="fruit" ariaLabel="Favourite fruit, in order" />`;
  protected readonly plainTs = `fruit = signal(['Apricot', 'Blueberry', 'Cherry']);
// items without an id are tracked by value; repeated values still work`;

  protected readonly rowCode = `<tng-sortable-list [(items)]="steps" direction="horizontal" [itemKey]="byId" [itemDisabled]="isPinned" ariaLabel="Checkout steps">
  <ng-template #item let-step>{{ step.title }}</ng-template>
</tng-sortable-list>`;
  protected readonly rowTs = `isPinned = (s: Step) => !!s.pinned; // cannot be picked up; others can move past it`;

  protected readonly buttonCode = `<tng-sortable-list #list [(items)]="queue" [itemKey]="byId">
  <ng-template #item let-job let-i="index" let-first="first" let-last="last">
    {{ job.title }}
    <button tng-button size="sm" [disabled]="first" (click)="list.moveItem(i, i - 1)">Up</button>
    <button tng-button size="sm" [disabled]="last" (click)="list.moveItem(i, i + 1)">Down</button>
  </ng-template>
</tng-sortable-list>`;
  protected readonly buttonTs = `// moveItem(from, to) updates [(items)], emits reordered and announces the new position`;

  protected readonly bigCode = `<div style="--tng-sortable-max-height: 18rem">
  <tng-sortable-list [(items)]="big" [itemKey]="byId" [handle]="true" />
</div>`;
  protected readonly bigTs = `big = signal(Array.from({ length: 5000 }, (_, i) => ({ id: i + 1, title: 'Row ' + (i + 1) })));`;
}
