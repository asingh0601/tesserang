import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngFileDrop, TngFilePicker, TngFileUpload, TngPickedFileRejection } from 'tesserang';
import { TngCardInput, TngCardValue } from 'tesserang/payments';
import { DemoBlock } from '../shared/demo-block';
import { SiteI18n, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './file-picking-page.en.json';

registerEn('file-picking', en);

@Component({
  imports: [FormsModule, TngButton, TngCardInput, TngFileDrop, TngFilePicker, TngFileUpload, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'file-picking.title' | t }}</h1>
    <p class="lead">{{ 'file-picking.lead' | t }}</p>

    <h2>{{ 'file-picking.upload.heading' | t }}</h2>
    <p>{{ 'file-picking.upload.text' | t }}</p>
    <web-demo [title]="'file-picking.upload.zone' | t" [code]="zoneCode">
      <div class="stack">
        <tng-file-upload
          [multiple]="true"
          accept="image/*,.pdf"
          [maxFileSize]="2097152"
          [maxFiles]="3"
          [uploadHandler]="handler"
          [fluid]="true"
          [ariaLabel]="'file-picking.upload.accept' | t"
          [(ngModel)]="zoneFiles"
          (rejected)="zoneRejected.set(report($event))"
          (uploaded)="done.set($event.length)"
        />
        <p class="muted" role="status">
          {{ 'file-picking.upload.pickedCount' | t: { count: zoneFiles().length } }}
          @if (zoneRejected()) {
            <br />{{ 'file-picking.upload.rejected' | t: { list: zoneRejected() } }}
          }
          @if (done()) {
            <br />{{ 'file-picking.upload.uploaded' | t: { count: done() } }}
          }
        </p>
      </div>
    </web-demo>
    <web-demo [title]="'file-picking.upload.button' | t" [code]="buttonCode">
      <tng-file-upload variant="button" accept=".pdf" [ariaLabel]="'file-picking.upload.button' | t" [(ngModel)]="buttonFiles" />
    </web-demo>
    <web-demo [title]="'file-picking.upload.inline' | t" [code]="inlineCode">
      <div class="stack">
        <tng-file-upload variant="inline" accept="image/*" [ariaLabel]="'file-picking.upload.inline' | t" [(ngModel)]="inlineFiles" />
      </div>
    </web-demo>

    <h2>{{ 'file-picking.picker.heading' | t }}</h2>
    <p>{{ 'file-picking.picker.text' | t }}</p>
    <web-demo [title]="'file-picking.picker.demo' | t" [code]="pickerCode">
      <div class="stack">
        <div class="row">
          <button tng-button type="button" tngFilePicker accept=".pdf" [multiple]="true" (filesPicked)="attached.set(names($event))" (rejected)="pickRejected.set(report($event))">
            {{ 'file-picking.picker.button' | t }}
          </button>
          <button tng-button type="button" variant="outline" tngFilePicker accept="image/*" capture="environment" (filesPicked)="attached.set(names($event))">
            {{ 'file-picking.picker.camera' | t }}
          </button>
        </div>
        <p class="muted" role="status">
          {{ attached() ? ('file-picking.picker.attached' | t: { list: attached() }) : ('file-picking.picker.none' | t) }}
          @if (pickRejected()) {
            <br />{{ 'file-picking.upload.rejected' | t: { list: pickRejected() } }}
          }
        </p>
      </div>
    </web-demo>

    <h2>{{ 'file-picking.drop.heading' | t }}</h2>
    <p>{{ 'file-picking.drop.text' | t }}</p>
    <web-demo [title]="'file-picking.drop.demo' | t" [code]="dropCode">
      <div class="stack">
        <div class="panel" tngFileDrop accept="image/*" [dropOverlay]="'file-picking.drop.overlay' | t" (filesDropped)="dropped.set(names($event))">
          <span>{{ 'file-picking.drop.hint' | t }} {{ 'file-picking.drop.or' | t }}</span>
          <button tng-button type="button" variant="text" tngFilePicker accept="image/*" [multiple]="true" (filesPicked)="dropped.set(names($event))">{{ 'file-picking.drop.browse' | t }}</button>
        </div>
        @if (dropped()) {
          <p class="muted" role="status">{{ 'file-picking.drop.dropped' | t: { list: dropped() } }}</p>
        }
      </div>
    </web-demo>

    <h2>{{ 'file-picking.rules.heading' | t }}</h2>
    <p>{{ 'file-picking.rules.text' | t }}</p>
    <web-demo [title]="'file-picking.rules.demo' | t" [code]="rulesCode">
      <div class="stack">
        <p class="muted">{{ 'file-picking.rules.try' | t }}</p>
        <div class="panel" tngFileDrop accept="image/png,image/jpeg" [maxFileSize]="102400" [maxFiles]="2" [dropOverlay]="'file-picking.drop.overlay' | t" (filesDropped)="ruleOk.set(names($event))" (rejected)="ruleRejected.set(report($event))">
          <button tng-button type="button" tngFilePicker accept="image/png,image/jpeg" [multiple]="true" [maxFileSize]="102400" [maxFiles]="2" (filesPicked)="ruleOk.set(names($event))" (rejected)="ruleRejected.set(report($event))">
            {{ 'file-picking.rules.label' | t }}
          </button>
        </div>
        <p class="muted" role="status">
          @if (ruleOk()) {
            {{ 'file-picking.picker.attached' | t: { list: ruleOk() } }}
          }
          @if (ruleRejected()) {
            <br />{{ 'file-picking.upload.rejected' | t: { list: ruleRejected() } }}
          }
        </p>
      </div>
    </web-demo>

    <h2>{{ 'file-picking.card.heading' | t }}</h2>
    <p>{{ 'file-picking.card.text' | t }}</p>
    <p class="muted">{{ 'file-picking.card.note' | t }}</p>
    <web-demo [title]="'file-picking.card.extras' | t" [code]="extrasCode">
      <div class="stack">
        <p class="muted">{{ 'file-picking.card.extrasText' | t }}</p>
        <tng-card-input [showHolder]="true" [showBillingZip]="true" zipFormat="us" [holderLabel]="'file-picking.card.holder' | t" [zipLabel]="'file-picking.card.zip' | t" [(value)]="card" />
      </div>
    </web-demo>
    <web-demo [title]="'file-picking.card.format' | t" [code]="formatCode">
      <div class="stack">
        <p class="muted">{{ 'file-picking.card.formatText' | t }}</p>
        <tng-card-input expiryFormat="MM/YYYY" expiryPlaceholder="MM/YYYY" [(value)]="card4" />
        <p class="muted">{{ 'file-picking.card.value' | t: { value: card4().expiry || '-' } }}</p>
      </div>
    </web-demo>
    <web-demo [title]="'file-picking.card.advance' | t" [code]="advanceCode">
      <div class="stack">
        <p class="muted">{{ 'file-picking.card.advanceText' | t }}</p>
        <tng-card-input [autoAdvance]="false" [(value)]="cardNoAdvance" />
      </div>
    </web-demo>

    <h2>{{ 'file-picking.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'file-picking.a11y.one' | t }}</li>
      <li>{{ 'file-picking.a11y.two' | t }}</li>
      <li>{{ 'file-picking.a11y.three' | t }}</li>
      <li>{{ 'file-picking.a11y.four' | t }}</li>
      <li>{{ 'file-picking.a11y.five' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); }
    .lead { margin: 0 0 1rem; }
    .muted { margin: 0; overflow-wrap: anywhere; }
    .stack { display: grid; gap: 0.75rem; width: 100%; max-width: 30rem; min-width: 0; }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .panel {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.5rem; padding: 1.25rem 1rem; text-align: center;
      color: var(--tng-text); background: var(--tng-surface); border: 1px dashed var(--tng-border); border-radius: var(--tng-radius, 8px);
    }
  `,
})
export class FilePickingPage {
  private readonly site = inject(SiteI18n);

  protected readonly zoneFiles = signal<File[]>([]);
  protected readonly buttonFiles = signal<File[]>([]);
  protected readonly inlineFiles = signal<File[]>([]);
  protected readonly zoneRejected = signal('');
  protected readonly done = signal(0);
  protected readonly attached = signal('');
  protected readonly pickRejected = signal('');
  protected readonly dropped = signal('');
  protected readonly ruleOk = signal('');
  protected readonly ruleRejected = signal('');
  protected readonly card = signal<TngCardValue>({ number: '', expiry: '', cvc: '' });
  protected readonly card4 = signal<TngCardValue>({ number: '', expiry: '', cvc: '' });
  protected readonly cardNoAdvance = signal<TngCardValue>({ number: '', expiry: '', cvc: '' });

  protected readonly handler = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 800));

  protected names(files: File[]): string {
    return files.map((f) => f.name).join(', ');
  }

  protected report(list: TngPickedFileRejection[]): string {
    return list.map((r) => `${r.file.name} (${this.site.t('file-picking.rules.' + r.reason)})`).join(', ');
  }

  protected readonly zoneCode = `<tng-file-upload
  [multiple]="true"
  accept="image/*,.pdf"
  [maxFileSize]="2097152"
  [maxFiles]="3"
  [uploadHandler]="handler"
  ariaLabel="Images and PDFs"
  [(ngModel)]="files"
  (rejected)="onRejected($event)"
  (uploaded)="onUploaded($event)" />

// handler = (files: File[]) => api.upload(files);   // resolve when done, reject to mark failed`;

  protected readonly buttonCode = `<tng-file-upload variant="button" accept=".pdf" ariaLabel="Attach a PDF" [(ngModel)]="files" />`;

  protected readonly inlineCode = `<tng-file-upload variant="inline" accept="image/*" ariaLabel="Photo" [(ngModel)]="files" />`;

  protected readonly pickerCode = `<button tng-button tngFilePicker accept=".pdf" [multiple]="true"
        (filesPicked)="attach($event)" (rejected)="onRejected($event)">Attach PDF</button>

<!-- opens the rear camera on phones -->
<button tng-button variant="outline" tngFilePicker accept="image/*" capture="environment"
        (filesPicked)="attach($event)">Take a photo</button>`;

  protected readonly dropCode = `<div class="panel" tngFileDrop accept="image/*" dropOverlay="Drop images to attach"
     (filesDropped)="attach($event)">
  Drop images here or
  <button tng-button variant="text" tngFilePicker accept="image/*" [multiple]="true"
          (filesPicked)="attach($event)">browse</button>
</div>`;

  protected readonly rulesCode = `<div tngFileDrop accept="image/png,image/jpeg" [maxFileSize]="102400" [maxFiles]="2"
     (filesDropped)="ok($event)" (rejected)="no($event)">
  ...
</div>

// no = (list: TngPickedFileRejection[]) => list.map((r) => r.file.name + ': ' + r.reason);  // 'type' | 'size' | 'count'

import { tngFilterFiles } from 'tesserang';
const { accepted, rejected } = tngFilterFiles(files, { accept: '.pdf', maxFileSize: 1_000_000, maxFiles: 3 });`;

  protected readonly extrasCode = `<tng-card-input [showHolder]="true" [showBillingZip]="true" zipFormat="us"
                holderLabel="Cardholder name" zipLabel="ZIP code" [(value)]="card" />

// card: { number, expiry, cvc, holder?, zip? }   (import from 'tesserang/payments')`;

  protected readonly formatCode = `<tng-card-input expiryFormat="MM/YYYY" expiryPlaceholder="MM/YYYY" [(value)]="card" />`;

  protected readonly advanceCode = `<tng-card-input [autoAdvance]="false" [(value)]="card" />`;
}
