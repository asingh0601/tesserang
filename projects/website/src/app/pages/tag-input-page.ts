import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngTagInput, TngTagRejection, tngTagsValidator } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngTagInput, FormsModule, ReactiveFormsModule, JsonPipe, DemoBlock],
  template: `
    <h1>Tag and email input</h1>
    <p class="lead">
      Type values that turn into removable chips. Enter, Tab or a comma creates a chip, a pasted list is split and de-duplicated, and every chip can be checked as an email address,
      against a pattern or by your own function. It works with <code>ngModel</code>, reactive forms and Signal Forms; the model is a <code>string[]</code>.
    </p>

    <web-demo title="Email recipients with ngModel" [code]="emailCode" [ts]="emailTs">
      <div class="stack">
        <tng-tag-input
          [(ngModel)]="recipients"
          type="email"
          [max]="6"
          fluid
          placeholder="Add an email, press Enter"
          ariaLabel="Recipients"
          (tagRejected)="lastRejection.set($event)"
        />
        <p class="muted">Value: <code>{{ recipients | json }}</code></p>
        <p class="muted">Try pasting a comma separated list, or a column copied from a spreadsheet, with one bad address in it. Last refusal: <code>{{ rejection() }}</code></p>
      </div>
    </web-demo>

    <web-demo title="Reactive form with pattern, custom rule and suggestions" [code]="reactiveCode" [ts]="reactiveTs">
      <div class="stack">
        <tng-tag-input
          [formControl]="skills"
          [pattern]="slugPattern"
          [validate]="notReserved"
          [maxLength]="16"
          [suggestions]="allSkills"
          fluid
          placeholder="Lowercase words, dashes allowed"
          ariaLabel="Skills"
        />
        <p class="muted">Control: <code>{{ skills.value | json }}</code></p>
        <p class="muted">Type <code>ty</code> for suggestions; <code>admin</code> is reserved, <code>Not A Slug</code> fails the pattern, and a 20 letter word is too long.</p>
      </div>
    </web-demo>

    <web-demo title="Validation with tngTagsValidator" [code]="validatorCode">
      <div class="stack">
        <tng-tag-input [formControl]="team" type="email" fluid ariaLabel="Team emails" />
        <p class="muted">
          Control is <code>{{ team.valid ? 'valid' : 'invalid' }}</code>, errors: <code>{{ team.errors | json }}</code>. Bad chips use the danger colour and read out their reason to screen readers.
        </p>
        <button type="button" class="mini" (click)="fillBad()">Fill with one bad address</button>
      </div>
    </web-demo>

    <web-demo title="States and sizes" [code]="stateCode">
      <div class="stack">
        <tng-tag-input [ngModel]="['alpha', 'beta']" tngSize="small" ariaLabel="Small" />
        <tng-tag-input [ngModel]="['alpha', 'beta']" ariaLabel="Default" />
        <tng-tag-input [ngModel]="['alpha', 'beta']" tngSize="large" ariaLabel="Large" />
        <tng-tag-input [ngModel]="['marked', 'invalid']" invalid ariaLabel="Invalid" />
        <tng-tag-input [ngModel]="['disabled']" disabled ariaLabel="Disabled" />
        <tng-tag-input [ngModel]="['read', 'only']" readonly ariaLabel="Read only" />
        <tng-tag-input [ngModel]="['Ada', 'ada', 'ADA']" [allowDuplicates]="true" fluid ariaLabel="Duplicates allowed" />
      </div>
    </web-demo>

    <h2>Rules</h2>
    <ul>
      <li><code>type="email"</code> uses a built-in syntax check (one at sign, a dotted domain, no spaces). It cannot know whether a mailbox exists.</li>
      <li><code>pattern</code> takes a RegExp, a string or a list; <code>validate</code> returns a message or <code>null</code>; <code>maxLength</code> and <code>max</code> refuse text and count.</li>
      <li>
        By default a tag that fails <code>type</code>, <code>pattern</code> or <code>validate</code> is kept and shown as invalid so a pasted list is not lost; set <code>keepInvalid</code> to false to refuse it instead.
        Refusals emit <code>tagRejected</code> with a <code>reason</code> of <code>duplicate</code>, <code>max</code>, <code>maxLength</code> or <code>invalid</code>.
      </li>
      <li>Duplicates are ignored (case-insensitively for emails) unless <code>allowDuplicates</code> is on. <code>separators</code> defaults to comma and semicolon; line breaks and tabs always separate.</li>
      <li>For reactive forms, <code>tngTagsValidator()</code> sets the <code>tngTags</code> error while any chip is invalid. The helpers <code>tngSplitTags</code> and <code>tngIsEmail</code> are exported too.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>
        Chips are a list and each chip is focusable. <kbd>Backspace</kbd> or <kbd>←</kbd> in the empty box moves to the last chip; <kbd>←</kbd> <kbd>→</kbd> <kbd>Home</kbd> <kbd>End</kbd> move between chips and back to the box;
        <kbd>Delete</kbd> or <kbd>Backspace</kbd> on a chip removes it. Each chip also has a remove button.
      </li>
      <li>
        An invalid chip has <code>aria-invalid</code> and <code>aria-describedby</code> pointing at its reason. Adding, removing and refusals are announced through a polite live region; all texts
        (<code>messages</code>, <code>addedLabel</code>, <code>removedLabel</code>, <code>removeLabel</code>) are inputs you can translate.
      </li>
      <li>With <code>suggestions</code> the box is a combobox (<code>aria-expanded</code>, <code>aria-controls</code>, <code>aria-activedescendant</code>); <kbd>↓</kbd> <kbd>↑</kbd> choose, <kbd>Enter</kbd> or <kbd>Tab</kbd> accept, <kbd>Esc</kbd> closes.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); margin: 0; font-size: 0.9rem; overflow-wrap: anywhere; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; align-items: flex-start; width: 100%; max-width: 36rem; }
    .mini { font: inherit; padding: 0.3rem 0.8rem; border: 1px solid var(--tng-border); border-radius: 999px; background: var(--tng-surface); color: var(--tng-text); cursor: pointer; }
    .mini:hover { border-color: var(--tng-primary); }
  `,
})
export class TagInputPage {
  protected recipients: string[] = ['team@example.com'];
  protected readonly lastRejection = signal<TngTagRejection | null>(null);
  protected rejection(): string {
    const r = this.lastRejection();
    return r ? `${r.text}: ${r.message}` : 'none';
  }

