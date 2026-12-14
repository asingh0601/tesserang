import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { tngTimeMs, TngTimeValue } from '../common/relative-time';
import { tngUid } from '../overlay/overlay';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngPollOption, tngPollApplyVote, tngPollFormatRemaining, tngPollPercents, tngPollRemaining } from './poll-logic';

export * from './poll-logic';

const POLL_TEXTS = {
  singleHint: 'Select one answer',
  multipleHint: 'Select all that apply',
  maxChoicesLabel: 'Select up to {count}',
  voteLabel: 'Vote',
  changeVoteLabel: 'Change vote',
  cancelLabel: 'Cancel',
  resultsLabel: 'Results',
  yourVoteLabel: 'Your vote',
  closedLabel: 'Poll closed',
  closesInLabel: 'Closes in {time}',
  anonymousLabel: 'Anonymous',
  voteCountLabel: '{count} votes',
  oneVoteLabel: '{count} vote',
  totalLabel: '{count} votes in total',
  moreVotersLabel: '+{count} more',
  noOptionsLabel: 'This poll has no options yet.',
  errorLabel: 'Your vote could not be saved. Please try again.',
  votedLabel: 'Your vote was recorded.',
} as const;

/** What the `voted` output carries. */
export interface TngPollVote {
  /** The ids of the options the user picked. */
  choices: string[];
}

/** One row of the results. */
interface Row {
  option: TngPollOption;
  percent: number;
  votes: number;
  mine: boolean;
  names: string;
}

/**
 * A poll with single or multiple choice. The voter picks, votes, and then sees result bars with counts and percentages
 * (rounded so they add up to 100). Results can show before voting, a vote can be changed, a closing time counts down,
 * and voters can be listed by name. Give `voteHandler` to save the vote on a server: the result updates at once and is
 * rolled back when the handler throws. Labels are rendered as text, never as HTML.
 *
 * @example
 * ```html
 * <tng-poll question="Which day for the offsite?" [(options)]="options" [(myVote)]="mine"
 *   [allowChange]="true" [closesAt]="closes" [voteHandler]="save" />
 * ```
 */
