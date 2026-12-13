import { Component, signal } from '@angular/core';
import { TngGantt, TngGanttChange, TngGanttTask } from 'tesserang/planning';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './gantt-page.en.json';

registerEn('gantt', en);

/** Dates relative to today so the demo always shows the today line. */
function day(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

@Component({
  imports: [TngGantt, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'gantt.title' | t }}</h1>
    <p class="lead">{{ 'gantt.lead' | t }}</p>

    <web-demo [title]="'gantt.demos.basic.title' | t" [code]="basic">
      <div class="full">
        <tng-gantt [(tasks)]="tasks" (taskChange)="last.set($event)" height="26rem" />
        <p class="muted note">
          @if (last(); as c) {
            <span [tHtml]="'gantt.demos.basic.moved'" [tHtmlParams]="{ name: c.task.name, start: c.start, end: c.end }"></span>
          } @else {
            {{ 'gantt.demos.basic.hint' | t }}
          }
        </p>
      </div>
    </web-demo>

    <web-demo [title]="'gantt.demos.readonly.title' | t" [code]="readonly">
      <div class="full">
        <tng-gantt [tasks]="tasks()" scale="month" [readonly]="true" [toolbar]="false" />
      </div>
    </web-demo>

    <h2>{{ 'gantt.shape.heading' | t }}</h2>
    <table>
      <thead><tr><th>{{ 'gantt.shape.field' | t }}</th><th>{{ 'gantt.shape.type' | t }}</th><th>{{ 'gantt.shape.notes' | t }}</th></tr></thead>
      <tbody>
        <tr><td>id</td><td>string | number</td><td>{{ 'gantt.shape.id' | t }}</td></tr>
        <tr><td>name</td><td>string</td><td>{{ 'gantt.shape.name' | t }}</td></tr>
        <tr><td>start, end</td><td>Date | string</td><td>{{ 'gantt.shape.dates' | t }}</td></tr>
        <tr><td>progress</td><td>number</td><td>{{ 'gantt.shape.progress' | t }}</td></tr>
        <tr><td>parent</td><td>id</td><td>{{ 'gantt.shape.parent' | t }}</td></tr>
        <tr><td>dependsOn</td><td>id[]</td><td>{{ 'gantt.shape.dependsOn' | t }}</td></tr>
        <tr><td>milestone</td><td>boolean</td><td>{{ 'gantt.shape.milestone' | t }}</td></tr>
        <tr><td>color</td><td>string</td><td>{{ 'gantt.shape.color' | t }}</td></tr>
      </tbody>
    </table>


  `,
  styles: `
    .full { flex: 1 1 100%; min-width: 0; }
    .note { margin: 0.6rem 0 0; font-size: 0.85rem; }
  `,
})
export class GanttPage {
  protected readonly last = signal<TngGanttChange | null>(null);

  protected readonly tasks = signal<TngGanttTask[]>([
    { id: 'design', name: 'Design', start: day(-6), end: day(5), color: '#6366f1' },
    { id: 'brief', name: 'Brief and research', start: day(-6), end: day(-2), parent: 'design', progress: 100, color: '#6366f1' },
    { id: 'ui', name: 'Interface design', start: day(-2), end: day(5), parent: 'design', progress: 60, dependsOn: ['brief'], color: '#6366f1' },
    { id: 'build', name: 'Build', start: day(3), end: day(20) },
    { id: 'api', name: 'API and data', start: day(3), end: day(12), parent: 'build', progress: 20, dependsOn: ['ui'] },
    { id: 'front', name: 'Front end', start: day(6), end: day(18), parent: 'build', progress: 5, dependsOn: ['ui'], color: '#0d9488' },
    { id: 'qa', name: 'Testing', start: day(18), end: day(25), dependsOn: ['front', 'api'], color: '#d97706' },
    { id: 'launch', name: 'Launch', start: day(27), milestone: true, dependsOn: ['qa'], color: '#16a34a' },
  ]);

  protected readonly basic = `<tng-gantt [(tasks)]="tasks" (taskChange)="onChange($event)" height="26rem" />

tasks = signal<TngGanttTask[]>([
  { id: 'design', name: 'Design', start: '2026-12-01', end: '2026-12-12' },
  { id: 'brief', name: 'Brief', start: '2026-12-01', end: '2026-12-04', parent: 'design', progress: 100 },
  { id: 'ui', name: 'Interface', start: '2026-12-05', end: '2026-12-12', parent: 'design', dependsOn: ['brief'] },
  { id: 'launch', name: 'Launch', start: '2026-12-20', milestone: true, dependsOn: ['ui'] },
]);`;

  protected readonly readonly = `<tng-gantt [tasks]="tasks()" scale="month" [readonly]="true" [toolbar]="false" />`;
}
