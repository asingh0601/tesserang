import { Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngMention, TngMentionSearch } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

interface Person {
  label: string;
  role: string;
}

const PEOPLE: Person[] = [
  { label: 'Ada Lovelace', role: 'Engineer' },
  { label: 'Alan Turing', role: 'Researcher' },
  { label: 'Grace Hopper', role: 'Admiral' },
  { label: 'Katherine Johnson', role: 'Mathematician' },
  { label: 'Linus Torvalds', role: 'Maintainer' },
  { label: 'Margaret Hamilton', role: 'Director' },
];
const TAGS = ['accessibility', 'angular', 'bug', 'design', 'release', 'testing'];

@Component({
  imports: [TngMention, FormsModule, DemoBlock],
  template: `
    <h1>Mention</h1>
    <p class="lead">
      A text area that suggests names after an <code>&#64;</code> or another trigger typed at the start of a word. The
      value is the plain text. The list sits at the caret, filters as you type and works with the keyboard.
    </p>

    <web-demo title="People with @" [code]="basicCode">
      <tng-mention fluid [(ngModel)]="text" [suggestions]="people" placeholder="Type @ to mention someone" ariaLabel="Comment" />
    </web-demo>

    <web-demo title="Two triggers: @ people and # tags, custom row" [code]="triggersCode">
      <tng-mention fluid #multi [(ngModel)]="note" [triggers]="triggers" ariaLabel="Note" placeholder="Try @gr or #ang" (mentionSelected)="last.set($event.trigger + $event.label)">
        <ng-template #item let-p let-trigger="trigger">
          @if (trigger === '@') {
            <strong>{{ p.label }}</strong> <span class="role">{{ p.role }}</span>
          } @else {
            <span>{{ p }}</span>
          }
        </ng-template>
      </tng-mention>
      <p class="muted">Last picked: {{ last() || 'nothing yet' }}. Mentions found: {{ found() }}</p>
    </web-demo>

    <web-demo title="Fetching suggestions: searchChange" [code]="asyncCode" [ts]="asyncTs">
      <tng-mention
        fluid
        [(ngModel)]="remote"
        [suggestions]="results()"
        [filter]="false"
        [loading]="searching()"
        [minChars]="1"
        (searchChange)="search($event)"
        placeholder="Type @ and a letter (a fake server answers after a moment)"
        ariaLabel="Remote mention"
      />
    </web-demo>

    <web-demo title="States" [code]="statesCode">
      <tng-mention invalid ariaLabel="Invalid" placeholder="Invalid" />
      <tng-mention disabled ariaLabel="Disabled" placeholder="Disabled" />
    </web-demo>

    <h2>Reading the mentions</h2>
    <p>
      <code>mentions()</code> is a signal listing the mentions in the current text, each with its trigger, label, original
      item and position. Reference the component (<code>#multi</code> above) and read <code>multi.mentions()</code>. A
      mention is a trigger at a word start followed by the label of a suggestion, so it follows edits to the text.
    </p>

    <h2>Keyboard and accessibility</h2>
    <ul>
      <li>The text area is a combobox and the list a listbox; the highlighted option is announced through <code>aria-activedescendant</code>, and a polite status says how many suggestions there are.</li>
      <li>Arrow Up and Arrow Down move (wrapping), Enter or Tab insert, Escape closes and keeps the list closed for that word.</li>
      <li>A trigger only counts at the start of a word, so an e-mail address such as <code>name&#64;example.com</code> does not open the list.</li>
      <li>The list is placed at the caret by measuring a hidden copy of the text area. For very long text (past 20,000 characters before the caret) it sits at the lower left of the field instead.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); margin: 0.5rem 0 0; }
    .lead { margin-bottom: 1rem; }
    .role { margin-left: auto; color: var(--tng-text-muted); font-size: 0.8rem; }
  `,
})
export class MentionPage {
  protected readonly people = PEOPLE;
  protected text = 'Thanks @Ada Lovelace for the review.';
  protected note = '';
  protected remote = '';
  protected readonly last = signal('');
  protected readonly triggers = [{ char: '@', suggestions: PEOPLE }, { char: '#', suggestions: TAGS }];
  private readonly multi = viewChild<TngMention>('multi');
  protected readonly results = signal<Person[]>([]);
  protected readonly searching = signal(false);
  private timer: ReturnType<typeof setTimeout> | null = null;

  protected found(): string {
    return (
      this.multi()
        ?.mentions()
        .map((m) => m.trigger + m.label)
        .join(', ') || 'none'
    );
  }

  protected search(e: TngMentionSearch): void {
    if (this.timer) clearTimeout(this.timer);
    this.searching.set(true);
    this.timer = setTimeout(() => {
      const q = e.query.toLowerCase();
      this.results.set(PEOPLE.filter((p) => p.label.toLowerCase().includes(q)));
      this.searching.set(false);
    }, 450);
  }

  protected readonly basicCode = `<tng-mention [(ngModel)]="text" [suggestions]="people"
  placeholder="Type @ to mention someone" />`;
  protected readonly triggersCode = `<tng-mention #multi [(ngModel)]="note" [triggers]="triggers"
  (mentionSelected)="last = $event.trigger + $event.label">
  <ng-template #item let-p let-trigger="trigger">
    @if (trigger === '@') {
      <strong>{{ p.label }}</strong> <span>{{ p.role }}</span>
    } @else {
      <span>{{ p }}</span>
    }
  </ng-template>
</tng-mention>

<!-- triggers = [{ char: '@', suggestions: people }, { char: '#', suggestions: tags }] -->
<!-- multi.mentions() -> [{ trigger, label, item, start, end }] -->`;
  protected readonly asyncCode = `<tng-mention [(ngModel)]="text" [suggestions]="results()" [filter]="false"
  [loading]="searching()" [minChars]="1" (searchChange)="search($event)" />`;
  protected readonly asyncTs = `import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngMention, TngMentionSearch } from 'tesserang';

@Component({
  imports: [FormsModule, TngMention],
  template: \`<tng-mention [(ngModel)]="text" [suggestions]="results()" [filter]="false"
    [loading]="searching()" [minChars]="1" (searchChange)="search($event)" />\`,
})
export class Demo {
  text = '';
  results = signal<{ label: string }[]>([]);
  searching = signal(false);

  async search(e: TngMentionSearch) {
    this.searching.set(true);
    const res = await fetch('/api/people?q=' + encodeURIComponent(e.query));
    this.results.set(await res.json());
    this.searching.set(false);
  }
}`;
  protected readonly statesCode = `<tng-mention invalid />
<tng-mention disabled />`;
}
