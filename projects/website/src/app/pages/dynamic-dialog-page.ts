import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TNG_DIALOG_DATA, TngButton, TngDialogRef, TngDialogService, TngInputText } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

interface Person {
  name: string;
  role: string;
}

/** The component that is shown inside the dialog. It reads its data and closes itself with a result. */
@Component({
  selector: 'web-edit-person',
  imports: [FormsModule, TngButton, TngInputText],
  template: `
    <label class="field">
      <span>Name</span>
      <input tngInputText [(ngModel)]="name" autofocus />
    </label>
    <label class="field">
      <span>Role</span>
      <input tngInputText [(ngModel)]="role" />
    </label>
    <div class="actions">
      <button tng-button variant="outline" (click)="ref.close()">Cancel</button>
      <button tng-button (click)="ref.close({ name: name, role: role })">Save</button>
    </div>
  `,
  styles: `
    .field { display: grid; gap: 0.3rem; margin-bottom: 0.9rem; font-size: 0.9rem; color: var(--tng-text-muted); }
    .actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
  `,
})
export class EditPerson {
  protected readonly ref = inject<TngDialogRef<EditPerson, Person>>(TngDialogRef);
  private readonly data = inject(TNG_DIALOG_DATA) as Person;
  protected name = this.data.name;
  protected role = this.data.role;
}

@Component({
  selector: 'web-stack-step',
  imports: [TngButton],
  template: `
    <p>This is dialog number {{ level }}. Escape closes only the top one.</p>
    <div class="actions">
      <button tng-button variant="outline" (click)="more()">Open another</button>
      <button tng-button (click)="ref.close(level)">Close</button>
    </div>
  `,
  styles: `.actions { display: flex; justify-content: flex-end; gap: 0.5rem; }`,
})
export class StackStep {
  protected readonly ref = inject(TngDialogRef);
  private readonly dialogs = inject(TngDialogService);
  protected readonly level = inject(TNG_DIALOG_DATA) as number;

  protected more(): void {
    this.dialogs.open(StackStep, { header: `Dialog ${this.level + 1}`, data: this.level + 1, width: `${26 - this.level * 2}rem` });
  }
}

@Component({
  imports: [TngButton, DemoBlock],
  template: `
    <h1>Dynamic dialog</h1>
    <p class="lead">
      <code>TngDialogService.open(Component, config)</code> shows any standalone component in a dialog, with no
      <code>&lt;tng-dialog&gt;</code> in a template. It is the same window as <code>tng-dialog</code>: header, close button, focus trap,
      scroll lock, Escape and focus returning to the opener. You get a <code>TngDialogRef</code> back, and the opened component can inject
      the same ref to close itself with a result.
    </p>

    <web-demo title="Open a component and get its result" [code]="openCode" [ts]="openTs">
      <button tng-button (click)="edit()">Edit person</button>
      <span class="result">{{ result() }}</span>
    </web-demo>

    <web-demo title="Stacked dialogs" [code]="stackCode" [ts]="stackTs">
      <button tng-button variant="outline" (click)="stack()">Open a stack</button>
      <span class="result">{{ stackResult() }}</span>
    </web-demo>

    <web-demo title="Modal-less, no close button" [code]="plainCode" [ts]="plainTs">
      <button tng-button variant="outline" (click)="plain()">Open without backdrop</button>
    </web-demo>

    <h2>Results: observable, signals, no promise</h2>
    <p>
      <code>ref.onClose</code> is an RxJS observable that emits once, with the value passed to <code>close(value)</code>, and completes. A
      subscriber that arrives after the dialog closed still gets the value, and <code>toSignal(ref.onClose)</code> turns it into a signal. If the
      user dismisses the dialog (Escape, close button, backdrop) the value is <code>undefined</code>. <code>ref.result()</code> and
      <code>ref.closed()</code> are signals that carry the same outcome, and <code>ref.componentInstance</code> is the live component.
    </p>

    <h2>Data and inputs</h2>
    <p>
      <code>data</code> is handed to the component through <code>inject(TNG_DIALOG_DATA)</code>. <code>inputs</code> sets the component's
      <code>input()</code>s with <code>setInput</code>, and <code>injector</code> chooses the parent injector when the component needs providers
      from a particular place.
    </p>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The window has <code>role="dialog"</code>, <code>aria-modal</code> and is named by its header.</li>
      <li>Focus moves to the first field (or the element marked <code>autofocus</code>), Tab stays inside, and focus returns to the opener on close.</li>
      <li>Escape closes the top-most dialog only; <code>closeOnEscape</code>, <code>closable</code> and <code>dismissableMask</code> switch the ways to dismiss.</li>
      <li>On the server nothing is rendered; the returned ref is already closed.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .result { margin-left: 0.75rem; color: var(--tng-text-muted); }
  `,
})
export class DynamicDialogPage {
  private readonly dialogs = inject(TngDialogService);
  private person: Person = { name: 'Priya Nair', role: 'Designer' };
  protected readonly result = signal('Nothing saved yet');
  protected readonly stackResult = signal('');

  protected edit(): void {
    const ref = this.dialogs.open<EditPerson, Person, Person>(EditPerson, { header: 'Edit person', width: '24rem', data: this.person });
    ref.onClose.subscribe((saved) => {
      if (saved) this.person = saved;
      this.result.set(saved ? `Saved ${saved.name}, ${saved.role}` : 'Dismissed');
    });
  }

  protected stack(): void {
    const ref = this.dialogs.open<StackStep, number, number>(StackStep, { header: 'Dialog 1', data: 1, width: '26rem' });
    ref.onClose.subscribe((level) => this.stackResult.set(level ? `Dialog ${level} closed` : 'Dismissed'));
  }

  protected plain(): void {
    this.dialogs.open(StackStep, { header: 'No backdrop', data: 1, modal: false, closable: false, closeOnEscape: false, width: '22rem' });
  }

  protected readonly openCode = `<button tng-button (click)="edit()">Edit person</button>`;
  protected readonly openTs = `@Component({
  template: \`
    <input tngInputText [(ngModel)]="name" />
    <button tng-button variant="outline" (click)="ref.close()">Cancel</button>
    <button tng-button (click)="ref.close({ name })">Save</button>\`,
})
class EditPerson {
  ref = inject(TngDialogRef<EditPerson, Person>);
  name = (inject(TNG_DIALOG_DATA) as Person).name;
}

// anywhere
dialogs = inject(TngDialogService);
edit() {
  const ref = this.dialogs.open<EditPerson, Person, Person>(EditPerson, {
    header: 'Edit person', width: '24rem', data: this.person,
  });
  ref.onClose.subscribe((saved) => { if (saved) this.person = saved; });
  // or: result = toSignal(ref.onClose);
}`;
  protected readonly stackCode = `<button tng-button variant="outline" (click)="stack()">Open a stack</button>`;
  protected readonly stackTs = `stack() {
  // Inside StackStep, the button calls dialogs.open(StackStep, ...) again.
  // Escape closes the top dialog only; focus returns step by step.
  this.dialogs.open(StackStep, { header: 'Dialog 1', data: 1 });
}`;
  protected readonly plainCode = `<button tng-button variant="outline" (click)="plain()">Open without backdrop</button>`;
  protected readonly plainTs = `plain() {
  const ref = this.dialogs.open(StackStep, { modal: false, closable: false, closeOnEscape: false });
  // close it from code: ref.close()   or all of them: this.dialogs.closeAll()
}`;
}
