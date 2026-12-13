import { Component, signal } from '@angular/core';
import { TngGantt, TngGanttChange, TngGanttTask } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

/** Dates relative to today so the demo always shows the today line. */
function day(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

@Component({
  imports: [TngGantt, DemoBlock],
  template: `
    <h1>Gantt chart</h1>
    <p class="lead">
      A task tree and a day, week or month timeline with progress, milestones, dependency arrows and a today line.
      Drag a bar to move it, drag its ends to resize it, or use the arrow keys on a focused bar.
    </p>

    <web-demo title="Project plan" [code]="basic">
      <div class="full">
        <tng-gantt [(tasks)]="tasks" (taskChange)="last.set($event)" height="26rem" />
        <p class="muted note">
          @if (last(); as c) {
            Moved <code>{{ c.task.name }}</code> to {{ c.start }} &ndash; {{ c.end }}.
          } @else {
            Drag a bar, or focus one and press the arrow keys.
          }
        </p>
      </div>
    </web-demo>

    <web-demo title="Read only, month scale" [code]="readonly">
      <div class="full">
        <tng-gantt [tasks]="tasks()" scale="month" [readonly]="true" [toolbar]="false" />
      </div>
    </web-demo>

    <h2>Task shape</h2>
    <table>
      <thead><tr><th>Field</th><th>Type</th><th>Notes</th></tr></thead>
      <tbody>
        <tr><td>id</td><td>string | number</td><td>Unique.</td></tr>
        <tr><td>name</td><td>string</td><td>Shown in the list and on the bar.</td></tr>
        <tr><td>start, end</td><td>Date | string</td><td>First and last day. ISO strings (YYYY-MM-DD) stay strings when edited.</td></tr>
        <tr><td>progress</td><td>number</td><td>0 to 100.</td></tr>
        <tr><td>parent</td><td>id</td><td>Makes this a child of a summary task. A summary takes its span and progress from its children.</td></tr>
        <tr><td>dependsOn</td><td>id[]</td><td>Finish-to-start arrows from those tasks.</td></tr>
        <tr><td>milestone</td><td>boolean</td><td>A diamond on the start day.</td></tr>
        <tr><td>color</td><td>string</td><td>Any CSS colour.</td></tr>
      </tbody>
    </table>

    <h2>API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>[(tasks)]</td><td>TngGanttTask[]</td><td>required</td></tr>
        <tr><td>[(scale)]</td><td>'day' | 'week' | 'month'</td><td>'day'</td></tr>
        <tr><td>[(selected)]</td><td>id | null</td><td>null</td></tr>
        <tr><td>rowHeight</td><td>number (px)</td><td>40</td></tr>
        <tr><td>labelWidth</td><td>CSS width</td><td>'14rem'</td></tr>
        <tr><td>height</td><td>CSS max-height</td><td>none</td></tr>
        <tr><td>toolbar</td><td>boolean</td><td>true</td></tr>
        <tr><td>readonly</td><td>boolean</td><td>false</td></tr>
        <tr><td>labels, locale</td><td>Partial&lt;TngGanttLabels&gt;, string</td><td>English</td></tr>
        <tr><td>(taskClick)</td><td>TngGanttTask</td><td></td></tr>
        <tr><td>(taskChange)</td><td>TngGanttChange</td><td>After a move or resize.</td></tr>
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
