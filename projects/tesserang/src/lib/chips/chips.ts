import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  numberAttribute,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngTextPipe } from '../i18n/i18n';

export interface TngChipsChange {
  originalEvent: Event | null;
  value: string[];
}

/**
 * Free text multi value entry. Type and press Enter (or the `separator` character) to add a chip, Backspace on an
 * empty box removes the last one, paste splits on the separator and line breaks. The model is a `string[]`.
 *
 * @example
 * ```html
 * <tng-chips [(ngModel)]="tags" placeholder="Add a tag and press Enter" />
 * ```
 */
@Component({
  selector: 'tng-chips',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngTextPipe],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngChips), multi: true }],
  host: {
    class: 'tng-chips',
    '[class.tng-focus]': 'focused()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-filled]': 'value().length > 0',
    '(click)': 'focus()',
  },
  template: `
    <ul class="tng-chips__list" role="list" [attr.aria-label]="ariaLabel() || null">
      @for (chip of value(); track $index; let i = $index) {
        <li class="tng-chips__chip" role="listitem">
          <span class="tng-chips__text">{{ chip }}</span>
          @if (!isDisabled() && !readonly()) {
            <button type="button" class="tng-chips__remove" tabindex="-1" [attr.aria-label]="(removeLabel() | tngText: 'tng.chips.removeLabel' : 'Remove') + ' ' + chip" (click)="remove(i, $event)">
              <svg viewBox="0 0 16 16" width="10" height="10"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" /></svg>
            </button>
          }
        </li>
      }
      <li class="tng-chips__entry" role="presentation">
        <input
          #input
          type="text"
          class="tng-chips__input"
          autocomplete="off"
          [attr.id]="inputId() || null"
          [attr.placeholder]="value().length ? null : placeholder() || null"
          [attr.aria-label]="ariaLabel() || null"
          [disabled]="isDisabled()"
          [readOnly]="readonly() || atMax()"
          [value]="draft()"
          (input)="draft.set($any($event.target).value)"
          (keydown)="onKey($event)"
          (paste)="onPaste($event)"
          (focus)="focused.set(true)"
          (blur)="onBlur()"
        />
      </li>
    </ul>
    @if (showClear() && value().length && !isDisabled() && !readonly()) {
      <button type="button" class="tng-chips__clear" [attr.aria-label]="clearLabel() | tngText: 'tng.chips.clearLabel' : 'Clear all'" (click)="clear($event)">
        <svg viewBox="0 0 16 16" width="12" height="12"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
      </button>
    }
  `,
  styles: `
    .tng-chips {
      display: inline-flex;
      align-items: flex-start;
      box-sizing: border-box;
      min-width: 14rem;
      max-width: 100%;
      min-height: var(--tng-control-height);
      padding: 0.25rem 0.5rem;
      gap: 0.5rem;
      background: var(--tng-surface);
      color: var(--tng-text);
      border: 1px solid var(--tng-border-strong);
      border-radius: var(--tng-radius);
      font-family: var(--tng-font);
      font-size: var(--tng-font-size);
      cursor: text;
      transition: border-color var(--tng-transition), box-shadow var(--tng-transition);
    }
    .tng-chips.tng-fluid {
      display: flex;
      width: 100%;
    }
    .tng-chips:hover:not(.tng-disabled) {
      border-color: var(--tng-primary);
    }
    .tng-chips.tng-focus {
      border-color: var(--tng-primary);
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .tng-chips.tng-invalid {
      border-color: var(--tng-danger);
    }
    .tng-chips.tng-disabled {
      opacity: 0.55;
      cursor: not-allowed;
      background: var(--tng-surface-raised);
    }
    .tng-chips__list {
      display: flex;
      flex: 1 1 auto;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.3rem;
      min-width: 0;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .tng-chips__chip {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      max-width: 100%;
      padding: 0.15rem 0.2rem 0.15rem 0.6rem;
      border-radius: 999px;
      background: color-mix(in srgb, var(--tng-primary) 14%, var(--tng-surface));
      color: var(--tng-text);
      font-size: 0.875rem;
    }
    .tng-chips__text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .tng-chips__remove,
    .tng-chips__clear {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
      width: 1.25rem;
      height: 1.25rem;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: none;
      color: var(--tng-text-muted);
      cursor: pointer;
    }
    .tng-chips__remove:hover,
    .tng-chips__clear:hover {
      color: var(--tng-danger);
      background: color-mix(in srgb, var(--tng-danger) 12%, transparent);
    }
    .tng-chips__clear {
      margin-top: 0.4rem;
    }
    .tng-chips__clear:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .tng-chips__entry {
      flex: 1 1 6rem;
      min-width: 6rem;
    }
    .tng-chips__input {
      width: 100%;
      min-height: 1.875rem;
      padding: 0;
      border: 0;
      outline: none;
      background: none;
      color: inherit;
      font: inherit;
    }
    .tng-chips__input::placeholder {
      color: var(--tng-text-muted);
    }
    @media (prefers-reduced-motion: reduce) {
      .tng-chips {
        transition: none;
      }
    }
  `,
})
export class TngChips implements ControlValueAccessor {
  private readonly inputEl = viewChild.required<ElementRef<HTMLInputElement>>('input');

