import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  Directive,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  TemplateRef,
  afterNextRender,
  ViewEncapsulation,
} from '@angular/core';
import { tngUid } from '../overlay/overlay';
import { TngI18n, tngText } from '../i18n/i18n';

/** What a step template receives as `let-step`. */
export interface TngCheckoutStepContext {
  /** Id of the step. */
  $implicit: string;
  /** Position of the step, starting at 0. */
  index: number;
  /** Number of steps. */
  count: number;
}

/**
 * One step of the checkout, written as `<ng-template tngCheckoutStep="address" label="Address" [valid]="form.valid">`. The
 * template is the step's content; the order of the templates is the order of the steps.
 *
 * @example
 * ```html
 * <ng-template tngCheckoutStep="address" label="Address" [valid]="addressForm.valid">...</ng-template>
 * ```
 */
@Directive({ selector: 'ng-template[tngCheckoutStep]' })
export class TngCheckoutStep {
  /** The id of the step; the stepper's `step` model holds it. */
  readonly id = input.required<string>({ alias: 'tngCheckoutStep' });
  /** Name shown in the step header. Defaults to the id. */
  readonly label = input<string | null | undefined>();
  /** A second line under the label, shown on wide screens. */
  readonly description = input<string | null | undefined>();
  /** Whether the step is complete and valid; the user can only move forward past a valid step. */
  readonly valid = input(true, { transform: booleanAttribute });
  /** The template of the step content. */
  readonly template = inject<TemplateRef<TngCheckoutStepContext>>(TemplateRef);
}

/**
 * The order summary shown beside the steps (sticky on wide screens) or in a collapsible panel on phones, written as
 * `<ng-template tngCheckoutSummary>`.
 *
 * @example
 * ```html
 * <ng-template tngCheckoutSummary>...</ng-template>
 * ```
 */
