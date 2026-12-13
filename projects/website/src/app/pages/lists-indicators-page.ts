import { Component, signal } from '@angular/core';
import { TngAvatarGroup, TngAvatarGroupItem, TngChip, TngOrderList, TngPickList, TngProgressSpinner } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './lists-indicators-page.en.json';

registerEn('lists-indicators', en);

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
  imports: [TngOrderList, TngPickList, TngChip, TngProgressSpinner, TngAvatarGroup, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'lists-indicators.title' | t }}</h1>
    <p class="lead">{{ 'lists-indicators.lead' | t }}</p>

    <h2>{{ 'lists-indicators.order.heading' | t }}</h2>
    <web-demo [title]="'lists-indicators.order.reorder' | t" [code]="orderCode">
      <tng-order-list [(value)]="queue" [(selection)]="queueSel" field="title" header="Priorities" height="15rem" />
      <p class="muted">{{ 'lists-indicators.order.order' | t }} <code>{{ queueIds() }}</code></p>
    </web-demo>
    <web-demo [title]="'lists-indicators.order.template' | t" [code]="orderTplCode">
      <tng-order-list [(value)]="queue2" header="With owners" height="14rem">
        <ng-template #item let-t><strong>{{ t.title }}</strong> <small class="muted">· {{ t.owner }}</small></ng-template>
      </tng-order-list>
    </web-demo>

    <h2>{{ 'lists-indicators.pick.heading' | t }}</h2>
    <web-demo [title]="'lists-indicators.pick.move' | t" [code]="pickCode">
      <tng-pick-list [(source)]="available" [(target)]="chosen" field="title" sourceHeader="Available" targetHeader="Selected" height="14rem" />
      <p class="muted">{{ 'lists-indicators.pick.selected' | t: { count: chosen().length } }}</p>
    </web-demo>

    <h2>{{ 'lists-indicators.chip.heading' | t }}</h2>
    <web-demo [title]="'lists-indicators.chip.demo' | t" [code]="chipCode">
      <div class="row">
        <tng-chip label="Plain" />
        <tng-chip label="With icon" icon="user" />
        <tng-chip label="With image" [image]="face" />
        @for (t of tags(); track t) {
          <tng-chip [label]="t" [removable]="true" (removed)="removeTag(t)" />
        }
        <tng-chip label="Disabled" [removable]="true" [disabled]="true" />
      </div>
      <p class="muted">{{ 'lists-indicators.chip.note' | t }}</p>
    </web-demo>

    <h2>{{ 'lists-indicators.spinner.heading' | t }}</h2>
    <web-demo [title]="'lists-indicators.spinner.demo' | t" [code]="spinnerCode">
      <div class="row">
        <tng-progress-spinner />
        <tng-progress-spinner size="4rem" [strokeWidth]="5" />
        <tng-progress-spinner [value]="68" size="4rem" />
        <tng-progress-spinner [value]="20" size="2rem" [strokeWidth]="12" label="Upload" />
      </div>
    </web-demo>

    <h2>{{ 'lists-indicators.avatars.heading' | t }}</h2>
    <web-demo [title]="'lists-indicators.avatars.demo' | t" [code]="groupCode">
      <div class="row">
        <tng-avatar-group [items]="people" [max]="4" />
        <tng-avatar-group [items]="people" [max]="3" size="sm" />
        <tng-avatar-group [items]="people" [max]="0" size="lg" />
      </div>
    </web-demo>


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
