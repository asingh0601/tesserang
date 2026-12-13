import { ChangeDetectionStrategy, Component, ElementRef, inject, input, ViewEncapsulation } from '@angular/core';

/**
 * A row of controls in three slots. Left and Right move focus between the buttons and links inside,
 * Home and End jump to the first and last; Tab still reaches everything.
 *
 *     <tng-toolbar><button tngToolbarStart>New</button><span tngToolbarCenter>Title</span><button tngToolbarEnd>Save</button></tng-toolbar>
 *
 * @example
 * ```html
 * <tng-toolbar ariaLabel="Document actions">
 *   <button tng-button size="sm" tngToolbarStart>New</button>
 *   <strong tngToolbarCenter>Quarterly report</strong>
 *   <button tng-button size="sm" tngToolbarEnd>Save</button>
 * </tng-toolbar>
 * ```
 */
@Component({
  selector: 'tng-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './toolbar.scss',
  host: {
    class: 'tng-toolbar',
    role: 'toolbar',
    '[attr.aria-label]': 'ariaLabel() || null',
    '(keydown)': 'onKey($event)',
  },
  template: `
    <div class="tng-toolbar__start"><ng-content select="[tngToolbarStart]" /><ng-content /></div>
    <div class="tng-toolbar__center"><ng-content select="[tngToolbarCenter]" /></div>
    <div class="tng-toolbar__end"><ng-content select="[tngToolbarEnd]" /></div>
  `,
})
export class TngToolbar {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Accessible name of the toolbar. */
  readonly ariaLabel = input<string>();

  protected onKey(e: KeyboardEvent): void {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const t = e.target as HTMLElement;
    // Leave text fields alone: their caret keys are theirs.
    if (t.matches('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
    const els = Array.from(
      this.host.nativeElement.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], [role=button]:not([aria-disabled=true])'),
    );
    const i = els.indexOf(t.closest<HTMLElement>('button, a[href], [role=button]') as HTMLElement);
    if (i < 0) return;
    let n = i;
    if (e.key === 'ArrowRight') n = (i + 1) % els.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + els.length) % els.length;
    else if (e.key === 'Home') n = 0;
    else n = els.length - 1;
    e.preventDefault();
    els[n].focus();
  }
}
