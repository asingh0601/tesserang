import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { tngRruleDescribe, tngRruleNext, tngRruleParse, tngRruleWrite, TngRecurrenceEditor } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngRecurrenceEditor, FormsModule, DemoBlock],
  template: `
    <h1>Recurrence editor</h1>
    <p class="lead">
      Edit a repeating rule the way calendar apps do: every N days, weeks, months or years, on chosen weekdays, a day of the month or "the second Monday", ending never, after N
      times or on a date. The value is a standard RFC 5545 <code>RRULE</code> string, so it works with iCalendar files and most calendar APIs.
    </p>

    <web-demo title="Weekly meeting" [code]="basicCode" [ts]="basicTs">
      <tng-recurrence-editor [(value)]="rule" start="2026-03-02" [count]="6" />
      <p class="muted">RRULE: <code>{{ rule() }}</code></p>
    </web-demo>

    <web-demo title="Monthly on the last Friday, ending on a date, with ngModel" [code]="monthlyCode">
      <tng-recurrence-editor [(ngModel)]="monthly" start="2026-03-27" locale="en-GB" />
      <p class="muted">Model: <code>{{ monthly }}</code></p>
    </web-demo>

    <web-demo title="A rule the editor cannot represent" [code]="badCode">
      <tng-recurrence-editor [(value)]="unsupported" start="2026-03-02" [showPreview]="false" />
      <p class="muted">The text is kept as it is until you change something: <code>{{ unsupported() }}</code></p>
    </web-demo>

    <web-demo title="Translated texts" [code]="esCode">
      <tng-recurrence-editor
        [(value)]="spanish"
        start="2026-03-02"
        locale="es"
        [count]="3"
        [texts]="{ repeatEvery: 'Repetir cada', daily: 'día(s)', weekly: 'semana(s)', monthly: 'mes(es)', yearly: 'año(s)', on: 'El', ends: 'Termina', never: 'Nunca', after: 'Después de', occurrences: 'veces', onDate: 'El', summary: 'Resumen', nextDates: 'Próximas fechas', dayShort: { MO: 'Lun', TU: 'Mar', WE: 'Mié', TH: 'Jue', FR: 'Vie', SA: 'Sáb', SU: 'Dom' } }"
        [summaryTexts]="{ everyWeek: 'Cada semana', everyNWeeks: 'Cada {n} semanas', onDays: 'los {list}', and: 'y', dayNames: { MO: 'lunes', TU: 'martes', WE: 'miércoles', TH: 'jueves', FR: 'viernes', SA: 'sábado', SU: 'domingo' } }"
      />
    </web-demo>

    <web-demo title="The pure helpers" [code]="helperCode" [ts]="helperTs">
      <label class="field">RRULE <input class="in" [value]="probe()" (input)="probe.set($any($event.target).value)" /></label>
      <p class="muted">{{ probeText() }}</p>
    </web-demo>

    <h2>Supported rules</h2>
    <ul>
      <li><code>FREQ</code> of DAILY, WEEKLY, MONTHLY or YEARLY, with <code>INTERVAL</code> from 1 to 999.</li>
      <li>Weekly: <code>BYDAY</code> with a list of weekdays (<code>MO,WE,FR</code>). Monthly and yearly: one <code>BYMONTHDAY</code> (1 to 31, or -1 for the last day) <em>or</em> one <code>BYDAY</code> with a position (<code>2MO</code>, <code>-1FR</code>). Yearly adds one <code>BYMONTH</code>.</li>
      <li>End: none, <code>COUNT</code> (1 to 9999) or <code>UNTIL</code> as a date. <code>UNTIL</code> is written as a date (<code>20261231</code>); a date-time is read as its date. The first date is the first one on or after the start that fits the rule, and COUNT counts from there.</li>
      <li>Months without the chosen day (the 31st, February 29th) are skipped, as RFC 5545 says.</li>
      <li>Everything else (hourly or finer frequencies, <code>BYSETPOS</code>, <code>BYHOUR</code>, lists of month days, <code>DTSTART</code> lines, <code>WKST</code> other than Monday) is rejected with a clear message. The editor never guesses.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>Every control is a native input, select, radio or button with a label. The weekday buttons are a group of toggle buttons with <code>aria-pressed</code> and full day names as their accessible names.</li>
      <li>The month day or n-th weekday choice and the end choice are native radio groups: arrow keys move inside a group, Tab leaves it.</li>
      <li>The summary sentence is a polite live region, and the preview list uses <code>time</code> elements. At phone width the controls wrap and nothing overflows.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.6rem 0 0; overflow-wrap: anywhere; }
    .field { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.8125rem; font-weight: 600; color: var(--tng-text-muted); }
    .in { box-sizing: border-box; height: 2.5rem; padding: 0 0.7rem; font: 0.9rem ui-monospace, Consolas, monospace; color: var(--tng-text); background: var(--tng-surface); border: 1px solid var(--tng-border-strong); border-radius: 8px; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class RecurrenceEditorPage {
  protected readonly rule = signal('FREQ=WEEKLY;BYDAY=MO,WE');
  protected monthly = 'FREQ=MONTHLY;BYDAY=-1FR;UNTIL=20271231';
  protected readonly unsupported = signal('FREQ=HOURLY;INTERVAL=4');
  protected readonly spanish = signal('FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH');
  protected readonly probe = signal('FREQ=MONTHLY;BYDAY=2TU;COUNT=4');

  protected probeText(): string {
    const p = tngRruleParse(this.probe());
    if (!p.ok) return 'Rejected: ' + p.error;
    return `${tngRruleDescribe(p.rule)}. Writes back as ${tngRruleWrite(p.rule)}. From 2026-03-01: ${tngRruleNext(p.rule, '2026-03-01', 4).join(', ')}`;
  }

  protected readonly basicCode = `<tng-recurrence-editor [(value)]="rule" start="2026-03-02" [count]="6" />`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngRecurrenceEditor } from 'tesserang';

@Component({
  imports: [TngRecurrenceEditor],
  template: \`<!-- the HTML tab -->\`,
})
export class Meeting {
  rule = signal('FREQ=WEEKLY;BYDAY=MO,WE'); // an RFC 5545 RRULE, without the RRULE: prefix
}`;

  protected readonly monthlyCode = `<tng-recurrence-editor [(ngModel)]="monthly" start="2026-03-27" locale="en-GB" />`;
  protected readonly badCode = `<tng-recurrence-editor [(value)]="unsupported" start="2026-03-02" [showPreview]="false" />`;
  protected readonly esCode = `<tng-recurrence-editor
  [(value)]="spanish"
  locale="es"
  [texts]="{ repeatEvery: 'Repetir cada', weekly: 'semana(s)', ends: 'Termina', never: 'Nunca' }"
  [summaryTexts]="{ everyWeek: 'Cada semana', onDays: 'los {list}', and: 'y' }"
/>`;
  protected readonly helperCode = `<input [value]="probe()" (input)="probe.set($any($event.target).value)" />
<p>{{ text }}</p>`;
  protected readonly helperTs = `import { tngRruleDescribe, tngRruleNext, tngRruleParse, tngRruleWrite } from 'tesserang';

const parsed = tngRruleParse('FREQ=MONTHLY;BYDAY=2TU;COUNT=4'); // { ok: true, rule } or { ok: false, error }
if (parsed.ok) {
  tngRruleDescribe(parsed.rule);               // "Every month, on the second Tuesday, 4 times"
  tngRruleWrite(parsed.rule);                  // "FREQ=MONTHLY;BYDAY=2TU;COUNT=4"
  tngRruleNext(parsed.rule, '2026-03-01', 4);  // ['2026-03-10', '2026-04-14', ...]
}`;
}
