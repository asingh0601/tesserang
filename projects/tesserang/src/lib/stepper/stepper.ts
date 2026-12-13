import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  forwardRef,
  input,
  model,
  output,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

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
  /** Disables the control and blocks user interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the step as failed. */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly template = viewChild.required(TemplateRef);
}

/**
 * A step by step flow. Steps are `<tng-step value label>` children; the active one shows its content.
 * `next()` and `prev()` move through the steps, for example from buttons inside a step.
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
  },
  template: `
    <ol class="tng-stepper__list">
      @for (s of steps(); track s.value(); let i = $index; let last = $last) {
        <li class="tng-stepper__item" [class.tng-stepper__item--active]="i === activeIndex()" [class.tng-stepper__item--done]="i < activeIndex()" [class.tng-stepper__item--invalid]="s.invalid()">
          <button
            type="button"
            class="tng-stepper__head"
            [disabled]="!canGo(i)"
            [attr.aria-current]="i === activeIndex() ? 'step' : null"
            (click)="go(i)"
          >
            <span class="tng-stepper__marker">
              @if (s.invalid()) {
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v6M12 17h.01" /></svg>
              } @else if (i < activeIndex()) {
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4 10-10" /></svg>
              } @else {
                {{ i + 1 }}
              }
            </span>
            <span class="tng-stepper__text">
              <span class="tng-stepper__label">{{ s.label() }}</span>
              @if (s.description()) {
                <span class="tng-stepper__desc">{{ s.description() }}</span>
              }
            </span>
          </button>
          @if (!last) {
            <span class="tng-stepper__line" aria-hidden="true"></span>
          }
          @if (orientation() === 'vertical' && i === activeIndex()) {
            <div class="tng-stepper__panel" role="region">
              <ng-container [ngTemplateOutlet]="s.template()" />
            </div>
          }
        </li>
      }
    </ol>
    @if (orientation() === 'horizontal') {
      @if (active(); as a) {
        <div class="tng-stepper__panel" role="region">
          <ng-container [ngTemplateOutlet]="a.template()" />
        </div>
      }
    }
  `,
})
export class TngStepper {
  /** The active step's `value`. Defaults to the first step. */
  readonly value = model<string | number | undefined>();
  /** Layout of the step headers: horizontal (default) or vertical. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** In linear mode the header buttons only go back; use next() to move forward. */
  readonly linear = input(false, { transform: booleanAttribute });

  /** Emits the new active step value when the user changes step. */
  readonly changed = output<string | number>();

  protected readonly steps = contentChildren(forwardRef(() => TngStep));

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
