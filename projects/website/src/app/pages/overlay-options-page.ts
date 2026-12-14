import { afterNextRender, Component, computed, inject, signal, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  TngBusy,
  TngBusyHost,
  TngButton,
  TngClearable,
  TngConfirm,
  TngConfirmDialog,
  TngConsent,
  TngCookieConsent,
  TngDialog,
  TngIcon,
  TngInputText,
  TngMessage,
  TngPopover,
  TngSegmented,
  TngStatusBanner,
  TngTag,
  TngTooltip,
  TngTour,
  TngTourStep,
} from 'tesserang';
import { TngAutosaveIndicator, TngSaveStatus } from 'tesserang/forms';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteI18n, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './overlay-options-page.en.json';

registerEn('overlay-options', en);

const TOUR_KEY = 'docs-overlay-options-tour';
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

@Component({
  encapsulation: ViewEncapsulation.None,
  imports: [
    FormsModule,
    TngAutosaveIndicator,
    TngBusyHost,
    TngButton,
    TngClearable,
    TngConfirmDialog,
    TngCookieConsent,
    TngDialog,
    TngIcon,
    TngInputText,
    TngMessage,
    TngPopover,
    TngSegmented,
    TngStatusBanner,
    TngTag,
    TngTooltip,
    TngTour,
    DemoBlock,
    SiteTranslatePipe,
    SiteHtml,
  ],
  template: `
    <h1>{{ 'overlay-options.title' | t }}</h1>
    <p class="oo-lead">{{ 'overlay-options.lead' | t }}</p>

    <h2>{{ 'overlay-options.tour.heading' | t }}</h2>
    <p [tHtml]="'overlay-options.tour.intro'"></p>
    <web-demo [title]="'overlay-options.tour.demo' | t" [code]="tourCode" [ts]="tourTs">
      <div class="oo-app">
        <div class="oo-app__bar">
          <button tng-button size="sm" id="oo-t-new">{{ 'overlay-options.common.newProject' | t }}</button>
          <button tng-button size="sm" variant="outline" id="oo-t-admin">{{ 'overlay-options.common.admin' | t }}</button>
        </div>
        <div class="oo-app__list" id="oo-t-list">{{ 'overlay-options.common.list' | t }}</div>
      </div>
      <div class="oo-row">
        <button tng-button (click)="startTour()">{{ 'overlay-options.common.start' | t }}</button>
        <label class="oo-check">
          <input type="checkbox" [checked]="admin()" (change)="admin.set($any($event.target).checked)" />
          <span>{{ 'overlay-options.tour.admin' | t }}</span>
        </label>
        <button tng-button variant="outline" size="sm" (click)="forgetTour()">{{ 'overlay-options.tour.forget' | t }}</button>
      </div>
      <p class="oo-muted" role="status">{{ 'overlay-options.tour.seen' | t: { seen: (seen() ? 'overlay-options.tour.yes' : 'overlay-options.tour.no') | t } }}</p>
      <tng-tour
        [steps]="tourSteps()"
        [(open)]="tourOpen"
        progress="dots"
        [sheetBelow]="640"
        [storageKey]="tourKey"
        (finished)="refreshSeen()"
        (skipped)="refreshSeen()"
      />
    </web-demo>

    <h3 class="oo-h3">{{ 'overlay-options.tour.waitHeading' | t }}</h3>
    <p [tHtml]="'overlay-options.tour.waitIntro'"></p>
    <web-demo [title]="'overlay-options.tour.waitDemo' | t" [code]="waitCode">
      <div class="oo-row">
        <button tng-button (click)="startWait()">{{ 'overlay-options.tour.startWait' | t }}</button>
        @if (late()) {
          <button tng-button variant="outline" id="oo-late">{{ 'overlay-options.tour.late' | t }}</button>
        }
      </div>
      <p class="oo-muted" role="status">{{ 'overlay-options.tour.missing' | t: { list: missing().length ? missing().join(', ') : ('overlay-options.tour.none' | t) } }}</p>
      <tng-tour [steps]="waitSteps()" [(open)]="waitOpen" [waitForTarget]="2000" missingTarget="center" (targetsMissing)="missing.set($event.map(titleOf))" />
    </web-demo>

    <h2>{{ 'overlay-options.popover.heading' | t }}</h2>
    <p [tHtml]="'overlay-options.popover.intro'"></p>
    <web-demo [title]="'overlay-options.popover.hoverDemo' | t" [code]="hoverCode">
      <button tng-button variant="outline">{{ 'overlay-options.popover.hoverButton' | t }}</button>
      <tng-popover trigger="tap" [ariaLabel]="'overlay-options.popover.hoverButton' | t" width="14rem">
        <p class="oo-pop">{{ 'overlay-options.popover.hoverText' | t }}</p>
      </tng-popover>
    </web-demo>
    <web-demo [title]="'overlay-options.popover.bareDemo' | t" [code]="bareCode">
      <button tng-button variant="outline" (click)="bare.toggle($event)">{{ 'overlay-options.popover.bareButton' | t }}</button>
      <tng-popover #bare appearance="bare" [ariaLabel]="'overlay-options.popover.cardTitle' | t">
        <div class="oo-card">
          <strong>{{ 'overlay-options.popover.cardTitle' | t }}</strong>
          <span>{{ 'overlay-options.popover.cardText' | t }}</span>
        </div>
      </tng-popover>
    </web-demo>
    <web-demo [title]="'overlay-options.popover.walkDemo' | t" [code]="walkCode">
      <button tng-button variant="outline" aria-haspopup="menu" (click)="acc.toggle($event)">{{ 'overlay-options.popover.walkButton' | t }}</button>
      <tng-popover #acc [menu]="true" [tabWalk]="true" [closeOnItemClick]="true" sheet="inset" [ariaLabel]="'overlay-options.popover.walkLabel' | t" width="14rem">
        <button type="button" role="menuitem" class="oo-item">{{ 'overlay-options.popover.link1' | t }}</button>
        <button type="button" role="menuitem" class="oo-item">{{ 'overlay-options.popover.link2' | t }}</button>
        <button type="button" role="menuitem" class="oo-item">{{ 'overlay-options.popover.link3' | t }}</button>
      </tng-popover>
    </web-demo>

    <h2>{{ 'overlay-options.dialog.heading' | t }}</h2>
    <p [tHtml]="'overlay-options.dialog.intro'"></p>
    <web-demo [title]="'overlay-options.dialog.demo' | t" [code]="dialogCode">
      <div class="oo-controls">
        <div class="oo-field">
          <span>{{ 'overlay-options.dialog.density' | t }}</span>
          <tng-segmented [options]="densityOptions" [value]="density()" (valueChange)="density.set($any($event))" [label]="'overlay-options.dialog.density' | t" />
        </div>
        <div class="oo-field">
          <span>{{ 'overlay-options.dialog.radius' | t }}</span>
          <tng-segmented [options]="radiusOptions" [value]="radius()" (valueChange)="radius.set($any($event))" [label]="'overlay-options.dialog.radius' | t" />
        </div>
        <div class="oo-field">
          <span>{{ 'overlay-options.dialog.tone' | t }}</span>
          <tng-segmented [options]="toneOptions" [value]="tone()" (valueChange)="tone.set($any($event))" [label]="'overlay-options.dialog.tone' | t" />
        </div>
        <label class="oo-check">
          <input type="checkbox" [checked]="limit()" (change)="limit.set($any($event.target).checked)" />
          <span>{{ 'overlay-options.dialog.heightLabel' | t }}</span>
        </label>
      </div>
      <button tng-button (click)="dlg.set(true)">{{ 'overlay-options.dialog.open' | t }}</button>
      <tng-dialog
        [(visible)]="dlg"
        [header]="'overlay-options.dialog.header' | t"
        headerIcon="alert-triangle"
        [headerTone]="tone()"
        [density]="density()"
        [radius]="radius()"
        [maxHeight]="limit() ? '18rem' : ''"
        footerStack="phone"
        width="28rem"
      >
        <p>{{ 'overlay-options.dialog.body' | t }}</p>
        @if (limit()) {
          <p>{{ 'overlay-options.dialog.longBody' | t }}</p>
          <p>{{ 'overlay-options.dialog.longBody' | t }}</p>
          <p>{{ 'overlay-options.dialog.longBody' | t }}</p>
        }
        <div tngFooter>
          <button tng-button variant="outline" (click)="dlg.set(false)">{{ 'overlay-options.common.cancel' | t }}</button>
          <button tng-button variant="danger" (click)="dlg.set(false)">{{ 'overlay-options.dialog.confirm' | t }}</button>
        </div>
      </tng-dialog>
    </web-demo>

    <h2>{{ 'overlay-options.confirm.heading' | t }}</h2>
    <p [tHtml]="'overlay-options.confirm.intro'"></p>
    <web-demo [title]="'overlay-options.confirm.demo' | t" [code]="confirmCode">
      <button tng-button variant="danger" (click)="askConfirm()">{{ 'overlay-options.confirm.open' | t }}</button>
      <span class="oo-muted" role="status">{{ 'overlay-options.confirm.result' | t: { value: answerText() } }}</span>
      <tng-confirm-dialog />
    </web-demo>

    <h2>{{ 'overlay-options.cookie.heading' | t }}</h2>
    <p [tHtml]="'overlay-options.cookie.intro'"></p>
    <web-demo [title]="'overlay-options.cookie.demo' | t" [code]="cookieCode">
      <tng-cookie-consent
        [inline]="true"
        storageKey="docs-demo-consent"
        position="card"
        [showDeclinedNotice]="true"
        [title]="'overlay-options.cookie.title' | t"
        [description]="'overlay-options.cookie.description' | t"
        [declinedText]="'overlay-options.cookie.declined' | t"
      />
      <p><button tng-button variant="outline" size="sm" (click)="consent.reset()">{{ 'overlay-options.cookie.reset' | t }}</button></p>
    </web-demo>

    <h2>{{ 'overlay-options.banner.heading' | t }}</h2>
    <p [tHtml]="'overlay-options.banner.intro'"></p>
    <web-demo [title]="'overlay-options.banner.demo' | t" [code]="bannerCode">
      @if (bannerOpen()) {
        <tng-status-banner
          severity="maintenance"
          icon="settings"
          [title]="'overlay-options.banner.title' | t"
          [dismissible]="true"
          [remember]="false"
          [inline]="true"
          id="docs-overlay-options-banner"
          [until]="until()"
          [countdownText]="'overlay-options.banner.countdown' | t"
          [endedText]="'overlay-options.banner.ended' | t"
          [dismissLabel]="'overlay-options.banner.dismiss' | t"
          (dismissed)="bannerOpen.set(false)"
        >
          {{ 'overlay-options.banner.text' | t }}
          <button tngAction type="button" class="oo-link">{{ 'overlay-options.banner.action' | t }}</button>
        </tng-status-banner>
      } @else {
        <button tng-button variant="outline" size="sm" (click)="bannerOpen.set(true)">{{ 'overlay-options.banner.show' | t }}</button>
      }
    </web-demo>

    <h2>{{ 'overlay-options.message.heading' | t }}</h2>
    <p [tHtml]="'overlay-options.message.intro'"></p>
    <web-demo [title]="'overlay-options.message.demo' | t" [code]="messageCode">
      <div class="oo-stack">
        <tng-message layout="strip" severity="info" icon="refresh" [iconSpin]="true" [text]="'overlay-options.message.saving' | t" />
        <tng-message layout="strip" severity="warn" [closable]="true" [text]="'overlay-options.message.trial' | t">
          <button actions tng-button size="sm" variant="text">{{ 'overlay-options.message.upgrade' | t }}</button>
        </tng-message>
        <tng-message severity="info" [role]="'none'" [title]="'overlay-options.message.noteTitle' | t" [text]="'overlay-options.message.note' | t" />
      </div>
    </web-demo>

    <h2>{{ 'overlay-options.spin.heading' | t }}</h2>
    <p [tHtml]="'overlay-options.spin.intro'"></p>
    <web-demo [title]="'overlay-options.spin.demo' | t" [code]="spinCode">
      <div class="oo-row">
        <tng-icon name="refresh" [spin]="true" size="1.5rem" [label]="'overlay-options.spin.iconLabel' | t" />
        <tng-tag severity="primary" icon="refresh" [iconSpin]="true">{{ 'overlay-options.spin.syncing' | t }}</tng-tag>
      </div>
      <div class="oo-tags">
        <tng-tag severity="success" minWidth="6rem">{{ 'overlay-options.spin.paid' | t }}</tng-tag>
        <tng-tag severity="danger" minWidth="6rem">{{ 'overlay-options.spin.overdue' | t }}</tng-tag>
        <tng-tag severity="neutral" minWidth="6rem">{{ 'overlay-options.spin.draft' | t }}</tng-tag>
      </div>
    </web-demo>

    <h2>{{ 'overlay-options.tooltip.heading' | t }}</h2>
    <p [tHtml]="'overlay-options.tooltip.intro'"></p>
    <web-demo [title]="'overlay-options.tooltip.demo' | t" [code]="tooltipCode">
      <button tng-button variant="outline" [tngTooltip]="tip" [tooltipMultiline]="true" tooltipClass="oo-tip">{{ 'overlay-options.tooltip.button' | t }}</button>
    </web-demo>

    <h2>{{ 'overlay-options.busy.heading' | t }}</h2>
    <p [tHtml]="'overlay-options.busy.intro'"></p>
    <web-demo [title]="'overlay-options.busy.demo' | t" [code]="busyCode" [ts]="busyTs">
      <div class="oo-row">
        <button tng-button (click)="runBusy([1500])">{{ 'overlay-options.busy.one' | t }}</button>
        <button tng-button variant="outline" (click)="runBusy([800, 1800])">{{ 'overlay-options.busy.two' | t }}</button>
        <button tng-button variant="outline" (click)="runBusy([50])">{{ 'overlay-options.busy.fast' | t }}</button>
      </div>
      <p class="oo-muted" role="status">{{ 'overlay-options.busy.state' | t: { count: running() } }}</p>
      <tng-busy-host [label]="'overlay-options.busy.label' | t" />
    </web-demo>

    <h2>{{ 'overlay-options.autosave.heading' | t }}</h2>
    <p [tHtml]="'overlay-options.autosave.intro'"></p>
    <web-demo [title]="'overlay-options.autosave.demo' | t" [code]="autosaveCode">
      <div class="oo-row">
        <button tng-button size="sm" (click)="save(false)">{{ 'overlay-options.autosave.save' | t }}</button>
        <button tng-button size="sm" variant="outline" (click)="save(true)">{{ 'overlay-options.autosave.fail' | t }}</button>
      </div>
      <div class="oo-saves">
        <div><span class="oo-muted">{{ 'overlay-options.autosave.default' | t }}</span><br /><tng-autosave-indicator [status]="status()" [savedAt]="savedAt()" (retry)="save(false)" /></div>
        <div><span class="oo-muted">{{ 'overlay-options.autosave.keep' | t }}</span><br /><tng-autosave-indicator [status]="status()" [savedAt]="savedAt()" [keepSaved]="true" (retry)="save(false)" /></div>
      </div>
    </web-demo>

    <h2>{{ 'overlay-options.clearable.heading' | t }}</h2>
    <p [tHtml]="'overlay-options.clearable.intro'"></p>
    <web-demo [title]="'overlay-options.clearable.demo' | t" [code]="clearCode">
      <tng-clearable [label]="'overlay-options.clearable.label' | t" (cleared)="clears.set(clears() + 1)">
        <input tngInputText [(ngModel)]="filter" [placeholder]="'overlay-options.clearable.placeholder' | t" [attr.aria-label]="'overlay-options.clearable.placeholder' | t" />
      </tng-clearable>
      <p class="oo-muted" role="status">{{ 'overlay-options.clearable.count' | t: { count: clears() } }}</p>
    </web-demo>

    <h2>{{ 'overlay-options.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'overlay-options.a11y.tour'"></li>
      <li [tHtml]="'overlay-options.a11y.popover'"></li>
      <li [tHtml]="'overlay-options.a11y.dialog'"></li>
      <li [tHtml]="'overlay-options.a11y.confirm'"></li>
      <li [tHtml]="'overlay-options.a11y.cookie'"></li>
      <li [tHtml]="'overlay-options.a11y.banner'"></li>
      <li [tHtml]="'overlay-options.a11y.message'"></li>
      <li [tHtml]="'overlay-options.a11y.spin'"></li>
      <li [tHtml]="'overlay-options.a11y.tooltip'"></li>
      <li [tHtml]="'overlay-options.a11y.busy'"></li>
      <li [tHtml]="'overlay-options.a11y.autosave'"></li>
      <li [tHtml]="'overlay-options.a11y.clearable'"></li>
    </ul>
  `,
  styles: `
    .oo-lead, .oo-muted { color: var(--tng-text-muted); }
    .oo-lead { margin: 0 0 1rem; }
    .oo-muted { font-size: 0.9rem; margin: 0.5rem 0; }
    .oo-h3 { margin: 1.5rem 0 0.5rem; }
    .oo-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin: 0.5rem 0; }
    .oo-stack { display: flex; flex-direction: column; gap: 0.75rem; width: 100%; min-width: 0; }
    .oo-controls { display: flex; flex-wrap: wrap; gap: 1rem; margin-bottom: 1rem; }
    .oo-field { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.85rem; color: var(--tng-text-muted); min-width: 0; }
    .oo-check { display: inline-flex; align-items: center; gap: 0.5rem; }
    .oo-app { width: 100%; max-width: 28rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); overflow: hidden; }
    .oo-app__bar { display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0.6rem; border-bottom: 1px solid var(--tng-border); }
    .oo-app__list { padding: 1.25rem 0.75rem; color: var(--tng-text-muted); }
    .oo-pop { margin: 0; padding: 0.25rem; }
    .oo-card { display: flex; flex-direction: column; gap: 0.25rem; padding: 0.9rem 1rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); color: var(--tng-text); box-shadow: var(--tng-shadow-lg); }
    .oo-item { display: block; width: 100%; padding: 0.55rem 0.75rem; border: 0; background: transparent; color: var(--tng-text); font: inherit; text-align: left; cursor: pointer; }
    .oo-item:hover { background: var(--tng-surface-raised); }
    .oo-item:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: -2px; }
    .oo-tags { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.75rem; }
    .oo-saves { display: flex; flex-wrap: wrap; gap: 2rem; margin-top: 0.75rem; }
    .oo-link { padding: 0; border: 0; background: transparent; color: inherit; font: inherit; text-decoration: underline; cursor: pointer; }
    .oo-tip.tng-tooltip { border-left: 3px solid var(--tng-primary); text-align: left; }
    p code, li code { padding: 0.1rem 0.35rem; border-radius: 4px; background: var(--tng-surface-raised); font-size: 0.85em; overflow-wrap: anywhere; }
  `,
})
export class OverlayOptionsPage {
  private readonly site = inject(SiteI18n);
  private readonly busy = inject(TngBusy);
  private readonly confirm = inject(TngConfirm);
  protected readonly consent = inject(TngConsent);