@Component({
  selector: 'tng-poll',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './poll.scss',
  host: { class: 'tng-poll', '[class.is-closed]': 'isClosed()', '[class.is-busy]': 'busy()', '[attr.aria-busy]': 'busy() ? true : null' },
  template: `
    <div class="tng-poll__box" role="group" [attr.aria-labelledby]="qid">
      <div class="tng-poll__head">
        <h3 class="tng-poll__question" [id]="qid">{{ question() }}</h3>
        <p class="tng-poll__meta">
          @if (isClosed()) {
            <span class="tng-poll__badge is-closed">{{ lbl('closedLabel') }}</span>
          } @else if (timeLeft()) {
            <span class="tng-poll__badge" role="timer" [attr.title]="closesAtFull()">{{ fill(lbl('closesInLabel'), 'time', timeLeft()) }}</span>
          }
          @if (anonymous()) {
            <span class="tng-poll__tag">{{ lbl('anonymousLabel') }}</span>
          }
        </p>
      </div>

      @if (!options().length) {
        <p class="tng-poll__empty">{{ lbl('noOptionsLabel') }}</p>
      } @else {
        @if (showForm()) {
          <fieldset class="tng-poll__form" [disabled]="busy()">
            <legend class="tng-poll__hint">
              {{ multiple() ? (maxChoices() > 0 ? fill(lbl('maxChoicesLabel'), 'count', '' + maxChoices()) : lbl('multipleHint')) : lbl('singleHint') }}
            </legend>
            @for (o of options(); track $index) {
              <label class="tng-poll__choice" [class.is-on]="selection().includes(o.id)" [class.is-off]="!canPick(o.id)">
                <input
                  class="tng-poll__input"
                  [attr.type]="multiple() ? 'checkbox' : 'radio'"
                  [attr.name]="name"
                  [value]="o.id"
                  [checked]="selection().includes(o.id)"
                  [disabled]="!canPick(o.id)"
                  (change)="pick(o.id)"
                />
                <span class="tng-poll__mark" aria-hidden="true"></span>
                <span class="tng-poll__label">{{ o.label }}</span>
              </label>
            }
            <div class="tng-poll__actions">
              <button type="button" class="tng-poll__btn is-primary" [disabled]="!selection().length || busy()" (click)="vote()">{{ lbl('voteLabel') }}</button>
              @if (changing()) {
                <button type="button" class="tng-poll__btn" [disabled]="busy()" (click)="cancelChange()">{{ lbl('cancelLabel') }}</button>
              }
            </div>
          </fieldset>
        }

        @if (showResults()) {
          <div class="tng-poll__results-wrap">
            @if (showForm()) {
              <h4 class="tng-poll__subhead">{{ lbl('resultsLabel') }}</h4>
            }
            <ul class="tng-poll__results" [attr.aria-label]="lbl('resultsLabel')">
              @for (r of rows(); track $index) {
                <li class="tng-poll__row" [class.is-mine]="r.mine" [class.is-top]="r.votes > 0 && r.votes === topVotes()">
                  <div class="tng-poll__rowhead">
                    <span class="tng-poll__label">{{ r.option.label }}</span>
                    @if (r.mine) {
                      <span class="tng-poll__you"><span aria-hidden="true">&#10003;</span> {{ lbl('yourVoteLabel') }}</span>
                    }
                    <span class="tng-poll__figures">
                      <span class="tng-poll__count">{{ countText(r.votes) }}</span>
                      <span class="tng-poll__pct">{{ r.percent }}%</span>
                    </span>
                  </div>
                  <div class="tng-poll__bar" aria-hidden="true"><span class="tng-poll__fill" [style.width.%]="r.percent"></span></div>
                  @if (r.names) {
                    <p class="tng-poll__voters">{{ r.names }}</p>
                  }
                </li>
              }
            </ul>
            <p class="tng-poll__total">{{ fill(lbl('totalLabel'), 'count', formatNumber(total())) }}</p>
          </div>
        }

        @if (canChange()) {
          <div class="tng-poll__actions">
            <button type="button" class="tng-poll__btn" [disabled]="busy()" (click)="startChange()">{{ lbl('changeVoteLabel') }}</button>
          </div>
        }
      }

      @if (error()) {
        <p class="tng-poll__error" role="alert">{{ lbl('errorLabel') }}</p>
      }
      <p class="tng-poll__sr" role="status" aria-live="polite">{{ live() }}</p>
    </div>
  `,
})
export class TngPoll {
  /** The question. */
  readonly question = input('');
  /** The answers with their vote counts. Two-way: an optimistic vote writes a new array. */
  readonly options = model<TngPollOption[]>([]);
  /** Ids of the options the current user voted for; empty means not voted yet. Two-way. */
  readonly myVote = model<string[]>([]);
  /** Lets the voter pick more than one option (checkboxes instead of radio buttons). */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Most options a voter may pick in a multiple choice poll; 0 means no limit. */
  readonly maxChoices = input(0, { transform: numberAttribute });
  /** Shows the results before the user has voted. */
  readonly showResultsBeforeVote = input(false, { transform: booleanAttribute });
  /** Lets the user change their vote after voting. */
  readonly allowChange = input(false, { transform: booleanAttribute });
  /** When the poll closes (Date, epoch milliseconds or date string); a countdown is shown until then. */
  readonly closesAt = input<TngTimeValue | null>(null);
  /** Closes the poll now, whatever `closesAt` says. */
  readonly closed = input(false, { transform: booleanAttribute });
  /** Hides who voted. Turn it off to list the names from each option's `voters`. */
  readonly anonymous = input(true, { transform: booleanAttribute });
  /** Name added to or removed from the voter lists when the current user votes (non-anonymous polls). */
  readonly currentUserName = input<string | undefined>(undefined);
  /** Most voter names listed per option before "+N more". */
  readonly maxVoterNames = input(5, { transform: numberAttribute });
  /** Saves a vote: receives the picked ids and returns a promise. When it rejects, the vote is rolled back. */
  readonly voteHandler = input<((choices: string[]) => Promise<unknown> | unknown) | null>(null);
  /** Locale for numbers and dates, for example en-GB. */
  readonly locale = input<string | undefined>(undefined);

