import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  ViewEncapsulation,
} from '@angular/core';
import { TngTextPipe } from '../i18n/i18n';

/**
 * Click-to-edit. Shows `<ng-container display>` until activated (click, Enter or Space), then shows
 * `<ng-container content>`. Bind `[(active)]` to control it; Escape or the close button deactivates.
 *
 * @example
 * ```html
 * <tng-inplace [(active)]="editing" [closable]="true">
 *   <span display>{{ title }}</span>
 *   <input content tngInputText [(ngModel)]="title" />
 * </tng-inplace>
 * ```
 */
@Component({
  selector: 'tng-inplace',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngTextPipe],
  host: { class: 'tng-inplace' },
  template: `
    @if (!active()) {
      <div
        class="tng-inplace__display"
        [class.tng-disabled]="disabled()"
        [attr.role]="disabled() ? null : 'button'"
        [attr.tabindex]="disabled() ? null : 0"
        [attr.aria-label]="ariaLabel() || null"
        (click)="activate($event)"
        (keydown.enter)="activate($event)"
        (keydown.space)="activate($event)"
      >
        <ng-content select="[display]" />
      </div>
    } @else {
      <div class="tng-inplace__content" (keydown.escape)="deactivate($event)">
        <ng-content select="[content]" />
        @if (closable()) {
          <button type="button" class="tng-inplace__close" [attr.aria-label]="closeLabel() | tngText: 'tng.inplace.closeLabel' : 'Close'" (click)="deactivate($event)">
            <svg viewBox="0 0 16 16" width="14" height="14"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
          </button>
        }
      </div>
    }
  `,
  styles: `
    .tng-inplace {
      display: inline-block;
      font-family: var(--tng-font);
      font-size: var(--tng-font-size);
      color: var(--tng-text);
    }
    .tng-inplace__display {
      display: inline-block;
      padding: 0.35rem 0.6rem;
      border-radius: var(--tng-radius-sm);
      border: 1px solid transparent;
      cursor: pointer;
      transition: background-color var(--tng-transition);
    }
    .tng-inplace__display:hover:not(.tng-disabled) {
      background: color-mix(in srgb, var(--tng-primary) 10%, transparent);
    }
    .tng-inplace__display:focus-visible {
      outline: none;
      border-color: var(--tng-primary);
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .tng-inplace__display.tng-disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
    .tng-inplace__content {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }
    .tng-inplace__close {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.75rem;
      height: 1.75rem;
      border: 0;
      border-radius: 50%;
      background: none;
      color: var(--tng-text-muted);
      cursor: pointer;
    }
    .tng-inplace__close:hover {
      background: var(--tng-surface-raised);
      color: var(--tng-text);
    }
    .tng-inplace__close:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    @media (prefers-reduced-motion: reduce) {
      .tng-inplace__display {
        transition: none;
      }
    }
  `,
})
export class TngInplace {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** Two-way flag that is true while the editing content is shown. */
  readonly active = model(false);
  /** Prevents switching to the editing content. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows a close button beside the content. */
  readonly closable = input(false, { transform: booleanAttribute });
  /** Accessible label of the close button. */
  readonly closeLabel = input('Close');
  /** Accessible name of the display trigger. */
  readonly ariaLabel = input<string>();

  /** Emits when the editing content is shown. */
  readonly activated = output<Event>();
  /** Emits when the display content is shown again. */
  readonly deactivated = output<Event>();

  protected activate(e: Event): void {
    if (this.disabled() || this.active()) return;
    e.preventDefault();
    this.active.set(true);
    this.activated.emit(e);
    // Move focus to the first editable control in the new content.
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLElement>('input, textarea, select, button, [tabindex]')?.focus(),
      { injector: this.injector },
    );
  }

  protected deactivate(e: Event): void {
    if (!this.active()) return;
    this.active.set(false);
    this.deactivated.emit(e);
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('.tng-inplace__display')?.focus(), { injector: this.injector });
  }
}
