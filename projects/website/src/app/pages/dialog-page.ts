import { Component, signal } from '@angular/core';
import { TngButton, TngConfirm, TngConfirmDialog, TngDialog, TngDrawer } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngButton, TngDialog, TngConfirmDialog, TngDrawer, DemoBlock],
  template: `
    <h1>Dialog, confirm and drawer</h1>
    <p class="lead">
      Modal surfaces that trap focus, close on Escape, lock page scroll and give focus back to the button that opened them.
    </p>

    <web-demo title="Dialog" [code]="dialogCode">
      <button tng-button (click)="show.set(true)">Open dialog</button>
      <tng-dialog [(visible)]="show" header="Edit profile" width="28rem">
        <p>Header, body and footer are slots. Press Escape or the close button to dismiss.</p>
        <div tngFooter>
          <button tng-button variant="outline" (click)="show.set(false)">Cancel</button>
          <button tng-button (click)="show.set(false)">Save</button>
        </div>
      </tng-dialog>
    </web-demo>

    <web-demo title="Draggable, dismiss on backdrop" [code]="dragCode">
      <button tng-button variant="outline" (click)="showDrag.set(true)">Open draggable</button>
      <tng-dialog [(visible)]="showDrag" header="Drag me by the header" [draggable]="true" [dismissableMask]="true">
        Press and hold the header, then move the pointer.
      </tng-dialog>
    </web-demo>

    <web-demo title="Confirm" [code]="confirmCode">
      <button tng-button variant="danger" (click)="remove()">Delete project</button>
      <span class="result">{{ result() }}</span>
      <tng-confirm-dialog />
    </web-demo>

    <web-demo title="Drawer" [code]="drawerCode">
      <button tng-button variant="outline" (click)="side.set('left'); showDrawer.set(true)">Left</button>
      <button tng-button variant="outline" (click)="side.set('right'); showDrawer.set(true)">Right</button>
      <button tng-button variant="outline" (click)="side.set('top'); showDrawer.set(true)">Top</button>
      <button tng-button variant="outline" (click)="side.set('bottom'); showDrawer.set(true)">Bottom</button>
      <tng-drawer [(visible)]="showDrawer" [position]="side()" header="Filters">
        <p>A panel that slides in from the {{ side() }} edge.</p>
        <div tngFooter>
          <button tng-button (click)="showDrawer.set(false)">Done</button>
        </div>
      </tng-drawer>
    </web-demo>

    <h2>tng-dialog API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>[(visible)]</td><td>boolean</td><td>false</td></tr>
        <tr><td>header</td><td>string (or project <code>tngHeader</code>)</td><td>''</td></tr>
        <tr><td>modal</td><td>boolean</td><td>true</td></tr>
        <tr><td>closable</td><td>boolean</td><td>true</td></tr>
        <tr><td>closeOnEscape</td><td>boolean</td><td>true</td></tr>
        <tr><td>dismissableMask</td><td>boolean</td><td>false</td></tr>
        <tr><td>draggable</td><td>boolean</td><td>false</td></tr>
        <tr><td>position</td><td>'center' | 'top' | 'bottom'</td><td>'center'</td></tr>
        <tr><td>width / maxWidth</td><td>CSS length</td><td>'30rem' / viewport</td></tr>
        <tr><td>closeLabel</td><td>string (aria-label)</td><td>'Close'</td></tr>
      </tbody>
    </table>
    <p class="muted">Outputs: <code>opened</code>, <code>closed</code>. Slots: default (body), <code>[tngHeader]</code>, <code>[tngFooter]</code>.</p>

    <h2>TngConfirm API</h2>
    <table>
      <thead><tr><th>Member</th><th>Description</th></tr></thead>
      <tbody>
        <tr><td>confirm({{ '{' }}header, message, accept, reject, acceptLabel, rejectLabel, acceptVariant, hideReject, dismissable, width{{ '}' }})</td><td>Opens the dialog. <code>reject</code> receives 'reject' or 'cancel'.</td></tr>
        <tr><td>ask(options)</td><td>Same, returns a Promise of true (accepted) or false.</td></tr>
        <tr><td>tng-confirm-dialog</td><td>Place once in the app. Inputs <code>acceptLabel</code>, <code>rejectLabel</code>, <code>defaultHeader</code>, <code>closeLabel</code> set the default texts.</td></tr>
      </tbody>
    </table>

    <h2>tng-drawer API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>[(visible)]</td><td>boolean</td><td>false</td></tr>
        <tr><td>position</td><td>'left' | 'right' | 'top' | 'bottom'</td><td>'right'</td></tr>
        <tr><td>width</td><td>CSS length (width or height by side)</td><td>'24rem' / '40dvh'</td></tr>
        <tr><td>header, modal, closable, closeOnEscape, dismissableMask, closeLabel</td><td>as dialog</td><td>dismissableMask true</td></tr>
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

  constructor(private readonly confirmation: TngConfirm) {}

  protected remove(): void {
    this.confirmation.confirm({
      header: 'Delete project',
      message: 'This removes the project and its files. It cannot be undone.',
      acceptLabel: 'Delete',
      rejectLabel: 'Keep',
      acceptVariant: 'danger',
      accept: () => this.result.set('Deleted'),
      reject: (why) => this.result.set(why === 'reject' ? 'Kept' : 'Dismissed'),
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
