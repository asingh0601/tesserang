import { Component, signal } from '@angular/core';
import { TngRegexReport, TngRegexTester } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngRegexTester, DemoBlock],
  template: `
    <h1>Regex tester</h1>
    <p class="lead">
      Type a pattern and some sample text. Matches are highlighted in place, every capture group (numbered and named) is listed with its position, and a
      replacement preview shows what <code>$1</code> or <code>$&lt;name&gt;</code> would produce. Matching runs in a Worker with a time limit, so a
      pattern that backtracks without end is stopped instead of freezing the page.
    </p>

    <web-demo title="Dates with named groups and a replacement" [code]="basicCode" [ts]="basicTs">
      <tng-regex-tester [(pattern)]="pattern" [(flags)]="flags" [(text)]="text" [(replacement)]="replacement" (ran)="report.set($event)" />
      <p class="muted">Last run: {{ report() ? report()!.status + ', ' + report()!.matches + ' matches' : 'not yet' }}</p>
    </web-demo>

    <web-demo title="A catastrophic pattern is stopped" [code]="evilCode">
      <p class="muted">The pattern <code>(a+)+$</code> on a long run of "a" followed by "!" needs exponential time. The tester gives up after the budget (here 700 ms) and says so.</p>
      <tng-regex-tester [pattern]="evil" flags="" [text]="evilText" [timeoutMs]="700" [showReplace]="false" [rows]="3" />
    </web-demo>

    <web-demo title="Without the replacement field, fewer listed matches" [code]="smallCode">
      <tng-regex-tester pattern="\\b\\w{5,}\\b" flags="g" [text]="prose" [showReplace]="false" [maxListed]="4" [rows]="4" />
    </web-demo>

    <h2>How the catastrophic-backtracking guard works</h2>
    <ol>
      <li>The pattern is first compiled on the page. Compiling never runs it, so a syntax error is shown at once with the engine's message.</li>
      <li>Matching itself runs in a <strong>Worker created from a Blob</strong> (no extra file to host). The page keeps a timer; when <code>timeoutMs</code> (default 1000) passes, it calls <code>worker.terminate()</code>, which kills the stuck regular expression for real, and shows the message.</li>
      <li>A new run (every keystroke, after a short delay) cancels the previous one the same way, so results never arrive out of order.</li>
      <li>If workers are not available (a server-side render, or a Content-Security-Policy without <code>worker-src blob:</code>), the pattern runs on the page only when it passes a check for the classic dangerous shapes (a quantified group that contains a quantifier or an alternation); otherwise the tester explains why it did not run it.</li>
      <li>Matches are capped (<code>maxMatches</code>, default 1000) and so is the sample length (<code>maxLength</code>). Empty matches advance the position, so <code>x*</code> cannot loop.</li>
    </ol>

    <h2>Accessibility</h2>
    <ul>
      <li>The pattern, sample text and replacement are labelled inputs; an invalid pattern sets <code>aria-invalid</code> and its message is a live alert. The match count is announced politely.</li>
      <li>Flags are toggle buttons with <code>aria-pressed</code> and a text description. The highlight layer is hidden from assistive technology; the textarea itself is what they read.</li>
      <li>Highlights use two colours and a number badge in the list, so they never rely on colour alone. Dark mode follows the theme.</li>
    </ul>

    <h2>Helpers</h2>
    <p>
      <code>tngRegexBuild</code> (compile without running), <code>tngRegexRun</code> (the matcher), <code>tngRegexExecute</code> (the guarded run, returns a promise and a
      <code>cancel</code>), <code>tngRegexSegments</code> (cut a text around matches) and <code>tngRegexRisky</code> (the shape check) are exported.
    </p>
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
