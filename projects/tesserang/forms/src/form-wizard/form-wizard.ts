import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import type { AbstractControl } from '@angular/forms';
import { TngButton } from 'tesserang';
import { tngAnnounceText } from 'tesserang';
import { tngUid } from 'tesserang';
import { TngI18n, tngText } from 'tesserang';
import { TngAutosaveIndicator } from './autosave-indicator';
import {
  TngSaveStatus,
  TngWizardDraft,
  tngWizardCanGo,
  tngWizardEnvelope,
  tngWizardFirstInvalid,
  tngWizardFormatTime,
  tngWizardLocalStore,
  tngWizardReadDraft,
  TngWizardStatus,
  tngWizardStatusOf,
  TngWizardStore,
  tngWizardStepValid,
  tngWizardStrip,
  TngWizardValidity,
} from './form-wizard-logic';

export * from './form-wizard-logic';
export * from './autosave-indicator';

/** A step described as data, for the `steps` input. */
export interface TngWizardStepDef {
  /** Unique identifier of the step. */
  key: string;
  /** Title shown in the header and above the panel. */
  label: string;
  /** A second line under the label. */
  description?: string;
  /** An optional step may be left invalid and does not block moving on. */
  optional?: boolean;
  /** Whether the step is valid: a boolean, a function or an Angular form control or group. */
  valid?: TngWizardValidity;
}

/** Texts of the wizard; set only the ones you want to translate. `{n}`, `{total}`, `{label}` and `{time}` are replaced. */
export interface TngWizardMessages {
  back: string;
  next: string;
  finish: string;
  review: string;
  reviewIntro: string;
  edit: string;
  stepsLabel: string;
  progressLabel: string;
  stepOf: string;
  stepChanged: string;
  complete: string;
  hasErrors: string;
  optional: string;
  blocked: string;
  restoreTitle: string;
  restoreText: string;
  restore: string;
  discard: string;
  draftRestored: string;
}

const DEFAULT_MESSAGES: TngWizardMessages = {
  back: 'Back',
  next: 'Next',
  finish: 'Finish',
  review: 'Review',
  reviewIntro: 'Check your answers. Choose Edit to change a step.',
  edit: 'Edit',
  stepsLabel: 'Steps',
  progressLabel: 'Progress',
  stepOf: 'Step {n} of {total}',
  stepChanged: 'Step {n} of {total}: {label}',
  complete: 'completed',
  hasErrors: 'has errors',
  optional: 'optional',
  blocked: 'Step {n} needs attention before you can continue.',
  restoreTitle: 'Restore your draft?',
  restoreText: 'A draft saved at {time} was found.',
  restore: 'Restore draft',
  discard: 'Start over',
  draftRestored: 'Draft restored',
};

