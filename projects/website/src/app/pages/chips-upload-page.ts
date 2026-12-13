import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngChips, TngFileRejection, TngFileUpload } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, SiteI18n, registerEn } from '../shared/site-i18n';
import en from './chips-upload-page.en.json';

registerEn('chips-upload', en);

@Component({
  imports: [TngChips, TngFileUpload, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'chips-upload.title' | t }}</h1>
    <p class="lead">{{ 'chips-upload.lead' | t }}</p>

    <web-demo [title]="'chips-upload.chips.title' | t" [code]="chipsCode">
      <div style="max-width: 26rem; display: grid; gap: 1rem">
        <tng-chips [(ngModel)]="tags" placeholder="Add a tag and press Enter" [fluid]="true" ariaLabel="Tags" />
        <tng-chips [(ngModel)]="limited" [max]="3" [addOnBlur]="true" [showClear]="true" placeholder="Up to three" [fluid]="true" ariaLabel="Up to three" />
        <tng-chips [ngModel]="['read', 'only']" [readonly]="true" [fluid]="true" />
      </div>
      <p class="muted">{{ 'chips-upload.chips.tags' | t }} <code>{{ tags().join(' | ') || ('chips-upload.chips.none' | t) }}</code>. {{ 'chips-upload.chips.hint' | t }}</p>
    </web-demo>

    <web-demo [title]="'chips-upload.upload.title' | t" [code]="uploadCode">
      <tng-file-upload [(ngModel)]="picked" [multiple]="true" accept="image/*,.pdf" [maxFileSize]="2000000" [maxFiles]="4" (rejected)="rejected.set($event)" />
      <p class="muted">{{ 'chips-upload.upload.selected' | t: { count: picked().length } }}@if (rejected().length) { {{ 'chips-upload.upload.rejected' | t: { count: rejected().length } }} }.</p>
    </web-demo>

    <web-demo [title]="'chips-upload.handler.title' | t" [code]="handlerCode">
      <tng-file-upload [multiple]="true" [uploadHandler]="fakeUpload" (uploaded)="log.set(site.t('chips-upload.handler.uploaded', { count: $event.length }))" (uploadFailed)="log.set(site.t('chips-upload.handler.failed'))" />
      <p class="muted">{{ 'chips-upload.handler.note' | t }} {{ log() }}</p>
    </web-demo>


    <p [tHtml]="'chips-upload.models'"></p>
  `,
})
export class ChipsUploadPage {
  protected readonly site = inject(SiteI18n);
  protected readonly tags = signal<string[]>(['angular', 'signals']);
  protected readonly limited = signal<string[]>([]);
  protected readonly picked = signal<File[]>([]);
  protected readonly rejected = signal<TngFileRejection[]>([]);
  protected readonly log = signal('');

  protected readonly fakeUpload = (_files: File[]): Promise<void> => new Promise((r) => setTimeout(r, 1000));

  protected readonly chipsCode = `<tng-chips [(ngModel)]="tags" placeholder="Add a tag and press Enter" />
<tng-chips [(ngModel)]="limited" [max]="3" [addOnBlur]="true" [showClear]="true" />`;
  protected readonly uploadCode = `<tng-file-upload
  [(ngModel)]="files"
  [multiple]="true"
  accept="image/*,.pdf"
  [maxFileSize]="2000000"
  [maxFiles]="4"
  (rejected)="onRejected($event)" />`;
  protected readonly handlerCode = `uploadHandler = (files: File[]) => this.http.post('/api/files', toFormData(files));

<tng-file-upload [multiple]="true" [uploadHandler]="uploadHandler" (uploaded)="done($event)" />`;
}
