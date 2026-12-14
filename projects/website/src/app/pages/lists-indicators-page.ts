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

    <web-demo [title]="'lists-indicators.spinner.custom' | t" [code]="spinnerSvgCode">
      <div class="row">
        <tng-progress-spinner [svg]="logoSvg" animation="pulse" size="3rem" />
        <tng-progress-spinner [svg]="gearSvg" animation="spin" size="3rem" />
        <tng-progress-spinner [svg]="dropSvg" animation="bounce" size="3rem" style="color: #0284c7" />
        <tng-progress-spinner icon="tng-plus:gavel" animation="pulse" size="3rem" />
        <tng-progress-spinner [svg]="logoSvg" animation="spin" size="3.5rem" />
        <tng-progress-spinner [svg]="logoSvg" animation="beat" size="3.5rem" />
        <tng-progress-spinner [svg]="logoSvg" animation="flip" size="3.5rem" />
        <tng-progress-spinner [svg]="logoSvg" animation="float" size="3.5rem" />
      </div>
    </web-demo>

    <web-demo [title]="'lists-indicators.spinner.all' | t" [code]="spinnerAllCode">
      <div class="anim-grid">
        @for (a of animations; track a) {
          <figure class="anim-cell">
            <tng-progress-spinner [svg]="a === 'draw' ? gearSvg : logoSvg" [animation]="a" size="2.6rem" [label]="a" [style.color]="a === 'draw' ? 'var(--tng-primary)' : null" />
            <figcaption>{{ a }}</figcaption>
          </figure>
        }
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
    .anim-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr)); gap: 1rem 0.5rem; width: 100%; }
    .anim-cell { display: flex; flex-direction: column; align-items: center; gap: 0.4rem; margin: 0; }
    .anim-cell figcaption { font-size: 0.75rem; color: var(--tng-text-muted); }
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
  protected readonly gearSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>';
  protected readonly dropSvg = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.5C12 2.5 5 10 5 15a7 7 0 0014 0c0-5-7-12.5-7-12.5z"/></svg>';
  protected readonly logoSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="4" y="3" width="16" height="12" rx="3.5" fill="#075985"/><rect x="24" y="3" width="16" height="12" rx="3.5" fill="#0369a1"/><rect x="44" y="3" width="16" height="12" rx="3.5" fill="#0ea5e9"/><rect x="24" y="18" width="16" height="12" rx="3.5" fill="#0369a1"/><rect x="28" y="33" width="16" height="12" rx="3.5" fill="#0ea5e9"/><rect x="24" y="48" width="16" height="12" rx="3.5" fill="#7dd3fc"/></svg>';
  protected readonly spinnerSvgCode = `<tng-progress-spinner [svg]="logoSvg" animation="pulse" size="3rem" />
<tng-progress-spinner [svg]="gearSvg" animation="spin" size="3rem" />
<tng-progress-spinner icon="tng-plus:gavel" animation="pulse" size="3rem" />`;
  protected readonly animations = ['spin', 'spin-reverse', 'spin-slow', 'spin-steps', 'flip', 'swing', 'wobble', 'shake', 'pulse', 'beat', 'zoom', 'fade', 'blink', 'bounce', 'float', 'ping', 'draw'] as const;
  protected readonly spinnerAllCode = `<tng-progress-spinner [svg]="logo" animation="beat" />
<!-- spin, spin-reverse, spin-slow, spin-steps, flip, swing, wobble, shake, pulse, beat, zoom, fade, blink, bounce, float, ping, draw, none -->`;
  protected readonly spinnerCode = `<tng-progress-spinner />
<tng-progress-spinner [value]="68" size="4rem" />`;
  protected readonly groupCode = `<tng-avatar-group [items]="people" [max]="4" />

people: TngAvatarGroupItem[] = [{ label: 'Mei Tanaka' }, { label: 'Omar Haddad', image: 'omar.jpg' }];`;
}