  protected readonly slugPattern = /^[a-z][a-z0-9-]*$/;
  protected readonly notReserved = (t: string) => (['admin', 'root'].includes(t) ? 'This name is reserved' : null);
  protected readonly allSkills = ['typescript', 'angular', 'accessibility', 'testing', 'design-systems', 'node', 'sql', 'tailwind'];
  protected readonly skills = new FormControl<string[]>(['angular', 'typescript'], { nonNullable: true });
  protected readonly team = new FormControl<string[]>(['dev@example.com'], { nonNullable: true, validators: [tngTagsValidator({ type: 'email' })] });
  protected fillBad(): void {
    this.team.setValue(['ok@example.com', 'oops', 'two@example.com']);
  }

  protected readonly emailCode = `<tng-tag-input
  [(ngModel)]="recipients"
  type="email"
  [max]="6"
  fluid
  placeholder="Add an email, press Enter"
  ariaLabel="Recipients"
  (tagRejected)="lastRejection.set($event)" />`;
  protected readonly emailTs = `import { TngTagInput, TngTagRejection } from 'tesserang';

@Component({ imports: [TngTagInput, FormsModule], templateUrl: './compose.html' })
export class Compose {
  recipients: string[] = ['team@example.com'];
  lastRejection = signal<TngTagRejection | null>(null); // { text, reason, message }
}`;
  protected readonly reactiveCode = `<tng-tag-input
  [formControl]="skills"
  [pattern]="slugPattern"
  [validate]="notReserved"
  [maxLength]="16"
  [suggestions]="allSkills"
  fluid />`;
  protected readonly reactiveTs = `skills = new FormControl<string[]>(['angular'], { nonNullable: true });
slugPattern = /^[a-z][a-z0-9-]*$/;
notReserved = (t: string) => (['admin', 'root'].includes(t) ? 'This name is reserved' : null);
allSkills = ['typescript', 'angular', 'accessibility', 'testing'];`;
  protected readonly validatorCode = `<tng-tag-input [formControl]="team" type="email" fluid />

// TypeScript
team = new FormControl<string[]>([], { nonNullable: true, validators: [tngTagsValidator({ type: 'email' })] });
// team.errors -> { tngTags: { invalid: ['oops'] } }`;
  protected readonly stateCode = `<tng-tag-input [ngModel]="tags" tngSize="small" />
<tng-tag-input [ngModel]="tags" invalid />
<tng-tag-input [ngModel]="tags" disabled />
<tng-tag-input [ngModel]="tags" readonly />
<tng-tag-input [ngModel]="tags" [allowDuplicates]="true" fluid />

<!-- Signal Forms -->
<tng-tag-input [formField]="f.tags" />`;
}
