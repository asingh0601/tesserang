import { Component, signal } from '@angular/core';
import { TngAvatarGroup, TngAvatarGroupItem, TngChip, TngOrderList, TngPickList, TngProgressSpinner } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

interface Task {
  id: number;
  title: string;
  owner: string;
}

const TASKS: Task[] = [
  { id: 1, title: 'Write the release notes', owner: 'Mei' },
  { id: 2, title: 'Review the pull requests', owner: 'Omar' },
  { id: 3, title: 'Update the dependencies', owner: 'Luis' },
  { id: 4, title: 'Fix the login redirect', owner: 'Priya' },
  { id: 5, title: 'Plan the next sprint', owner: 'Dana' },
  { id: 6, title: 'Clean up old branches', owner: 'Tomas' },
];

@Component({
  imports: [TngOrderList, TngPickList, TngChip, TngProgressSpinner, TngAvatarGroup, DemoBlock],
  template: `
    <h1>Order list, pick list, chip, progress spinner and avatar group</h1>
    <p class="lead">
      Two list editors, a few small display components and a spinner. The list editors work with the mouse (drag),
      the keyboard and touch (buttons).
    </p>

    <h2>Order list</h2>
    <web-demo title="Reorder with buttons, drag and Alt + arrows" [code]="orderCode">
      <tng-order-list [(value)]="queue" [(selection)]="queueSel" field="title" header="Priorities" height="15rem" />
      <p class="muted">Order: <code>{{ queueIds() }}</code></p>
    </web-demo>
    <web-demo title="Custom item template" [code]="orderTplCode">
      <tng-order-list [(value)]="queue2" header="With owners" height="14rem">
        <ng-template #item let-t><strong>{{ t.title }}</strong> <small class="muted">· {{ t.owner }}</small></ng-template>
      </tng-order-list>
    </web-demo>

    <h2>Pick list</h2>
    <web-demo title="Move items between two lists" [code]="pickCode">
      <tng-pick-list [(source)]="available" [(target)]="chosen" field="title" sourceHeader="Available" targetHeader="Selected" height="14rem" />
      <p class="muted">{{ chosen().length }} selected. Double-click or press Enter on an item to move it, or drag it across.</p>
    </web-demo>

    <h2>Chip</h2>
    <web-demo title="Chips with icon, image and remove" [code]="chipCode">
      <div class="row">
        <tng-chip label="Plain" />
        <tng-chip label="With icon" icon="user" />
        <tng-chip label="With image" [image]="face" />
        @for (t of tags(); track t) {
          <tng-chip [label]="t" [removable]="true" (removed)="removeTag(t)" />
        }
        <tng-chip label="Disabled" [removable]="true" [disabled]="true" />
      </div>
      <p class="muted">Focus a removable chip and press Delete or Backspace.</p>
    </web-demo>

    <h2>Progress spinner</h2>
    <web-demo title="Indeterminate and determinate" [code]="spinnerCode">
      <div class="row">
        <tng-progress-spinner />
        <tng-progress-spinner size="4rem" [strokeWidth]="5" />
        <tng-progress-spinner [value]="68" size="4rem" />
        <tng-progress-spinner [value]="20" size="2rem" [strokeWidth]="12" label="Upload" />
      </div>
    </web-demo>

    <h2>Avatar group</h2>
    <web-demo title="Stacked avatars with a counter" [code]="groupCode">
      <div class="row">
        <tng-avatar-group [items]="people" [max]="4" />
        <tng-avatar-group [items]="people" [max]="3" size="sm" />
        <tng-avatar-group [items]="people" [max]="0" size="lg" />
      </div>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Input / output</th><th>Type</th><th>Applies to</th></tr></thead>
      <tbody>
        <tr><td>[(value)], [(selection)], field, header, height, controlsPosition, dragdrop</td><td>unknown[], string</td><td>order-list</td></tr>
        <tr><td>(reordered), #item, labels</td><td></td><td>order-list</td></tr>
        <tr><td>[(source)], [(target)], field, sourceHeader, targetHeader, height, dragdrop</td><td>unknown[], string</td><td>pick-list</td></tr>
        <tr><td>(moved), #item, labels</td><td>{{ '{' }} items, to {{ '}' }}</td><td>pick-list</td></tr>
        <tr><td>label, icon, image, imageAlt, removable, disabled, (removed)</td><td>string, boolean</td><td>chip</td></tr>
        <tr><td>value, strokeWidth, size, label</td><td>number | null (null spins), number, CSS length, string</td><td>progress-spinner</td></tr>
        <tr><td>items, max, size, ariaLabel</td><td>{{ '{' }} label, image? {{ '}' }}[], number, 'sm' | 'md' | 'lg'</td><td>avatar-group</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
  `,
})
export class ListsIndicatorsPage {
  protected readonly queue = signal<unknown[]>([...TASKS]);
  protected readonly queueSel = signal<unknown[]>([]);
  protected readonly queue2 = signal<unknown[]>([...TASKS].reverse());
  protected queueIds(): string {
    return (this.queue() as Task[]).map((t) => t.id).join(', ');
  }

  protected readonly available = signal<unknown[]>([...TASKS]);
  protected readonly chosen = signal<unknown[]>([]);

  protected readonly tags = signal(['Angular', 'Signals', 'Accessibility']);
  protected removeTag(t: string): void {
    this.tags.update((l) => l.filter((x) => x !== t));
  }
  protected readonly face =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" fill="#7c9cf0"/><circle cx="24" cy="19" r="9" fill="#fff"/><path d="M6 48c2-14 10-18 18-18s16 4 18 18z" fill="#fff"/></svg>');

  protected readonly people: TngAvatarGroupItem[] = ['Mei Tanaka', 'Omar Haddad', 'Priya Nair', 'Luis Ortega', 'Grace Obi', 'Tomas Berg', 'Hannah Cole'].map((label) => ({ label }));

  protected readonly orderCode = `<tng-order-list [(value)]="queue" [(selection)]="selected" field="title" header="Priorities" height="15rem" />

queue = signal<Task[]>([{ id: 1, title: 'Write the release notes' }, ...]);`;
  protected readonly orderTplCode = `<tng-order-list [(value)]="queue" header="With owners">
  <ng-template #item let-t><strong>{{ t.title }}</strong> · {{ t.owner }}</ng-template>
</tng-order-list>`;
  protected readonly pickCode = `<tng-pick-list [(source)]="available" [(target)]="chosen" field="title" sourceHeader="Available" targetHeader="Selected" />`;
  protected readonly chipCode = `<tng-chip label="With icon" icon="user" />
<tng-chip label="With image" [image]="url" />
<tng-chip [label]="tag" [removable]="true" (removed)="remove(tag)" />`;
  protected readonly spinnerCode = `<tng-progress-spinner />
<tng-progress-spinner [value]="68" size="4rem" />`;
  protected readonly groupCode = `<tng-avatar-group [items]="people" [max]="4" />

people: TngAvatarGroupItem[] = [{ label: 'Mei Tanaka' }, { label: 'Omar Haddad', image: 'omar.jpg' }];`;
}
