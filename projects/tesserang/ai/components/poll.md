# Poll

> A poll with single or multiple choice, results bars and a closing time.

- Docs page: https://tesserang.dev/poll
- Category: Display
- Selectors: `tng-poll`
- Classes: `TngPoll`
- Import from: `tesserang`

## Overview

A poll with single or multiple choice. After voting it shows result bars with counts and percentages that always add up to 100. It can show results before the vote, allow a changed vote, count down to a closing time, and list voters by name.

## When to use

Use poll when you need this: a poll with single or multiple choice, results bars and a closing time.

## When not to use

If this is not quite what you need, look at: [Countdown](https://tesserang.dev/components/countdown.md) (count down to a date, or time a task, with callbacks); [Skeleton, progress](https://tesserang.dev/components/skeleton.md) (loading placeholders and progress bars).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngPoll } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-poll question="Which day for the offsite?" [(options)]="options" [(myVote)]="mine"
  [allowChange]="true" [closesAt]="closes" [voteHandler]="save" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngPoll } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngPoll],
  template: `
    <tng-poll question="Which day for the offsite?" [(options)]="options" [(myVote)]="mine"
    [allowChange]="true" [closesAt]="closes" [voteHandler]="save" />
  `,
})
export class Example {
  protected readonly options = signal<any>(null); // set the initial value
  protected readonly mine = signal<any>(null); // set the initial value
  protected readonly closes = []; // your data
  protected readonly save = []; // your data
}
```

## More examples

### Single choice with a saving error

```html
<tng-poll
  question="Which day suits the team offsite?"
  [(options)]="options" [(myVote)]="myVote"
  [allowChange]="true" [voteHandler]="save" />
```

```ts
import { TngPoll, TngPollOption } from 'tesserang';

options = signal<TngPollOption[]>([
  { id: 'mon', label: 'Monday', votes: 4 },
  { id: 'wed', label: 'Wednesday', votes: 9 },
]);
myVote = signal<string[]>([]);               // ids you already voted for (load from your server)
save = (choices: string[]) => this.api.vote(choices); // reject = vote is undone and an error shows
```

### Multiple choice, up to 2, results visible first

```html
<tng-poll question="Which topics should the next workshop cover?"
  [multiple]="true" [maxChoices]="2" [showResultsBeforeVote]="true" [(options)]="options" />
```

```ts
// multiple: checkboxes; maxChoices: 0 means no limit
// showResultsBeforeVote: results appear above the form
```

### Closing time and a closed poll

```html
<tng-poll question="Pick the lunch spot" [options]="lunch" [closesAt]="closesAt" [allowChange]="true" />
<tng-poll question="Logo vote" [options]="logo" [myVote]="['b']" [closesAt]="yesterday" />
```

```ts
closesAt = new Date(Date.now() + 2 * 60_000);   // Date, epoch ms or ISO string
yesterday = new Date(Date.now() - 86_400_000);  // closed: results only
```

### Named voters

```html
<tng-poll question="Who takes the on-call shift?" [anonymous]="false"
  currentUserName="Priya Nair" [(options)]="options" [maxVoterNames]="3" [showResultsBeforeVote]="true" />
```

```ts
options = signal<TngPollOption[]>([
  { id: 'p1', label: 'Week 1', votes: 5, voters: ['Asha Rao', 'Ben Ito'] },
]);
// Your own vote adds currentUserName to voters; names beyond maxVoterNames show as "+N more".
```

### Rounding and edge cases

```html
<tng-poll question="Three-way tie" [options]="tie" [showResultsBeforeVote]="true" [myVote]="['x']" />
<tng-poll question="No votes yet" [options]="empty" [showResultsBeforeVote]="true" />
```

```ts
import { tngPollPercents } from 'tesserang';
tngPollPercents([1, 1, 1]);  // [34, 33, 33]
tngPollPercents([0, 0]);     // [0, 0]
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngPoll (`tng-poll`)

Import: `import { TngPoll } from 'tesserang';`

