import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { tngCronDescribe, tngCronNext, tngCronParse, TngCronBuilder } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngCronBuilder, FormsModule, DemoBlock],
  template: `
    <h1>Cron builder</h1>
    <p class="lead">
      Edit a cron expression field by field or pick a preset. The builder explains it in plain English, flags mistakes without throwing, and lists the
      next run times in the time zone you choose. Bind the expression with <code>[(value)]</code>, <code>ngModel</code> or a form control.
    </p>

    <web-demo title="Five fields with presets and next runs" [code]="basicCode" [ts]="basicTs">
      <tng-cron-builder [(value)]="expr" [(timeZone)]="zone" [count]="5" />
      <p class="muted">Value: <code>{{ expr() }}</code> in {{ zone() }}</p>
    </web-demo>

    <web-demo title="Six fields with seconds, bound with ngModel" [code]="secondsCode">
      <tng-cron-builder [(ngModel)]="withSeconds" [seconds]="true" timeZone="UTC" [count]="4" />
      <p class="muted">Model: <code>{{ withSeconds }}</code></p>
    </web-demo>

    <web-demo title="Translated texts, no time zone list, no run list" [code]="spanishCode">
      <tng-cron-builder
        [(value)]="spanish"
        [showTimeZone]="false"
        [showRuns]="false"
        [texts]="{ preset: 'Plantilla', custom: 'Personalizado', expression: 'Expresión cron', summary: 'En palabras', minute: 'Minuto', hour: 'Hora', dayOfMonth: 'Día del mes', month: 'Mes', dayOfWeek: 'Día de la semana' }"
        [descriptionTexts]="es"
      />
    </web-demo>

    <web-demo title="The helpers on their own" [code]="helperCode" [ts]="helperTs">
      <label class="field">Expression <input class="in" [value]="probe()" (input)="probe.set($any($event.target).value)" /></label>
      <p class="muted">{{ probeText() }}</p>
    </web-demo>

    <h2>Syntax</h2>
    <ul>
      <li>Five fields: minute, hour, day of month, month, day of week. With <code>seconds</code>, a sixth field comes first.</li>
      <li>Each field accepts <code>*</code>, a value, a list (<code>1,15</code>), a range (<code>9-17</code>), a step (<code>*/5</code>, <code>10-40/10</code>, <code>5/15</code>), and names for months and weekdays (<code>JAN</code>, <code>MON-FRI</code>). Day of week 7 means Sunday.</li>
      <li>Shortcuts <code>@hourly</code>, <code>@daily</code>, <code>@weekly</code>, <code>@monthly</code> and <code>@yearly</code> expand to the five-field form.</li>
      <li>When both day of month and day of week are restricted, a day matches if either does (the classic cron rule). Names such as <code>L</code>, <code>W</code> and <code>#</code> are not supported and are reported as errors.</li>
    </ul>

    <h2>How the next runs are computed</h2>
    <p>
      The search walks the wall clock of the chosen zone and uses only <code>Intl.DateTimeFormat</code> to translate wall time to an instant. A time that does not exist
      because clocks jump forward is skipped. A time that happens twice when clocks fall back fires once, at its first occurrence. A rule that never fires, such as the 31st of
      February, gives an empty list.
    </p>

    <h2>Accessibility</h2>
    <ul>
      <li>Every field is a labelled text input with its range as a described-by hint; an invalid field gets <code>aria-invalid</code> and the message appears in a live region with <code>role="alert"</code>.</li>
      <li>The description updates in a polite live region. All inputs are reachable by Tab and the layout folds to two columns at phone width.</li>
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
export class CronBuilderPage {
  protected readonly expr = signal('*/15 9-17 * * MON-FRI');
  protected readonly zone = signal('Europe/Berlin');
  protected withSeconds = '30 0 9 * * *';
  protected readonly spanish = signal('0 8 * * 1');
  protected readonly probe = signal('0 0 1 */3 *');

  protected readonly es = {
    at: 'a las {list}',
    on: 'los {list}',
    and: 'y',
    dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    monthNames: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    onDay: 'el día {list} del mes',
    inMonths: 'en {list}',
  };

  protected probeText(): string {
    const p = tngCronParse(this.probe());
    if (!p.ok) return 'Invalid: ' + p.error;
    const runs = tngCronNext(this.probe(), 3, { timeZone: 'UTC' }).map((d) => d.toISOString().slice(0, 16).replace('T', ' '));
    return `${tngCronDescribe(this.probe())}. Next (UTC): ${runs.join(', ')}`;
  }

  protected readonly basicCode = `<tng-cron-builder [(value)]="expr" [(timeZone)]="zone" [count]="5" />`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngCronBuilder } from 'tesserang';

@Component({
  imports: [TngCronBuilder],
  template: \`<!-- the HTML tab -->\`,
})
export class Schedule {
  expr = signal('*/15 9-17 * * MON-FRI');
  zone = signal('Europe/Berlin');
}`;

  protected readonly secondsCode = `<tng-cron-builder [(ngModel)]="withSeconds" [seconds]="true" timeZone="UTC" [count]="4" />`;

  protected readonly spanishCode = `<tng-cron-builder
  [(value)]="spanish"
  [showTimeZone]="false"
  [showRuns]="false"
  [texts]="{ preset: 'Plantilla', summary: 'En palabras', minute: 'Minuto', hour: 'Hora' }"
  [descriptionTexts]="es"
/>`;

  protected readonly helperCode = `<input [value]="probe()" (input)="probe.set($any($event.target).value)" />
<p>{{ text }}</p>`;
  protected readonly helperTs = `import { tngCronDescribe, tngCronNext, tngCronParse } from 'tesserang';

const parsed = tngCronParse('0 0 1 */3 *');          // { ok: true, cron } or { ok: false, error, field }
tngCronDescribe('0 0 1 */3 *');                       // "At 00:00, on day 1 of the month, every 3 months"
tngCronNext('0 9 * * 1-5', 3, { timeZone: 'Asia/Tokyo' }); // Date[]`;
}
