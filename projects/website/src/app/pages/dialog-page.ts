import { Component, inject, signal } from '@angular/core';
import { TngButton, TngConfirm, TngConfirmDialog, TngDialog, TngDrawer } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteI18n, SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './dialog-page.en.json';

registerEn('dialog', en);

@Component({
  imports: [TngButton, TngDialog, TngConfirmDialog, TngDrawer, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'dialog.title' | t }}</h1>
    <p class="lead">{{ 'dialog.lead' | t }}</p>

    <web-demo [title]="'dialog.demos.dialog.title' | t" [code]="dialogCode">
      <button tng-button (click)="show.set(true)">{{ 'dialog.demos.dialog.open' | t }}</button>
      <tng-dialog [(visible)]="show" [header]="'dialog.demos.dialog.header' | t" width="28rem">
        <p>{{ 'dialog.demos.dialog.body' | t }}</p>
        <div tngFooter>
          <button tng-button variant="outline" (click)="show.set(false)">{{ 'dialog.demos.dialog.cancel' | t }}</button>
          <button tng-button (click)="show.set(false)">{{ 'dialog.demos.dialog.save' | t }}</button>
        </div>
      </tng-dialog>
    </web-demo>

    <web-demo [title]="'dialog.demos.drag.title' | t" [code]="dragCode">
      <button tng-button variant="outline" (click)="showDrag.set(true)">{{ 'dialog.demos.drag.open' | t }}</button>
      <tng-dialog [(visible)]="showDrag" [header]="'dialog.demos.drag.header' | t" [draggable]="true" [dismissableMask]="true">
        {{ 'dialog.demos.drag.body' | t }}
      </tng-dialog>
    </web-demo>

    <web-demo [title]="'dialog.demos.confirm.title' | t" [code]="confirmCode">
      <button tng-button variant="danger" (click)="remove()">{{ 'dialog.demos.confirm.open' | t }}</button>
      <span class="result">{{ result() }}</span>
      <tng-confirm-dialog />
    </web-demo>

    <web-demo [title]="'dialog.demos.drawer.title' | t" [code]="drawerCode">
      <button tng-button variant="outline" (click)="side.set('left'); showDrawer.set(true)">{{ 'dialog.demos.drawer.left' | t }}</button>
      <button tng-button variant="outline" (click)="side.set('right'); showDrawer.set(true)">{{ 'dialog.demos.drawer.right' | t }}</button>
      <button tng-button variant="outline" (click)="side.set('top'); showDrawer.set(true)">{{ 'dialog.demos.drawer.top' | t }}</button>
      <button tng-button variant="outline" (click)="side.set('bottom'); showDrawer.set(true)">{{ 'dialog.demos.drawer.bottom' | t }}</button>
      <tng-drawer [(visible)]="showDrawer" [position]="side()" [header]="'dialog.demos.drawer.header' | t">
        <p>{{ 'dialog.demos.drawer.body' | t: { side: side() } }}</p>
        <div tngFooter>
          <button tng-button (click)="showDrawer.set(false)">{{ 'dialog.demos.drawer.done' | t }}</button>
        </div>
      </tng-drawer>
    </web-demo>

    <h2>{{ 'dialog.dialogApi.title' | t }}</h2>
    <table>
      <thead><tr><th>{{ 'dialog.table.input' | t }}</th><th>{{ 'dialog.table.type' | t }}</th><th>{{ 'dialog.table.default' | t }}</th></tr></thead>
      <tbody>
        <tr><td>[(visible)]</td><td>boolean</td><td>false</td></tr>
        <tr><td>header</td><td [tHtml]="'dialog.dialogApi.headerType'"></td><td>''</td></tr>
        <tr><td>modal</td><td>boolean</td><td>true</td></tr>
        <tr><td>closable</td><td>boolean</td><td>true</td></tr>
        <tr><td>closeOnEscape</td><td>boolean</td><td>true</td></tr>
        <tr><td>dismissableMask</td><td>boolean</td><td>false</td></tr>
        <tr><td>draggable</td><td>boolean</td><td>false</td></tr>
        <tr><td>position</td><td>'center' | 'top' | 'bottom'</td><td>'center'</td></tr>
        <tr><td>width / maxWidth</td><td>{{ 'dialog.dialogApi.cssLength' | t }}</td><td>{{ 'dialog.dialogApi.widthDefault' | t }}</td></tr>
        <tr><td>closeLabel</td><td>{{ 'dialog.dialogApi.closeLabelType' | t }}</td><td>'Close'</td></tr>
      </tbody>
    </table>
    <p class="muted" [tHtml]="'dialog.dialogApi.outputs'"></p>

    <h2>{{ 'dialog.confirmApi.title' | t }}</h2>
    <table>
      <thead><tr><th>{{ 'dialog.table.member' | t }}</th><th>{{ 'dialog.table.description' | t }}</th></tr></thead>
      <tbody>
        <tr><td>confirm({{ '{' }}header, message, accept, reject, acceptLabel, rejectLabel, acceptVariant, hideReject, dismissable, width{{ '}' }})</td><td [tHtml]="'dialog.confirmApi.confirm'"></td></tr>
        <tr><td>ask(options)</td><td>{{ 'dialog.confirmApi.ask' | t }}</td></tr>
        <tr><td>tng-confirm-dialog</td><td [tHtml]="'dialog.confirmApi.dialog'"></td></tr>
      </tbody>
    </table>

    <h2>{{ 'dialog.drawerApi.title' | t }}</h2>
    <table>
      <thead><tr><th>{{ 'dialog.table.input' | t }}</th><th>{{ 'dialog.table.type' | t }}</th><th>{{ 'dialog.table.default' | t }}</th></tr></thead>
      <tbody>
        <tr><td>[(visible)]</td><td>boolean</td><td>false</td></tr>
        <tr><td>position</td><td>'left' | 'right' | 'top' | 'bottom'</td><td>'right'</td></tr>
        <tr><td>width</td><td>{{ 'dialog.drawerApi.widthType' | t }}</td><td>'24rem' / '40dvh'</td></tr>
        <tr><td>header, modal, closable, closeOnEscape, dismissableMask, closeLabel</td><td>{{ 'dialog.drawerApi.asDialog' | t }}</td><td>{{ 'dialog.drawerApi.asDialogDefault' | t }}</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .result { margin-left: 0.75rem; color: var(--tng-text-muted); }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class DialogPage {
  protected readonly show = signal(false);
  protected readonly showDrag = signal(false);
  protected readonly showDrawer = signal(false);
  protected readonly side = signal<'left' | 'right' | 'top' | 'bottom'>('right');
  protected readonly result = signal('');

  private readonly site = inject(SiteI18n);

  constructor(private readonly confirmation: TngConfirm) {}

  protected remove(): void {
    const t = (key: string): string => this.site.t('dialog.demos.confirm.' + key);
    this.confirmation.confirm({
      header: t('header'),
      message: t('message'),
      acceptLabel: t('accept'),
      rejectLabel: t('reject'),
      acceptVariant: 'danger',
      accept: () => this.result.set(t('deleted')),
      reject: (why) => this.result.set(why === 'reject' ? t('kept') : t('dismissed')),
    });
  }

  protected readonly dialogCode = `<button tng-button (click)="show.set(true)">Open dialog</button>
<tng-dialog [(visible)]="show" header="Edit profile" width="28rem">
  <p>Body content.</p>
  <div tngFooter>
    <button tng-button variant="outline" (click)="show.set(false)">Cancel</button>
    <button tng-button (click)="show.set(false)">Save</button>
  </div>
</tng-dialog>`;
  protected readonly dragCode = `<tng-dialog [(visible)]="show" header="Drag me" [draggable]="true" [dismissableMask]="true">
  Press and hold the header, then move the pointer.
</tng-dialog>`;
  protected readonly confirmCode = `<tng-confirm-dialog />   <!-- once, in the app -->

confirm = inject(TngConfirm);
remove() {
  this.confirm.confirm({
    header: 'Delete project',
    message: 'This removes the project and its files.',
    acceptLabel: 'Delete',
    acceptVariant: 'danger',
    accept: () => this.delete(),
    reject: (why) => console.log(why), // 'reject' or 'cancel'
  });
}
// or: if (await this.confirm.ask({ message: 'Sure?' })) { ... }`;
  protected readonly drawerCode = `<tng-drawer [(visible)]="open" position="right" header="Filters">
  Content
  <div tngFooter><button tng-button (click)="open.set(false)">Done</button></div>
</tng-drawer>`;
}