  // ---- tour
  protected readonly tourKey = TOUR_KEY;
  protected readonly tourOpen = signal(false);
  protected readonly admin = signal(true);
  protected readonly seen = signal(false);
  protected readonly tourSteps = computed<TngTourStep[]>(() => [
    { title: this.site.t('overlay-options.tour.welcomeTitle'), content: this.site.t('overlay-options.tour.welcomeText'), icon: 'sparkles' },
    { target: '#oo-t-new', title: this.site.t('overlay-options.tour.newTitle'), content: this.site.t('overlay-options.tour.newText') },
    { target: '#oo-t-admin', title: this.site.t('overlay-options.tour.adminTitle'), content: this.site.t('overlay-options.tour.adminText'), when: () => this.admin() },
    { title: this.site.t('overlay-options.tour.doneTitle'), content: this.site.t('overlay-options.tour.doneText'), icon: 'check-circle' },
  ]);

  // ---- tour with late targets
  protected readonly waitOpen = signal(false);
  protected readonly late = signal(true);
  protected readonly missing = signal<string[]>([]);
  protected readonly waitSteps = computed<TngTourStep[]>(() => [
    { target: '#oo-late', title: this.site.t('overlay-options.tour.lateTitle'), content: this.site.t('overlay-options.tour.lateText') },
    { target: '#oo-ghost', title: this.site.t('overlay-options.tour.ghostTitle'), content: this.site.t('overlay-options.tour.ghostText') },
  ]);
  protected readonly titleOf = (s: TngTourStep): string => s.title;

