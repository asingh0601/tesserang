import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { tngCronDescribe, tngCronNext, tngCronParse, TngCronBuilder } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteI18n, SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './cron-builder-page.en.json';

registerEn('cron-builder', en);

@Component({
  imports: [TngCronBuilder, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'cron-builder.title' | t }}</h1>
    <p class="lead" [tHtml]="'cron-builder.lead'"></p>

    <web-demo [title]="'cron-builder.demos.basic' | t" [code]="basicCode" [ts]="basicTs">
      <tng-cron-builder [(value)]="expr" [(timeZone)]="zone" [count]="5" />
      <p class="muted">{{ 'cron-builder.value' | t }} <code>{{ expr() }}</code> {{ 'cron-builder.inZone' | t }} {{ zone() }}</p>
    </web-demo>

    <web-demo [title]="'cron-builder.demos.seconds' | t" [code]="secondsCode">
      <tng-cron-builder [(ngModel)]="withSeconds" [seconds]="true" timeZone="UTC" [count]="4" />
      <p class="muted">{{ 'cron-builder.model' | t }} <code>{{ withSeconds }}</code></p>
    </web-demo>

    <web-demo [title]="'cron-builder.demos.spanish' | t" [code]="spanishCode">
      <tng-cron-builder
        [(value)]="spanish"
        [showTimeZone]="false"
        [showRuns]="false"
        [texts]="{ preset: 'Plantilla', custom: 'Personalizado', expression: 'Expresión cron', summary: 'En palabras', minute: 'Minuto', hour: 'Hora', dayOfMonth: 'Día del mes', month: 'Mes', dayOfWeek: 'Día de la semana' }"
        [descriptionTexts]="es"
      />
    </web-demo>

    <web-demo [title]="'cron-builder.demos.helpers' | t" [code]="helperCode" [ts]="helperTs">
      <label class="field">{{ 'cron-builder.expression' | t }} <input class="in" [value]="probe()" (input)="probe.set($any($event.target).value)" /></label>
      <p class="muted">{{ probeText() }}</p>
    </web-demo>

    <h2>{{ 'cron-builder.syntax.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'cron-builder.syntax.fields'"></li>
      <li [tHtml]="'cron-builder.syntax.accepts'"></li>
      <li [tHtml]="'cron-builder.syntax.shortcuts'"></li>
      <li [tHtml]="'cron-builder.syntax.dayRule'"></li>
    </ul>

    <h2>{{ 'cron-builder.nextRuns.heading' | t }}</h2>
    <p [tHtml]="'cron-builder.nextRuns.body'"></p>

    <h2>{{ 'cron-builder.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'cron-builder.a11y.fields'"></li>
      <li>{{ 'cron-builder.a11y.description' | t }}</li>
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
  private readonly site = inject(SiteI18n);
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
    if (!p.ok) return this.site.t('cron-builder.probe.invalid', { error: p.error });
    const runs = tngCronNext(this.probe(), 3, { timeZone: 'UTC' }).map((d) => d.toISOString().slice(0, 16).replace('T', ' '));
    return this.site.t('cron-builder.probe.result', { description: tngCronDescribe(this.probe()), runs: runs.join(', ') });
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
