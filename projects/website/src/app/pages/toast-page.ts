import { Component, inject, signal } from '@angular/core';
import { TngButton, TngToast, TngToastHost, TngToastPosition } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngButton, TngToastHost, DemoBlock],
  template: `
    <h1>Toast</h1>
    <p class="lead">
      Short messages that stack in a corner and disappear on their own. Hovering or focusing a toast pauses its timer.
      Error and warning toasts are announced as alerts, the rest politely.
    </p>

    <web-demo title="Severities" [code]="severityCode">
      <button tng-button variant="outline" (click)="add('info')">Info</button>
      <button tng-button variant="outline" (click)="add('success')">Success</button>
      <button tng-button variant="outline" (click)="add('warn')">Warn</button>
      <button tng-button variant="danger" (click)="add('error')">Error</button>
      <button tng-button variant="text" (click)="sticky()">Sticky</button>
      <button tng-button variant="text" (click)="toast.clear()">Clear all</button>
    </web-demo>

    <web-demo title="Position" [code]="positionCode">
      @for (p of positions; track p) {
        <button tng-button size="sm" [variant]="position() === p ? 'solid' : 'outline'" (click)="position.set(p)">{{ p }}</button>
      }
    </web-demo>

    <tng-toast [position]="position()" />

    <h2>API</h2>
    <table>
      <thead><tr><th>Member</th><th>Description</th></tr></thead>
      <tbody>
        <tr><td>TngToast.add(message)</td><td>severity ('info' | 'success' | 'warn' | 'error'), summary, detail, life (ms, default 4000), sticky, closable. Returns an id.</td></tr>
        <tr><td>TngToast.addAll / remove(id) / clear()</td><td>Several at once, dismiss one, dismiss all.</td></tr>
        <tr><td>tng-toast position</td><td>'top-right' (default), 'top-left', 'top-center', 'bottom-right', 'bottom-left', 'bottom-center'</td></tr>
        <tr><td>tng-toast max, label, closeLabel</td><td>Most toasts shown at once (6), region label and close button label.</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class ToastPage {
  protected readonly toast = inject(TngToast);
  protected readonly position = signal<TngToastPosition>('top-right');
  protected readonly positions: TngToastPosition[] = [
    'top-right',
    'top-left',
    'top-center',
    'bottom-right',
    'bottom-left',
    'bottom-center',
  ];

  protected add(severity: 'info' | 'success' | 'warn' | 'error'): void {
    const text = {
      info: ['Heads up', 'A new version is available.'],
      success: ['Saved', 'Your changes were stored.'],
      warn: ['Almost full', 'You have used 90 percent of your storage.'],
      error: ['Upload failed', 'The file is larger than 10 MB.'],
    }[severity];
    this.toast.add({ severity, summary: text[0], detail: text[1] });
  }

  protected sticky(): void {
    this.toast.add({ severity: 'info', summary: 'Sticky', detail: 'Stays until you close it.', sticky: true });
  }

  protected readonly severityCode = `<tng-toast />   <!-- once, in the app -->

toast = inject(TngToast);
toast.add({ severity: 'success', summary: 'Saved', detail: 'Your changes were stored.' });
toast.add({ severity: 'error', summary: 'Upload failed', life: 8000 });
toast.add({ summary: 'Stays until closed', sticky: true });`;
  protected readonly positionCode = `<tng-toast position="bottom-center" />`;
}