  // ---- dialog
  protected readonly dlg = signal(false);
  protected readonly density = signal<'comfortable' | 'compact' | 'flush'>('comfortable');
  protected readonly radius = signal<'md' | 'lg' | 'xl'>('md');
  protected readonly tone = signal<'primary' | 'danger' | 'warning' | 'success' | 'info' | 'neutral'>('warning');
  protected readonly limit = signal(false);
  protected readonly densityOptions = [
    { label: 'comfortable', value: 'comfortable' },
    { label: 'compact', value: 'compact' },
    { label: 'flush', value: 'flush' },
  ];
  protected readonly radiusOptions = [
    { label: 'md', value: 'md' },
    { label: 'lg', value: 'lg' },
    { label: 'xl', value: 'xl' },
  ];
  protected readonly toneOptions = [
    { label: 'warning', value: 'warning' },
    { label: 'danger', value: 'danger' },
    { label: 'info', value: 'info' },
    { label: 'success', value: 'success' },
  ];

  // ---- confirm
  protected readonly answer = signal<boolean | null>(null);
  protected readonly answerText = computed(() => {
    const a = this.answer();
    return this.site.t(a === null ? 'overlay-options.confirm.none' : a ? 'overlay-options.confirm.accepted' : 'overlay-options.confirm.rejected');
  });

