import { booleanAttribute, ChangeDetectionStrategy, Component, computed, forwardRef, input, output, signal, ViewEncapsulation } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngIcon } from '../shell/icon';
import { tngUid } from '../overlay/overlay';

/** One tile of a {@link TngChoiceCards} group. */
export interface TngChoiceOption<T = unknown> {
  value: T;
  label: string;
  /** A smaller line under the label. */
  description?: string;
  /** A `tng-icon` name shown at the start of the tile. */
  icon?: string;
  /** Text at the end of the tile, such as a price. */
  meta?: string;
  disabled?: boolean;
}

/**
 * A group of large selectable tiles (a radio group, or a checkbox group with `multiple`) for plans, roles and delivery choices.
 * It works with `ngModel`, reactive forms and `[formField]`. Arrow keys move inside the group.
 *
 * @example
 * ```html
 * <tng-choice-cards [(ngModel)]="plan" [options]="plans" [columns]="3" ariaLabel="Plan" />
 * ```
 */
@Component({
  selector: 'tng-choice-cards',
  imports: [TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngChoiceCards), multi: true }],
  host: {
    class: 'tng-choice-cards',
    '[attr.role]': 'multiple() ? "group" : "radiogroup"',
    '[attr.aria-label]': 'ariaLabel() || null',
    '[style.--tng-choice-cols]': 'columns() || null',
    '[class.tng-disabled]': 'isDisabled()',
  },
  template: `
    @for (o of options(); track $index; let i = $index) {
      <label class="tng-choice" [class.tng-choice--on]="isOn(o.value)" [class.tng-choice--disabled]="isDisabled() || o.disabled">
        <input
          class="tng-choice__input"
          [type]="multiple() ? 'checkbox' : 'radio'"
          [name]="uid"
          [checked]="isOn(o.value)"
          [disabled]="isDisabled() || o.disabled"
          (change)="pick(o, $event)"
          (blur)="onTouched()"
        />
        @if (o.icon) {
          <span class="tng-choice__icon"><tng-icon [name]="o.icon" /></span>
        }
        <span class="tng-choice__text">
          <span class="tng-choice__label">{{ o.label }}</span>
          @if (o.description) {
            <span class="tng-choice__desc">{{ o.description }}</span>
          }
        </span>
        @if (o.meta) {
          <span class="tng-choice__meta">{{ o.meta }}</span>
        }
        <span class="tng-choice__mark" aria-hidden="true"><tng-icon name="check" /></span>
      </label>
    }
  `,
  styles: `
    .tng-choice-cards { display: grid; grid-template-columns: repeat(var(--tng-choice-cols, auto-fit), minmax(min(14rem, 100%), 1fr)); gap: 0.75rem; font-family: var(--tng-font); font-size: var(--tng-font-size); color: var(--tng-text); }
    .tng-choice { position: relative; display: flex; align-items: flex-start; gap: 0.75rem; padding: 0.9rem 1rem; border: 1px solid var(--tng-border-strong, var(--tng-border)); border-radius: calc(var(--tng-radius) * 1.25); background: var(--tng-surface); cursor: pointer; transition: border-color var(--tng-transition), box-shadow var(--tng-transition), background-color var(--tng-transition); }
    .tng-choice:hover:not(.tng-choice--disabled) { border-color: var(--tng-primary); }
    .tng-choice--on { border-color: var(--tng-primary); background: color-mix(in srgb, var(--tng-primary) 8%, var(--tng-surface)); box-shadow: 0 0 0 1px var(--tng-primary); }
    .tng-choice--disabled { opacity: 0.5; cursor: not-allowed; }
    .tng-choice:has(.tng-choice__input:focus-visible) { box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .tng-choice__input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: inherit; }
    .tng-choice__icon { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 2.2rem; height: 2.2rem; border-radius: var(--tng-radius-sm); background: color-mix(in srgb, var(--tng-primary) 14%, transparent); color: var(--tng-primary); }
    .tng-choice__text { display: flex; flex-direction: column; flex: 1; min-width: 0; gap: 0.1rem; }
    .tng-choice__label { font-weight: 600; }
    .tng-choice__desc { color: var(--tng-text-muted); font-size: 0.8125rem; line-height: 1.4; }
    .tng-choice__meta { font-weight: 700; white-space: nowrap; }
    .tng-choice__mark { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 1.3rem; height: 1.3rem; border-radius: 50%; border: 1px solid var(--tng-border-strong, var(--tng-border)); color: transparent; }
    .tng-choice--on .tng-choice__mark { background: var(--tng-primary); border-color: var(--tng-primary); color: var(--tng-on-primary); }
    .tng-choice__mark .tng-icon { width: 0.8rem; height: 0.8rem; }
  `,
})
export class TngChoiceCards<T = unknown> implements ControlValueAccessor {
  protected readonly uid = tngUid('tng-choice');
  /** The tiles. */
  readonly options = input<readonly TngChoiceOption<T>[]>([]);
  /** Several tiles can be selected (the model is an array). Default one. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Number of columns; by default as many as fit. */
  readonly columns = input<number | null | undefined>();
  /** Disables every tile. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Accessible name of the group. */
  readonly ariaLabel = input<string>();
  /** Emits the new value (an array when `multiple`) when the user picks. */
  readonly changed = output<T | T[] | null>();

  protected readonly model = signal<unknown>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  private onChange: (v: unknown) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected isOn(v: T): boolean {
    const m = this.model();
    return this.multiple() ? Array.isArray(m) && m.includes(v) : m === v;
  }

  protected pick(o: TngChoiceOption<T>, e: Event): void {
    const on = (e.target as HTMLInputElement).checked;
    let next: unknown;
    if (this.multiple()) {
      const cur = Array.isArray(this.model()) ? (this.model() as T[]) : [];
      next = on ? [...cur, o.value] : cur.filter((x) => x !== o.value);
    } else next = o.value;
    this.model.set(next);
    this.onChange(next);
    this.changed.emit(next as T | T[]);
  }

  writeValue(v: unknown): void {
    this.model.set(v ?? null);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
}
