import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  model,
  output,
  ViewEncapsulation,
} from '@angular/core';
import { tngUid } from '../overlay/overlay';

/**
 * A titled section with an optional collapse toggle and room for header actions and a footer.
 *
 *     <tng-panel header="Details" [toggleable]="true" [(collapsed)]="c">
 *       <button tngPanelActions>...</button> body <div tngPanelFooter>...</div>
 *     </tng-panel>
 */
@Component({
  selector: 'tng-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './panel.scss',
  host: { class: 'tng-panel', '[class.tng-panel--collapsed]': 'collapsed()' },
  template: `
    <div class="tng-panel__header">
      <div class="tng-panel__title" [attr.id]="uid + '-t'" (click)="onTitleClick()">
        {{ header() }}<ng-content select="[tngPanelHeader]" />
      </div>
      <div class="tng-panel__actions"><ng-content select="[tngPanelActions]" /></div>
      @if (toggleable()) {
        <button
          type="button"
          class="tng-panel__toggle"
          [attr.aria-expanded]="!collapsed()"
          [attr.aria-controls]="uid + '-b'"
          [attr.aria-label]="collapsed() ? expandLabel() : collapseLabel()"
          (click)="toggle()"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </button>
      }
    </div>
    <div class="tng-panel__region" [attr.id]="uid + '-b'" role="region" [attr.aria-labelledby]="uid + '-t'">
      <div class="tng-panel__clip">
        <div class="tng-panel__body"><ng-content /></div>
        <div class="tng-panel__footer"><ng-content select="[tngPanelFooter]" /></div>
      </div>
    </div>
  `,
})
export class TngPanel {
  protected readonly uid = tngUid('tng-panel');

  readonly header = input('');
  /** Show the collapse button. */
  readonly toggleable = input(false, { transform: booleanAttribute });
  readonly collapsed = model(false);
  /** Clicking the title also toggles (needs `toggleable`). */
  readonly toggleOnTitleClick = input(false, { transform: booleanAttribute });
  readonly expandLabel = input('Expand');
  readonly collapseLabel = input('Collapse');
  readonly toggled = output<boolean>();

  toggle(): void {
    if (!this.toggleable()) return;
    this.collapsed.set(!this.collapsed());
    this.toggled.emit(this.collapsed());
  }

  protected onTitleClick(): void {
    if (this.toggleOnTitleClick()) this.toggle();
  }
}
