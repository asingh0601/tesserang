import { Component, signal } from '@angular/core';
import { TngPoll, TngPollOption, tngPollPercents } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

@Component({
  imports: [TngPoll, DemoBlock],
  template: `
    <h1>Poll</h1>
    <p class="lead">
      A poll with single or multiple choice. After voting it shows result bars with counts and percentages that always add up to 100. It can show
      results before the vote, allow a changed vote, count down to a closing time, and list voters by name.
    </p>

    <web-demo title="Single choice with a saving error" [code]="singleCode" [ts]="singleTs">
      <div class="stack">
        <label class="check"><input type="checkbox" [checked]="fail()" (change)="fail.set(!fail())" /> Make the server fail (the vote is undone)</label>
        <tng-poll question="Which day suits the team offsite?" [(options)]="single" [(myVote)]="singleVote" [allowChange]="true" [voteHandler]="save" />
      </div>
    </web-demo>

    <web-demo title="Multiple choice, up to 2, results visible first" [code]="multiCode" [ts]="multiTs">
      <tng-poll question="Which topics should the next workshop cover?" [multiple]="true" [maxChoices]="2" [showResultsBeforeVote]="true" [(options)]="multi" />
    </web-demo>

    <web-demo title="Closing time and a closed poll" [code]="closeCode" [ts]="closeTs">
      <div class="row">
        <tng-poll question="Pick the lunch spot (closes in 2 minutes)" [options]="lunch" [closesAt]="soon" [allowChange]="true" />
        <tng-poll question="Logo vote" [options]="logo" [myVote]="['b']" [closesAt]="past" />
      </div>
    </web-demo>

    <web-demo title="Named voters" [code]="namedCode" [ts]="namedTs">
      <tng-poll question="Who takes the on-call shift?" [anonymous]="false" currentUserName="Priya Nair" [(options)]="named" [maxVoterNames]="3" [showResultsBeforeVote]="true" />
    </web-demo>

    <web-demo title="Rounding and edge cases" [code]="edgeCode" [ts]="edgeTs">
      <div class="row">
        <tng-poll question="Three-way tie (34, 33, 33)" [options]="tie" [showResultsBeforeVote]="true" [myVote]="['x']" />
        <tng-poll question="No votes yet" [options]="empty" [showResultsBeforeVote]="true" />
      </div>
      <p class="muted">Percent check: <code>tngPollPercents([1, 1, 1])</code> gives <code>{{ pct }}</code>.</p>
    </web-demo>

    <h2>Notes</h2>
    <ul>
      <li><code>options</code> and <code>myVote</code> are two-way. A vote updates both at once; with <code>voteHandler</code> a rejected promise puts both back and shows an error.</li>
      <li>Percentages use the largest remainder method so they sum to 100; ties go to the earlier option. Percent is the share of all votes cast (in a multiple choice poll one voter counts once per option).</li>
      <li>The closing time comes from <code>closesAt</code> (or force it with <code>closed</code>). A closed poll shows results only. The countdown updates every second in the last hour.</li>
      <li>Option labels are rendered as text. Option ids must be unique: <code>myVote</code> holds ids.</li>
      <li>Poll with 2 to 20 options works; zero votes shows 0% everywhere.</li>
    </ul>
    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>A single choice poll is a group of native radio buttons (arrow keys move and select), a multiple choice poll a group of checkboxes (Space toggles). Tab reaches the Vote button.</li>
      <li>Every result is real text (label, count, percent, "Your vote"); the bars are decoration. The saved, failed and closed states are announced politely.</li>
      <li>The countdown has <code>role="timer"</code>, so it is not announced every second.</li>
      <li>All texts are inputs.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .stack { display: grid; gap: 0.8rem; width: 100%; min-width: 0; }
    .row { display: flex; flex-wrap: wrap; gap: 1rem; width: 100%; }
    .row > * { flex: 1 1 18rem; min-width: 0; }
    .muted { color: var(--tng-text-muted); margin: 0.8rem 0 0; }
    .check { display: flex; gap: 0.5rem; align-items: center; color: var(--tng-text-muted); }
  `,
})
export class PollPage {
  protected readonly fail = signal(false);
  protected readonly single = signal<TngPollOption[]>([
    { id: 'mon', label: 'Monday', votes: 4 },
    { id: 'wed', label: 'Wednesday', votes: 9 },
    { id: 'fri', label: 'Friday', votes: 7 },
  ]);
  protected readonly singleVote = signal<string[]>([]);
  protected readonly multi = signal<TngPollOption[]>([
    { id: 'a11y', label: 'Accessibility testing', votes: 18 },
    { id: 'perf', label: 'Performance budgets', votes: 11 },
    { id: 'ssr', label: 'Server-side rendering', votes: 14 },
    { id: 'sig', label: 'Signal forms', votes: 22 },
    { id: 'i18n', label: 'Internationalisation', votes: 6 },
  ]);
  protected readonly soon = new Date(Date.now() + 2 * 60000);
  protected readonly past = new Date(Date.now() - 3600000);
  protected readonly lunch: TngPollOption[] = [
    { id: 'thai', label: 'Thai', votes: 3 },
    { id: 'pizza', label: 'Pizza', votes: 5 },
    { id: 'salad', label: 'Salad bar', votes: 2 },
  ];
  protected readonly logo: TngPollOption[] = [
    { id: 'a', label: 'Concept A', votes: 31 },
    { id: 'b', label: 'Concept B', votes: 44 },
    { id: 'c', label: 'Concept C', votes: 25 },
  ];
  protected readonly named = signal<TngPollOption[]>([
    { id: 'p1', label: 'Week 1', votes: 5, voters: ['Asha Rao', 'Ben Ito', 'Chen Wei', 'Dana Okafor', 'Eli Moss'] },
    { id: 'p2', label: 'Week 2', votes: 1, voters: ['Fay Lund'] },
    { id: 'p3', label: 'Week 3', votes: 0, voters: [] },
  ]);
  protected readonly tie: TngPollOption[] = [
    { id: 'x', label: 'Option X', votes: 1 },
    { id: 'y', label: 'Option Y', votes: 1 },
    { id: 'z', label: 'Option Z', votes: 1 },
  ];
  protected readonly empty: TngPollOption[] = [
    { id: 'e1', label: 'Yes', votes: 0 },
    { id: 'e2', label: 'No', votes: 0 },
  ];
  protected readonly pct = JSON.stringify(tngPollPercents([1, 1, 1]));

