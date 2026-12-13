import { Component, signal } from '@angular/core';
import { TngButton, TngCountdown } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './countdown-page.en.json';

registerEn('countdown', en);

const DAY = 86_400_000;

@Component({
  imports: [TngCountdown, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'countdown.title' | t }}</h1>
    <p class="lead">{{ 'countdown.lead' | t }}</p>

    <web-demo [title]="'countdown.demos.segments' | t" [code]="segmentsCode" [ts]="segmentsTs">
      <div style="display: grid; gap: 1rem">
        <tng-countdown [target]="launch" ariaLabel="Time until launch" />
        <tng-countdown [target]="launch" [units]="['hours', 'minutes', 'seconds']" [showLabels]="false" ariaLabel="Hours until launch" />
      </div>
    </web-demo>

    <web-demo [title]="'countdown.demos.labels.title' | t" [code]="labelsCode" [ts]="labelsTs">
      <tng-countdown [target]="launch" locale="ru" [labels]="ru" ariaLabel="До запуска" />
      <p class="muted" [tHtml]="'countdown.demos.labels.note'"></p>
    </web-demo>

    <web-demo [title]="'countdown.demos.inline.title' | t" [code]="inlineCode">
      <p>{{ 'countdown.demos.inline.saleBefore' | t }} <tng-countdown mode="inline" [target]="launch" /> {{ 'countdown.demos.inline.saleAfter' | t }}</p>
      <p>{{ 'countdown.demos.inline.offer' | t }} <tng-countdown mode="inline" [target]="launch" format="{d} days {h}h {m}m {s}s" /></p>
      <p>{{ 'countdown.demos.inline.session' | t }} <tng-countdown mode="inline" [duration]="90" format="{mm}:{ss}" [autoStart]="false" /> {{ 'countdown.demos.inline.notStarted' | t }}</p>
      <p class="muted">{{ 'countdown.demos.inline.tokens' | t: { tokens: tokens } }}</p>
    </web-demo>

    <web-demo [title]="'countdown.demos.circle' | t" [code]="circleCode">
      <div style="display: flex; gap: 1.5rem; flex-wrap: wrap; align-items: center">
        <tng-countdown mode="circle" [target]="soon" [total]="120" ariaLabel="Time left" />
        <tng-countdown mode="circle" [target]="soon" [total]="120" [size]="96" [strokeWidth]="12" format="{m}:{ss}" ariaLabel="Time left, small" />
      </div>
    </web-demo>

    <web-demo [title]="'countdown.demos.timer.title' | t" [code]="timerCode" [ts]="timerTs">
      <tng-countdown #timer mode="circle" [duration]="20" [autoStart]="false" finishedText="Time is up" (tick)="last.set($event.remainingMs)" (finished)="doneCount.set(doneCount() + 1)" ariaLabel="Timer" />
      <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.75rem">
        <button tng-button (click)="timer.start()">{{ 'countdown.demos.timer.start' | t }}</button>
        <button tng-button variant="outline" (click)="timer.pause()">{{ 'countdown.demos.timer.pause' | t }}</button>
        <button tng-button variant="outline" (click)="timer.resume()">{{ 'countdown.demos.timer.resume' | t }}</button>
        <button tng-button variant="outline" (click)="timer.reset()">{{ 'countdown.demos.timer.reset' | t }}</button>
        <button tng-button variant="text" (click)="timer.restart()">{{ 'countdown.demos.timer.restart' | t }}</button>
      </div>
      <p class="muted" [tHtml]="'countdown.demos.timer.status'" [tHtmlParams]="{ last: last(), done: doneCount() }"></p>
    </web-demo>

    <web-demo [title]="'countdown.demos.finished.title' | t" [code]="finishedCode">
      <div style="display: grid; gap: 0.75rem; justify-items: start">
        <tng-countdown [duration]="4" finishedText="Doors are open" ariaLabel="Doors" />
        <tng-countdown [duration]="3" ariaLabel="Custom finish">
          <ng-template #finished><b>Go!</b> The window is closed.</ng-template>
        </tng-countdown>
        <p>{{ 'countdown.demos.finished.since' | t }} <tng-countdown [target]="past" [countUp]="true" mode="inline" ariaLabel="Since the event" /></p>
      </div>
      <p class="muted" [tHtml]="'countdown.demos.finished.note'"></p>
    </web-demo>

    <h2>{{ 'countdown.accessibility.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'countdown.accessibility.timerRole'"></li>
      <li [tHtml]="'countdown.accessibility.liveRegion'"></li>
      <li [tHtml]="'countdown.accessibility.name'"></li>
      <li>{{ 'countdown.accessibility.server' | t }}</li>
    </ul>
  `,
})
export class CountdownPage {
  protected readonly launch = new Date(Date.now() + 3 * DAY + 4 * 3_600_000 + 25 * 60_000);
  protected readonly soon = new Date(Date.now() + 2 * 60_000);
  protected readonly past = new Date(Date.now() - 95_000);
  protected readonly last = signal(0);
  protected readonly doneCount = signal(0);
  protected readonly tokens = '{d} {dd} {h} {hh} {m} {mm} {s} {ss}';
  protected readonly ru = {
    days: { one: 'день', few: 'дня', many: 'дней', other: 'дня' },
    hours: { one: 'час', few: 'часа', many: 'часов', other: 'часа' },
    minutes: { one: 'минута', few: 'минуты', many: 'минут', other: 'минуты' },
    seconds: { one: 'секунда', few: 'секунды', many: 'секунд', other: 'секунды' },
  };

  protected readonly segmentsCode = `<tng-countdown [target]="launch" ariaLabel="Time until launch" />
<tng-countdown [target]="launch" [units]="['hours', 'minutes', 'seconds']" [showLabels]="false" />`;
  protected readonly segmentsTs = `launch = new Date('2027-01-15T09:00:00');   // a Date, an ISO string or epoch milliseconds`;
  protected readonly labelsCode = `<tng-countdown [target]="launch" locale="ru" [labels]="labels" />`;
  protected readonly labelsTs = `labels = {
  days: { one: 'день', few: 'дня', many: 'дней', other: 'дня' },
  hours: { one: 'час', few: 'часа', many: 'часов', other: 'часа' },
  minutes: { one: 'минута', few: 'минуты', many: 'минут', other: 'минуты' },
  seconds: { one: 'секунда', few: 'секунды', many: 'секунд', other: 'секунды' },
};`;
  protected readonly inlineCode = `<p>Sale ends in <tng-countdown mode="inline" [target]="launch" /></p>
<tng-countdown mode="inline" [target]="launch" format="{d} days {h}h {m}m {s}s" />
<tng-countdown mode="inline" [duration]="90" format="{mm}:{ss}" [autoStart]="false" />`;
  protected readonly circleCode = `<tng-countdown mode="circle" [target]="soon" [total]="120" ariaLabel="Time left" />
<tng-countdown mode="circle" [target]="soon" [total]="120" [size]="96" [strokeWidth]="12" format="{m}:{ss}" />`;
  protected readonly timerCode = `<tng-countdown #timer mode="circle" [duration]="20" [autoStart]="false"
  finishedText="Time is up" (tick)="last.set($event.remainingMs)" (finished)="done.set(done() + 1)" />
<button (click)="timer.start()">Start</button>
<button (click)="timer.pause()">Pause</button>
<button (click)="timer.resume()">Resume</button>
<button (click)="timer.reset()">Reset</button>
<button (click)="timer.restart()">Restart</button>`;
  protected readonly timerTs = `last = signal(0);
done = signal(0);

// tick fires about once per tickInterval seconds with { remainingMs, parts }.`;
  protected readonly finishedCode = `<tng-countdown [duration]="4" finishedText="Doors are open" />
<tng-countdown [duration]="3">
  <ng-template #finished><b>Go!</b> The window is closed.</ng-template>
</tng-countdown>
<tng-countdown [target]="past" [countUp]="true" mode="inline" />`;
}