@Directive({ selector: 'ng-template[tngCheckoutSummary]' })
export class TngCheckoutSummary {
  /** The template of the summary content. */
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** The texts of the checkout stepper. Pass a partial object to `labels` to translate or reword. */
export interface TngCheckoutLabels {
  /** Back button. */
  back: string;
  /** Next button. */
  next: string;
  /** Button of the last step. */
  complete: string;
  /** Title of the summary and its toggle on phones. */
  summary: string;
  /** Accessible name of the list of steps. */
  steps: string;
  /** Position text; `{n}` and `{total}`. */
  stepOf: string;
  /** Screen reader text of a finished step. */
  done: string;
  /** Screen reader text of a step that needs attention. */
  invalid: string;
  /** Hint under a disabled next button. */
  fixToContinue: string;
}

/** The English default labels. */
export const TNG_CHECKOUT_LABELS: Readonly<TngCheckoutLabels> = {
  back: 'Back',
  next: 'Continue',
  complete: 'Place order',
  summary: 'Order summary',
  steps: 'Checkout steps',
  stepOf: 'Step {n} of {total}',
  done: 'completed',
  invalid: 'needs attention',
  fixToContinue: 'Complete this step to continue.',
};

/**
 * A multi step checkout flow (cart, address, shipping, payment, review or your own steps) with per step validation gating,
 * back and next buttons, status icons and an order summary that is sticky beside the steps and collapses on phones. Steps
 * and summary are `ng-template`s. The user cannot move past a step whose `valid` is false.
 *
 * @example
 * ```html
 * <tng-checkout-stepper [(step)]="step" summaryTotal="$128.00" (complete)="placeOrder()">
 *   <ng-template tngCheckoutStep="cart" label="Cart">...</ng-template>
 *   <ng-template tngCheckoutStep="address" label="Address" [valid]="address.valid">...</ng-template>
 *   <ng-template tngCheckoutSummary>...</ng-template>
 * </tng-checkout-stepper>
 * ```
 */
@Component({
  selector: 'tng-checkout-stepper',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './checkout-stepper.scss',
  host: { class: 'tng-co', '[class.tng-co--has-summary]': '!!summaryDef()', '[class.tng-co--busy]': 'busy()' },
  template: `
    <nav class="tng-co__nav" [attr.aria-label]="L().steps">
      <ol class="tng-co__steps">
        @for (s of defs(); track s.id(); let i = $index) {
          <li class="tng-co__step" [class.tng-co__step--current]="i === index()" [class.tng-co__step--done]="state(i) === 'done'" [class.tng-co__step--invalid]="state(i) === 'invalid'">
            <button
              type="button"
              class="tng-co__head"
              [attr.aria-current]="i === index() ? 'step' : null"
              [disabled]="!canGo(i) || busy()"
              (click)="goTo(s.id())"
              (keydown)="onNavKey($event, i)"
            >
              <span class="tng-co__marker" aria-hidden="true">
                @if (state(i) === 'done') {
                  <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
                } @else if (state(i) === 'invalid') {
                  <svg viewBox="0 0 16 16"><path d="M8 4v5M8 12h.01" /></svg>
                } @else {
                  {{ i + 1 }}
                }
              </span>
              <span class="tng-co__text">
                <span class="tng-co__label">{{ s.label() || s.id() }}<span class="tng-co__sr"> ({{ i === index() ? stepText() : state(i) === 'done' ? L().done : state(i) === 'invalid' ? L().invalid : '' }})</span></span>
                @if (s.description()) {
                  <span class="tng-co__desc">{{ s.description() }}</span>
                }
              </span>
            </button>
          </li>
        }
      </ol>
      <p class="tng-co__position" aria-hidden="true">{{ stepText() }}: <strong>{{ current()?.label() || current()?.id() }}</strong></p>
    </nav>

    <div class="tng-co__body">
      <div class="tng-co__main">
        @for (s of defs(); track s.id(); let i = $index) {
          @if (visited().has(s.id()) || i === index()) {
            <section class="tng-co__panel" [hidden]="i !== index()" [attr.aria-labelledby]="uid + '-h-' + i">
              <h2 class="tng-co__title" tabindex="-1" [id]="uid + '-h-' + i">{{ s.label() || s.id() }}</h2>
              <ng-container [ngTemplateOutlet]="s.template" [ngTemplateOutletContext]="{ $implicit: s.id(), index: i, count: defs().length }" />
            </section>
          }
        }
        <div class="tng-co__actions">
          <button type="button" class="tng-co__btn tng-co__btn--back" [hidden]="index() === 0" [disabled]="busy()" (click)="back()">{{ L().back }}</button>
          <span class="tng-co__spacer"></span>
          @if (!isValid(index())) {
            <span class="tng-co__hint" [id]="uid + '-hint'">{{ L().fixToContinue }}</span>
          }
          <button
            type="button"
            class="tng-co__btn tng-co__btn--primary"
            [disabled]="!isValid(index()) || busy() || (isLast() && !allValid())"
            [attr.aria-describedby]="!isValid(index()) ? uid + '-hint' : null"
            (click)="next()"
          >
            {{ isLast() ? L().complete : L().next }}
          </button>
        </div>
      </div>
      @if (summaryDef(); as sd) {
        <aside class="tng-co__aside" [class.tng-co__aside--open]="summaryOpen()">
          <button type="button" class="tng-co__summary-toggle" [attr.aria-expanded]="summaryOpen()" [attr.aria-controls]="uid + '-sum'" (click)="summaryOpen.set(!summaryOpen())">
            <span>{{ L().summary }}</span>
            @if (summaryTotal()) {
              <strong class="tng-co__summary-total">{{ summaryTotal() }}</strong>
            }
            <svg viewBox="0 0 16 16" aria-hidden="true" class="tng-co__chev"><path d="M4 6l4 4 4-4" /></svg>
          </button>
          <div class="tng-co__summary" [id]="uid + '-sum'">
            <h2 class="tng-co__summary-title">{{ L().summary }}</h2>
            <ng-container [ngTemplateOutlet]="sd.template" />
          </div>
        </aside>
      }
    </div>
    <span class="tng-co__sr" role="status" aria-live="polite">{{ announce() }}</span>
  `,
})
export class TngCheckoutStepper {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly uid = tngUid('tng-co');