  // ---- banner
  protected readonly bannerOpen = signal(true);
  protected readonly until = signal<number | null>(null);

  // ---- tooltip
  protected readonly tip = this.site.t('overlay-options.tooltip.tip');

  // ---- busy
  protected readonly running = signal(0);

  // ---- autosave
  protected readonly status = signal<TngSaveStatus>('idle');
  protected readonly savedAt = signal<number | undefined>(undefined);

  // ---- clearable
  protected readonly filter = signal('invoices');
  protected readonly clears = signal(0);

  constructor() {
    afterNextRender(() => {
      this.until.set(Date.now() + 3_600_000);
      this.refreshSeen();
    });
  }

  protected refreshSeen(): void {
    this.seen.set(TngTour.hasSeen(TOUR_KEY));
  }

  protected startTour(): void {
    this.tourOpen.set(true);
  }

  protected forgetTour(): void {
    TngTour.reset(TOUR_KEY);
    this.refreshSeen();
  }

  protected startWait(): void {
    this.missing.set([]);
    this.late.set(false);
    this.waitOpen.set(true);
    setTimeout(() => this.late.set(true), 1000);
  }

  protected async askConfirm(): Promise<void> {
    const ok = await this.confirm.ask({
      header: this.site.t('overlay-options.confirm.header'),
      message: this.site.t('overlay-options.confirm.message'),
      severity: 'danger',
      appearance: 'badge',
      acceptLabel: this.site.t('overlay-options.confirm.accept'),
      rejectLabel: this.site.t('overlay-options.confirm.reject'),
    });
    this.answer.set(ok);
  }

