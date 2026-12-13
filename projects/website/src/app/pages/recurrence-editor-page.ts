import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { tngRruleDescribe, tngRruleNext, tngRruleParse, tngRruleWrite, TngRecurrenceEditor } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteI18n, SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './recurrence-editor-page.en.json';

registerEn('recurrence-editor', en);

@Component({
  imports: [TngRecurrenceEditor, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'recurrence-editor.title' | t }}</h1>
    <p class="lead" [tHtml]="'recurrence-editor.lead'"></p>

    <web-demo [title]="'recurrence-editor.demos.weekly' | t" [code]="basicCode" [ts]="basicTs">
      <tng-recurrence-editor [(value)]="rule" start="2026-03-02" [count]="6" />
      <p class="muted">RRULE: <code>{{ rule() }}</code></p>
    </web-demo>

    <web-demo [title]="'recurrence-editor.demos.monthly' | t" [code]="monthlyCode">
      <tng-recurrence-editor [(ngModel)]="monthly" start="2026-03-27" locale="en-GB" />
      <p class="muted">{{ 'recurrence-editor.model' | t }} <code>{{ monthly }}</code></p>
    </web-demo>

    <web-demo [title]="'recurrence-editor.demos.unsupported' | t" [code]="badCode">
      <tng-recurrence-editor [(value)]="unsupported" start="2026-03-02" [showPreview]="false" />
      <p class="muted">{{ 'recurrence-editor.kept' | t }} <code>{{ unsupported() }}</code></p>
    </web-demo>

    <web-demo [title]="'recurrence-editor.demos.translated' | t" [code]="esCode">
      <tng-recurrence-editor
        [(value)]="spanish"
        start="2026-03-02"
        locale="es"
        [count]="3"
        [texts]="{ repeatEvery: 'Repetir cada', daily: 'día(s)', weekly: 'semana(s)', monthly: 'mes(es)', yearly: 'año(s)', on: 'El', ends: 'Termina', never: 'Nunca', after: 'Después de', occurrences: 'veces', onDate: 'El', summary: 'Resumen', nextDates: 'Próximas fechas', dayShort: { MO: 'Lun', TU: 'Mar', WE: 'Mié', TH: 'Jue', FR: 'Vie', SA: 'Sáb', SU: 'Dom' } }"
        [summaryTexts]="{ everyWeek: 'Cada semana', everyNWeeks: 'Cada {n} semanas', onDays: 'los {list}', and: 'y', dayNames: { MO: 'lunes', TU: 'martes', WE: 'miércoles', TH: 'jueves', FR: 'viernes', SA: 'sábado', SU: 'domingo' } }"
      />
    </web-demo>

    <web-demo [title]="'recurrence-editor.demos.helpers' | t" [code]="helperCode" [ts]="helperTs">
      <label class="field">RRULE <input class="in" [value]="probe()" (input)="probe.set($any($event.target).value)" /></label>
      <p class="muted">{{ probeText() }}</p>
    </web-demo>

    <h2>{{ 'recurrence-editor.supported.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'recurrence-editor.supported.freq'"></li>
      <li [tHtml]="'recurrence-editor.supported.byday'"></li>
      <li [tHtml]="'recurrence-editor.supported.end'"></li>
      <li>{{ 'recurrence-editor.supported.skipped' | t }}</li>
      <li [tHtml]="'recurrence-editor.supported.rejected'"></li>
    </ul>

    <h2>{{ 'recurrence-editor.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'recurrence-editor.a11y.native'"></li>
      <li>{{ 'recurrence-editor.a11y.radio' | t }}</li>
      <li [tHtml]="'recurrence-editor.a11y.live'"></li>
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

  private readonly site = inject(SiteI18n);

  protected probeText(): string {
    const p = tngRruleParse(this.probe());
    if (!p.ok) return this.site.t('recurrence-editor.probe.rejected', { error: p.error });
    return this.site.t('recurrence-editor.probe.result', {
      description: tngRruleDescribe(p.rule),
      rule: tngRruleWrite(p.rule),
      dates: tngRruleNext(p.rule, '2026-03-01', 4).join(', '),
    });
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
