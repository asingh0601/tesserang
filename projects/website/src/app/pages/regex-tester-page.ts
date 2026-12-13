import { Component, signal } from '@angular/core';
import { TngRegexReport, TngRegexTester } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './regex-tester-page.en.json';

registerEn('regex-tester', en);

@Component({
  imports: [TngRegexTester, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'regex-tester.title' | t }}</h1>
    <p class="lead" [tHtml]="'regex-tester.lead'"></p>

    <web-demo [title]="'regex-tester.demos.basic' | t" [code]="basicCode" [ts]="basicTs">
      <tng-regex-tester [(pattern)]="pattern" [(flags)]="flags" [(text)]="text" [(replacement)]="replacement" (ran)="report.set($event)" />
      <p class="muted">{{ 'regex-tester.lastRun' | t }} {{ report() ? ('regex-tester.runResult' | t: { status: report()!.status, count: report()!.matches }) : ('regex-tester.notYet' | t) }}</p>
    </web-demo>

    <web-demo [title]="'regex-tester.demos.evil' | t" [code]="evilCode">
      <p class="muted" [tHtml]="'regex-tester.evilNote'"></p>
      <tng-regex-tester [pattern]="evil" flags="" [text]="evilText" [timeoutMs]="700" [showReplace]="false" [rows]="3" />
    </web-demo>

    <web-demo [title]="'regex-tester.demos.small' | t" [code]="smallCode">
      <tng-regex-tester pattern="\\b\\w{5,}\\b" flags="g" [text]="prose" [showReplace]="false" [maxListed]="4" [rows]="4" />
    </web-demo>

    <h2>{{ 'regex-tester.guard.heading' | t }}</h2>
    <ol>
      <li>{{ 'regex-tester.guard.compile' | t }}</li>
      <li [tHtml]="'regex-tester.guard.worker'"></li>
      <li>{{ 'regex-tester.guard.cancel' | t }}</li>
      <li [tHtml]="'regex-tester.guard.fallback'"></li>
      <li [tHtml]="'regex-tester.guard.caps'"></li>
    </ol>

    <h2>{{ 'regex-tester.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'regex-tester.a11y.inputs'"></li>
      <li [tHtml]="'regex-tester.a11y.flags'"></li>
      <li>{{ 'regex-tester.a11y.highlights' | t }}</li>
    </ul>

    <h2>{{ 'regex-tester.helpers.heading' | t }}</h2>
    <p [tHtml]="'regex-tester.helpers.body'"></p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0 0 0.6rem; }
    ul, ol { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class RegexTesterPage {
  protected readonly report = signal<TngRegexReport | null>(null);
  protected readonly pattern = signal('(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})');
  protected readonly flags = signal('g');
  protected readonly text = signal('Invoice 1042 was issued on 2026-03-14 and paid on 2026-04-02.\nThe next one is due 2026-05-01.');
  protected readonly replacement = signal('$<day>/$<month>/$<year>');
  protected readonly evil = '(a+)+$';
  protected readonly evilText = 'a'.repeat(38) + '!';
  protected readonly prose = 'Regular expressions describe patterns; good patterns stay readable and simple.';

  protected readonly basicCode = `<tng-regex-tester
  [(pattern)]="pattern"
  [(flags)]="flags"
  [(text)]="text"
  [(replacement)]="replacement"
  (ran)="report.set($event)"
/>`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngRegexReport, TngRegexTester } from 'tesserang';

@Component({
  imports: [TngRegexTester],
  template: \`<!-- the HTML tab -->\`,
})
export class Tester {
  pattern = signal('(?<year>\\\\d{4})-(?<month>\\\\d{2})-(?<day>\\\\d{2})');
  flags = signal('g');
  text = signal('Paid on 2026-04-02.');
  replacement = signal('$<day>/$<month>/$<year>');
  report = signal<TngRegexReport | null>(null); // { status: 'ok' | 'timeout' | ..., matches, message }
}`;

  protected readonly evilCode = `<tng-regex-tester pattern="(a+)+$" flags="" [text]="evilText" [timeoutMs]="700" [showReplace]="false" />`;
  protected readonly smallCode = `<tng-regex-tester pattern="\\\\b\\\\w{5,}\\\\b" flags="g" [text]="prose" [showReplace]="false" [maxListed]="4" />`;
}
