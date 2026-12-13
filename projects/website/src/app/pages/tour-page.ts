import { Component, computed, inject, signal } from '@angular/core';
import { TngButton, TngTour, TngTourStep } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteI18n, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './tour-page.en.json';

registerEn('tour', en);

@Component({
  imports: [TngButton, TngTour, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1 id="tour-heading">{{ 'tour.title' | t }}</h1>
    <p class="lead">{{ 'tour.lead' | t }}</p>

    <web-demo [title]="'tour.basic.title' | t" [code]="basicCode" [ts]="basicTs">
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
        <button tng-button id="tour-start" (click)="restart()">{{ 'tour.basic.start' | t }}</button>
        <span class="muted">{{ status() ? (status() | t: { n: skippedAt() + 1 }) : '' }}</span>
      </p>
      <tng-tour
        [steps]="steps()"
        [(open)]="open"
        [(step)]="step"
        (finished)="status.set('tour.basic.finished')"
        (skipped)="status.set('tour.basic.skipped'); skippedAt.set(\$event)"
      />
    </web-demo>

    <web-demo [title]="'tour.options.title' | t" [code]="optionsCode" [ts]="optionsTs">
      <div class="row">
        <button tng-button variant="outline" (click)="restartSkip()">{{ 'tour.options.skip' | t }}</button>
        <button tng-button id="tour-block" variant="outline">Try clicking me</button>
      </div>
      <tng-tour
        [steps]="skipSteps()"
        [(open)]="openSkip"
        missingTarget="skip"
        closeOnMaskClick
        [spotlightPadding]="10"
        backLabel="Previous"
        stepLabel="{n} / {total}"
      />
    </web-demo>

    <h2>{{ 'tour.stepsDoc.heading' | t }}</h2>
    <p [tHtml]="'tour.stepsDoc.text'"></p>

    <h2>{{ 'tour.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'tour.a11y.dialog'"></li>
      <li>{{ 'tour.a11y.keys' | t }}</li>
      <li>{{ 'tour.a11y.tab' | t }}</li>
      <li>{{ 'tour.a11y.motion' | t }}</li>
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
  /** The key of the status text ('' for none); the step the visitor skipped on is in `skippedAt`. */
  protected readonly status = signal('');
  protected readonly skippedAt = signal(0);
  protected readonly openSkip = signal(false);

  private readonly site = inject(SiteI18n);

  protected readonly steps = computed<TngTourStep[]>(() => {
    const t = (key: string) => this.site.t(key);
    return [
      { title: t('tour.steps.welcome.title'), content: t('tour.steps.welcome.content') },
      { target: '#tour-new', title: t('tour.steps.create.title'), content: t('tour.steps.create.content'), placement: 'bottom' },
      { target: '#tour-search', title: t('tour.steps.search.title'), content: t('tour.steps.search.content'), placement: 'bottom' },
      { target: '#tour-board', title: t('tour.steps.board.title'), content: t('tour.steps.board.content'), placement: 'top' },
      { target: '#tour-profile', title: t('tour.steps.profile.title'), content: t('tour.steps.profile.content'), placement: 'left', nextLabel: t('tour.steps.profile.next') },
    ];
  });

  protected readonly skipSteps = computed<TngTourStep[]>(() => {
    const t = (key: string) => this.site.t(key);
    return [
      { target: '#does-not-exist', title: t('tour.options.missing.title'), content: t('tour.options.missing.content') },
      { target: '#tour-block', title: t('tour.options.block.title'), content: t('tour.options.block.content'), disableInteraction: true },
      { target: '#also-missing', title: t('tour.options.alsoMissing.title'), content: t('tour.options.alsoMissing.content') },
      { title: t('tour.options.done.title'), content: t('tour.options.done.content') },
    ];
  });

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
