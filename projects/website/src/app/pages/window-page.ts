import { Component, signal } from '@angular/core';
import { TngButton, TngWindow, TngWindowPoint, TngWindowSize } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './window-page.en.json';

registerEn('window', en);

@Component({
  imports: [TngWindow, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'window.title' | t }}</h1>
    <p class="lead">{{ 'window.lead' | t }}</p>

    <web-demo [title]="'window.stack.title' | t" [code]="stackCode" [ts]="stackTs">
      <div class="row">
        <button tng-button (click)="openBoth()">{{ 'window.stack.openBoth' | t }}</button>
        <button tng-button variant="outline" (click)="notes.set(true)">{{ 'window.stack.notesOnly' | t }}</button>
        <button tng-button variant="outline" (click)="inspector.set(true)">{{ 'window.stack.inspectorOnly' | t }}</button>
      </div>
      <p class="muted">{{ 'window.stack.hint' | t }}</p>

      <tng-window [header]="'window.stack.notesHeader' | t" [(open)]="notes" [position]="{ x: 56, y: 96 }" [size]="{ width: 360, height: 260 }" [ariaLabel]="'window.stack.notesLabel' | t">
        <p>{{ 'window.stack.agenda' | t }}</p>
        <ul>
          <li>{{ 'window.stack.item1' | t }}</li>
          <li>{{ 'window.stack.item2' | t }}</li>
          <li>{{ 'window.stack.item3' | t }}</li>
        </ul>
        <div tngFooter><button tng-button size="sm" (click)="notes.set(false)">{{ 'window.stack.done' | t }}</button></div>
      </tng-window>

      <tng-window [header]="'window.stack.inspectorHeader' | t" [(open)]="inspector" [position]="{ x: 200, y: 160 }" [size]="{ width: 340, height: 240 }" [closeOnEscape]="true">
        <p [tHtml]="'window.stack.selected'"></p>
        <p class="muted">{{ 'window.stack.escape' | t }}</p>
        <label>{{ 'window.stack.quickNote' | t }} <input class="field" type="text" [placeholder]="'window.stack.typeHere' | t" /></label>
      </tng-window>
    </web-demo>

    <web-demo [title]="'window.model.title' | t" [code]="modelCode" [ts]="modelTs">
      <button tng-button (click)="panel.set(true)">{{ 'window.model.open' | t }}</button>
      <p class="muted" [tHtml]="'window.model.numbers'" [tHtmlParams]="{ x: pos()?.x ?? '-', y: pos()?.y ?? '-', width: size().width, height: size().height }"></p>
      <tng-window [header]="'window.model.header' | t" [(open)]="panel" [(position)]="pos" [(size)]="size" [minWidth]="260" [minHeight]="160" [maxWidth]="640" [maxHeight]="480">
        <p>{{ 'window.model.body' | t }}</p>
      </tng-window>
    </web-demo>

    <web-demo [title]="'window.fixed.title' | t" [code]="fixedCode" [ts]="fixedTs">
      <button tng-button variant="outline" (click)="fixed.set(true)">{{ 'window.fixed.open' | t }}</button>
      <tng-window [header]="'window.fixed.header' | t" [(open)]="fixed" [resizable]="false" [minimizable]="false" [maximizable]="false" [position]="{ x: 120, y: 120 }" [size]="{ width: 320, height: 200 }">
        <span tngHeader> &middot; {{ 'window.fixed.files' | t }}</span>
        <p>{{ 'window.fixed.body' | t }}</p>
        <div tngFooter>
          <button tng-button variant="outline" size="sm" (click)="fixed.set(false)">{{ 'window.fixed.cancel' | t }}</button>
          <button tng-button size="sm" (click)="fixed.set(false)">{{ 'window.fixed.export' | t }}</button>
        </div>
      </tng-window>
    </web-demo>

    <h2>{{ 'window.behaviour.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'window.behaviour.stacking'"></li>
      <li [tHtml]="'window.behaviour.viewport'"></li>
      <li [tHtml]="'window.behaviour.minimise'"></li>
      <li [tHtml]="'window.behaviour.phones'"></li>
    </ul>

    <h2>{{ 'window.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'window.a11y.role'"></li>
      <li [tHtml]="'window.a11y.focus'"></li>
      <li [tHtml]="'window.a11y.keys'"></li>
      <li [tHtml]="'window.a11y.escape'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .muted { color: var(--tng-text-muted); }
    .field { display: block; width: 100%; margin-top: 0.25rem; padding: 0.4rem 0.6rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); background: var(--tng-surface); color: var(--tng-text); font: inherit; }
    kbd { padding: 0.05rem 0.35rem; border: 1px solid var(--tng-border); border-radius: 4px; background: var(--tng-surface-raised); font-size: 0.85em; }
  `,
})
export class WindowPage {
  protected readonly notes = signal(false);
  protected readonly inspector = signal(false);
  protected readonly panel = signal(false);
  protected readonly fixed = signal(false);
  protected readonly pos = signal<TngWindowPoint | null>(null);
  protected readonly size = signal<TngWindowSize>({ width: 380, height: 260 });

  protected openBoth(): void {
    this.notes.set(true);
    this.inspector.set(true);
  }

  protected readonly stackCode = `<button tng-button (click)="notes.set(true); inspector.set(true)">Open two windows</button>

<tng-window header="Notes" [(open)]="notes" [position]="{ x: 56, y: 96 }" [size]="{ width: 360, height: 260 }">
  <p>Agenda for Thursday</p>
  <div tngFooter><button tng-button size="sm" (click)="notes.set(false)">Done</button></div>
</tng-window>

<tng-window header="Inspector" [(open)]="inspector" [position]="{ x: 200, y: 160 }" [closeOnEscape]="true">
  <p>Selected: order-4821</p>
</tng-window>`;
  protected readonly stackTs = `import { Component, signal } from '@angular/core';
import { TngButton, TngWindow } from 'tesserang';

@Component({
  imports: [TngButton, TngWindow],
  templateUrl: './workspace.html',
})
export class Workspace {
  protected readonly notes = signal(false);
  protected readonly inspector = signal(false);
}`;
  protected readonly modelCode = `<tng-window
  header="Live panel"
  [(open)]="panel"
  [(position)]="pos"
  [(size)]="size"
  [minWidth]="260" [minHeight]="160"
  [maxWidth]="640" [maxHeight]="480">
  ...
</tng-window>`;
  protected readonly modelTs = `import { signal } from '@angular/core';
import { TngWindowPoint, TngWindowSize } from 'tesserang';

panel = signal(false);
pos = signal<TngWindowPoint | null>(null); // null: placed by cascade on open
size = signal<TngWindowSize>({ width: 380, height: 260 });`;
  protected readonly fixedCode = `<tng-window header="Export" [(open)]="fixed" [resizable]="false" [minimizable]="false" [maximizable]="false">
  <span tngHeader> &middot; 3 files</span>
  <p>Not resizable, minimisable or maximisable.</p>
  <div tngFooter>
    <button tng-button variant="outline" size="sm" (click)="fixed.set(false)">Cancel</button>
    <button tng-button size="sm">Export</button>
  </div>
</tng-window>`;
  protected readonly fixedTs = `fixed = signal(false);`;
}
