import { ChangeDetectionStrategy, Component, ElementRef, inject, input, output, signal, ViewEncapsulation } from '@angular/core';
import { TngTextPipe, tngUid } from 'tesserang';
import { TngEmailMergeTag } from './email-model';

/**
 * A small button that opens a menu of merge tags and emits the value of the chosen tag.
 *
 * @example
 * ```html
 * <tng-email-merge-menu />
 * ```
 */
@Component({
  selector: 'tng-email-merge-menu',
  imports: [TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-eb-merge',
    '(document:pointerdown)': 'onDocPointer($event)',
    '(keydown)': 'onKey($event)',
  },
  template: `
    <button
      #trigger
      type="button"
      class="tng-eb-merge__btn"
      aria-haspopup="menu"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? uid : null"
      [attr.aria-label]="label() | tngText: 'tng.emailMergeMenu.label' : 'Insert merge tag'"
      [title]="label() | tngText: 'tng.emailMergeMenu.label' : 'Insert merge tag'"
      [disabled]="disabled()"
      (mousedown)="$event.preventDefault()"
      (click)="toggle()"
    >
      <span aria-hidden="true">{{ glyph }}</span>
    </button>
    @if (open()) {
      <div class="tng-eb-merge__menu" role="menu" [id]="uid" [attr.aria-label]="label() | tngText: 'tng.emailMergeMenu.label' : 'Insert merge tag'">
        @for (t of tags(); track t.value; let i = $index) {
          <button
            type="button"
            role="menuitem"
            class="tng-eb-merge__item"
            [class.is-active]="active() === i"
            [attr.tabindex]="active() === i ? 0 : -1"
            (mousedown)="$event.preventDefault()"
            (click)="pick(t)"
            (mouseenter)="active.set(i)"
          >
            <span>{{ t.label }}</span>
            <code>{{ t.value }}</code>
          </button>
        } @empty {
          <div class="tng-eb-merge__empty" role="none">{{ emptyLabel() | tngText: 'tng.emailMergeMenu.emptyLabel' : 'No merge tags available' }}</div>
        }
      </div>
    }
  `,
})
export class TngEmailMergeMenu {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly uid = tngUid('tng-eb-merge');
  protected readonly glyph = '{{ }}';

  /** Merge tags offered in the menu. */
  readonly tags = input<readonly TngEmailMergeTag[]>([]);
  /** Accessible name of the button and the menu. */
  readonly label = input('Insert merge tag');
  /** Text shown when there are no tags. */
  readonly emptyLabel = input('No merge tags available');
  /** Disables the button. */
  readonly disabled = input(false);
  /** Emits the placeholder text of the chosen tag. */
  readonly picked = output<string>();

  protected readonly open = signal(false);
  protected readonly active = signal(0);

  protected toggle(): void {
    if (this.open()) this.close(false);
    else {
      this.active.set(0);
      this.open.set(true);
      queueMicrotask(() => this.focusItem());
    }
  }

  private close(refocus: boolean): void {
    this.open.set(false);
    if (refocus) this.el.nativeElement.querySelector<HTMLElement>('.tng-eb-merge__btn')?.focus();
  }

  private focusItem(): void {
    this.el.nativeElement.querySelectorAll<HTMLElement>('.tng-eb-merge__item')[this.active()]?.focus();
  }

  protected pick(t: TngEmailMergeTag): void {
    this.picked.emit(t.value);
    this.close(false);
  }

  protected onDocPointer(e: Event): void {
    if (this.open() && !this.el.nativeElement.contains(e.target as Node)) this.open.set(false);
  }

  protected onKey(e: KeyboardEvent): void {
    const n = this.tags().length;
    if (e.key === 'Escape' && this.open()) {
      e.preventDefault();
      e.stopPropagation();
      this.close(true);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!this.open()) {
        this.toggle();
        return;
      }
      if (n) this.active.update((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n);
      this.focusItem();
    } else if ((e.key === 'Home' || e.key === 'End') && this.open() && n) {
      e.preventDefault();
      this.active.set(e.key === 'Home' ? 0 : n - 1);
      this.focusItem();
    } else if (e.key === 'Tab' && this.open()) {
      this.open.set(false);
    }
  }
}