  /** Text shown when a single choice poll is open. */
  readonly singleHint = input('Select one answer');
  /** Text shown when a multiple choice poll is open. */
  readonly multipleHint = input('Select all that apply');
  /** Text shown when the number of choices is limited; `{count}` is replaced. */
  readonly maxChoicesLabel = input('Select up to {count}');
  /** Label of the vote button. */
  readonly voteLabel = input('Vote');
  /** Label of the button that lets the user vote again. */
  readonly changeVoteLabel = input('Change vote');
  /** Label of the button that leaves vote changing. */
  readonly cancelLabel = input('Cancel');
  /** Heading of the results. */
  readonly resultsLabel = input('Results');
  /** Mark shown on the option the user voted for. */
  readonly yourVoteLabel = input('Your vote');
  /** Badge text of a closed poll. */
  readonly closedLabel = input('Poll closed');
  /** Countdown text; `{time}` is replaced by the time left. */
  readonly closesInLabel = input('Closes in {time}');
  /** Tag shown on an anonymous poll. */
  readonly anonymousLabel = input('Anonymous');
  /** Text for a vote count; `{count}` is replaced. */
  readonly voteCountLabel = input('{count} votes');
  /** Text for exactly one vote; `{count}` is replaced. */
  readonly oneVoteLabel = input('{count} vote');
  /** Total line under the results; `{count}` is replaced. */
  readonly totalLabel = input('{count} votes in total');
  /** Text for "and others" after the listed names; `{count}` is replaced. */
  readonly moreVotersLabel = input('+{count} more');
  /** Text shown when the poll has no options. */
  readonly noOptionsLabel = input('This poll has no options yet.');
  /** Error text shown when the vote handler fails. */
  readonly errorLabel = input('Your vote could not be saved. Please try again.');
  /** Screen reader text after a vote was saved. */
  readonly votedLabel = input('Your vote was recorded.');

  /** Emits the picked ids after a vote was applied (and saved, when a handler is set). */
  readonly voted = output<TngPollVote>();
  /** Emits the error when the vote handler fails and the vote was rolled back. */
  readonly voteFailed = output<unknown>();

  protected readonly qid = tngUid('tng-poll-q');
  protected readonly name = tngUid('tng-poll');
  protected readonly selection = signal<string[]>([]);
  protected readonly changing = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal(false);
  protected readonly live = signal('');
  private readonly now = signal(Date.now());
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(TngI18n);

  /** The text of one of the label inputs: what the app passed, else the translation of `tng.poll.<name>`, else English. */
  protected lbl(name: keyof typeof POLL_TEXTS): string {
    return tngText(this.i18n, 'tng.poll.' + name, this[name](), POLL_TEXTS[name]);
  }

  private readonly closeMs = computed(() => {
    const c = this.closesAt();
    return c === null || c === undefined ? NaN : tngTimeMs(c);
  });
  private readonly left = computed(() => tngPollRemaining(this.closeMs(), this.now()));

