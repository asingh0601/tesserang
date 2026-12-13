import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngChips, TngFileRejection, TngFileUpload } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngChips, TngFileUpload, FormsModule, DemoBlock],
  template: `
    <h1>Chips and file upload</h1>
    <p class="lead">
      Chips collect free text values; the file upload collects files by drag and drop or the picker. Neither sends
      anything on its own: you read the model and decide what to do with it.
    </p>

    <web-demo title="Chips" [code]="chipsCode">
      <div style="max-width: 26rem; display: grid; gap: 1rem">
        <tng-chips [(ngModel)]="tags" placeholder="Add a tag and press Enter" [fluid]="true" ariaLabel="Tags" />
        <tng-chips [(ngModel)]="limited" [max]="3" [addOnBlur]="true" [showClear]="true" placeholder="Up to three" [fluid]="true" ariaLabel="Up to three" />
        <tng-chips [ngModel]="['read', 'only']" [readonly]="true" [fluid]="true" />
      </div>
      <p class="muted">Tags: <code>{{ tags().join(' | ') || 'none' }}</code>. Type, press Enter or a comma; paste a comma separated list; Backspace removes the last.</p>
    </web-demo>

    <web-demo title="File upload" [code]="uploadCode">
      <tng-file-upload [(ngModel)]="picked" [multiple]="true" accept="image/*,.pdf" [maxFileSize]="2000000" [maxFiles]="4" (rejected)="rejected.set($event)" />
      <p class="muted">{{ picked().length }} file(s) selected@if (rejected().length) { · {{ rejected().length }} rejected (see the list) }.</p>
    </web-demo>

    <web-demo title="With an upload handler" [code]="handlerCode">
      <tng-file-upload [multiple]="true" [uploadHandler]="fakeUpload" (uploaded)="log.set('Uploaded ' + $event.length + ' file(s)')" (uploadFailed)="log.set('Upload failed')" />
      <p class="muted">The handler here only waits one second; use it to call your own API. {{ log() }}</p>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Applies to</th></tr></thead>
      <tbody>
        <tr><td>separator, max, allowDuplicate, addOnBlur, showClear, placeholder</td><td></td><td>chips</td></tr>
        <tr><td>multiple, accept, maxFileSize (bytes), maxFiles, uploadHandler, showPreview, showClear</td><td></td><td>file-upload</td></tr>
        <tr><td>dropLabel, chooseLabel, uploadLabel, clearLabel, typeMessage, sizeMessage, countMessage, statusLabels</td><td>string</td><td>file-upload (English defaults)</td></tr>
        <tr><td>readonly, disabled, invalid, fluid, ariaLabel</td><td></td><td>chips (disabled, invalid, fluid and ariaLabel also on file-upload)</td></tr>
        <tr><td>(changed) (added) (removed)</td><td>outputs</td><td>chips</td></tr>
        <tr><td>(selected) (rejected) (removed) (uploaded) (uploadFailed)</td><td>outputs</td><td>file-upload</td></tr>
      </tbody>
    </table>
    <p>The chips model is a <code>string[]</code> and the file upload model is a <code>File[]</code>. <code>upload()</code> can also be called from code.</p>
  `,
})
export class ChipsUploadPage {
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
