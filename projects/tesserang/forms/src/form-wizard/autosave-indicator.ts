import { booleanAttribute, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, numberAttribute, output, signal, untracked, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { TngSaveStatus, tngWizardFormatTime } from './form-wizard-logic';

/**
 * Shows whether a draft is saved: nothing while idle, "Saving..." while a save runs, "Saved at 14:05" afterwards and
 * "Could not save" with a Retry button on failure. The text is a polite live region. A save that finishes quickly never
 * shows "Saving..." at all, and once shown it stays for a minimum time, so the text does not flicker.
 *
 * @example
 * ```html
 * <tng-autosave-indicator [status]="wizard.saveStatus()" [savedAt]="wizard.savedAt()" (retry)="wizard.saveNow()" />
 * ```
 */
@Component({
  selector: 'tng-autosave-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './autosave-indicator.scss',
  host: { class: 'tng-autosave', '[attr.data-state]': 'shown()' },
  template: `
    <span class="tng-autosave__text" role="status" aria-live="polite" aria-atomic="true">
      @switch (shown()) {
        @case ('saving') {
          <span class="tng-autosave__spinner" aria-hidden="true"></span>{{ savingLabel() }}
        }
        @case ('saved') {
          <svg class="tng-autosave__icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>{{ savedLabel() }}
          @if (time()) {
            <time>{{ time() }}</time>
          }
        }
        @case ('error') {
          <svg class="tng-autosave__icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 1.8l6.6 11.6H1.4L8 1.8zM8 6.2v3.4M8 11.2v.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>{{ errorLabel() }}
          @if (detail()) {
            <span class="tng-autosave__detail">({{ detail() }})</span>
          }
        }
        @default {
          @if (keepSaved() && time()) {
            <svg class="tng-autosave__icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>{{ savedLabel() }} <time>{{ time() }}</time>
          } @else {
            {{ idleLabel() }}
          }
        }
      }
    </span>
    @if (shown() === 'error') {
      <button type="button" class="tng-autosave__retry" (click)="retry.emit()">{{ retryLabel() }}</button>
    }
  `,
})
export class TngAutosaveIndicator {
  /** The save state to show: idle, saving, saved or error. */
  readonly status = input<TngSaveStatus>('idle');
  /** When the last save finished (a Date or milliseconds); shown as HH:MM after "Saved at". */
  readonly savedAt = input<Date | number | null | undefined>();
  /** A short reason shown after the error text, for example the message of the exception. */
  readonly detail = input<string | null | undefined>();
  /** Locale used to format the time, for example `en-GB`. Defaults to the browser's. */
  readonly locale = input<string | undefined>();
  /** Text shown while idle (empty by default). */
  readonly idleText = input('');
  /** While idle, keeps showing "Saved at {time}" once `savedAt` is set, instead of the idle text. Default false (idle shows only `idleText`). */
  readonly keepSaved = input(false, { transform: booleanAttribute });
  /** Text shown while saving. */
  readonly savingText = input('Saving…');
  /** Text shown before the time once saved. */
  readonly savedText = input('Saved at');
  /** Text shown when saving failed. */
  readonly errorText = input('Could not save');
  /** Label of the retry button. */
  readonly retryText = input('Retry');
  /** Milliseconds a save must last before "Saving..." appears; faster saves skip it. `0` shows it at once. */
  readonly showAfter = input(300, { transform: numberAttribute });
  /** Milliseconds "Saving..." stays visible once it has appeared. `0` lets it go as soon as the save ends. */
  readonly minVisible = input(600, { transform: numberAttribute });

  /** Emits when the user presses Retry after a failed save. */
  readonly retry = output<void>();

  private readonly i18n = inject(TngI18n);
  protected readonly idleLabel = computed(() => tngText(this.i18n, 'tng.autosaveIndicator.idleText', this.idleText(), ''));
  protected readonly savingLabel = computed(() => tngText(this.i18n, 'tng.autosaveIndicator.savingText', this.savingText(), 'Saving…'));
  protected readonly savedLabel = computed(() => tngText(this.i18n, 'tng.autosaveIndicator.savedText', this.savedText(), 'Saved at'));
  protected readonly errorLabel = computed(() => tngText(this.i18n, 'tng.autosaveIndicator.errorText', this.errorText(), 'Could not save'));
  protected readonly retryLabel = computed(() => tngText(this.i18n, 'tng.autosaveIndicator.retryText', this.retryText(), 'Retry'));
  protected readonly shown = signal<TngSaveStatus>('idle');
  protected readonly time = computed(() => tngWizardFormatTime(this.savedAt(), this.locale()));

  private showTimer: ReturnType<typeof setTimeout> | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  private since = 0;

  constructor() {
    effect(() => {
      const s = this.status();
      untracked(() => this.apply(s));
    });
    inject(DestroyRef).onDestroy(() => {
      this.clear();
    });
  }

  private clear(): void {
    if (this.showTimer) clearTimeout(this.showTimer);
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.showTimer = this.hideTimer = null;
  }

  private apply(s: TngSaveStatus): void {
    if (s === 'saving') {
      if (this.hideTimer) {
        clearTimeout(this.hideTimer);
        this.hideTimer = null;
      }
      if (this.shown() === 'saving' || this.showTimer) return;
      if (this.showAfter() <= 0) {
        this.since = Date.now();
        this.shown.set('saving');
        return;
      }
      this.showTimer = setTimeout(() => {
        this.showTimer = null;
        this.since = Date.now();
        this.shown.set('saving');
      }, Math.max(0, this.showAfter()));
      return;
    }
    if (this.showTimer) {
      clearTimeout(this.showTimer);
      this.showTimer = null;
    }
    if (this.shown() === 'saving') {
      const wait = this.minVisible() - (Date.now() - this.since);
      if (wait > 0) {
        if (this.hideTimer) clearTimeout(this.hideTimer);
        this.hideTimer = setTimeout(() => {
          this.hideTimer = null;
          const latest = this.status();
          if (latest !== 'saving') this.shown.set(latest);
        }, wait);
        return;
      }
    }
    this.shown.set(s);
  }
}