  protected async runBusy(durations: number[]): Promise<void> {
    await Promise.all(
      durations.map(async (ms) => {
        this.running.update((n) => n + 1);
        try {
          await this.busy.run(sleep(ms));
        } finally {
          this.running.update((n) => n - 1);
        }
      }),
    );
  }

  protected save(fail: boolean): void {
    this.status.set('saving');
    setTimeout(() => {
      if (fail) {
        this.status.set('error');
        return;
      }
      this.savedAt.set(Date.now());
      this.status.set('saved');
      setTimeout(() => this.status.set('idle'), 1500);
    }, 900);
  }

  protected readonly tourCode = `<tng-tour
  [steps]="steps"
  [(open)]="open"
  progress="dots"
  [sheetBelow]="640"
  storageKey="app-tour-v1"
  (finished)="seen.set(true)" />`;
  protected readonly tourTs = `import { TngTour, TngTourStep } from 'tesserang';

steps: TngTourStep[] = [
  { title: 'Welcome', content: 'A short tour.', icon: 'sparkles' },            // no target: a centred card with an icon badge
  { target: '#new', title: 'Create a project', content: 'Start here.' },
  { target: '#admin', title: 'Admin tools', content: 'Administrators only.', when: () => this.user.isAdmin() },
  { title: 'That is all', content: 'Open the tour again from help.', icon: 'check-circle' },
];

// start by itself once per device
ngAfterViewInit() {
  if (!TngTour.hasSeen('app-tour-v1')) this.open.set(true);
}
// TngTour.reset('app-tour-v1') forgets it`;

