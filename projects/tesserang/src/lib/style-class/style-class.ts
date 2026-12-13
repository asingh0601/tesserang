import {
  booleanAttribute,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  output,
  PLATFORM_ID,
  Renderer2,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';

const tokens = (s: string | undefined | null): string[] => (s ?? '').split(/\s+/).filter(Boolean);

/**
 * A small declarative class toggle. On an event (click by default) it toggles or adds and removes CSS classes on a
 * target element, with optional enter and leave classes and animation hooks.
 *
 *     <button tngStyleClass selector="@next" toggleClass="is-open">Toggle</button>
 *     <div>...</div>
 *
 * Two modes: `toggleClass` flips classes on every event. `enterClass` / `leaveClass` track a shown state instead:
 * showing adds `enterClass` and removes `leaveClass`; hiding plays `leaveActiveClass`, then adds `leaveClass` and
 * removes `enterClass`. Animation classes (`enterActiveClass`, `leaveActiveClass`) stay on the target until its
 * animation or transition ends, and are skipped when the visitor prefers reduced motion.
 *
 * @example
 * ```html
 * <button tng-button tngStyleClass selector="@next" toggleClass="highlight">Toggle highlight</button>
 * ```
 */
@Directive({
  selector: '[tngStyleClass]',
  exportAs: 'tngStyleClass',
})
export class TngStyleClass {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly renderer = inject(Renderer2);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Which element to change: `@next`, `@prev`, `@parent`, `@grandparent`, `@self` or a CSS selector. */
  readonly selector = input<string>('@next');
  /** An element to change; wins over `selector`. */
  readonly target = input<HTMLElement | ElementRef<HTMLElement> | null | undefined>();
  /** Classes (space separated) toggled on the target on every event. */
  readonly toggleClass = input<string>();
  /** Classes added when the target is shown (removed when it is hidden). */
  readonly enterClass = input<string>();
  /** Classes added when the target is hidden (removed when it is shown). */
  readonly leaveClass = input<string>();
  /** Classes present only while the show animation or transition runs. */
  readonly enterActiveClass = input<string>();
  /** Classes present only while the hide animation or transition runs, before `leaveClass` is applied. */
  readonly leaveActiveClass = input<string>();
  /** Reverts the change when the visitor clicks anywhere outside the host and the target. */
  readonly hideOnOutsideClick = input(false, { transform: booleanAttribute });
  /** The DOM event on the host that triggers the change. */
  readonly event = input<string>('click');
  /** Starts in the shown state (for enter and leave classes). */
  readonly initiallyShown = input(false, { transform: booleanAttribute });

  /** The target was shown (enter classes applied). */
  readonly entered = output<HTMLElement>();
  /** The target was hidden (leave classes applied). */
  readonly left = output<HTMLElement>();

  private shown = false;
  private stopOutside: (() => void) | null = null;
  private stopAnim: (() => void) | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => {
      this.stopOutside?.();
      this.stopAnim?.();
    });

    effect((onCleanup) => {
      const name = this.event();
      if (!this.browser || !name) return;
      const off = this.renderer.listen(this.host, name, (e: Event) => this.onEvent(e));
      onCleanup(off);
    });
  }

  /** True while the target counts as shown (enter and leave mode) or has the first toggle class (toggle mode). */
  isActive(): boolean {
    this.init();
    if (this.usesEnterLeave()) return this.shown;
    const first = tokens(this.toggleClass())[0];
    const t = this.resolveTarget();
    return !!first && !!t && t.classList.contains(first);
  }

  /** Applies the show state to the target. */
  show(): void {
    this.init();
    const t = this.resolveTarget();
    if (!t) return;
    if (this.usesEnterLeave()) this.enter(t);
    else this.setToggle(t, true);
    this.watchOutside(t);
  }

  /** Applies the hide state to the target. */
  hide(): void {
    this.init();
    const t = this.resolveTarget();
    if (!t) return;
    if (this.usesEnterLeave()) this.leave(t);
    else this.setToggle(t, false);
    this.stopOutside?.();
    this.stopOutside = null;
  }

  /** Flips between shown and hidden. */
  toggle(): void {
    if (this.isActive()) this.hide();
    else this.show();
  }

  private onEvent(e: Event): void {
    // a link or submit button used as the trigger should not also navigate or submit
    if (e.type === 'click' && (this.host.tagName === 'A' || this.host.getAttribute('type') === 'submit')) e.preventDefault();
    this.toggle();
  }

  private initialApplied = false;
  private init(): void {
    if (this.initialApplied) return;
    this.initialApplied = true;
    this.shown = this.initiallyShown();
  }

  private usesEnterLeave(): boolean {
    return !!(this.enterClass() || this.leaveClass() || this.enterActiveClass() || this.leaveActiveClass());
  }

  private resolveTarget(): HTMLElement | null {
    const explicit = this.target();
    if (explicit) return explicit instanceof ElementRef ? explicit.nativeElement : explicit;
    const sel = (this.selector() ?? '').trim();
    switch (sel) {
      case '':
      case '@self':
        return this.host;
      case '@next':
        return this.host.nextElementSibling as HTMLElement | null;
      case '@prev':
        return this.host.previousElementSibling as HTMLElement | null;
      case '@parent':
        return this.host.parentElement;
      case '@grandparent':
        return this.host.parentElement?.parentElement ?? null;
    }
    try {
      return this.doc.querySelector<HTMLElement>(sel);
    } catch {
      return null; // an invalid selector must not break the page
    }
  }

  private setToggle(t: HTMLElement, on: boolean): void {
    for (const c of tokens(this.toggleClass())) t.classList.toggle(c, on);
  }

  private enter(t: HTMLElement): void {
    this.stopAnim?.();
    this.shown = true;
    t.classList.remove(...tokens(this.leaveClass()), ...tokens(this.leaveActiveClass()));
    t.classList.add(...tokens(this.enterClass()));
    this.play(t, this.enterActiveClass(), () => this.entered.emit(t));
  }

  private leave(t: HTMLElement): void {
    this.stopAnim?.();
    this.shown = false;
    t.classList.remove(...tokens(this.enterActiveClass()));
    this.play(t, this.leaveActiveClass(), () => {
      t.classList.remove(...tokens(this.enterClass()));
      t.classList.add(...tokens(this.leaveClass()));
      this.left.emit(t);
    });
  }

  /** Adds the active classes, waits for the animation or transition to end, removes them, then calls `done`. */
  private play(t: HTMLElement, active: string | undefined, done: () => void): void {
    const cls = tokens(active);
    if (!cls.length || !this.browser || this.reducedMotion() || !this.hasMotion(t, cls)) {
      done();
      return;
    }
    t.classList.add(...cls);
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      t.removeEventListener('animationend', onEnd);
      t.removeEventListener('transitionend', onEnd);
      clearTimeout(timer);
      this.stopAnim = null;
      t.classList.remove(...cls);
      done();
    };
    const onEnd = (e: Event) => {
      if (e.target === t) finish();
    };
    t.addEventListener('animationend', onEnd);
    t.addEventListener('transitionend', onEnd);
    const timer = setTimeout(finish, this.maxDuration(t) + 50);
    this.stopAnim = () => {
      finished = true;
      t.removeEventListener('animationend', onEnd);
      t.removeEventListener('transitionend', onEnd);
      clearTimeout(timer);
      t.classList.remove(...cls);
    };
  }

  private reducedMotion(): boolean {
    return !!this.doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }

  /** The longest animation or transition (delay plus duration) the classes would start, in ms. */
  private maxDuration(t: HTMLElement): number {
    const win = this.doc.defaultView;
    if (!win) return 0;
    const cs = win.getComputedStyle(t);
    const ms = (v: string) =>
      v.split(',').map((x) => (x.trim().endsWith('ms') ? parseFloat(x) : parseFloat(x) * 1000) || 0);
    const longest = (d: string, delay: string) => {
      const durs = ms(d);
      const dels = ms(delay);
      return Math.max(0, ...durs.map((x, i) => x + (dels[i % dels.length] ?? 0)));
    };
    return Math.max(
      longest(cs.transitionDuration, cs.transitionDelay),
      longest(cs.animationDuration, cs.animationDelay),
    );
  }

  private hasMotion(t: HTMLElement, cls: string[]): boolean {
    t.classList.add(...cls);
    const d = this.maxDuration(t);
    t.classList.remove(...cls);
    return d > 0;
  }

  private watchOutside(t: HTMLElement): void {
    this.stopOutside?.();
    this.stopOutside = null;
    if (!this.hideOnOutsideClick() || !this.browser) return;
    const handler = (e: Event) => {
      const n = e.target as Node | null;
      if (n && (this.host.contains(n) || t.contains(n))) return;
      this.hide();
    };
    // wait one turn so the click that opened it does not close it again
    const timer = setTimeout(() => {
      this.doc.addEventListener('click', handler);
      this.stopOutside = () => this.doc.removeEventListener('click', handler);
    });
    this.stopOutside = () => clearTimeout(timer);
  }
}