const fill = (text: string, vars: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

/**
 * One step of a wizard. Its content is the panel shown while the step is active.
 *
 * @example
 * ```html
 * <tng-wizard-step key="account" label="Account" [valid]="accountForm">...</tng-wizard-step>
 * ```
 */
@Component({
  selector: 'tng-wizard-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-template><ng-content /></ng-template>',
})
export class TngWizardStep {
  /** Unique identifier of the step. */
  readonly key = input.required<string>();
  /** Title shown in the header and above the panel. */
  readonly label = input('');
  /** A second line under the label. */
  readonly description = input('');
  /** An optional step may be left invalid and does not block moving on. */
  readonly optional = input(false, { transform: booleanAttribute });
  /** Whether the step is valid: a boolean, a function returning one, or an Angular FormGroup or FormControl. */
  readonly valid = input<TngWizardValidity>(true);
  /** @internal */
  readonly template = viewChild.required(TemplateRef);
}

interface Item {
  key: string;
  label: string;
  description: string;
  optional: boolean;
  validity: TngWizardValidity;
  tpl: TemplateRef<unknown> | null;
  def: TngWizardStepDef | null;
  review: boolean;
}

const isControl = (v: TngWizardValidity): v is AbstractControl => typeof v === 'object' && v !== null && 'statusChanges' in v;

/**
 * A multi step form. Steps are `<tng-wizard-step>` children or the `steps` input with a `#step` template. A step is
 * valid when its `valid` is true, returns true or is a valid FormGroup; Next stays on the step otherwise and marks
 * the form touched. Optionally users may jump back to any step and forward to steps they already visited, a final
 * review step summarises the answers, and the value can be saved as a draft (debounced, to localStorage or your own
 * store) and restored on the next visit. Never put passwords or other secrets in a draft: keys that look sensitive
 * (password, token, cvv, ssn...) and every key in `excludeKeys` are stripped before saving.
 *
 * @example
 * ```html
 * <tng-form-wizard [(value)]="form" [review]="true" [freeNavigation]="true" autosave storageKey="signup" (finished)="submit($event)">
 *   <tng-wizard-step key="account" label="Account" [valid]="accountGroup">...</tng-wizard-step>
 *   <tng-wizard-step key="plan" label="Plan" [valid]="!!form.plan">...</tng-wizard-step>
 * </tng-form-wizard>
 * ```
 */
@Component({
  selector: 'tng-form-wizard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, TngButton, TngAutosaveIndicator],
  styleUrl: './form-wizard.scss',
  host: { class: 'tng-wizard' },
  template: `
    <div class="tng-wizard__top">
      <nav [attr.aria-label]="msgs().stepsLabel">
        <ol class="tng-wizard__steps" (keydown)="onStepsKey($event)">
          @for (it of items(); track it.key; let i = $index) {
            <li class="tng-wizard__item" [attr.data-status]="statusOf(i)" [class.tng-wizard__item--optional]="it.optional">
              <button
                type="button"
                class="tng-wizard__step"
                [attr.data-index]="i"
                [attr.aria-current]="i === index() ? 'step' : null"
                [disabled]="!canGo(i)"
                (click)="goTo(i, true)"
              >
                <span class="tng-wizard__marker" aria-hidden="true">
                  @if (statusOf(i) === 'complete') {
                    <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  } @else if (statusOf(i) === 'invalid') {
                    <svg viewBox="0 0 16 16" width="14" height="14"><path d="M8 3.5v5.5M8 11.6v.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
                  } @else {
                    {{ i + 1 }}
                  }
                </span>
                <span class="tng-wizard__text">
                  <span class="tng-wizard__label">{{ it.label }}</span>
                  @if (it.description || it.optional) {
                    <span class="tng-wizard__desc">{{ it.description }}{{ it.description && it.optional ? ' · ' : '' }}{{ it.optional ? msgs().optional : '' }}</span>
                  }
                </span>
                <span class="tng-wizard__sr">{{ statusText(i) }}</span>
              </button>
            </li>
          }
        </ol>
      </nav>
      <div class="tng-wizard__meta">
        <p class="tng-wizard__count">
          <strong>{{ stepOfText() }}</strong>
          <span class="tng-wizard__count-label"> · {{ current()?.label }}</span>
        </p>
        @if (autosaveOn() && showSaveStatus()) {
          <tng-autosave-indicator [status]="saveStatus()" [savedAt]="savedAt()" [detail]="saveError()" [locale]="locale()" (retry)="saveNow()" />
        }
      </div>
      <div
        class="tng-wizard__progress"
        role="progressbar"
        aria-valuemin="0"
        [attr.aria-valuemax]="items().length"
        [attr.aria-valuenow]="index() + 1"
        [attr.aria-valuetext]="stepOfText()"
        [attr.aria-label]="msgs().progressLabel"
      >
        <span class="tng-wizard__bar" [style.width.%]="progress()"></span>
      </div>
    </div>

    @if (pendingDraft(); as d) {
      <div class="tng-wizard__draft" role="group" [attr.aria-label]="msgs().restoreTitle">
        <div>
          <strong>{{ msgs().restoreTitle }}</strong>
          <span> {{ fillText(msgs().restoreText, { time: draftTime(d) }) }}</span>
        </div>
        <div class="tng-wizard__draft-actions">
          <button tng-button size="sm" type="button" (click)="restoreDraft()">{{ msgs().restore }}</button>
          <button tng-button size="sm" variant="outline" type="button" (click)="discardDraft()">{{ msgs().discard }}</button>
        </div>
      </div>
    }

    <section class="tng-wizard__panel" role="group" [attr.aria-labelledby]="titleId">
      <div class="tng-wizard__title" role="heading" aria-level="2" [id]="titleId" tabindex="-1" #title>{{ current()?.label }}</div>
      @if (showAlert()) {
        <p class="tng-wizard__alert">{{ blockedText() }}</p>
      }
      @if (current(); as c) {
        @if (c.review) {
          @if (reviewTpl(); as rt) {
            <ng-container *ngTemplateOutlet="rt; context: { $implicit: value(), goTo: goToFn }" />
          } @else {
            <p class="tng-wizard__intro">{{ msgs().reviewIntro }}</p>
            <ul class="tng-wizard__review">
              @for (r of reviewRows(); track r.key) {
                <li>
                  <span class="tng-wizard__review-label">{{ r.label }}</span>
                  <span class="tng-wizard__review-status" [attr.data-ok]="r.ok">{{ r.ok ? msgs().complete : msgs().hasErrors }}</span>
                  <button tng-button size="sm" variant="outline" type="button" (click)="goTo(r.index, true)">{{ msgs().edit }}<span class="tng-wizard__sr"> {{ r.label }}</span></button>
                </li>
              }
            </ul>
          }
        } @else if (c.tpl) {
          <ng-container *ngTemplateOutlet="c.tpl" />
        } @else if (stepTpl(); as st) {
          <ng-container *ngTemplateOutlet="st; context: { $implicit: c.def, index: index(), valid: valids()[index()] }" />
        }
      }
    </section>

    @if (!hideActions()) {
      <div class="tng-wizard__actions">
        <button tng-button variant="outline" type="button" class="tng-wizard__back" [disabled]="index() === 0" (click)="back()">{{ msgs().back }}</button>
        @if (isLast()) {
          <button tng-button type="button" class="tng-wizard__next" [disabled]="nextDisabled()" (click)="onFinishClick()">{{ msgs().finish }}</button>
        } @else {
          <button tng-button type="button" class="tng-wizard__next" [disabled]="nextDisabled()" (click)="next()">{{ msgs().next }}</button>
        }
      </div>
    }
    <div class="tng-wizard__sr" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
  `,
})
export class TngFormWizard {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly titleRef = viewChild<ElementRef<HTMLElement>>('title');
  private readonly stepChildren = contentChildren(TngWizardStep);
  /** Template of the review step. Context: `$implicit` is the value, `goTo` jumps to a step by index. */
  private readonly reviewTpl = contentChild('review', { read: TemplateRef });
  /** Template of each step when steps come from the `steps` input. Context: `$implicit` is the step, `index`, `valid`. */
  private readonly stepTpl = contentChild('step', { read: TemplateRef });

  /** Steps as data; use it with a `#step` template. Ignored when `<tng-wizard-step>` children are present. */
  readonly steps = input<readonly TngWizardStepDef[]>([]);
  /** The form value (two-way). It is what the draft autosave stores; your forms may keep it in sync. */
  readonly value = model<unknown>(undefined);
  /** Index of the current step (two-way, starting at 0). */
  readonly step = model(0);
  /** Adds a final Review step that lists the steps with their state; project your own summary with a `#review` template. */
  readonly review = input(false, { transform: booleanAttribute });
  /** Lets users jump forward to steps they already visited (going back is always possible). */
  readonly freeNavigation = input(false, { transform: booleanAttribute });
  /** Disables the Next button while the current step is invalid, instead of explaining why when it is pressed. */
  readonly disableNextWhenInvalid = input(false, { transform: booleanAttribute });
  /** Hides the Back, Next and Finish buttons so your own controls can call `next()`, `back()` and `finish()`. */
  readonly hideActions = input(false, { transform: booleanAttribute });
  /** Saves the value as a draft while the user works. Needs `storageKey` or `store`. */
  readonly autosave = input(false, { transform: booleanAttribute });
  /** localStorage key of the draft (also the key passed to `store`). */
  readonly storageKey = input<string | null | undefined>();
  /** Your own store for drafts, sync or async (a server, IndexedDB). Replaces localStorage. */
  readonly store = input<TngWizardStore | null | undefined>();
  /** Milliseconds to wait after the last change before the draft is saved. */
  readonly autosaveDelay = input(800, { transform: numberAttribute });
  /** Schema version of the draft; bump it when the shape of `value` changes. */
  readonly draftVersion = input(1, { transform: numberAttribute });
  /** Upgrades a draft of another version: `(data, fromVersion) => newData`. Without it such drafts are dropped. */
  readonly migrate = input<((data: unknown, fromVersion: number) => unknown) | null | undefined>();
  /** Key names (any depth, case-insensitive) that are never written to a draft; keys that look like passwords or tokens are always excluded. */
  readonly excludeKeys = input<readonly string[]>([]);
  /** Largest draft, in characters of JSON, that is saved; a bigger one is reported as an error and not stored. */
  readonly maxDraftSize = input(500_000, { transform: numberAttribute });
  /** Asks before restoring a draft that was found; when false it is restored without asking. */
  readonly restorePrompt = input(true, { transform: booleanAttribute });
  /** Deletes the draft when the wizard finishes. */
  readonly clearDraftOnFinish = input(true, { transform: booleanAttribute });
  /** Shows the built-in saved indicator while autosave is on. */
  readonly showSaveStatus = input(true, { transform: booleanAttribute });
  /** Locale used for the saved time, for example `en-GB`. */
  readonly locale = input<string | undefined>();
  /** Texts of the wizard; set only the ones you want to translate. */
  readonly messages = input<Partial<TngWizardMessages>>({});

  /** Emits the value when the user finishes and every required step is valid. */
  readonly finished = output<unknown>();
  /** Emits the step (index and key) the user tried to leave while it was invalid. */
  readonly stepBlocked = output<{ index: number; key: string }>();
  /** Emits the draft when it was restored. */
  readonly draftRestored = output<TngWizardDraft>();
  /** Emits when the user chose to start over instead of restoring the draft. */
  readonly draftDiscarded = output<void>();
  /** Emits the error when saving or reading a draft failed. */
  readonly draftError = output<unknown>();

  private readonly _saveStatus = signal<TngSaveStatus>('idle');
  private readonly _savedAt = signal<number | null>(null);
  private readonly _saveError = signal<string | null>(null);
  /** The state of the draft save: idle, saving, saved or error. */
  readonly saveStatus = this._saveStatus.asReadonly();
  /** When the last draft save finished (milliseconds since the epoch), or null. */
  readonly savedAt = this._savedAt.asReadonly();
  /** The reason the last save failed, or null. */
  readonly saveError = this._saveError.asReadonly();

  protected readonly titleId = tngUid('tng-wizard-title');
  private readonly i18n = inject(TngI18n);
  protected readonly msgs = computed<TngWizardMessages>(() => {
    const own = this.messages() ?? {};
    const out = { ...DEFAULT_MESSAGES };
    for (const k of Object.keys(DEFAULT_MESSAGES) as (keyof TngWizardMessages)[]) {
      out[k] = tngText(this.i18n, 'tng.formWizard.messages.' + k, own[k], DEFAULT_MESSAGES[k]);
    }
    return out;
  });
  protected readonly announcement = signal('');
  protected readonly pendingDraft = signal<TngWizardDraft | null>(null);
  private readonly tick = signal(0);
  private readonly visited = signal<ReadonlySet<number>>(new Set([0]));
  private readonly attempted = signal<ReadonlySet<number>>(new Set());
  private readonly ready = signal(false);

  protected readonly items = computed<Item[]>(() => {
    const kids = this.stepChildren();
    const list: Item[] = kids.length
      ? kids.map((k) => ({ key: k.key(), label: k.label(), description: k.description(), optional: k.optional(), validity: k.valid(), tpl: k.template(), def: null, review: false }))
      : this.steps().map((d) => ({ key: d.key, label: d.label, description: d.description ?? '', optional: !!d.optional, validity: d.valid, tpl: null, def: d, review: false }));
    if (this.review()) list.push({ key: '__review', label: this.msgs().review, description: '', optional: false, validity: true, tpl: null, def: null, review: true });
    return list;
  });
  /** Validity of every step, in order (reads function validators, so signals inside them are tracked). */
  protected readonly valids = computed(() => {
    this.tick();
    return this.items().map((i) => tngWizardStepValid(i.validity));
  });
  private readonly optionals = computed(() => this.items().map((i) => i.optional));
  /** Index of the current step, clamped to the existing steps. */
  readonly index = computed(() => Math.max(0, Math.min(Math.floor(this.step()) || 0, this.items().length - 1)));
  protected readonly current = computed(() => this.items()[this.index()] ?? null);
  protected readonly isLast = computed(() => this.index() >= this.items().length - 1);
  protected readonly progress = computed(() => (this.items().length ? ((this.index() + 1) / this.items().length) * 100 : 0));
  protected readonly stepOfText = computed(() => fill(this.msgs().stepOf, { n: this.index() + 1, total: this.items().length }));
  protected readonly nextDisabled = computed(() => this.disableNextWhenInvalid() && !this.current()?.review && !this.stepOk(this.index()));
  protected readonly showAlert = computed(() => this.attempted().has(this.index()) && !this.stepOk(this.index()));
  protected readonly blockedText = computed(() => fill(this.msgs().blocked, { n: this.index() + 1 }));
  protected readonly reviewRows = computed(() =>
    this.items()
      .map((it, index) => ({ key: it.key, label: it.label, index, ok: this.stepOk(index) || it.optional, review: it.review }))
      .filter((r) => !r.review),
  );
  /** Whether a draft store is configured and autosave is on (browser only). */
  protected readonly autosaveOn = computed(() => this.browser && this.autosave() && !!(this.store() || this.storageKey()));

  protected readonly goToFn = (i: number) => this.goTo(i, true);
  protected readonly fillText = fill;

  private timer: ReturnType<typeof setTimeout> | null = null;
  private seq = 0;
  private lastSerial: string | null = null;

  constructor() {
    effect((onCleanup) => {
      const subs = this.items()
        .map((i) => i.validity)
        .filter(isControl)
        .map((c) => c.statusChanges.subscribe(() => this.tick.update((n) => n + 1)));
      onCleanup(() => subs.forEach((s) => s.unsubscribe()));
    });

    let first = true;
    effect(() => {
      const i = this.index();
      const total = this.items().length;
      untracked(() => {
        if (!this.visited().has(i)) this.visited.update((s) => new Set(s).add(i));
        if (first || !total) {
          first = false;
          return;
        }
        const label = this.items()[i]?.label ?? '';
        this.say(fill(this.msgs().stepChanged, { n: i + 1, total, label }));
      });
    });

    effect(() => {
      this.value();
      this.index();
      if (!this.ready() || !this.autosaveOn()) return;
      untracked(() => this.schedule());
    });

    afterNextRender(() => void this.loadDraft(), { injector: this.injector });

    inject(DestroyRef).onDestroy(() => {
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
        void this.saveNow();
      }
    });
  }

  // ---- navigation -------------------------------------------------------------------------

  /** Moves to the next step when the current one is valid (otherwise marks it, announces it and stays). Returns whether it moved. */
  next(): boolean {
    const i = this.index();
    if (i >= this.items().length - 1) return false;
    if (!this.stepOk(i) && !this.items()[i].optional) {
      this.block(i);
      return false;
    }
    this.moveTo(i + 1, true);
    return true;
  }

  /** Moves to the previous step. Returns whether it moved. */
  back(): boolean {
    const i = this.index();
    if (i <= 0) return false;
    this.moveTo(i - 1, true);
    return true;
  }

  /** Moves to step `i` when navigation rules allow it (always back; forward only with freeNavigation to visited steps). Returns whether it moved. */
  goTo(i: number, focus = false): boolean {
    if (i === this.index()) return false;
    if (!this.canGo(i)) return false;
    this.moveTo(i, focus);
    return true;
  }

  /**
   * Finishes: when every required step is valid it emits `finished` and clears the draft; otherwise it jumps to the first
   * invalid step and says so. Returns whether it finished.
   */
  finish(): boolean {
    const bad = tngWizardFirstInvalid(this.valids(), this.optionals());
    if (bad >= 0) {
      this.moveTo(bad, true);
      this.block(bad);
      return false;
    }
    this.finished.emit(this.value());
    if (this.clearDraftOnFinish()) void this.clearDraft();
    return true;
  }

  private lastFinishClick = 0;
  /** The Finish button: a double click finishes once. */
  protected onFinishClick(): void {
    const now = Date.now();
    if (now - this.lastFinishClick < 500) return;
    if (this.finish()) this.lastFinishClick = now;
  }

  protected canGo(i: number): boolean {
    return tngWizardCanGo(i, this.index(), this.visited(), this.valids(), this.optionals(), this.freeNavigation());
  }

  protected statusOf(i: number): TngWizardStatus {
    return tngWizardStatusOf(i, this.index(), this.visited(), this.valids());
  }

  protected statusText(i: number): string {
    const m = this.msgs();
    const s = this.statusOf(i);
    const parts: string[] = [];
    if (s === 'complete') parts.push(m.complete);
    else if (s === 'invalid') parts.push(m.hasErrors);
    return parts.join(', ');
  }

  protected onStepsKey(e: KeyboardEvent): void {
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
    const buttons = Array.from(this.host.nativeElement.querySelectorAll<HTMLButtonElement>('.tng-wizard__step:not(:disabled)'));
    if (!buttons.length) return;
    const at = buttons.indexOf(this.host.nativeElement.ownerDocument.activeElement as HTMLButtonElement);
    let to: number;
    if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = buttons.length - 1;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = Math.min(buttons.length - 1, at + 1);
    else to = Math.max(0, at - 1);
    e.preventDefault();
    buttons[to].focus();
  }

  private stepOk(i: number): boolean {
    return this.valids()[i] ?? true;
  }

  private moveTo(i: number, focus: boolean): void {
    this.step.set(i);
    if (focus && this.browser) afterNextRender(() => this.titleRef()?.nativeElement.focus({ preventScroll: true }), { injector: this.injector });
  }

  private block(i: number): void {
    this.attempted.update((s) => new Set(s).add(i));
    const v = this.items()[i]?.validity;
    if (v && isControl(v)) v.markAllAsTouched();
    this.say(fill(this.msgs().blocked, { n: i + 1 }));
    this.stepBlocked.emit({ index: i, key: this.items()[i]?.key ?? '' });
  }

  private say(text: string): void {
    this.announcement.update((cur) => tngAnnounceText(text, cur));
  }

  // ---- draft ------------------------------------------------------------------------------

  private resolvedStore(): TngWizardStore {
    return this.store() ?? tngWizardLocalStore();
  }
  private resolvedKey(): string {
    return this.storageKey() || 'tng-form-wizard';
  }

  private serialize(): { json: string; draft: TngWizardDraft } | null {
    try {
      const data = tngWizardStrip(this.value(), this.excludeKeys()) ?? null;
      const draft = tngWizardEnvelope(data, this.index(), this.draftVersion());
      return { json: JSON.stringify({ d: data, s: draft.step }), draft };
    } catch {
      return null;
    }
  }

  private async loadDraft(): Promise<void> {
    if (!this.autosaveOn()) {
      this.ready.set(true);
      return;
    }
    let raw: unknown = null;
    try {
      raw = await this.resolvedStore().get(this.resolvedKey());
    } catch (e) {
      this.draftError.emit(e);
    }
    const draft = tngWizardReadDraft(raw, this.draftVersion(), this.migrate());
    if (!draft) {
      this.lastSerial = this.serialize()?.json ?? null;
      this.ready.set(true);
      return;
    }
    if (this.restorePrompt()) this.pendingDraft.set(draft);
    else this.applyDraft(draft);
  }

  /** Restores the draft that is waiting in the prompt. */
  restoreDraft(): void {
    const d = this.pendingDraft();
    if (d) this.applyDraft(d);
  }

  /** Throws away the draft that is waiting in the prompt and starts with the current value. */
  discardDraft(): void {
    if (!this.pendingDraft()) return;
    this.pendingDraft.set(null);
    void this.clearDraft();
    this.ready.set(true);
    this.draftDiscarded.emit();
  }

  private applyDraft(d: TngWizardDraft): void {
    this.pendingDraft.set(null);
    this.value.set(d.data);
    const target = Math.min(d.step, Math.max(0, this.items().length - 1));
    this.visited.update((s) => {
      const n = new Set(s);
      for (let i = 0; i <= target; i++) n.add(i);
      return n;
    });
    this.step.set(target);
    this._savedAt.set(d.savedAt || null);
    this.lastSerial = this.serialize()?.json ?? null;
    this.ready.set(true);
    this.say(this.msgs().draftRestored);
    this.draftRestored.emit(d);
  }

  protected draftTime(d: TngWizardDraft): string {
    return tngWizardFormatTime(d.savedAt, this.locale()) || '';
  }

  private schedule(): void {
    const s = this.serialize();
    if (!s || s.json === this.lastSerial) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.saveNow();
    }, Math.max(0, this.autosaveDelay()));
  }

  /** Saves the draft right now (also what Retry does). Returns whether it was stored. */
  async saveNow(): Promise<boolean> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (!this.autosaveOn() || !this.ready()) return false;
    const my = ++this.seq;
    const s = this.serialize();
    if (!s) return this.fail(new Error('The value cannot be saved'), my);
    if (s.json.length > this.maxDraftSize()) return this.fail(new Error('The draft is too large to save'), my);
    this._saveStatus.set('saving');
    try {
      await this.resolvedStore().set(this.resolvedKey(), s.draft);
      if (my !== this.seq) return true;
      this.lastSerial = s.json;
      this._savedAt.set(s.draft.savedAt);
      this._saveError.set(null);
      this._saveStatus.set('saved');
      return true;
    } catch (e) {
      return this.fail(e, my);
    }
  }

  private fail(e: unknown, my: number): boolean {
    if (my !== this.seq) return false;
    this._saveError.set(e instanceof Error ? e.message : typeof e === 'string' ? e : null);
    this._saveStatus.set('error');
    this.draftError.emit(e);
    return false;
  }

  /** Deletes the stored draft and resets the saved indicator. */
  async clearDraft(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.seq++;
    this.lastSerial = this.serialize()?.json ?? null;
    this._saveStatus.set('idle');
    this._savedAt.set(null);
    this._saveError.set(null);
    if (!this.autosaveOn()) return;
    try {
      const st = this.resolvedStore();
      if (st.remove) await st.remove(this.resolvedKey());
      else await st.set(this.resolvedKey(), null);
    } catch (e) {
      this.draftError.emit(e);
    }
  }
}
