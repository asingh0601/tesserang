import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  effect,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TngI18n, tngText } from '../i18n/i18n';

/**
 * One step. Its content is the step's panel and shows while the step is active.
 *
 * @example
 * ```html
 * <tng-step value="1" label="Account" description="Your details">
 *   <p>Create your account.</p>
 *   <button tng-button size="sm" (click)="s.next()">Next</button>
 * </tng-step>
 * ```
 */
@Component({
  selector: 'tng-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-template><ng-content /></ng-template>',
})
export class TngStep {
  /** Identifier of the step, used to match the active value. */
  readonly value = input.required<string | number>();
  /** Title shown in the step header. */
  readonly label = input('');
  /** A second line under the label. */
  readonly description = input('');
  /** Locks the step: its header cannot be clicked and `next()`/`prev()` skip it. Defaults to `false`. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the step as failed (red marker). Defaults to `false`. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Same as `invalid`: marks the step as failed. Defaults to `false`. */
  readonly error = input(false, { transform: booleanAttribute });
  /** Marks the step as needing attention (amber marker with a "!"), for example a step with missing answers that is not an error. An error wins over a warning. Defaults to `false`. */
  readonly warning = input(false, { transform: booleanAttribute });
  /** Forces the done look (check mark) on or off; `null` marks every step before the active one as done. Defaults to `null`. */
  readonly done = input<boolean | null>(null);
  readonly template = viewChild.required(TemplateRef);
}

/**
 * A step by step flow. Steps are `<tng-step value label>` children; the active one shows its content.
 * `next()` and `prev()` move through the steps, for example from buttons inside a step.
 *
 * Only the active step's content exists in the DOM: the content of inactive steps is destroyed when you leave a step
 * and created again when you come back, so keep form state in your own model, not in the step's elements.
 *
 * @example
 * ```html
 * <tng-stepper #v orientation="vertical" [linear]="true" [(value)]="step">
 *   <tng-step value="a" label="Details">...</tng-step>
 *   <tng-step value="b" label="Review">...</tng-step>
 * </tng-stepper>
 * ```
 */
@Component({
  selector: 'tng-stepper',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './stepper.scss',
  host: {
    class: 'tng-stepper',
    '[class.tng-stepper--vertical]': 'orientation() === "vertical"',
    '[class.tng-stepper--compact]': 'compact()',
  },
  template: `
    @if (showProgress() && steps().length) {
      <div class="tng-stepper__progress" role="progressbar" aria-valuemin="0" [attr.aria-valuemax]="steps().length" [attr.aria-valuenow]="activeIndex() + 1" [attr.aria-valuetext]="progressText()">
        <span class="tng-stepper__progress-text">{{ progressText() }}</span>
        <span class="tng-stepper__progress-track" aria-hidden="true"><span class="tng-stepper__progress-fill" [style.width.%]="progressPercent()"></span></span>
      </div>
    }
    <ol class="tng-stepper__list">
      @for (s of steps(); track s.value(); let i = $index; let last = $last) {
        <li class="tng-stepper__item" [class.tng-stepper__item--active]="i === activeIndex()" [class.tng-stepper__item--done]="isDone(s, i)" [class.tng-stepper__item--invalid]="isError(s)" [class.tng-stepper__item--warning]="isWarning(s)" [class.tng-stepper__item--locked]="s.disabled()">
          <button
            type="button"
            class="tng-stepper__head"
            [disabled]="!canGo(i)"
            [attr.aria-current]="i === activeIndex() ? 'step' : null"
            (click)="go(i)"
          >
            <span class="tng-stepper__marker">
              @if (isError(s)) {
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v6M12 17h.01" /></svg>
              } @else if (isWarning(s)) {
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v8M12 18h.01" /></svg>
              } @else if (isDone(s, i)) {
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4 10-10" /></svg>
              } @else {
                {{ i + 1 }}
              }
            </span>
            <span class="tng-stepper__text">
              <span class="tng-stepper__label">{{ s.label() }}@if (isError(s)) {<span class="tng-stepper__sr"> ({{ errorText() }})</span>} @else if (isWarning(s)) {<span class="tng-stepper__sr"> ({{ warningText() }})</span>} @else if (isDone(s, i)) {<span class="tng-stepper__sr"> ({{ doneText() }})</span>}</span>
              @if (s.description()) {
                <span class="tng-stepper__desc">{{ s.description() }}</span>
              }
            </span>
          </button>
          @if (!last) {
            <span class="tng-stepper__line" aria-hidden="true"></span>
          }
          @if (!hidePanels() && orientation() === 'vertical' && i === activeIndex()) {
            <div class="tng-stepper__panel" role="region">
              <ng-container [ngTemplateOutlet]="s.template()" />
            </div>
          }
        </li>
      }
    </ol>
    @if (!hidePanels() && orientation() === 'horizontal') {
      @if (active(); as a) {
        <div class="tng-stepper__panel" role="region">
          <ng-container [ngTemplateOutlet]="a.template()" />
        </div>
      }
    }
  `,
})
export class TngStepper {
  private readonly i18n = inject(TngI18n);
  protected readonly doneText = computed(() => tngText(this.i18n, 'tng.stepper.done', undefined, 'completed'));
  protected readonly errorText = computed(() => tngText(this.i18n, 'tng.stepper.error', undefined, 'has an error'));
  protected readonly warningText = computed(() => tngText(this.i18n, 'tng.stepper.warning', undefined, 'needs attention'));
  private readonly platformId = inject(PLATFORM_ID);

