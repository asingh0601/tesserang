import { Component, signal } from '@angular/core';
import { TngBadge, TngButton, TngSortableList, TngSortableReorder } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './sortable-list-page.en.json';

registerEn('sortable-list', en);

interface Task {
  id: number;
  title: string;
  owner: string;
  pinned?: boolean;
}

@Component({
  imports: [TngSortableList, TngBadge, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'sortable-list.title' | t }}</h1>
    <p class="lead" [tHtml]="'sortable-list.lead'"></p>

    <web-demo [title]="'sortable-list.handle.title' | t" [code]="handleCode" [ts]="handleTs">
      <tng-sortable-list [(items)]="tasks" [handle]="true" [itemKey]="byId" ariaLabel="Release checklist" (reordered)="log($event)">
        <ng-template #item let-task let-i="index">
          <span class="task">
            <span class="task__n">{{ i + 1 }}</span>
            <span class="task__title">{{ task.title }}</span>
            <tng-badge severity="neutral">{{ task.owner }}</tng-badge>
          </span>
        </ng-template>
      </tng-sortable-list>
      <p class="muted" aria-live="off">{{ 'sortable-list.handle.lastMove' | t: { value: last() ? ('sortable-list.moveText' | t: { title: last()!.item.title, from: last()!.from + 1, to: last()!.to + 1 }) : ('sortable-list.handle.none' | t) } }}</p>
    </web-demo>

    <web-demo [title]="'sortable-list.plain.title' | t" [code]="plainCode" [ts]="plainTs">
      <tng-sortable-list [(items)]="fruit" ariaLabel="Favourite fruit, in order" />
    </web-demo>

    <web-demo [title]="'sortable-list.row.title' | t" [code]="rowCode" [ts]="rowTs">
      <tng-sortable-list [(items)]="steps" direction="horizontal" [itemKey]="byId" [itemDisabled]="isPinned" ariaLabel="Checkout steps">
        <ng-template #item let-step>
          <span class="step">{{ step.title }}</span>
        </ng-template>
      </tng-sortable-list>
    </web-demo>

    <web-demo [title]="'sortable-list.buttons.title' | t" [code]="buttonCode" [ts]="buttonTs">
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

    <web-demo [title]="'sortable-list.big.title' | t" [code]="bigCode" [ts]="bigTs">
      <p class="muted">{{ 'sortable-list.big.note' | t }}</p>
      <div class="big">
        <tng-sortable-list [(items)]="big" [itemKey]="byId" [handle]="true" ariaLabel="Large list" (reordered)="bigLast.set($event)" />
      </div>
      <p class="muted">{{ bigLast() ? ('sortable-list.big.moved' | t: { title: bigLast()!.item.title, from: bigLast()!.from + 1, to: bigLast()!.to + 1 }) : ('sortable-list.big.hint' | t) }}</p>
    </web-demo>

    <h2>{{ 'sortable-list.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'sortable-list.a11y.focus'"></li>
      <li [tHtml]="'sortable-list.a11y.pickUp'"></li>
      <li [tHtml]="'sortable-list.a11y.announce'"></li>
      <li [tHtml]="'sortable-list.a11y.pointer'"></li>
      <li [tHtml]="'sortable-list.a11y.inside'"></li>
      <li [tHtml]="'sortable-list.a11y.buttons'"></li>
      <li [tHtml]="'sortable-list.a11y.tokens'"></li>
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
  protected readonly last = signal<TngSortableReorder<Task> | null>(null);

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

  protected log(r: TngSortableReorder<Task>): void {
    this.last.set(r);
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
