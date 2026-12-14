import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TNG_DIALOG_DATA, TngButton, TngDialogRef, TngDialogService, TngInputText } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteI18n, SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './dynamic-dialog-page.en.json';

registerEn('dynamic-dialog', en);

interface Msg {
  key: string;
  params?: Record<string, string | number>;
}

interface Person {
  name: string;
  role: string;
}

/** The component that is shown inside the dialog. It reads its data and closes itself with a result. */
@Component({
  selector: 'web-edit-person',
  imports: [FormsModule, TngButton, TngInputText, SiteTranslatePipe],
  template: `
    <label class="field">
      <span>{{ 'dynamic-dialog.editPerson.name' | t }}</span>
      <input tngInputText [(ngModel)]="name" autofocus />
    </label>
    <label class="field">
      <span>{{ 'dynamic-dialog.editPerson.role' | t }}</span>
      <input tngInputText [(ngModel)]="role" />
    </label>
    <div class="actions">
      <button tng-button variant="outline" (click)="ref.close()">{{ 'dynamic-dialog.editPerson.cancel' | t }}</button>
      <button tng-button (click)="ref.close({ name: name, role: role })">{{ 'dynamic-dialog.editPerson.save' | t }}</button>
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
  imports: [TngButton, SiteTranslatePipe],
  template: `
    <p>{{ 'dynamic-dialog.step.text' | t: { level: level } }}</p>
    <div class="actions">
      <button tng-button variant="outline" (click)="more()">{{ 'dynamic-dialog.step.another' | t }}</button>
      <button tng-button (click)="ref.close(level)">{{ 'dynamic-dialog.step.close' | t }}</button>
    </div>
  `,
  styles: `.actions { display: flex; justify-content: flex-end; gap: 0.5rem; }`,
})
export class StackStep {
  protected readonly ref = inject(TngDialogRef);
  private readonly dialogs = inject(TngDialogService);
  private readonly site = inject(SiteI18n);
  protected readonly level = inject(TNG_DIALOG_DATA) as number;

  protected more(): void {
    this.dialogs.open(StackStep, { header: this.site.t('dynamic-dialog.demos.stack.header', { level: this.level + 1 }), data: this.level + 1, width: `${26 - this.level * 2}rem` });
  }
}

@Component({
  imports: [TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'dynamic-dialog.title' | t }}</h1>
    <p class="lead" [tHtml]="'dynamic-dialog.lead'"></p>

    <web-demo [title]="'dynamic-dialog.demos.open.title' | t" [code]="openCode" [ts]="openTs">
      <button tng-button (click)="edit()">{{ 'dynamic-dialog.demos.open.header' | t }}</button>
      <span class="result">{{ (result()?.key ?? 'dynamic-dialog.demos.open.nothingSaved') | t: result()?.params }}</span>
    </web-demo>

    <web-demo [title]="'dynamic-dialog.demos.stack.title' | t" [code]="stackCode" [ts]="stackTs">
      <button tng-button variant="outline" (click)="stack()">{{ 'dynamic-dialog.demos.stack.button' | t }}</button>
      <span class="result">@if (stackResult(); as r) { {{ r.key | t: r.params }} }</span>
    </web-demo>

    <web-demo [title]="'dynamic-dialog.demos.plain.title' | t" [code]="plainCode" [ts]="plainTs">
      <button tng-button variant="outline" (click)="plain()">{{ 'dynamic-dialog.demos.plain.button' | t }}</button>
    </web-demo>

    <h2>{{ 'dynamic-dialog.results.heading' | t }}</h2>
    <p [tHtml]="'dynamic-dialog.results.text'"></p>

    <h2>{{ 'dynamic-dialog.data.heading' | t }}</h2>
    <p [tHtml]="'dynamic-dialog.data.text'"></p>

    <h2>{{ 'dynamic-dialog.accessibility.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'dynamic-dialog.accessibility.role'"></li>
      <li [tHtml]="'dynamic-dialog.accessibility.focus'"></li>
      <li [tHtml]="'dynamic-dialog.accessibility.escape'"></li>
      <li>{{ 'dynamic-dialog.accessibility.server' | t }}</li>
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
  private readonly site = inject(SiteI18n);
  private person: Person = { name: 'Priya Nair', role: 'Designer' };
  protected readonly result = signal<Msg | null>(null);
  protected readonly stackResult = signal<Msg | null>(null);

  protected edit(): void {
    const ref = this.dialogs.open<EditPerson, Person, Person>(EditPerson, { header: this.site.t('dynamic-dialog.demos.open.header'), width: '24rem', data: this.person });
    void ref.afterClosed.then((saved) => {
      if (saved) this.person = saved;
      this.result.set(saved ? { key: 'dynamic-dialog.demos.open.saved', params: { name: saved.name, role: saved.role } } : { key: 'dynamic-dialog.dismissed' });
    });
  }

  protected stack(): void {
    const ref = this.dialogs.open<StackStep, number, number>(StackStep, { header: this.site.t('dynamic-dialog.demos.stack.header', { level: 1 }), data: 1, width: '26rem' });
    void ref.afterClosed.then((level) => this.stackResult.set(level ? { key: 'dynamic-dialog.demos.stack.closed', params: { level } } : { key: 'dynamic-dialog.dismissed' }));
  }

  protected plain(): void {
    this.dialogs.open(StackStep, { header: this.site.t('dynamic-dialog.demos.plain.header'), data: 1, modal: false, closable: false, closeOnEscape: false, width: '22rem' });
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
  void ref.afterClosed.then((saved) => { if (saved) this.person = saved; });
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
