import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { TngAccordion, TngAccordionKey, TngAccordionPanel } from 'tesserang';
import { TngIcon, TngTextPipe } from 'tesserang';

/** One link of a footer column. */
export interface TngFooterLink {
  /** Link text. */
  label: string;
  /** Target address. */
  href: string;
  /** Open the link in a new tab (adds `rel="noopener noreferrer"`). */
  external?: boolean;
}

/** One column of footer links. */
export interface TngFooterColumn {
  /** Column heading. */
  title: string;
  /** The links of the column. */
  links: readonly TngFooterLink[];
}

/** One social network link of the footer. */
export interface TngSocialLink {
  /** Accessible name, for example "GitHub". The icon alone is never the only label. */
  label: string;
  /** Target address. */
  href: string;
  /** A built in icon name or an icon font class. */
  icon?: string;
  /** Path data (24 by 24 viewBox, filled) of a custom icon, used when `icon` is missing. */
  iconPath?: string;
}

/**
 * Whether the columns should collapse into accordions for the given viewport width.
 * Collapses strictly below `breakpoint`.
 */
export function tngFooterCollapsed(viewportWidth: number, breakpoint: number): boolean {
  return viewportWidth < breakpoint;
}

/**
 * Site footer: brand slot, link columns, social links, newsletter slot, legal row and copyright. Below
 * `collapseBelow` pixels the columns become an accordion.
 *
 *     <tng-site-footer [columns]="cols" [social]="links" copyright="2026 Acme Inc."><span tngBrand>Acme</span></tng-site-footer>
 *
 * @example
 * ```html
 * <tng-site-footer [columns]="columns" [social]="social" copyright="2026 Northwind Labs." />
 * ```
 */
@Component({
  selector: 'tng-site-footer',
  imports: [TngAccordion, TngAccordionPanel, TngIcon, NgTemplateOutlet, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './site-footer.scss',
  host: { class: 'tng-site-footer' },
  template: `
    <ng-template #linkList let-links>
      <ul class="tng-site-footer__links">
        @for (l of links; track $index) {
          <li>
            <a class="tng-site-footer__link" [href]="l.href" [attr.target]="l.external ? '_blank' : null" [attr.rel]="l.external ? 'noopener noreferrer' : null">{{ l.label }}</a>
          </li>
        }
      </ul>
    </ng-template>

    <footer class="tng-site-footer__footer" [attr.aria-label]="ariaLabel() || null">
      <div class="tng-site-footer__top">
        <div class="tng-site-footer__brand">
          <ng-content select="[tngBrand]" />
          @if (social().length) {
            <ul class="tng-site-footer__social" [attr.aria-label]="socialLabel() | tngText: 'tng.siteFooter.socialLabel' : 'Social media'">
              @for (s of social(); track $index) {
                <li>
                  <a class="tng-site-footer__social-link" [href]="s.href" [attr.aria-label]="s.label" [attr.title]="s.label" target="_blank" rel="noopener noreferrer">
                    @if (s.icon) {
                      <tng-icon [name]="s.icon" />
                    } @else if (s.iconPath) {
                      <svg viewBox="0 0 24 24" aria-hidden="true" class="tng-site-footer__svg"><path [attr.d]="s.iconPath" /></svg>
                    } @else {
                      <span aria-hidden="true">{{ s.label.charAt(0) }}</span>
                    }
                  </a>
                </li>
              }
            </ul>
          }
        </div>

        @if (columns().length) {
          @if (collapsed()) {
            <tng-accordion class="tng-site-footer__accordion" multiple [value]="openKeys()" (valueChange)="openKeys.set($event)">
              @for (c of columns(); track $index) {
                <tng-accordion-panel [value]="$index" [header]="c.title">
                  <nav [attr.aria-label]="c.title">
                    <ng-container *ngTemplateOutlet="linkList; context: { $implicit: c.links }" />
                  </nav>
                </tng-accordion-panel>
              }
            </tng-accordion>
          } @else {
            <div class="tng-site-footer__columns" [style.--tng-sf-cols]="columns().length">
              @for (c of columns(); track $index) {
                <nav class="tng-site-footer__column" [attr.aria-label]="c.title">
                  <h2 class="tng-site-footer__title">{{ c.title }}</h2>
                  <ng-container *ngTemplateOutlet="linkList; context: { $implicit: c.links }" />
                </nav>
              }
            </div>
          }
        }

        <div class="tng-site-footer__newsletter"><ng-content select="[tngNewsletter]" /></div>
      </div>

      <div class="tng-site-footer__bottom">
        @if (copyright()) {
          <p class="tng-site-footer__copyright">{{ copyright() }}</p>
        }
        <div class="tng-site-footer__legal"><ng-content select="[tngLegal]" /></div>
      </div>
    </footer>
  `,
})
export class TngSiteFooter {
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  /** Link columns. */
  readonly columns = input<readonly TngFooterColumn[]>([]);
  /** Social network links; they are shown as icons with accessible labels. */
  readonly social = input<readonly TngSocialLink[]>([]);
  /** The copyright line, for example "2026 Acme Inc. All rights reserved." */
  readonly copyright = input('');
  /** Accessible name of the footer landmark. */
  readonly ariaLabel = input('');
  /** Accessible name of the social links list. */
  readonly socialLabel = input('Social media');
  /** Width in pixels below which the columns collapse into accordions. */
  readonly collapseBelow = input(640);

  private readonly width = signal(Infinity);
  protected readonly collapsed = computed(() => tngFooterCollapsed(this.width(), this.collapseBelow()));
  protected readonly openKeys = signal<TngAccordionKey[]>([]);

  constructor() {
    afterNextRender(() => {
      const win = this.doc.defaultView;
      if (!win) return;
      const update = () => this.width.set(win.innerWidth);
      update();
      win.addEventListener('resize', update);
      this.destroyRef.onDestroy(() => win.removeEventListener('resize', update));
    });
  }
}