  protected readonly save = async (_choices: string[]): Promise<void> => {
    await wait(600);
    if (this.fail()) throw new Error('Server error');
  };

  protected readonly singleCode = `<tng-poll
  question="Which day suits the team offsite?"
  [(options)]="options" [(myVote)]="myVote"
  [allowChange]="true" [voteHandler]="save" />`;
  protected readonly singleTs = `import { TngPoll, TngPollOption } from 'tesserang';

options = signal<TngPollOption[]>([
  { id: 'mon', label: 'Monday', votes: 4 },
  { id: 'wed', label: 'Wednesday', votes: 9 },
]);
myVote = signal<string[]>([]);               // ids you already voted for (load from your server)
save = (choices: string[]) => this.api.vote(choices); // reject = vote is undone and an error shows`;
  protected readonly multiCode = `<tng-poll question="Which topics should the next workshop cover?"
  [multiple]="true" [maxChoices]="2" [showResultsBeforeVote]="true" [(options)]="options" />`;
  protected readonly multiTs = `// multiple: checkboxes; maxChoices: 0 means no limit
// showResultsBeforeVote: results appear above the form`;
  protected readonly closeCode = `<tng-poll question="Pick the lunch spot" [options]="lunch" [closesAt]="closesAt" [allowChange]="true" />
<tng-poll question="Logo vote" [options]="logo" [myVote]="['b']" [closesAt]="yesterday" />`;
  protected readonly closeTs = `closesAt = new Date(Date.now() + 2 * 60_000);   // Date, epoch ms or ISO string
yesterday = new Date(Date.now() - 86_400_000);  // closed: results only`;
  protected readonly namedCode = `<tng-poll question="Who takes the on-call shift?" [anonymous]="false"
  currentUserName="Priya Nair" [(options)]="options" [maxVoterNames]="3" [showResultsBeforeVote]="true" />`;
  protected readonly namedTs = `options = signal<TngPollOption[]>([
  { id: 'p1', label: 'Week 1', votes: 5, voters: ['Asha Rao', 'Ben Ito'] },
]);
// Your own vote adds currentUserName to voters; names beyond maxVoterNames show as "+N more".`;
  protected readonly edgeCode = `<tng-poll question="Three-way tie" [options]="tie" [showResultsBeforeVote]="true" [myVote]="['x']" />
<tng-poll question="No votes yet" [options]="empty" [showResultsBeforeVote]="true" />`;
  protected readonly edgeTs = `import { tngPollPercents } from 'tesserang';
tngPollPercents([1, 1, 1]);  // [34, 33, 33]
tngPollPercents([0, 0]);     // [0, 0]`;
}
