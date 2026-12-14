import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, PLATFORM_ID, signal, ViewEncapsulation } from '@angular/core';
import { TngIcon } from './icon';
import { TngTextPipe } from '../i18n/i18n';

/**
 * A button that puts the page (or one element) in full screen and back. It hides itself where the Fullscreen API is missing (iPhone Safari).
 *
 * @example
 * ```html
 * <tng-header><div end><tng-fullscreen-toggle /></div></tng-header>
 * ```
 */
@Component({
  selector: 'tng-fullscreen-toggle',
  imports: [TngIcon, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-fullscreen-toggle', '[hidden]': '!supported()' },
  template: `
    @let lbl = (active() ? (exitLabel() | tngText: 'tng.fullscreenToggle.exitLabel' : 'Exit full screen') : (enterLabel() | tngText: 'tng.fullscreenToggle.enterLabel' : 'Enter full screen'));
    <button type="button" class="tng-iconbtn" [attr.aria-pressed]="active()" [attr.aria-label]="lbl" [attr.title]="lbl" (click)="toggle()">
      <tng-icon [name]="active() ? 'minimize' : 'maximize'" />
    </button>
  `,
})
export class TngFullscreenToggle {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** The element to put in full screen. Default: the whole page. */
  readonly target = input<HTMLElement | null>(null);
  /** Accessible name while not in full screen. */
  readonly enterLabel = input('Enter full screen');
  /** Accessible name while in full screen. */
  readonly exitLabel = input('Exit full screen');
  /** Emits true when full screen starts and false when it ends (also when the person presses Escape). */
  readonly changed = output<boolean>();

  /** True while something is in full screen. */
  readonly active = signal(false);
  /** False when the browser has no Fullscreen API. */
  protected readonly supported = signal(this.browser && !!this.doc.documentElement.requestFullscreen);


  constructor() {
    if (!this.browser) return;
    const on = (): void => {
      const now = !!this.doc.fullscreenElement;
      if (now !== this.active()) {
        this.active.set(now);
        this.changed.emit(now);
      }
    };
    this.doc.addEventListener('fullscreenchange', on);
    inject(DestroyRef).onDestroy(() => this.doc.removeEventListener('fullscreenchange', on));
    on();
  }

  toggle(): void {
    if (this.doc.fullscreenElement) void this.doc.exitFullscreen();
    else void (this.target() ?? this.doc.documentElement).requestFullscreen?.();
  }
}
