import { Component, signal } from '@angular/core';
import { TngButton, TngTour, TngTourStep } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngButton, TngTour, DemoBlock],
  template: `
    <h1 id="tour-heading">Product tour</h1>
    <p class="lead">
      Dim the page, cut a spotlight around one element at a time and explain it in a small card. Steps point at real elements by CSS
      selector or element reference.
    </p>

    <web-demo title="A tour over a toolbar" [code]="basicCode" [ts]="basicTs">
      <div class="app">
        <div class="app__bar">
          <button tng-button id="tour-new" size="sm">New project</button>
          <button tng-button id="tour-search" size="sm" variant="outline">Search</button>
          <span class="app__spacer"></span>
          <button tng-button id="tour-profile" size="sm" variant="text">Profile</button>
        </div>
        <div class="app__body" id="tour-board">
          <div class="app__card">Backlog</div>
          <div class="app__card">In progress</div>
          <div class="app__card">Done</div>
        </div>
      </div>
      <p class="row">
        <button tng-button id="tour-start" (click)="restart()">Start the tour</button>
        <span class="muted">{{ status() }}</span>
      </p>
      <tng-tour
        [steps]="steps"
        [(open)]="open"
        [(step)]="step"
        (finished)="status.set('Finished the tour')"
        (skipped)="status.set('Skipped on step ' + (\$event + 1))"
      />
    </web-demo>

    <web-demo title="Missing targets, mask click and blocked interaction" [code]="optionsCode" [ts]="optionsTs">
      <div class="row">
        <button tng-button variant="outline" (click)="restartSkip()">Skip missing targets</button>
        <button tng-button id="tour-block" variant="outline">Try clicking me</button>
      </div>
      <tng-tour
        [steps]="skipSteps"
        [(open)]="openSkip"
        missingTarget="skip"
        closeOnMaskClick
        [spotlightPadding]="10"
        backLabel="Previous"
        stepLabel="{n} / {total}"
      />
    </web-demo>

    <h2>Steps</h2>
    <p>
      Each step has a <code>target</code> (selector or element), a <code>title</code> and <code>content</code>. Leave the target out to
      show a centred card, for instance for a welcome or a closing message. <code>placement</code> is a preference: the card flips to
      the opposite side, or is centred, when there is no room.
    </p>

    <h2>Keyboard and accessibility</h2>
    <ul>
      <li>The card is a <code>dialog</code> named by its title and described by its text; focus moves into it and goes back to the button that started the tour.</li>
      <li>Right or Down arrow goes forward, Left or Up arrow goes back (when focus is in the card), Escape closes the tour.</li>
      <li>Tab stays inside the card. A visually hidden live region announces "Step n of total" with the title on every step.</li>
      <li>The tour repositions on scroll and resize. The spotlight transitions and the card pop-in are turned off when the system asks for reduced motion.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); }
    .lead { margin: 0 0 1rem; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin: 1rem 0 0; }
    .app { border: 1px solid var(--tng-border); border-radius: 12px; overflow: hidden; }
    .app__bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; padding: 0.6rem; background: var(--tng-surface-raised); border-bottom: 1px solid var(--tng-border); }
    .app__spacer { flex: 1; }
    .app__body { display: grid; grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr)); gap: 0.6rem; padding: 0.8rem; }
    .app__card { padding: 1.4rem 0.8rem; border: 1px dashed var(--tng-border-strong); border-radius: 8px; text-align: center; color: var(--tng-text-muted); }
  `,
})
export class TourPage {
  protected readonly open = signal(false);
  protected readonly step = signal(0);
  protected readonly status = signal('');
  protected readonly openSkip = signal(false);

  protected readonly steps: TngTourStep[] = [
    { title: 'Welcome', content: 'A short tour of the main controls. Use the arrow keys or the buttons.' },
    { target: '#tour-new', title: 'Create a project', content: 'Start here to add a project to your workspace.', placement: 'bottom' },
    { target: '#tour-search', title: 'Find anything', content: 'Search projects, tasks and people from one place.', placement: 'bottom' },
    { target: '#tour-board', title: 'Your board', content: 'Cards move between columns as work progresses.', placement: 'top' },
    { target: '#tour-profile', title: 'Your profile', content: 'Change your name, theme and notifications.', placement: 'left', nextLabel: 'Got it' },
  ];

  protected readonly skipSteps: TngTourStep[] = [
    { target: '#does-not-exist', title: 'Never shown', content: 'This target is not on the page, so the step is skipped.' },
    { target: '#tour-block', title: 'Look but do not touch', content: 'Clicks on the highlighted button are blocked during this step.', disableInteraction: true },
    { target: '#also-missing', title: 'Skipped too', content: 'Another missing element.' },
    { title: 'All done', content: 'Click the dimmed page to close the tour at any time.' },
  ];

  protected restart(): void {
    this.status.set('');
    this.step.set(0);
    this.open.set(true);
  }

  protected restartSkip(): void {
    this.openSkip.set(true);
  }

  protected readonly basicCode = `<button tng-button (click)="restart()">Start the tour</button>

<tng-tour [steps]="steps" [(open)]="open" [(step)]="step"
  (finished)="onFinished()" (skipped)="onSkipped($event)" />`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngButton, TngTour, TngTourStep } from 'tesserang';

@Component({
  selector: 'app-demo',
  imports: [TngButton, TngTour],
  templateUrl: './demo.html',
})
export class Demo {
  open = signal(false);
  step = signal(0);

  steps: TngTourStep[] = [
    { title: 'Welcome', content: 'A short tour of the main controls.' }, // no target: centred
    { target: '#new', title: 'Create a project', content: 'Start here.', placement: 'bottom' },
    { target: '#search', title: 'Find anything', content: 'Search from one place.' },
    { target: '#profile', title: 'Your profile', content: 'Change your settings.', placement: 'left', nextLabel: 'Got it' },
  ];

  restart() {
    this.step.set(0);
    this.open.set(true);
  }
  onFinished() { /* e.g. remember that the tour was seen */ }
  onSkipped(stepIndex: number) { /* stepIndex is where the user stopped */ }
}`;

  protected readonly optionsCode = `<tng-tour [steps]="steps" [(open)]="open"
  missingTarget="skip" closeOnMaskClick [spotlightPadding]="10"
  backLabel="Previous" stepLabel="{n} / {total}" />`;
  protected readonly optionsTs = `steps: TngTourStep[] = [
  { target: '#does-not-exist', title: 'Never shown', content: 'Skipped: the target is missing.' },
  { target: '#save', title: 'Look but do not touch', content: 'Clicks are blocked.', disableInteraction: true },
  { title: 'All done', content: 'Click the dimmed page to close the tour.' },
];`;
}