  protected readonly waitCode = `<tng-tour
  [steps]="steps"
  [(open)]="open"
  [waitForTarget]="2000"
  missingTarget="center"
  (targetsMissing)="log($event)" />`;

  protected readonly hoverCode = `<button tng-button>Hover or focus me</button>
<tng-popover trigger="tap" width="14rem">Opens on hover and on a tap.</tng-popover>
<!-- trigger: click | hover | focus | tap | manual. The anchor is the element just before the popover. -->`;
  protected readonly bareCode = `<button tng-button (click)="card.toggle($event)">Show the card</button>
<tng-popover #card appearance="bare">
  <div class="my-card">...</div>   <!-- no padding, border, background or shadow from the popover -->
</tng-popover>`;
  protected readonly walkCode = `<button tng-button aria-haspopup="menu" (click)="acc.toggle($event)">Account</button>
<tng-popover #acc [menu]="true" [tabWalk]="true" [closeOnItemClick]="true" sheet="inset" ariaLabel="Account links">
  <button type="button" role="menuitem">Your profile</button>
  <button type="button" role="menuitem">Billing</button>
  <button type="button" role="menuitem">Sign out</button>
</tng-popover>`;

  protected readonly dialogCode = `<tng-dialog
  [(visible)]="open"
  header="Delete the project"
  headerIcon="alert-triangle"
  headerTone="warning"
  density="compact"
  radius="lg"
  maxHeight="min(88vh, 900px)"
  footerStack="phone">
  <p>This removes the project and its files.</p>
  <div tngFooter>
    <button tng-button variant="outline" (click)="open.set(false)">Cancel</button>
    <button tng-button variant="danger" (click)="remove()">Delete</button>
  </div>
</tng-dialog>`;

