import {
  ApplicationRef,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  createComponent,
  Directive,
  effect,
  ElementRef,
  EnvironmentInjector,
  inject,
  input,
  OnDestroy,
  PLATFORM_ID,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { tngUid } from '../overlay/overlay';

export type TngTooltipPosition = 'top' | 'bottom' | 'left' | 'right';

/**
 * The floating bubble. Created by `tngTooltip`; not used directly.
 *
 * @example
 * ```html
 * <tng-tooltip-panel />
 * ```
 */
@Component({
  selector: 'tng-tooltip-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './tooltip.scss',
  host: {
    class: 'tng-tooltip',
    role: 'tooltip',
    '[id]': 'panelId()',
    '[class]': '"tng-tooltip tng-tooltip--" + placement() + (multiline() ? " tng-tooltip--multiline" : "") + (extraClass() ? " " + extraClass() : "")',
  },
  template: `{{ text() }}`,
})
export class TngTooltipPanel {
  /** The text shown in the tooltip. */
  readonly text = input('');
  /** The id of the tooltip element, referenced by the trigger for accessibility. */
  readonly panelId = input('');
  /** Side of the trigger the tooltip is placed on. */
  readonly placement = input<TngTooltipPosition>('top');
  /** Keeps line breaks of the text and aligns it to the start. */
  readonly multiline = input(false);
  /** Extra CSS class(es) on the bubble, for app specific looks. */
  readonly extraClass = input('');
}

/**
 * `<button tngTooltip="Save">` shows a short hint on hover and on keyboard focus, and links it
 * with aria-describedby. Escape or a press hides it.
 *
 * @example
 * ```html
 * <button tng-button tngTooltip="Shown above" tooltipPosition="top">Top</button>
 * ```
 */
@Directive({
  selector: '[tngTooltip]',
  host: {
    '(mouseenter)': 'schedule()',
    '(mouseleave)': 'hide()',
    '(focusin)': 'schedule()',
    '(focusout)': 'hide()',
    '(pointerdown)': 'hide()',
    '(keydown.escape)': 'hide()',
  },
})
export class TngTooltip implements OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly appRef = inject(ApplicationRef);
  private readonly envInjector = inject(EnvironmentInjector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** The hint text. An empty text shows nothing. */
  readonly text = input<string>('', { alias: 'tngTooltip' });
  /** Side of the trigger the tooltip is placed on: top (default), bottom, left or right. */
  readonly position = input<TngTooltipPosition>('top', { alias: 'tooltipPosition' });
  /** Milliseconds before showing. Default 250. */
  readonly showDelay = input(250, { alias: 'tooltipShowDelay' });
  /** Milliseconds to wait before hiding. Default 0. */
  readonly hideDelay = input(0, { alias: 'tooltipHideDelay' });
  /** Disables the tooltip so it never shows. */
  readonly disabled = input(false, { alias: 'tooltipDisabled' });

  /** Keeps the line breaks (`\n`) of the text and aligns the text to the start, for a short list of facts. */
  readonly multiline = input(false, { alias: 'tooltipMultiline', transform: booleanAttribute });
  /** Extra CSS class(es) added to the bubble (it lives under the page body, so style it with a global rule such as `.my-tip.tng-tooltip`). */
  readonly tooltipClass = input('');

  private ref: ComponentRef<TngTooltipPanel> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly id = tngUid('tng-tooltip');
  private prevDescribedBy: string | null = null;
  private detach: (() => void) | null = null;

  constructor() {
    effect(() => {
      const text = this.text();
      if (this.disabled() || !text) this.hide();
      else this.ref?.setInput('text', text);
      this.ref?.setInput('multiline', this.multiline());
      this.ref?.setInput('extraClass', this.tooltipClass());
    });
  }

  protected schedule(): void {
    if (!this.browser || this.disabled() || !this.text()) return;
    this.clearTimer();
    if (this.ref) return;
    this.timer = setTimeout(() => this.show(), this.showDelay());
  }

  protected hide(): void {
    this.clearTimer();
    if (!this.ref) return;
    const delay = this.hideDelay();
    if (delay > 0) this.timer = setTimeout(() => this.destroy(), delay);
    else this.destroy();
  }

  private show(): void {
    this.timer = null;
    if (this.ref || !this.text()) return;
    const host = this.el.nativeElement;
    const ref = createComponent(TngTooltipPanel, { environmentInjector: this.envInjector });
    ref.setInput('text', this.text());
    ref.setInput('panelId', this.id);
    ref.setInput('placement', this.position());
    ref.setInput('multiline', this.multiline());
    ref.setInput('extraClass', this.tooltipClass());
    this.appRef.attachView(ref.hostView);
    const panel = ref.location.nativeElement as HTMLElement;
    panel.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;';
    this.doc.body.appendChild(panel);
    ref.changeDetectorRef.detectChanges();
    this.ref = ref;
    this.place(panel);
    panel.style.visibility = '';

    this.prevDescribedBy = host.getAttribute('aria-describedby');
    host.setAttribute('aria-describedby', this.prevDescribedBy ? `${this.prevDescribedBy} ${this.id}` : this.id);

    const win = this.doc.defaultView!;
    const onScroll = () => this.hide();
    win.addEventListener('scroll', onScroll, true);
    win.addEventListener('resize', onScroll);
    this.detach = () => {
      win.removeEventListener('scroll', onScroll, true);
      win.removeEventListener('resize', onScroll);
    };
  }

  private place(panel: HTMLElement): void {
    const o = this.el.nativeElement.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    const win = this.doc.defaultView!;
    const gap = 8;
    let side = this.position();
    const room = {
      top: o.top - p.height - gap >= 0,
      bottom: o.bottom + p.height + gap <= win.innerHeight,
      left: o.left - p.width - gap >= 0,
      right: o.right + p.width + gap <= win.innerWidth,
    };
    const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;
    if (!room[side] && room[opposite[side]]) side = opposite[side];
    let top: number;
    let left: number;
    if (side === 'top' || side === 'bottom') {
      top = side === 'top' ? o.top - p.height - gap : o.bottom + gap;
      left = o.left + o.width / 2 - p.width / 2;
    } else {
      left = side === 'left' ? o.left - p.width - gap : o.right + gap;
      top = o.top + o.height / 2 - p.height / 2;
    }
    const clampedLeft = Math.max(4, Math.min(left, win.innerWidth - p.width - 4));
    const clampedTop = Math.max(4, Math.min(top, win.innerHeight - p.height - 4));
    // Keep the arrow on the anchor even when the bubble is pushed into the viewport.
    panel.style.setProperty('--tng-tip-shift-x', `${Math.round(left - clampedLeft)}px`);
    panel.style.setProperty('--tng-tip-shift-y', `${Math.round(top - clampedTop)}px`);
    panel.style.transform = `translate(${Math.round(clampedLeft)}px, ${Math.round(clampedTop)}px)`;
    this.ref?.setInput('placement', side);
    this.ref?.changeDetectorRef.detectChanges();
  }

  private clearTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private destroy(): void {
    this.timer = null;
    this.detach?.();
    this.detach = null;
    const ref = this.ref;
    this.ref = null;
    if (!ref) return;
    this.appRef.detachView(ref.hostView);
    ref.destroy();
    const host = this.el.nativeElement;
    if (this.prevDescribedBy) host.setAttribute('aria-describedby', this.prevDescribedBy);
    else host.removeAttribute('aria-describedby');
    this.prevDescribedBy = null;
  }

  ngOnDestroy(): void {
    this.clearTimer();
    this.destroy();
  }
}
