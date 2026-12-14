import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  forwardRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngIcon } from '../shell/icon';
import { optionDisabledOf, optionLabelOf, optionValueOf, valuesEqual } from '../common/list-utils';

export interface TngSelectButtonChange {
  originalEvent: Event;
  value: unknown;
}
export interface TngSelectButtonOptionClick {
  originalEvent: Event;
  option: unknown;
  index: number;
}

/**
 * A row of toggle buttons bound to one value (or an array with `multiple`).
 * Provide `<ng-template #item let-option let-index="index">` to draw each button's content.
 *
 * @example
 * ```html
 * <tng-select-button [(ngModel)]="view" [options]="views"
 *   optionLabel="label" optionValue="value" [allowEmpty]="false" />
 * ```
 */
@Component({
  selector: 'tng-select-button',
  imports: [NgTemplateOutlet, TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './select-button.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngSelectButton), multi: true }],
  host: {
    class: 'tng-select-button',
    role: 'group',
    '[attr.aria-labelledby]': 'ariaLabelledBy() || null',
    '[attr.aria-label]': 'ariaLabel() || null',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-select-button--wrap]': 'overflow() === "wrap"',
    '[class.tng-select-button--scroll]': 'overflow() === "scroll"',
  },
  template: `
    @for (o of rows(); track $index; let i = $index) {
      <button
        type="button"
        class="tng-select-button__item"
        [class.tng-select-button__item--on]="isChecked(o.value)"
        [attr.aria-pressed]="isChecked(o.value)"
        [attr.aria-label]="itemTpl() ? null : o.badge !== null ? o.label + ', ' + o.badge : o.label || null"
        [disabled]="isDisabled() || o.disabled"
        [attr.tabindex]="tabbable(i) ? 0 : -1"
        (click)="onClick($event, o, i)"
        (keydown)="onKeydown($event, i)"
        (blur)="touch()"
      >
        @if (itemTpl(); as tpl) {
          <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: o.option, index: i }" />
        } @else {
          @if (o.icon) {
            <tng-icon [name]="o.icon" />
          }
          <span>{{ o.label }}</span>
          @if (o.badge !== null) {
            <span class="tng-select-button__badge" aria-hidden="true">{{ o.badge }}</span>
          }
        }
      </button>
    }
  `,
})
export class TngSelectButton implements ControlValueAccessor {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** List of options to show as buttons. */
  readonly options = input<readonly unknown[]>();
  /** Property of an option object used as its label; plain values are shown as they are. */
  readonly optionLabel = input<string>();
  /** Property of an option object used as its value; the whole option is used when unset. */
  readonly optionValue = input<string>();
  /** Property of an option object that marks it as disabled. */
  readonly optionDisabled = input<string>();
  /** When false the last selected option cannot be switched off. */
  readonly allowEmpty = input(true, { transform: booleanAttribute });
  /** Allows several options to be selected at once when true. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Disables the whole control when true. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid when true. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Property of an option object holding a count or short text shown as a small badge after the label. It is added to the button's accessible name. */
  readonly optionBadge = input<string>();
  /** Property of an option object holding a `tng-icon` name shown before the label. */
  readonly optionIcon = input<string>();
  /** What happens when there are more buttons than room: `none` (default, one row), `scroll` (the row scrolls sideways) or `wrap` (buttons flow onto more lines). */
  readonly overflow = input<'none' | 'scroll' | 'wrap'>('none');
  /** Property that uniquely identifies an option object, used to compare values. */
  readonly dataKey = input<string>();
  /** Id of the element that labels the group. */
  readonly ariaLabelledBy = input<string>();
  /** Accessible name of the group when there is no visible label. */
  readonly ariaLabel = input<string>();

  /** Emits the new value when the user changes the selection. */
  readonly changed = output<TngSelectButtonChange>();
  /** Emits the clicked option and the originating event when the user clicks an option. */
  readonly optionClicked = output<TngSelectButtonOptionClick>();

  /** Template for each option. Context: `$implicit` is the option, `index` its position. */
  protected readonly itemTpl = contentChild<TemplateRef<unknown>>('item');

  protected readonly model = signal<unknown>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  private onModelChange: (v: unknown) => void = () => undefined;
  private onModelTouched: () => void = () => undefined;

  protected readonly rows = computed(() =>
    (this.options() ?? []).map((o) => ({
      option: o,
      label: optionLabelOf(o, this.optionLabel()),
      value: optionValueOf(o, this.optionValue()),
      disabled: optionDisabledOf(o, this.optionDisabled()),
      badge: this.prop(o, this.optionBadge()),
      icon: this.prop(o, this.optionIcon()) as string | null,
    })),
  );

  private prop(o: unknown, key: string | undefined): string | number | null {
    if (!key || o === null || typeof o !== 'object') return null;
    const v = (o as Record<string, unknown>)[key];
    return v === undefined || v === null || v === '' ? null : (v as string | number);
  }

  writeValue(v: unknown): void {
    this.model.set(v ?? null);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onModelTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
  protected touch(): void {
    this.onModelTouched();
  }

  protected isChecked(value: unknown): boolean {
    const m = this.model();
    if (this.multiple()) return Array.isArray(m) && m.some((x) => valuesEqual(x, value, this.dataKey()));
    return m !== null && m !== undefined && valuesEqual(m, value, this.dataKey());
  }

  /** One button is the tab stop: the checked one, else the first. */
  protected tabbable(i: number): boolean {
    const checked = this.rows().findIndex((r) => this.isChecked(r.value));
    return (checked >= 0 ? checked : 0) === i || this.multiple();
  }

  protected onClick(e: Event, o: { option: unknown; value: unknown; disabled: boolean }, index: number): void {
    if (this.isDisabled() || o.disabled) return;
    const was = this.isChecked(o.value);
    let next: unknown;
    if (this.multiple()) {
      const cur = Array.isArray(this.model()) ? (this.model() as unknown[]) : [];
      if (was) {
        if (!this.allowEmpty() && cur.length <= 1) {
          this.optionClicked.emit({ originalEvent: e, option: o.option, index });
          return;
        }
        next = cur.filter((x) => !valuesEqual(x, o.value, this.dataKey()));
      } else next = [...cur, o.value];
    } else {
      if (was && !this.allowEmpty()) {
        this.optionClicked.emit({ originalEvent: e, option: o.option, index });
        return;
      }
      next = was ? null : o.value;
    }
    this.model.set(next);
    this.onModelChange(next);
    this.optionClicked.emit({ originalEvent: e, option: o.option, index });
    this.changed.emit({ originalEvent: e, value: next });
  }

  protected onKeydown(e: KeyboardEvent, index: number): void {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const buttons = Array.from(this.host.nativeElement.querySelectorAll<HTMLButtonElement>('button.tng-select-button__item'));
    for (let i = index + dir; i >= 0 && i < buttons.length; i += dir) {
      if (!buttons[i].disabled) {
        buttons[i].focus();
        return;
      }
    }
  }
}
