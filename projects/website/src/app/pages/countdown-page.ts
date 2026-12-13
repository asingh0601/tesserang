import { Component, signal } from '@angular/core';
import { TngButton, TngCountdown } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

const DAY = 86_400_000;

@Component({
  imports: [TngCountdown, TngButton, DemoBlock],
  template: `
    <h1>Countdown</h1>
    <p class="lead">
      Count down to a date or run a timer. The time left is always computed from the clock, so the display never
      drifts, and rendering stops while the tab is hidden. Show it as boxes, as text or as a progress ring.
    </p>

    <web-demo title="Segments to a date" [code]="segmentsCode" [ts]="segmentsTs">
      <div style="display: grid; gap: 1rem">
        <tng-countdown [target]="launch" ariaLabel="Time until launch" />
        <tng-countdown [target]="launch" [units]="['hours', 'minutes', 'seconds']" [showLabels]="false" ariaLabel="Hours until launch" />
      </div>
    </web-demo>

    <web-demo title="Labels and plurals in another language" [code]="labelsCode" [ts]="labelsTs">
      <tng-countdown [target]="launch" locale="ru" [labels]="ru" ariaLabel="До запуска" />
      <p class="muted">Labels pick their form with <code>Intl.PluralRules</code>: provide <code>one</code>, <code>few</code>, <code>many</code> and <code>other</code> as the language needs.</p>
    </web-demo>

    <web-demo title="Inline text and format" [code]="inlineCode">
      <p>Sale ends in <tng-countdown mode="inline" [target]="launch" /> (automatic format).</p>
      <p>Offer: <tng-countdown mode="inline" [target]="launch" format="{d} days {h}h {m}m {s}s" /></p>
      <p>Session length: <tng-countdown mode="inline" [duration]="90" format="{mm}:{ss}" [autoStart]="false" /> (not started)</p>
      <p class="muted">Tokens: {{ tokens }}. A doubled letter pads to two digits. Units that the format leaves out are folded into the next one.</p>
    </web-demo>

    <web-demo title="Circle" [code]="circleCode">
      <div style="display: flex; gap: 1.5rem; flex-wrap: wrap; align-items: center">
        <tng-countdown mode="circle" [target]="soon" [total]="120" ariaLabel="Time left" />
        <tng-countdown mode="circle" [target]="soon" [total]="120" [size]="96" [strokeWidth]="12" format="{m}:{ss}" ariaLabel="Time left, small" />
      </div>
    </web-demo>

    <web-demo title="Timer with controls" [code]="timerCode" [ts]="timerTs">
      <tng-countdown #timer mode="circle" [duration]="20" [autoStart]="false" finishedText="Time is up" (tick)="last.set($event.remainingMs)" (finished)="doneCount.set(doneCount() + 1)" ariaLabel="Timer" />
      <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.75rem">
        <button tng-button (click)="timer.start()">Start</button>
        <button tng-button variant="outline" (click)="timer.pause()">Pause</button>
        <button tng-button variant="outline" (click)="timer.resume()">Resume</button>
        <button tng-button variant="outline" (click)="timer.reset()">Reset</button>
        <button tng-button variant="text" (click)="timer.restart()">Restart</button>
      </div>
      <p class="muted">Last tick: <code>{{ last() }}</code> ms · finished <code>{{ doneCount() }}</code> time(s)</p>
    </web-demo>

    <web-demo title="Finished state, finished template and count up" [code]="finishedCode">
      <div style="display: grid; gap: 0.75rem; justify-items: start">
        <tng-countdown [duration]="4" finishedText="Doors are open" ariaLabel="Doors" />
        <tng-countdown [duration]="3" ariaLabel="Custom finish">
          <ng-template #finished><b>Go!</b> The window is closed.</ng-template>
        </tng-countdown>
        <p>Since the event: <tng-countdown [target]="past" [countUp]="true" mode="inline" ariaLabel="Since the event" /></p>
      </div>
      <p class="muted">A target in the past shows zeros (or the finished text) and fires <code>finished</code> once. With <code>countUp</code> it keeps counting the time since the target, shown with a plus sign.</p>
    </web-demo>

    <h2>Accessibility</h2>
    <ul>
      <li>The host has <code>role="timer"</code> and <code>aria-live="off"</code>, so the changing digits are never announced second by second.</li>
      <li>A separate polite live region speaks only at key moments: every minute during the last ten minutes ("5 minutes remaining") and when the countdown finishes. Both texts are inputs (<code>remainingLabel</code>, <code>finishedAnnouncement</code>) for translation.</li>
      <li>Give the timer a name with <code>ariaLabel</code>. The ring's progress animation is switched off when the user prefers reduced motion.</li>
      <li>On the server the first value is rendered statically; ticking starts in the browser.</li>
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
