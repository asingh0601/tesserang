import { booleanAttribute, ChangeDetectionStrategy, Component, input, model, output, ViewEncapsulation } from '@angular/core';
import { tngUid } from '../overlay/overlay';

/**
 * A grouped section with a legend. With `toggleable` the legend becomes a button that collapses the content.
 * Bind `[(collapsed)]` to control it. Project a custom legend with `<ng-container legend>`.
 */
@Component({
  selector: 'tng-fieldset',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-fieldset', '[class.tng-fieldset--collapsed]': 'collapsed()', '[class.tng-fieldset--toggleable]': 'toggleable()' },
  template: `
    <fieldset class="tng-fieldset__box">
      <legend class="tng-fieldset__legend">
        @if (toggleable()) {
          <button
            type="button"
            class="tng-fieldset__toggle"
            [attr.aria-expanded]="!collapsed()"
            [attr.aria-controls]="bodyId"
            (click)="toggle($event)"
          >
            <svg class="tng-fieldset__chevron" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
            <span>{{ legend() }}<ng-content select="[legend]" /></span>
          </button>
        } @else {
          <span class="tng-fieldset__title">{{ legend() }}<ng-content select="[legend]" /></span>
        }
      </legend>
      <div class="tng-fieldset__body" [id]="bodyId" [class.tng-fieldset__body--hidden]="collapsed()" [attr.hidden]="collapsed() ? '' : null">
        <div class="tng-fieldset__content"><ng-content /></div>
      </div>
    </fieldset>
  `,
  styles: `
    .tng-fieldset {
      display: block;
      color: var(--tng-text);
      font-family: var(--tng-font);
      font-size: var(--tng-font-size);
    }
    .tng-fieldset__box {
      margin: 0;
      min-width: 0;
      padding: 0 1rem 1rem;
      border: 1px solid var(--tng-border);
      border-radius: var(--tng-radius);
      background: var(--tng-surface);
    }
    .tng-fieldset--collapsed .tng-fieldset__box {
      padding-bottom: 0;
    }
    .tng-fieldset__legend {
      padding: 0 0.5rem;
      font-weight: 600;
    }
    .tng-fieldset__toggle {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.15rem 0.35rem;
      margin: 0 -0.35rem;
      font: inherit;
      font-weight: 600;
      color: inherit;
      background: none;
      border: 0;
      border-radius: var(--tng-radius-sm);
      cursor: pointer;
    }
    .tng-fieldset__toggle:hover {
      color: var(--tng-primary);
    }
    .tng-fieldset__toggle:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .tng-fieldset__chevron {
      transition: transform var(--tng-transition);
    }
    .tng-fieldset--collapsed .tng-fieldset__chevron {
      transform: rotate(-90deg);
    }
    .tng-fieldset__body--hidden {
      display: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .tng-fieldset__chevron {
        transition: none;
      }
    }
  `,
})
export class TngFieldset {
  readonly legend = input('');
  readonly toggleable = input(false, { transform: booleanAttribute });
  readonly collapsed = model(false);

  /** Fires after the user expands or collapses the section. */
  readonly toggled = output<{ originalEvent: Event; collapsed: boolean }>();

  protected readonly bodyId = tngUid('tng-fieldset-body');

  protected toggle(e: Event): void {
    this.collapsed.update((c) => !c);
    this.toggled.emit({ originalEvent: e, collapsed: this.collapsed() });
  }
}