  /** Whether voting has ended. */
  protected readonly isClosed = computed(() => this.closed() || (this.left()?.done ?? false));
  protected readonly timeLeft = computed(() => {
    const l = this.left();
    return l && !l.done ? tngPollFormatRemaining(l) : '';
  });
  protected readonly closesAtFull = computed(() => {
    const t = this.closeMs();
    return Number.isNaN(t) ? null : new Intl.DateTimeFormat(this.locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(t);
  });
  private readonly hasVoted = computed(() => this.myVote().length > 0);
  protected readonly showForm = computed(() => !this.isClosed() && this.options().length > 0 && (!this.hasVoted() || this.changing()));
  protected readonly showResults = computed(
    () => this.options().length > 0 && (this.isClosed() || (this.hasVoted() && !this.changing()) || this.showResultsBeforeVote()),
  );
  protected readonly canChange = computed(() => this.allowChange() && !this.isClosed() && this.hasVoted() && !this.changing() && this.options().length > 0);
  protected readonly total = computed(() => this.options().reduce((a, o) => a + (Number.isFinite(o.votes) && o.votes > 0 ? Math.floor(o.votes) : 0), 0));
  protected readonly topVotes = computed(() => Math.max(0, ...this.options().map((o) => (Number.isFinite(o.votes) ? o.votes : 0))));
  protected readonly rows = computed<Row[]>(() => {
    const opts = this.options();
    const pct = tngPollPercents(opts.map((o) => o.votes));
    const mine = new Set(this.myVote());
    const show = !this.anonymous();
    return opts.map((option, i) => ({
      option,
      percent: pct[i],
      votes: Number.isFinite(option.votes) && option.votes > 0 ? Math.floor(option.votes) : 0,
      mine: mine.has(option.id),
      names: show ? this.nameList(option.voters) : '',
    }));
  });

  constructor() {
    afterNextRender(() => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const tick = () => {
        this.now.set(Date.now());
        const l = this.left();
        if (l && !l.done) timer = setTimeout(tick, l.ms < 3600000 ? 1000 : 15000);
      };
      tick();
      this.destroyRef.onDestroy(() => timer !== undefined && clearTimeout(timer));
    });
    effect(() => {
      if (this.isClosed()) untracked(() => this.live.set(this.lbl('closedLabel')));
    });
  }

  /** Whether the option may be ticked now: always for a single choice, up to `maxChoices` for multiple choice. */
  protected canPick(id: string): boolean {
    const max = this.maxChoices();
    return !this.multiple() || max <= 0 || this.selection().includes(id) || this.selection().length < max;
  }

  protected pick(id: string): void {
    if (!this.multiple()) return this.selection.set([id]);
    this.selection.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : this.canPick(id) ? [...s, id] : s));
  }

  protected startChange(): void {
    this.selection.set([...this.myVote()]);
    this.changing.set(true);
    this.error.set(false);
  }

  protected cancelChange(): void {
    this.changing.set(false);
    this.selection.set([]);
    this.error.set(false);
  }

  /** Records the current selection as the user's vote (optimistic; rolled back when the handler fails). */
  protected async vote(): Promise<void> {
    const next = this.selection().filter((id) => this.options().some((o) => o.id === id));
    if (!next.length || this.busy() || this.isClosed()) return;
    const prevVote = this.myVote();
    const prevOptions = this.options();
    const wasChanging = this.changing();
    this.error.set(false);
    this.options.set(tngPollApplyVote(prevOptions, prevVote, next, this.anonymous() ? undefined : this.currentUserName()));
    this.myVote.set(next);
    this.changing.set(false);
    const handler = this.voteHandler();
    if (handler) {
      this.busy.set(true);
      try {
        await handler(next);
      } catch (e) {
        this.options.set(prevOptions);
        this.myVote.set(prevVote);
        this.selection.set(next);
        this.changing.set(wasChanging);
        this.error.set(true);
        this.live.set(this.lbl('errorLabel'));
        this.busy.set(false);
        this.voteFailed.emit(e);
        return;
      }
      this.busy.set(false);
    }
    this.selection.set([]);
    this.live.set(this.lbl('votedLabel'));
    this.voted.emit({ choices: next });
  }

  protected countText(n: number): string {
    return this.fill(n === 1 ? this.lbl('oneVoteLabel') : this.lbl('voteCountLabel'), 'count', this.formatNumber(n));
  }

  protected formatNumber(n: number): string {
    return new Intl.NumberFormat(this.locale()).format(n);
  }

  protected fill(pattern: string, key: string, value: string): string {
    return pattern.split(`{${key}}`).join(value);
  }

  private nameList(voters: readonly string[] | undefined): string {
    if (!voters?.length) return '';
    const max = Math.max(1, this.maxVoterNames());
    const shown = voters.slice(0, max).join(', ');
    return voters.length > max ? `${shown} ${this.fill(this.lbl('moreVotersLabel'), 'count', String(voters.length - max))}` : shown;
  }
}
