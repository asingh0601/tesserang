import { Component, signal } from '@angular/core';
import { TngButton, TngSelectionToolbar } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './selection-toolbar-page.en.json';

registerEn('selection-toolbar', en);

interface Mail {
  id: number;
  from: string;
  subject: string;
}

const MAILS: Mail[] = [
  { id: 1, from: 'Dana Whitfield', subject: 'Quarterly numbers are in' },
  { id: 2, from: 'Omar Haddad', subject: 'Deploy window moved to Thursday' },
  { id: 3, from: 'Priya Nair', subject: 'Design review notes' },
  { id: 4, from: 'Luis Ortega', subject: 'Invoice 2041 is overdue' },
  { id: 5, from: 'Mei Tanaka', subject: 'Welcome to the team' },
  { id: 6, from: 'Grace Obi', subject: 'Support rota for December' },
  { id: 7, from: 'Tomas Berg', subject: 'Customer call follow up' },
  { id: 8, from: 'Hannah Cole', subject: 'Budget draft v3' },
  { id: 9, from: 'Sam Rivera', subject: 'Lunch on Friday?' },
  { id: 10, from: 'Asha Verma', subject: 'Travel receipts' },
];

@Component({
  imports: [TngSelectionToolbar, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'selection-toolbar.title' | t }}</h1>
    <p class="lead" [tHtml]="'selection-toolbar.lead'"></p>

    <web-demo [title]="'selection-toolbar.demos.bottom.title' | t" [code]="bottomCode" [ts]="bottomTs">
      <div class="box" role="group" [attr.aria-label]="'selection-toolbar.demos.bottom.inbox' | t">
        @for (m of mails(); track m.id) {
          <label class="row">
            <input type="checkbox" [checked]="isOn(m.id)" (change)="toggle(m.id)" />
            <span class="from">{{ m.from }}</span>
            <span class="subject">{{ m.subject }}</span>
          </label>
        } @empty {
          <p class="empty">{{ 'selection-toolbar.demos.bottom.empty' | t }}</p>
        }
        <tng-selection-toolbar [count]="selected().size" [total]="mails().length" (selectAll)="selectAll()" (clear)="clear()">
          <button tng-button size="sm" variant="outline" type="button" (click)="archive()">Archive</button>
          <button tng-button size="sm" variant="danger" type="button" (click)="remove()">Delete</button>
        </tng-selection-toolbar>
      </div>
      <p class="muted" aria-live="polite">{{ message().key | t: { count: message().count } }}</p>
    </web-demo>

    <web-demo [title]="'selection-toolbar.demos.top.title' | t" [code]="topCode">
      <div class="box" role="group" [attr.aria-label]="'selection-toolbar.demos.top.inbox' | t">
        <tng-selection-toolbar position="top" [count]="selected().size" [total]="mails().length" (selectAll)="selectAll()" (clear)="clear()">
          <button tng-button size="sm" variant="outline" type="button" (click)="archive()">Archive</button>
        </tng-selection-toolbar>
        @for (m of mails(); track m.id) {
          <label class="row">
            <input type="checkbox" [checked]="isOn(m.id)" (change)="toggle(m.id)" />
            <span class="from">{{ m.from }}</span>
            <span class="subject">{{ m.subject }}</span>
          </label>
        }
      </div>
    </web-demo>

    <web-demo [title]="'selection-toolbar.demos.inline.title' | t" [code]="inlineCode">
      <div class="wide">
        <tng-selection-toolbar inline [count]="selected().size" [total]="mails().length" (selectAll)="selectAll()" (clear)="clear()">
          <button tng-button size="sm" variant="outline" type="button" (click)="archive()">Archive</button>
        </tng-selection-toolbar>
        <p class="muted">{{ 'selection-toolbar.demos.inline.note' | t }}</p>
      </div>
    </web-demo>

    <web-demo [title]="'selection-toolbar.demos.labels.title' | t" [code]="labelsCode">
      <div class="wide">
        <tng-selection-toolbar
          inline
          [count]="selected().size"
          [total]="mails().length"
          selectedLabel="{count} seleccionados"
          selectAllLabel="Seleccionar los {total}"
          clearLabel="Borrar selección"
          ariaLabel="Acciones en bloque"
          (selectAll)="selectAll()"
          (clear)="clear()"
        >
          <button tng-button size="sm" variant="outline" type="button" (click)="archive()">Archivar</button>
        </tng-selection-toolbar>
      </div>
    </web-demo>

    <h2>{{ 'selection-toolbar.grid.heading' | t }}</h2>
    <p class="lead" [tHtml]="'selection-toolbar.grid.intro'"></p>

    <h2>{{ 'selection-toolbar.a11y.heading' | t }}</h2>
    <ul class="notes">
      <li [tHtml]="'selection-toolbar.a11y.region'"></li>
      <li>{{ 'selection-toolbar.a11y.live' | t }}</li>
      <li>{{ 'selection-toolbar.a11y.escape' | t }}</li>
      <li [tHtml]="'selection-toolbar.a11y.motion'"></li>
      <li [tHtml]="'selection-toolbar.a11y.position'"></li>
    </ul>
  `,
  styles: `
    .box { position: relative; max-height: 15rem; overflow: auto; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); width: 100%; box-sizing: border-box; }
    .wide { width: 100%; min-width: 0; }
    .row { display: flex; align-items: center; gap: 0.75rem; padding: 0.55rem 0.8rem; border-bottom: 1px solid var(--tng-border); cursor: pointer; min-width: 0; }
    .row:hover { background: var(--tng-surface-raised); }
    .row input { width: 1.05rem; height: 1.05rem; flex: none; accent-color: var(--tng-primary); }
    .from { flex: none; width: 8.5rem; font-weight: 600; }
    .subject { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--tng-text-muted); }
    .empty { margin: 0; padding: 1.5rem; text-align: center; color: var(--tng-text-muted); }
    .notes { color: var(--tng-text-muted); line-height: 1.6; }
    .lead, .muted { color: var(--tng-text-muted); }
    .muted { margin: 0.6rem 0 0; font-size: 0.85rem; }
    @media (max-width: 480px) { .from { width: 5.5rem; } }
  `,
})
export class SelectionToolbarPage {
  protected readonly mails = signal<Mail[]>(MAILS);
  protected readonly selected = signal<ReadonlySet<number>>(new Set());
  protected readonly message = signal({ key: 'selection-toolbar.demos.bottom.tick', count: 0 });

  protected isOn(id: number): boolean {
    return this.selected().has(id);
  }
  protected toggle(id: number): void {
    this.selected.update((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }
  protected selectAll(): void {
    this.selected.set(new Set(this.mails().map((m) => m.id)));
  }
  protected clear(): void {
    this.selected.set(new Set());
  }
  protected archive(): void {
    this.message.set({ key: 'selection-toolbar.demos.bottom.archived', count: this.selected().size });
    this.clear();
  }
  protected remove(): void {
    const gone = this.selected();
    this.mails.update((all) => all.filter((m) => !gone.has(m.id)));
    this.message.set({ key: 'selection-toolbar.demos.bottom.deleted', count: gone.size });
    this.clear();
  }

  protected readonly bottomCode = `<div class="inbox">
  @for (m of mails(); track m.id) {
    <label><input type="checkbox" [checked]="isOn(m.id)" (change)="toggle(m.id)" /> {{ '{{ m.subject }}' }}</label>
  }
  <tng-selection-toolbar
    [count]="selected().size" [total]="mails().length"
    (selectAll)="selectAll()" (clear)="clear()">
    <button tng-button size="sm" variant="outline" (click)="archive()">Archive</button>
    <button tng-button size="sm" variant="danger" (click)="remove()">Delete</button>
  </tng-selection-toolbar>
</div>`;
  protected readonly bottomTs = `selected = signal<ReadonlySet<number>>(new Set());

toggle(id: number) {
  this.selected.update((s) => {
    const next = new Set(s);
    if (!next.delete(id)) next.add(id);
    return next;
  });
}
selectAll() { this.selected.set(new Set(this.mails().map((m) => m.id))); }
clear() { this.selected.set(new Set()); }`;
  protected readonly topCode = `<div class="inbox">
  <tng-selection-toolbar position="top" [count]="selected().size" [total]="total" (clear)="clear()">
    <button tng-button size="sm" variant="outline">Archive</button>
  </tng-selection-toolbar>
  <!-- rows -->
</div>`;
  protected readonly inlineCode = `<tng-selection-toolbar inline [count]="selected().size" [total]="total" (clear)="clear()">
  <button tng-button size="sm" variant="outline">Archive</button>
</tng-selection-toolbar>`;
  protected readonly labelsCode = `<tng-selection-toolbar
  [count]="n" [total]="total"
  selectedLabel="{count} seleccionados"
  selectAllLabel="Seleccionar los {total}"
  clearLabel="Borrar selección"
  ariaLabel="Acciones en bloque" />`;
}
