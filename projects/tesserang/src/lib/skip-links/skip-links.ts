import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, Injector, input, output, PLATFORM_ID, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';

/** Translation keys of the built-in link texts, by their English text. */
const SKIP_LABEL_KEYS: Readonly<Record<string, string>> = {
  'Skip to main content': 'tng.skipLinks.skipToMain',
  'Skip to navigation': 'tng.skipLinks.skipToNavigation',
  'Skip to search': 'tng.skipLinks.skipToSearch',
  'Skip to content': 'tng.skipLinks.skipToContent',
};

/** One skip link: the words shown and where it jumps to. */
export interface TngSkipLink {
  /** The link text, for example `Skip to main content`. */
  label: string;
  /** An element id (`main-content`), or a CSS selector (`#main`, `main`, `.tng-docs__content`). The id is tried first. */
  target: string;
}

/** What {@link TngSkipLinks} emits after a link was used. */
export interface TngSkipResult {
  /** The link that was used. */
  link: TngSkipLink;
  /** False when no element matched the target, so focus did not move. */
  found: boolean;
}

/** Skip links for a page built with `tng-app-shell`: its main area, the sidebar navigation and the search box. */
export const TNG_SKIP_LINKS_SHELL: readonly TngSkipLink[] = [
  { label: 'Skip to main content', target: '.tng-shell__main' },
  { label: 'Skip to navigation', target: '.tng-nav' },
  { label: 'Skip to search', target: '.tng-search input' },
];

/** Skip links for a page built with `tng-docs-layout`: the article and the navigation tree. */
export const TNG_SKIP_LINKS_DOCS: readonly TngSkipLink[] = [
  { label: 'Skip to content', target: '.tng-docs__content' },
  { label: 'Skip to navigation', target: '.tng-docs__nav' },
];

/** Finds the element a skip link points to: by id first, then as a CSS selector. Null when nothing matches or the selector is invalid. */
export function tngFindSkipTarget(doc: Document, target: string): HTMLElement | null {
  const t = (target ?? '').trim();
  if (!t) return null;
  const byId = doc.getElementById(t.startsWith('#') ? t.slice(1) : t);
  if (byId) return byId;
  try {
    return doc.querySelector<HTMLElement>(t);
  } catch {
    return null;
  }
}

/**
 * Moves focus to an element and scrolls it into view. An element that is not focusable gets `tabindex="-1"` until it loses focus again,
 * so a heading or a region can take focus without joining the tab order. Returns false when the element cannot take focus.
 */
export function tngFocusElement(el: HTMLElement): boolean {
  const added = !el.hasAttribute('tabindex') && !el.matches('a[href], button, input, select, textarea, summary, [contenteditable="true"]');
  if (added) {
    el.setAttribute('tabindex', '-1');
    el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true });
  }
  el.focus();
  if (el.ownerDocument.activeElement !== el) {
    if (added) el.removeAttribute('tabindex');
    return false;
  }
  el.scrollIntoView?.({ block: 'start' });
  return true;
}

/**
 * Links that are hidden until a keyboard user tabs to them, then jump straight to a part of the page (main content, navigation, search).
 * Put it first in the page so it is the first thing Tab reaches. A link whose target is not on the page is left out. Moving focus works
 * even with a `<base href>`, because the click is handled instead of following the `#hash`.
 *
 * @example
 * ```html
 * <tng-skip-links [links]="[
 *   { label: 'Skip to main content', target: 'main-content' },
 *   { label: 'Skip to navigation', target: '.tng-nav' }
 * ]" />
 * <tng-app-shell>...</tng-app-shell>
 * ```
 */
@Component({
  selector: 'tng-skip-links',
  imports: [TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './skip-links.scss',
  host: { class: 'tng-skip', '(focusin)': 'refresh()' },
  template: `
    <nav class="tng-skip__nav" [attr.aria-label]="ariaLabel() | tngText: 'tng.skipLinks.ariaLabel' : 'Skip links'">
      <ul class="tng-skip__list">
        @for (link of shown(); track link.target) {
          <li>
            <a class="tng-skip__link" [attr.href]="hrefOf(link)" (click)="go($event, link)">{{ labelOf(link) }}</a>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class TngSkipLinks {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly injector = inject(Injector);
  private readonly i18n = inject(TngI18n);

  /** The links, in tab order. Defaults to one link to the page's `main` element. */
  readonly links = input<readonly TngSkipLink[]>([{ label: 'Skip to main content', target: 'main' }]);
  /** Accessible name of the link group. */
  readonly ariaLabel = input('Skip links');
  /** Leave out links whose target is not on the page when the links get focus. */
  readonly hideMissing = input(true);

  /** Emits after a link was used, with the link and whether its target was found. */
  readonly skipped = output<TngSkipResult>();

  private readonly missing = signal<ReadonlySet<string>>(new Set());
  protected readonly shown = computed(() => {
    const miss = this.missing();
    return this.hideMissing() ? this.links().filter((l) => !miss.has(l.target)) : this.links();
  });

  constructor() {
    afterNextRender(() => this.refresh(), { injector: this.injector });
  }

  /** Looks at the page again and hides the links whose target is gone. Runs when the links get focus. */
  refresh(): void {
    if (!this.browser) return;
    const miss = new Set<string>();
    for (const l of this.links()) if (!tngFindSkipTarget(this.doc, l.target)) miss.add(l.target);
    const cur = this.missing();
    if (miss.size !== cur.size || [...miss].some((m) => !cur.has(m))) this.missing.set(miss);
  }

  protected labelOf(link: TngSkipLink): string {
    const key = Object.hasOwn(SKIP_LABEL_KEYS, link.label) ? SKIP_LABEL_KEYS[link.label] : undefined;
    return key ? tngText(this.i18n, key, undefined, link.label) : link.label;
  }

  protected hrefOf(link: TngSkipLink): string {
    const m = /^#?([\w-]+)$/.exec(link.target.trim());
    return m ? '#' + m[1] : '#';
  }

  protected go(e: Event, link: TngSkipLink): void {
    e.preventDefault();
    const el = this.browser ? tngFindSkipTarget(this.doc, link.target) : null;
    const found = !!el && tngFocusElement(el);
    this.skipped.emit({ link, found });
  }
}