  /** The active step's `value`. Defaults to the first step. */
  readonly value = model<string | number | undefined>();
  /** Layout of the step headers: horizontal (default) or vertical. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** In linear mode the header buttons only go back; use next() to move forward. */
  readonly linear = input(false, { transform: booleanAttribute });

  /** Draws only the step headers and no panels, for a page that owns the content below (a rail that shows where you are). Defaults to `false`. */
  readonly hidePanels = input(false, { transform: booleanAttribute });
  /** Shows a line such as "Step 2 of 6" with a thin progress bar above the headers. Defaults to `false`. */
  readonly showProgress = input(false, { transform: booleanAttribute });
  /** Text of the progress line; `{current}` and `{total}` are replaced. Defaults to `Step {current} of {total}`. */
  readonly progressLabel = input('Step {current} of {total}');
  /** Viewport width in pixels below which the stepper shows small dots and only the active step in full; 0 (default) keeps the layout of the width. Horizontal steppers only. */
  readonly compactBelow = input(0, { transform: numberAttribute });
  /** Emits the new active step value when the user changes step. */
  readonly changed = output<string | number>();

  protected readonly steps = contentChildren(forwardRef(() => TngStep));
  protected readonly narrow = signal(false);
  protected readonly compact = computed(() => this.compactBelow() > 0 && this.orientation() === 'horizontal' && this.narrow());
  protected readonly progressText = computed(() =>
    tngText(this.i18n, 'tng.stepper.progress', this.progressLabel(), 'Step {current} of {total}')
      .replace('{current}', String(Math.max(0, this.activeIndex()) + 1))
      .replace('{total}', String(this.steps().length)),
  );
  protected readonly progressPercent = computed(() => (this.steps().length ? ((this.activeIndex() + 1) / this.steps().length) * 100 : 0));

  constructor() {
    effect((onCleanup) => {
      const px = this.compactBelow();
      if (px <= 0 || !isPlatformBrowser(this.platformId) || typeof matchMedia !== 'function') {
        this.narrow.set(false);
        return;
      }
      const mq = matchMedia(`(max-width: ${Math.max(0, px - 1)}px)`);
      this.narrow.set(mq.matches);
      const on = () => this.narrow.set(mq.matches);
      mq.addEventListener('change', on);
      onCleanup(() => mq.removeEventListener('change', on));
    });
  }

  protected readonly activeIndex = computed(() => {
    const steps = this.steps();
    const v = this.value();
    const i = v === undefined ? -1 : steps.findIndex((s) => s.value() === v);
    return i >= 0 ? i : steps.length ? 0 : -1;
  });
  protected readonly active = computed(() => this.steps()[this.activeIndex()]);

  /** Moves to the next enabled step. */
  next(): void {
    this.move(1);
  }
  /** Moves to the previous enabled step. */
  prev(): void {
    this.move(-1);
  }

  protected isDone(s: TngStep, i: number): boolean {
    return s.done() ?? i < this.activeIndex();
  }

  protected isError(s: TngStep): boolean {
    return s.invalid() || s.error();
  }

  protected isWarning(s: TngStep): boolean {
    return s.warning() && !this.isError(s);
  }

  protected canGo(i: number): boolean {
    const s = this.steps()[i];
    if (!s || s.disabled()) return false;
    return !this.linear() || i <= this.activeIndex();
  }

  protected go(i: number): void {
    if (!this.canGo(i)) return;
    this.set(this.steps()[i].value());
  }

  private move(dir: 1 | -1): void {
    const steps = this.steps();
    for (let i = this.activeIndex() + dir; i >= 0 && i < steps.length; i += dir) {
      if (!steps[i].disabled()) {
        this.set(steps[i].value());
        return;
      }
    }
  }

  private set(v: string | number): void {
    if (v === this.active()?.value()) return;
    this.value.set(v);
    this.changed.emit(v);
  }
}
