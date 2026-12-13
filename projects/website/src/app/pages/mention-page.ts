import { Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngMention, TngMentionSearch } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './mention-page.en.json';

registerEn('mention', en);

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
  imports: [TngMention, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'mention.title' | t }}</h1>
    <p class="lead" [tHtml]="'mention.lead'"></p>

    <web-demo [title]="'mention.demos.basic' | t" [code]="basicCode">
      <tng-mention fluid [(ngModel)]="text" [suggestions]="people" [placeholder]="'mention.placeholders.basic' | t" ariaLabel="Comment" />
    </web-demo>

    <web-demo [title]="'mention.demos.triggers' | t" [code]="triggersCode">
      <tng-mention fluid #multi [(ngModel)]="note" [triggers]="triggers" ariaLabel="Note" [placeholder]="'mention.placeholders.triggers' | t" (mentionSelected)="last.set($event.trigger + $event.label)">
        <ng-template #item let-p let-trigger="trigger">
          @if (trigger === '@') {
            <strong>{{ p.label }}</strong> <span class="role">{{ p.role }}</span>
          } @else {
            <span>{{ p }}</span>
          }
        </ng-template>
      </tng-mention>
      <p class="muted">{{ 'mention.triggers.summary' | t: { picked: last() || ('mention.triggers.nothingYet' | t), found: found() || ('mention.triggers.none' | t) } }}</p>
    </web-demo>

    <web-demo [title]="'mention.demos.async' | t" [code]="asyncCode" [ts]="asyncTs">
      <tng-mention
        fluid
        [(ngModel)]="remote"
        [suggestions]="results()"
        [filter]="false"
        [loading]="searching()"
        [minChars]="1"
        (searchChange)="search($event)"
        [placeholder]="'mention.placeholders.async' | t"
        ariaLabel="Remote mention"
      />
    </web-demo>

    <web-demo [title]="'mention.demos.states' | t" [code]="statesCode">
      <tng-mention invalid ariaLabel="Invalid" [placeholder]="'mention.placeholders.invalid' | t" />
      <tng-mention disabled ariaLabel="Disabled" [placeholder]="'mention.placeholders.disabled' | t" />
    </web-demo>

    <h2>{{ 'mention.reading.heading' | t }}</h2>
    <p [tHtml]="'mention.reading.intro'"></p>

    <h2>{{ 'mention.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'mention.a11y.combobox'"></li>
      <li>{{ 'mention.a11y.keys' | t }}</li>
      <li [tHtml]="'mention.a11y.wordStart'"></li>
      <li>{{ 'mention.a11y.caret' | t }}</li>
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
        .join(', ') ?? ''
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
