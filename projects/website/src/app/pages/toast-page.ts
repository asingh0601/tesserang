import { Component, inject, signal } from '@angular/core';
import { TngButton, TngToast, TngToastHost, TngToastPosition } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './toast-page.en.json';

registerEn('toast', en);

@Component({
  imports: [TngButton, TngToastHost, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'toast.title' | t }}</h1>
    <p class="lead">{{ 'toast.lead' | t }}</p>

    <web-demo [title]="'toast.severities.title' | t" [code]="severityCode">
      <button tng-button variant="outline" (click)="add('info')">{{ 'toast.severities.info' | t }}</button>
      <button tng-button variant="outline" (click)="add('success')">{{ 'toast.severities.success' | t }}</button>
      <button tng-button variant="outline" (click)="add('warn')">{{ 'toast.severities.warn' | t }}</button>
      <button tng-button variant="danger" (click)="add('error')">{{ 'toast.severities.error' | t }}</button>
      <button tng-button variant="text" (click)="sticky()">{{ 'toast.severities.sticky' | t }}</button>
      <button tng-button variant="text" (click)="toast.clear()">{{ 'toast.severities.clearAll' | t }}</button>
    </web-demo>

    <web-demo [title]="'toast.position.title' | t" [code]="positionCode">
      @for (p of positions; track p) {
        <button tng-button size="sm" [variant]="position() === p ? 'solid' : 'outline'" (click)="position.set(p)">{{ p }}</button>
      }
    </web-demo>

    <tng-toast [position]="position()" />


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
