import { Component, signal } from '@angular/core';
import { TngButton, TngSelectionToolbar } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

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
  imports: [TngSelectionToolbar, TngButton, DemoBlock],
  template: `
    <h1>Selection toolbar</h1>
    <p class="lead">
      A bulk action bar that slides in when something is selected: "3 selected", your own action buttons, "Select all N" and "Clear". It is not tied to
      a particular list: bind <code>count</code> to however many items you have selected and react to <code>(selectAll)</code> and <code>(clear)</code>.
      The demos below share one selection, so ticking a message in any of them updates every bar.
    </p>

    <web-demo title="Sticky at the bottom" [code]="bottomCode" [ts]="bottomTs">
      <div class="box" role="group" aria-label="Inbox">
        @for (m of mails(); track m.id) {
          <label class="row">
            <input type="checkbox" [checked]="isOn(m.id)" (change)="toggle(m.id)" />
            <span class="from">{{ m.from }}</span>
            <span class="subject">{{ m.subject }}</span>
          </label>
        } @empty {
          <p class="empty">The inbox is empty.</p>
        }
        <tng-selection-toolbar [count]="selected().size" [total]="mails().length" (selectAll)="selectAll()" (clear)="clear()">
          <button tng-button size="sm" variant="outline" type="button" (click)="archive()">Archive</button>
          <button tng-button size="sm" variant="danger" type="button" (click)="remove()">Delete</button>
        </tng-selection-toolbar>
      </div>
      <p class="muted" aria-live="polite">{{ message() }}</p>
    </web-demo>

    <web-demo title="Sticky at the top" [code]="topCode">
      <div class="box" role="group" aria-label="Inbox, bar on top">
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

    <web-demo title="Inline, in the page flow" [code]="inlineCode">
      <div class="wide">
        <tng-selection-toolbar inline [count]="selected().size" [total]="mails().length" (selectAll)="selectAll()" (clear)="clear()">
          <button tng-button size="sm" variant="outline" type="button" (click)="archive()">Archive</button>
        </tng-selection-toolbar>
        <p class="muted">Tick a message in a demo above: this bar opens and pushes the text below it down instead of floating over it.</p>
      </div>
    </web-demo>

    <web-demo title="Translated texts" [code]="labelsCode">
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

    <h2>Using it with the data grid</h2>
    <p class="lead">The grid's two-way <code>selection</code> is all it needs. The data grid page has a bulk export and delete demo built this way.</p>

    <h2>Accessibility and keyboard</h2>
    <ul class="notes">
      <li>The bar is a labelled region (<code>ariaLabel</code>). While nothing is selected it is hidden and <code>inert</code>, so it takes no tab stop.</li>
      <li>A polite live region reads "3 selected" whenever the count changes.</li>
      <li>Escape clears the selection while focus is inside the bar. Tab moves through your actions, then Select all and Clear.</li>
      <li>The slide animation is switched off for visitors who prefer reduced motion. All texts are inputs with <code>{{ '{count}' }}</code> and <code>{{ '{total}' }}</code> placeholders.</li>
      <li>Place the bar after the list for <code>position="bottom"</code> and before it for <code>position="top"</code>: it sticks to the edge of the scrolling area it sits in.</li>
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
  protected readonly message = signal('Tick a few messages.');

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
    this.message.set(`Archived ${this.selected().size} messages (demo only, nothing is removed).`);
    this.clear();
  }
  protected remove(): void {
    const gone = this.selected();
    this.mails.update((all) => all.filter((m) => !gone.has(m.id)));
    this.message.set(`Deleted ${gone.size} messages.`);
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