A poll with single or multiple choice. The voter picks, votes, and then sees result bars with counts and percentages (rounded so they add up to 100). Results can show before voting, a vote can be changed, a closing time counts down, and voters can be listed by name. Give `voteHandler` to save the vote on a server: the result updates at once and is rolled back when the handler throws. Labels are rendered as text, never as HTML.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `question` | `string` | `''` | The question. |
| `multiple` | `boolean` | `false` | Lets the voter pick more than one option (checkboxes instead of radio buttons). |
| `maxChoices` | `number` | `0` | Most options a voter may pick in a multiple choice poll; 0 means no limit. |
| `showResultsBeforeVote` | `boolean` | `false` | Shows the results before the user has voted. |
| `allowChange` | `boolean` | `false` | Lets the user change their vote after voting. |
| `closesAt` | `TngTimeValue` | `null` | When the poll closes (Date, epoch milliseconds or date string); a countdown is shown until then. |
| `closed` | `boolean` | `false` | Closes the poll now, whatever `closesAt` says. |
| `anonymous` | `boolean` | `true` | Hides who voted. Turn it off to list the names from each option's `voters`. |
| `currentUserName` | `string` | `undefined` | Name added to or removed from the voter lists when the current user votes (non-anonymous polls). |
| `maxVoterNames` | `number` | `5` | Most voter names listed per option before "+N more". |
| `voteHandler` | `((choices: string[]) => Promise<unknown> \| unknown)` | `null` | Saves a vote: receives the picked ids and returns a promise. When it rejects, the vote is rolled back. |
| `locale` | `string` | `undefined` | Locale for numbers and dates, for example en-GB. |
| `singleHint` | `string` | `'Select one answer'` | Text shown when a single choice poll is open. |
| `multipleHint` | `string` | `'Select all that apply'` | Text shown when a multiple choice poll is open. |
| `maxChoicesLabel` | `string` | `'Select up to {count}'` | Text shown when the number of choices is limited; `{count}` is replaced. |
| `voteLabel` | `string` | `'Vote'` | Label of the vote button. |
| `changeVoteLabel` | `string` | `'Change vote'` | Label of the button that lets the user vote again. |
| `cancelLabel` | `string` | `'Cancel'` | Label of the button that leaves vote changing. |
| `resultsLabel` | `string` | `'Results'` | Heading of the results. |
| `yourVoteLabel` | `string` | `'Your vote'` | Mark shown on the option the user voted for. |
| `closedLabel` | `string` | `'Poll closed'` | Badge text of a closed poll. |
| `closesInLabel` | `string` | `'Closes in {time}'` | Countdown text; `{time}` is replaced by the time left. |
| `anonymousLabel` | `string` | `'Anonymous'` | Tag shown on an anonymous poll. |
| `voteCountLabel` | `string` | `'{count} votes'` | Text for a vote count; `{count}` is replaced. |
| `oneVoteLabel` | `string` | `'{count} vote'` | Text for exactly one vote; `{count}` is replaced. |
| `totalLabel` | `string` | `'{count} votes in total'` | Total line under the results; `{count}` is replaced. |
| `moreVotersLabel` | `string` | `'+{count} more'` | Text for "and others" after the listed names; `{count}` is replaced. |
| `noOptionsLabel` | `string` | `'This poll has no options yet.'` | Text shown when the poll has no options. |
| `errorLabel` | `string` | `'Your vote could not be saved. Please try again.'` | Error text shown when the vote handler fails. |
| `votedLabel` | `string` | `'Your vote was recorded.'` | Screen reader text after a vote was saved. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(options)]` | `TngPollOption[]` | `[]` | The answers with their vote counts. Two-way: an optimistic vote writes a new array. |
| `[(myVote)]` | `string[]` | `[]` | Ids of the options the current user voted for; empty means not voted yet. Two-way. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(voted)` | `TngPollVote` | Emits the picked ids after a vote was applied (and saved, when a handler is set). |
| `(voteFailed)` | `unknown` | Emits the error when the vote handler fails and the vote was rolled back. |

## Accessibility and keyboard

- A single choice poll is a group of native radio buttons (arrow keys move and select), a multiple choice poll a group of checkboxes (Space toggles). Tab reaches the Vote button.
- Every result is real text (label, count, percent, "Your vote"); the bars are decoration. The saved, failed and closed states are announced politely.
- The countdown has `role="timer"`, so it is not announced every second.
- All texts are inputs.

## Related

- [Countdown](https://tesserang.dev/components/countdown.md): Count down to a date, or time a task, with callbacks.
- [Skeleton, progress](https://tesserang.dev/components/skeleton.md): Loading placeholders and progress bars.

---

Source of truth: https://tesserang.dev/poll (this file is generated by `tools/gen-llm.mjs`).