  /** The id of the current step (two-way; `(stepChange)` fires when the user changes step). Defaults to the first step. */
  readonly step = model<string | undefined>();
  /** Shows the buttons as busy and blocks navigation, for example while an order is being placed. */
  readonly busy = input(false, { transform: booleanAttribute });
  /** The order total shown in the collapsed summary toggle on phones. */
  readonly summaryTotal = input<string | null | undefined>();
  /** Starts the phone summary expanded. */
  readonly summaryExpanded = input(false, { transform: booleanAttribute });
  /** Replaces some of the texts (partial object). */
  readonly labels = input<Partial<TngCheckoutLabels>>({});
  /** Emits when the user presses the button of the last step while every step is valid. */
  readonly complete = output<void>();

  protected readonly defs = contentChildren(TngCheckoutStep);
  protected readonly summaryDef = contentChild(TngCheckoutSummary);
  private readonly i18n = inject(TngI18n);
  protected readonly L = computed<TngCheckoutLabels>(() => {
    const user = this.labels();
    const out = { ...TNG_CHECKOUT_LABELS, ...user };
    for (const k of Object.keys(TNG_CHECKOUT_LABELS) as (keyof TngCheckoutLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.checkoutStepper.labels.' + k, user[k], TNG_CHECKOUT_LABELS[k]);
    }
    return out;
  });
  protected readonly summaryOpen = signal(false);
  protected readonly announce = signal('');
  protected readonly visited = signal<ReadonlySet<string>>(new Set());

  protected readonly index = computed(() => {
    const d = this.defs();
    const i = d.findIndex((s) => s.id() === this.step());
    return i >= 0 ? i : 0;
  });
  protected readonly current = computed(() => this.defs()[this.index()]);
  protected readonly isLast = computed(() => this.index() === this.defs().length - 1);
  protected readonly allValid = computed(() => this.defs().every((s) => s.valid()));
  protected readonly stepText = computed(() => this.L().stepOf.replace('{n}', String(this.index() + 1)).replace('{total}', String(this.defs().length)));

  constructor() {
    afterNextRender(() => {
      if (this.summaryExpanded()) this.summaryOpen.set(true);
    });
  }

  protected isValid(i: number): boolean {
    return this.defs()[i]?.valid() ?? true;
  }

  /** `done` for a finished valid step, `invalid` for a left step that needs attention again, `todo` otherwise. */
  protected state(i: number): 'current' | 'done' | 'invalid' | 'todo' {
    const s = this.defs()[i];
    if (!s) return 'todo';
    if (i === this.index()) return 'current';
    const seen = this.visited().has(s.id()) || i < this.index();
    if (!seen) return 'todo';
    return s.valid() ? 'done' : 'invalid';
  }

  /** Going back is always allowed; going forward needs every step before the target to be valid. */
  protected canGo(i: number): boolean {
    if (i <= this.index()) return true;
    const d = this.defs();
    for (let k = 0; k < i; k++) if (!d[k].valid()) return false;
    return true;
  }

  /** Goes to the step with this id when the steps before it are valid. */
  goTo(id: string): void {
    const i = this.defs().findIndex((s) => s.id() === id);
    if (i < 0 || i === this.index() || !this.canGo(i)) return;
    const from = this.current();
    if (from) this.visited.update((v) => new Set(v).add(from.id()));
    this.step.set(id);
    this.announce.set(`${this.stepText()}: ${this.defs()[i].label() || id}`);
    afterNextRender(
      () => {
        const t = this.host.nativeElement.querySelector<HTMLElement>(`#${this.uid}-h-${i}`);
        t?.focus({ preventScroll: false });
      },
      { injector: this.injector },
    );
  }

  /** Goes to the next step, or completes the checkout from the last step. Does nothing while the current step is invalid. */
  next(): void {
    const d = this.defs();
    const i = this.index();
    if (!this.isValid(i)) return;
    if (i >= d.length - 1) {
      if (this.allValid()) this.complete.emit();
      return;
    }
    this.goTo(d[i + 1].id());
  }

  /** Goes to the previous step. */
  back(): void {
    const i = this.index();
    if (i > 0) this.goTo(this.defs()[i - 1].id());
  }

  protected onNavKey(e: KeyboardEvent, i: number): void {
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    const buttons = Array.from(this.host.nativeElement.querySelectorAll<HTMLButtonElement>('.tng-co__head')).filter((b) => !b.disabled);
    const me = buttons.indexOf(e.currentTarget as HTMLButtonElement);
    if (me < 0) return;
    e.preventDefault();
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (me + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[to].focus();
    void i;
  }
}