  protected readonly confirmCode = `<tng-confirm-dialog />   <!-- once, in the app -->

const ok = await this.confirm.ask({
  header: 'Delete your account?',
  message: 'All your data is removed. This cannot be undone.',
  severity: 'danger',
  appearance: 'badge',          // tinted icon badge and an accent band
  acceptLabel: 'Delete account',
  rejectLabel: 'Keep account',
});`;

  protected readonly cookieCode = `<tng-cookie-consent
  storageKey="my-app-consent"
  [renderOnServer]="true"
  [showDeclinedNotice]="true"
  declinedText="You declined optional cookies."
  declinedActionLabel="Accept" />

<!-- index.html, before first paint: hide the server-drawn bar when a choice is stored -->
<script>
  try { if (localStorage.getItem('my-app-consent')) document.documentElement.setAttribute('data-tng-consent-answered', ''); } catch (e) {}
</script>`;

  protected readonly bannerCode = `<tng-status-banner
  severity="maintenance"
  icon="settings"
  title="Planned maintenance"
  [dismissible]="true"
  id="maintenance-2026-12"
  [version]="1"
  [snoozeDays]="1"
  [until]="startsAt"
  countdownText="Starts in {time}"
  endedText="Maintenance has started."
  [sticky]="true">
  The service will be read only for a short while.
  <a tngAction href="/status">Details</a>
</tng-status-banner>`;

  protected readonly messageCode = `<tng-message layout="strip" severity="info" icon="refresh" [iconSpin]="true" text="Saving your changes..." />

<tng-message layout="strip" severity="warn" [closable]="true" text="Your trial ends in three days.">
  <button actions tng-button size="sm" variant="text">Upgrade</button>
</tng-message>

<tng-message severity="info" role="none" title="Tip" text="A static note, not announced on load." />`;

  protected readonly spinCode = `<tng-icon name="refresh" [spin]="true" label="Loading" />
<tng-tag severity="primary" icon="refresh" [iconSpin]="true">Syncing</tng-tag>

<tng-tag severity="success" minWidth="6rem">Paid</tng-tag>
<tng-tag severity="danger" minWidth="6rem">Overdue</tng-tag>`;

  protected readonly tooltipCode = `<button tng-button [tngTooltip]="tip" [tooltipMultiline]="true" tooltipClass="my-tip">Plan details</button>

// tip = 'Team plan\\n10 seats\\nBilled monthly'
/* global stylesheet: */
.my-tip.tng-tooltip { border-left: 3px solid var(--tng-primary); }`;

  protected readonly busyCode = `<tng-busy-host label="Loading the report" />   <!-- once, in the root component -->`;
  protected readonly busyTs = `import { inject } from '@angular/core';
import { TngBusy } from 'tesserang';

const busy = inject(TngBusy);

busy.showDelay.set(150);   // ms before the overlay appears, so fast requests never flash it
busy.minVisible.set(300);  // ms it stays once shown

// every show() needs a hide(); the overlay goes when the last one ends
busy.show();
try { await save(); } finally { busy.hide(); }

// or let run() do both
const report = await busy.run(this.http.get('/api/report'));`;

  protected readonly autosaveCode = `<tng-autosave-indicator [status]="status()" [savedAt]="savedAt()" [keepSaved]="true" (retry)="save()" />`;

  protected readonly clearCode = `<tng-clearable (cleared)="reloadAll()">
  <input tngInputText [(ngModel)]="filter" placeholder="Type to filter" aria-label="Filter" />
</tng-clearable>`;
}