  /** Character that ends a chip while typing and splits pasted text. Empty for Enter only. */
  readonly separator = input(',');
  /** Maximum number of chips; entry stops when reached. */
  readonly max = input<number | null, unknown>(null, { transform: (v) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)) });
  /** Allows the same text to be added more than once. */
  readonly allowDuplicate = input(false, { transform: booleanAttribute });
  /** Turns the text left in the box into a chip when focus leaves. */
  readonly addOnBlur = input(false, { transform: booleanAttribute });
  /** Hint text shown while the field is empty. */
  readonly placeholder = input<string | null | undefined>();
  /** Shows a button that clears the current value. */
  readonly showClear = input(false, { transform: booleanAttribute });
  /** Accessible text of the clear button. */
  readonly clearLabel = input('Clear all');
  /** Accessible text of the remove button. */
  readonly removeLabel = input('Remove');
  /** Shows the chips without letting the user add or remove them. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Makes the control fill the width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** The id set on the inner input, so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** Accessible name for assistive technology when there is no visible label. */
  readonly ariaLabel = input<string | undefined>();

  /** Emits the new list of chips whenever it changes. */
  readonly changed = output<TngChipsChange>();
  /** Emits the text of a chip when the user adds it. */
  readonly added = output<string>();
  /** Emits the text of a chip when the user removes it. */
  readonly removed = output<string>();

  protected readonly value = signal<string[]>([]);
  protected readonly draft = signal('');
  protected readonly focused = signal(false);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly atMax = computed(() => this.max() !== null && this.value().length >= this.max()!);

  private onModelChange: (v: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  focus(): void {
    this.inputEl().nativeElement.focus();
  }

  private commit(next: string[], e: Event | null): void {
    this.value.set(next);
    this.onModelChange(next);
    this.changed.emit({ originalEvent: e, value: next });
  }

  /** Adds one or more entries; returns true when at least one was added. */
  private addMany(texts: string[], e: Event | null): boolean {
    const cur = [...this.value()];
    const added: string[] = [];
    for (const raw of texts) {
      const t = raw.trim();
      if (!t) continue;
      if (this.max() !== null && cur.length >= this.max()!) break;
      if (!this.allowDuplicate() && cur.includes(t)) continue;
      cur.push(t);
      added.push(t);
    }
    if (!added.length) return false;
    this.commit(cur, e);
    added.forEach((a) => this.added.emit(a));
    return true;
  }

  protected onKey(e: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    const sep = this.separator();
    if (e.key === 'Enter') {
      e.preventDefault();
      if (this.addMany([this.draft()], e) || !this.draft().trim()) this.draft.set('');
    } else if (sep && e.key === sep) {
      e.preventDefault();
      if (this.addMany([this.draft()], e) || !this.draft().trim()) this.draft.set('');
    } else if (e.key === 'Backspace' && !this.draft() && this.value().length) {
      this.remove(this.value().length - 1, e);
    }
  }

  protected onPaste(e: ClipboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    const text = e.clipboardData?.getData('text') ?? '';
    const sep = this.separator();
    const parts = text.split(sep ? new RegExp(`[${sep.replace(/[\\\]^-]/g, '\\$&')}\\r\\n\\t]`) : /[\r\n\t]/);
    if (parts.length < 2) return; // a single piece pastes into the box as usual
    e.preventDefault();
    this.addMany(parts, e);
  }

  protected onBlur(): void {
    this.focused.set(false);
    if (this.addOnBlur() && this.draft().trim() && !this.isDisabled() && !this.readonly()) {
      this.addMany([this.draft()], null);
      this.draft.set('');
    }
    this.onTouched();
  }

  protected remove(index: number, e: Event): void {
    if (this.isDisabled() || this.readonly()) return;
    e.stopPropagation();
    const cur = [...this.value()];
    const [gone] = cur.splice(index, 1);
    this.commit(cur, e);
    this.removed.emit(gone);
    this.focus();
  }

  protected clear(e: Event): void {
    e.stopPropagation();
    this.commit([], e);
    this.focus();
  }

  writeValue(v: unknown): void {
    this.value.set(Array.isArray(v) ? v.map(String) : []);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
}
