import { Component, signal, viewChild } from '@angular/core';
import { TngBlockUi, TngButton, TngConfirmPopup, TngInlineMessage, TngMessage } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './messages-page.en.json';

registerEn('messages', en);

@Component({
  imports: [TngButton, TngMessage, TngInlineMessage, TngConfirmPopup, TngBlockUi, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'messages.title' | t }}</h1>
    <p class="lead">{{ 'messages.lead' | t }}</p>

    <h2>{{ 'messages.message.heading' | t }}</h2>
    <web-demo [title]="'messages.message.severities' | t" [code]="messageCode">
      <div class="stack">
        <tng-message severity="info">A new version is available.</tng-message>
        <tng-message severity="success" [closable]="true">Your changes were saved.</tng-message>
        <tng-message severity="warn" [closable]="true" text="Your trial ends in 3 days." />
        <tng-message severity="error" [closable]="true">The payment was declined.</tng-message>
        <tng-message severity="secondary" [showIcon]="false">A neutral note without an icon.</tng-message>
      </div>
    </web-demo>
    <web-demo [title]="'messages.message.auto' | t" [code]="lifeCode">
      <div class="stack">
        <button tng-button size="sm" variant="outline" (click)="shown.set(true)">{{ 'messages.message.show' | t }}</button>
        <tng-message severity="success" [life]="4000" [(visible)]="shown">Saved. This disappears by itself.</tng-message>
      </div>
    </web-demo>

    <h2>{{ 'messages.inline.heading' | t }}</h2>
    <web-demo [title]="'messages.inline.title' | t" [code]="inlineCode">
      <div class="stack">
        <tng-inline-message severity="error">Enter a valid e-mail address.</tng-inline-message>
        <tng-inline-message severity="warn">This name is almost taken.</tng-inline-message>
        <tng-inline-message severity="success">Looks good.</tng-inline-message>
        <tng-inline-message severity="info">We never share your address.</tng-inline-message>
      </div>
    </web-demo>

    <h2>{{ 'messages.confirm.heading' | t }}</h2>
    <web-demo [title]="'messages.confirm.title' | t" [code]="confirmCode">
      <button tng-button variant="danger" (click)="remove($event)">Delete item</button>
      <button tng-button variant="outline" (click)="rename($event)">Rename</button>
      <tng-confirm-popup #cp acceptLabel="Delete" rejectLabel="Cancel" />
      <span class="muted">{{ result() ? (result() | t) : '' }}</span>
    </web-demo>

    <h2>{{ 'messages.block.heading' | t }}</h2>
    <web-demo [title]="'messages.block.title' | t" [code]="blockCode">
      <div class="full">
        <button tng-button size="sm" variant="outline" (click)="load()">{{ 'messages.block.save' | t }}</button>
        <tng-block-ui [blocked]="busy()" message="Saving..." class="box">
          <p class="p"><strong>Profile</strong></p>
          <p class="p">{{ 'messages.block.text' | t }}</p>
          <button tng-button size="sm">A button</button>
        </tng-block-ui>
      </div>
    </web-demo>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); }
    .stack { width: 100%; display: flex; flex-direction: column; gap: 0.6rem; align-items: flex-start; }
    .stack tng-message { align-self: stretch; }
    .full { width: 100%; display: flex; flex-direction: column; gap: 0.75rem; align-items: flex-start; }
    .box { width: 100%; box-sizing: border-box; padding: 1rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); }
    .p { margin: 0 0 0.5rem; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; vertical-align: top; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class MessagesPage {
  protected readonly shown = signal(false);
  protected readonly busy = signal(false);
  /** The key of the answer text ('' for none). */
  protected readonly result = signal('');

  private readonly popup = viewChild.required(TngConfirmPopup);

  protected async remove(e: Event): Promise<void> {
    const ok = await this.popup().ask(e, { message: 'Delete this item? This cannot be undone.', acceptVariant: 'danger' });
    this.result.set(ok ? 'messages.confirm.deleted' : 'messages.confirm.kept');
  }
  protected async rename(e: Event): Promise<void> {
    const ok = await this.popup().ask(e, { message: 'Rename the item?', acceptLabel: 'Rename', rejectLabel: 'Not now', placement: 'bottom-start' });
    this.result.set(ok ? 'messages.confirm.renamed' : 'messages.confirm.notRenamed');
  }

  protected load(): void {
    this.busy.set(true);
    setTimeout(() => this.busy.set(false), 2000);
  }

  protected readonly messageCode = `<tng-message severity="info">A new version is available.</tng-message>
<tng-message severity="success" [closable]="true">Your changes were saved.</tng-message>
<tng-message severity="warn" text="Your trial ends in 3 days." />
<tng-message severity="error" [closable]="true">The payment was declined.</tng-message>`;
  protected readonly lifeCode = `<tng-message severity="success" [life]="4000" [(visible)]="shown">Saved.</tng-message>`;
  protected readonly inlineCode = `<input ... />
<tng-inline-message severity="error">Enter a valid e-mail address.</tng-inline-message>`;
  protected readonly confirmCode = `<button tng-button variant="danger" (click)="remove($event, cp)">Delete item</button>
<tng-confirm-popup #cp acceptLabel="Delete" rejectLabel="Cancel" />

async remove(e: Event, cp: TngConfirmPopup) {
  if (await cp.ask(e, { message: 'Delete this item?', acceptVariant: 'danger' })) this.api.delete();
}`;
  protected readonly blockCode = `<tng-block-ui [blocked]="saving()" message="Saving...">
  ...form...
</tng-block-ui>`;
}
