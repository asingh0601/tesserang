import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngButton, TngInputText } from 'tesserang';
import { TngAutosaveIndicator, TngFormWizard, TngSaveStatus, TngWizardDraft, TngWizardStep, TngWizardStepDef, TngWizardStore } from 'tesserang/forms';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './form-wizard-page.en.json';

registerEn('form-wizard', en);

interface Profile {
  name: string;
  email: string;
  password: string;
  plan: string;
  note: string;
}

@Component({
  imports: [TngFormWizard, TngWizardStep, TngAutosaveIndicator, TngButton, TngInputText, ReactiveFormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'form-wizard.title' | t }}</h1>
    <p class="lead" [tHtml]="'form-wizard.lead'"></p>

    <web-demo [title]="'form-wizard.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-form-wizard [(value)]="signup" [review]="true" [freeNavigation]="true" (finished)="finished.set($event)">
        <tng-wizard-step key="account" label="Account" description="Who you are" [valid]="account">
          <form [formGroup]="account" class="grid">
            <label class="field">Full name
              <input tngInputText fluid formControlName="name" autocomplete="name" />
            </label>
            <label class="field">Email
              <input tngInputText fluid formControlName="email" type="email" autocomplete="email" />
            </label>
            @if (account.touched && account.invalid) {
              <p class="err">{{ 'form-wizard.demos.basic.errAccount' | t }}</p>
            }
          </form>
        </tng-wizard-step>
        <tng-wizard-step key="plan" label="Plan" description="What you need" [valid]="plan">
          <form [formGroup]="plan" class="grid">
            <label class="field">Plan
              <select formControlName="tier" class="native">
                <option value="">Choose a plan</option>
                <option value="free">Free</option>
                <option value="team">Team</option>
                <option value="business">Business</option>
              </select>
            </label>
            @if (plan.touched && plan.invalid) {
              <p class="err">{{ 'form-wizard.demos.basic.errPlan' | t }}</p>
            }
          </form>
        </tng-wizard-step>
        <tng-wizard-step key="extras" label="Extras" [optional]="true" [valid]="false">
          <p class="muted">{{ 'form-wizard.demos.basic.optionalNote' | t }}</p>
        </tng-wizard-step>
        <ng-template #review let-v let-goTo="goTo">
          <dl class="review">
            <dt>Name</dt><dd>{{ account.value.name }}</dd>
            <dt>Email</dt><dd>{{ account.value.email }}</dd>
            <dt>Plan</dt><dd>{{ plan.value.tier }}</dd>
          </dl>
          <button tng-button size="sm" variant="outline" type="button" (click)="goTo(0)">Edit account</button>
        </ng-template>
      </tng-form-wizard>
      @if (finished()) {
        <p class="ok" role="status">{{ 'form-wizard.demos.basic.submitted' | t: { name: account.value.name, plan: plan.value.tier } }}</p>
      }
    </web-demo>

    <web-demo [title]="'form-wizard.demos.draft.title' | t" [code]="draftCode" [ts]="draftTs">
      <tng-form-wizard
        #draftWizard
        [(value)]="profile"
        autosave
        storageKey="tng-demo-profile-draft"
        [excludeKeys]="['note']"
        [autosaveDelay]="600"
        (finished)="saved.set({ key: 'form-wizard.demos.draft.sent' })"
        (draftRestored)="saved.set({ key: 'form-wizard.demos.draft.restored', params: { time: stamp($event) } })"
      >
        <tng-wizard-step key="who" label="About you" [valid]="!!profile().name && profile().email.includes('@')">
          <div class="grid">
            <label class="field">Name
              <input tngInputText fluid [value]="profile().name" (input)="patch('name', $event)" />
            </label>
            <label class="field">Email
              <input tngInputText fluid type="email" [value]="profile().email" (input)="patch('email', $event)" />
            </label>
          </div>
        </tng-wizard-step>
        <tng-wizard-step key="secure" label="Security" [valid]="profile().password.length >= 8">
          <div class="grid">
            <label class="field">{{ 'form-wizard.demos.draft.password' | t }}
              <input tngInputText fluid type="password" autocomplete="new-password" [value]="profile().password" (input)="patch('password', $event)" />
            </label>
            <label class="field">{{ 'form-wizard.demos.draft.privateNote' | t }}
              <input tngInputText fluid [value]="profile().note" (input)="patch('note', $event)" />
            </label>
          </div>
        </tng-wizard-step>
        <tng-wizard-step key="done" label="Confirm" [valid]="true">
          <p class="muted">{{ 'form-wizard.demos.draft.confirmNote' | t }}</p>
        </tng-wizard-step>
      </tng-form-wizard>
      <p class="muted">
        @if (saved(); as m) {
          {{ m.key | t: m.params }}
        }
        <button tng-button size="sm" variant="text" type="button" (click)="draftWizard.clearDraft(); saved.set({ key: 'form-wizard.demos.draft.deleted' })">{{ 'form-wizard.demos.draft.deleteButton' | t }}</button>
      </p>
    </web-demo>

    <web-demo [title]="'form-wizard.demos.store.title' | t" [code]="storeCode" [ts]="storeTs">
      <label class="check"><input type="checkbox" [checked]="failing()" (change)="failing.set(!failing())" /> {{ 'form-wizard.demos.store.failSaves' | t }}</label>
      <tng-form-wizard [(value)]="remote" autosave storageKey="tng-demo-remote" [store]="slowStore" [autosaveDelay]="400" [restorePrompt]="false">
        <tng-wizard-step key="a" label="Details" [valid]="true">
          <label class="field">Title
            <input tngInputText fluid [value]="remote().title" (input)="remote.set({ title: $any($event.target).value })" />
          </label>
        </tng-wizard-step>
        <tng-wizard-step key="b" label="Finish" [valid]="true"><p class="muted">{{ 'form-wizard.demos.store.delayNote' | t }}</p></tng-wizard-step>
      </tng-form-wizard>
    </web-demo>

    <web-demo [title]="'form-wizard.demos.data.title' | t" [code]="dataCode" [ts]="dataTs">
      <tng-form-wizard [steps]="defs" [(step)]="current">
        <ng-template #step let-def let-i="index">
          <p [tHtml]="'form-wizard.demos.data.panel'" [tHtmlParams]="{ label: def.label, step: i + 1 }"></p>
        </ng-template>
      </tng-form-wizard>
    </web-demo>

    <web-demo [title]="'form-wizard.demos.indicator.title' | t" [code]="indicatorCode" [ts]="indicatorTs">
      <div class="row">
        @for (s of statuses; track s) {
          <button tng-button size="sm" variant="outline" type="button" (click)="status.set(s)">{{ s }}</button>
        }
      </div>
      <p><tng-autosave-indicator [status]="status()" [savedAt]="at" detail="no connection" (retry)="status.set('saving')" /></p>
      <p class="muted">{{ 'form-wizard.demos.indicator.note' | t }}</p>
    </web-demo>

    <h2>{{ 'form-wizard.draft.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'form-wizard.draft.contents'"></li>
      <li [tHtml]="'form-wizard.draft.secrets'"></li>
      <li [tHtml]="'form-wizard.draft.debounce'"></li>
      <li [tHtml]="'form-wizard.draft.storage'"></li>
      <li [tHtml]="'form-wizard.draft.removed'"></li>
    </ul>

    <h2>{{ 'form-wizard.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'form-wizard.a11y.header'"></li>
      <li [tHtml]="'form-wizard.a11y.keys'"></li>
      <li [tHtml]="'form-wizard.a11y.live'"></li>
      <li [tHtml]="'form-wizard.a11y.progress'"></li>
      <li [tHtml]="'form-wizard.a11y.messages'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .grid { display: grid; gap: 0.75rem; max-width: 26rem; }
    .field { display: flex; flex-direction: column; gap: 0.25rem; font-weight: 600; font-size: 0.9rem; }
    .native { min-height: var(--tng-control-height); padding: 0.25rem 0.5rem; border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius); background: var(--tng-surface); color: var(--tng-text); font: inherit; font-weight: 400; }
    .err { margin: 0; color: var(--tng-danger); font-size: 0.85rem; }
    .ok { color: var(--tng-success); }
    .muted { color: var(--tng-text-muted); font-size: 0.9rem; }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .check { display: inline-flex; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem; }
    .review { display: grid; grid-template-columns: max-content 1fr; gap: 0.25rem 1rem; margin: 0 0 0.75rem; }
    .review dt { color: var(--tng-text-muted); }
    .review dd { margin: 0; overflow-wrap: anywhere; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class FormWizardPage {
  protected readonly signup = signal<any>({});
  protected readonly finished = signal<unknown>(null);
  protected readonly account = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
  });
  protected readonly plan = new FormGroup({ tier: new FormControl('', { nonNullable: true, validators: [Validators.required] }) });

  protected readonly profile = signal<any>({ name: '', email: '', password: '', plan: 'free', note: '' } satisfies Profile);
  protected readonly saved = signal<{ key: string; params?: Record<string, string | number> } | null>(null);

  protected readonly failing = signal(false);
  protected readonly remote = signal<any>({ title: '' });
  protected readonly slowStore: TngWizardStore = {
    get: () => null,
    set: (_key, draft) =>
      new Promise<void>((resolve, reject) => {
        setTimeout(() => (this.failing() && draft ? reject(new Error('Server unreachable')) : resolve()), 700);
      }),
  };

  protected readonly defs: TngWizardStepDef[] = [
    { key: 'one', label: 'Basics', description: 'Name it' },
    { key: 'two', label: 'Details', description: 'Describe it' },
    { key: 'three', label: 'Publish', optional: true },
  ];
  protected readonly current = signal(0);

  protected readonly statuses: TngSaveStatus[] = ['idle', 'saving', 'saved', 'error'];
  protected readonly status = signal<TngSaveStatus>('saved');
  protected readonly at = new Date();

  protected patch(key: keyof Profile, e: Event): void {
    this.profile.update((p: Profile) => ({ ...p, [key]: (e.target as HTMLInputElement).value }));
  }

  protected stamp(d: TngWizardDraft): string {
    return new Date(d.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  protected readonly basicCode = `<tng-form-wizard [(value)]="signup" [review]="true" [freeNavigation]="true" (finished)="submit($event)">
  <tng-wizard-step key="account" label="Account" description="Who you are" [valid]="account">
    <form [formGroup]="account">...</form>
  </tng-wizard-step>
  <tng-wizard-step key="plan" label="Plan" [valid]="plan">...</tng-wizard-step>
  <tng-wizard-step key="extras" label="Extras" [optional]="true" [valid]="false">...</tng-wizard-step>
  <ng-template #review let-value let-goTo="goTo">
    <p>{{ account.value.name }}</p>
    <button tng-button (click)="goTo(0)">Edit account</button>
  </ng-template>
</tng-form-wizard>`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngButton } from 'tesserang';
import { TngFormWizard, TngWizardStep } from 'tesserang/forms';

@Component({
  imports: [TngFormWizard, TngWizardStep, TngButton, ReactiveFormsModule],
  template: \`<!-- the HTML tab -->\`,
})
export class Signup {
  signup = signal<any>({});
  account = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
  });
  plan = new FormGroup({ tier: new FormControl('', { nonNullable: true, validators: [Validators.required] }) });
  submit(value: unknown) { /* send it */ }
}`;

  protected readonly draftCode = `<tng-form-wizard
  #wizard
  [(value)]="profile"
  autosave
  storageKey="profile-draft"
  [excludeKeys]="['note']"
  [draftVersion]="2"
  [migrate]="migrate"
  (draftRestored)="toast('Draft restored')"
  (finished)="send($event)"
>
  <tng-wizard-step key="who" label="About you" [valid]="!!profile().name">...</tng-wizard-step>
  <tng-wizard-step key="secure" label="Security" [valid]="profile().password.length >= 8">...</tng-wizard-step>
</tng-form-wizard>`;
  protected readonly draftTs = `profile = signal<any>({ name: '', email: '', password: '', note: '' });

// Upgrade a draft written by an older version of the form (return undefined to drop it):
migrate = (data: any, from: number) => (from === 1 ? { ...data, plan: 'free' } : undefined);

// Delete it yourself, for example on sign out (wizard is the #wizard reference):
signOut() { this.wizard().clearDraft(); }`;

  protected readonly storeCode = `<tng-form-wizard [(value)]="remote" autosave storageKey="remote" [store]="store" [restorePrompt]="false">
  ...
</tng-form-wizard>`;
  protected readonly storeTs = `import { TngWizardStore } from 'tesserang/forms';

// get and set may be sync or async; throw or reject to report a failure (the wizard shows Retry).
store: TngWizardStore = {
  get: (key) => firstValueFrom(this.http.get<TngWizardDraft | null>('/api/drafts/' + key)),
  set: (key, draft) => firstValueFrom(this.http.put<void>('/api/drafts/' + key, draft)),
  remove: (key) => firstValueFrom(this.http.delete<void>('/api/drafts/' + key)),
};`;

  protected readonly dataCode = `<tng-form-wizard [steps]="defs" [(step)]="current">
  <ng-template #step let-def let-i="index">
    <p>Panel for {{ def.label }} (step {{ i + 1 }})</p>
  </ng-template>
</tng-form-wizard>`;
  protected readonly dataTs = `defs: TngWizardStepDef[] = [
  { key: 'one', label: 'Basics', description: 'Name it' },
  { key: 'two', label: 'Details', valid: () => this.detailsOk() },
  { key: 'three', label: 'Publish', optional: true },
];
current = signal(0);`;

  protected readonly indicatorCode = `<tng-autosave-indicator [status]="status()" [savedAt]="at" (retry)="save()" />`;
  protected readonly indicatorTs = `status = signal<'idle' | 'saving' | 'saved' | 'error'>('saved');
at = new Date();`;
}
