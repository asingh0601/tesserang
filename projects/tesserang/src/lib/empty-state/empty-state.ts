import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { TngIcon } from '../shell/icon';

/** Heading level (1 to 6) of an empty state or result title. */
export type TngHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** The built-in illustrations of an empty state. */
export type TngEmptyIllustration = 'no-data' | 'no-results' | 'inbox' | 'error' | 'offline';

/** Size of an empty state or result. */
export type TngEmptySize = 'xs' | 'sm' | 'md' | 'lg';

/** The status of a result. */
export type TngResultStatus = 'success' | 'error' | 'warning' | 'info' | '404' | '403' | '500';

const RESULT_TEXT: Record<TngResultStatus, { title: string; subtitle: string }> = {
  success: { title: 'Success', subtitle: 'The operation completed.' },
  error: { title: 'Something went wrong', subtitle: 'The operation could not be completed. Please try again.' },
  warning: { title: 'Please check this', subtitle: 'There is something that needs your attention.' },
  info: { title: 'For your information', subtitle: '' },
  '404': { title: 'Page not found', subtitle: 'The page you are looking for does not exist or has moved.' },
  '403': { title: 'Access denied', subtitle: 'You do not have permission to view this page.' },
  '500': { title: 'Server error', subtitle: 'Something went wrong on our side. Please try again later.' },
};

/**
 * A placeholder for a region with nothing to show. Project your own picture in `<div tngIllustration>` or pick a built-in
 * one with `illustration`; project buttons in `<div tngActions>`; any other content goes below the description.
 * For a title or description with markup (a link, a bold word) project `<span tngTitle>` or `<span tngDescription>` instead of the text inputs.
 * `size="xs"` is a one-line variant for a table cell or a small list.
 *
 * @example
 * ```html
 * <tng-empty-state illustration="error" title="Could not load" />
 * ```
 */
@Component({
  selector: 'tng-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './empty-state.scss',
  imports: [TngIcon],
  host: {
    class: 'tng-empty',
    '[class.tng-empty--xs]': 'size() === "xs"',
    '[class.tng-empty--sm]': 'size() === "sm"',
    '[class.tng-empty--lg]': 'size() === "lg"',
    '[attr.title]': 'null',
  },
  template: `
    <div class="tng-empty__art"><ng-content select="[tngIllustration]" />@if (icon()) {
      <tng-icon class="tng-empty__icon" [name]="icon()" />
    } @else {
    @switch (illustration()) {
      @case ('no-data') {
        <svg viewBox="0 0 160 120" aria-hidden="true">
          <ellipse class="tng-art-soft" cx="80" cy="104" rx="52" ry="7" />
          <rect class="tng-art-fill" x="28" y="18" width="104" height="78" rx="8" />
          <path class="tng-art-line" d="M42 30v54h78" />
          <path class="tng-art-dash" d="M58 84V66M76 84V52M94 84V70M112 84V58" />
          <path class="tng-art-dash" d="M52 44h20" />
        </svg>
      }
      @case ('no-results') {
        <svg viewBox="0 0 160 120" aria-hidden="true">
          <ellipse class="tng-art-soft" cx="80" cy="106" rx="50" ry="6" />
          <rect class="tng-art-fill" x="40" y="14" width="64" height="84" rx="6" />
          <path class="tng-art-dash" d="M52 34h40M52 48h28M52 62h18" />
          <circle class="tng-art-lens" cx="100" cy="66" r="21" />
          <path class="tng-art-line tng-art-thick" d="M115 81l20 20" />
          <path class="tng-art-line" d="M92 58l16 16M108 58L92 74" />
        </svg>
      }
      @case ('inbox') {
        <svg viewBox="0 0 160 120" aria-hidden="true">
          <ellipse class="tng-art-soft" cx="80" cy="106" rx="54" ry="6" />
          <path class="tng-art-fill" d="M30 64l14-30h72l14 30v30a4 4 0 0 1-4 4H34a4 4 0 0 1-4-4z" />
          <path class="tng-art-line" d="M30 64l14-30h72l14 30v30a4 4 0 0 1-4 4H34a4 4 0 0 1-4-4z" />
          <path class="tng-art-line" d="M30 64h32l6 10h24l6-10h32" />
          <path class="tng-art-dash" d="M62 50h36M68 40h24" />
        </svg>
      }
      @case ('error') {
        <svg viewBox="0 0 160 120" aria-hidden="true">
          <ellipse class="tng-art-soft" cx="80" cy="106" rx="50" ry="6" />
          <path class="tng-art-fill" d="M80 16l50 82H30z" />
          <path class="tng-art-line tng-art-danger" d="M80 16l50 82H30z" />
          <path class="tng-art-line tng-art-thick tng-art-danger" d="M80 46v26" />
          <circle class="tng-art-dot tng-art-danger" cx="80" cy="84" r="3.5" />
        </svg>
      }
      @case ('offline') {
        <svg viewBox="0 0 160 120" aria-hidden="true">
          <ellipse class="tng-art-soft" cx="80" cy="106" rx="50" ry="6" />
          <path class="tng-art-line" d="M30 52a74 74 0 0 1 100 0M46 68a50 50 0 0 1 68 0M62 84a26 26 0 0 1 36 0" />
          <circle class="tng-art-dot" cx="80" cy="96" r="4" />
          <path class="tng-art-line tng-art-thick tng-art-danger" d="M38 22l84 80" />
        </svg>
      }
    }
    }</div>
    @if (title()) {
      <div class="tng-empty__title" [attr.role]="headingLevel() ? 'heading' : null" [attr.aria-level]="headingLevel()">{{ title() }}</div>
    }
    <div class="tng-empty__title tng-empty__title--rich" [attr.role]="headingLevel() ? 'heading' : null" [attr.aria-level]="headingLevel()"><ng-content select="[tngTitle]" /></div>
    @if (description()) {
      <p class="tng-empty__desc">{{ description() }}</p>
    }
    <p class="tng-empty__desc tng-empty__desc--rich"><ng-content select="[tngDescription]" /></p>
    <ng-content />
    <div class="tng-empty__actions"><ng-content select="[tngActions]" /></div>
  `,
})
export class TngEmptyState {
  /** Heading of the empty state. */
  readonly title = input('');
  /** Explanation under the heading. */
  readonly description = input('');
  /** One of the built-in illustrations. Leave empty to use only the projected `tngIllustration` content. */
  readonly illustration = input<TngEmptyIllustration | null>(null);
  /** Overall size: `sm` for a card or table cell, `lg` for a whole page. */
  readonly size = input<TngEmptySize>('md');
  /** Makes the title a heading of this level (1 to 6). Default `null`: a plain text block, as before. */
  readonly headingLevel = input<TngHeadingLevel | null>(null);
  /** Icon name (see `tng-icon`) shown instead of the built-in illustration. Default `''`. */
  readonly icon = input('');
}

/**
 * The outcome of an operation or a status page: an animated status icon (or the code of an HTTP error), a title and
 * a subtitle. Project buttons in `<div tngActions>`; any other content goes below the subtitle.
 *
 * @example
 * ```html
 * <tng-result status="error" title="Upload failed" subtitle="The file is larger than 10 MB." />
 * ```
 */
@Component({
  selector: 'tng-result',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './empty-state.scss',
  imports: [TngIcon],
  host: {
    class: 'tng-result',
    '[class.tng-result--sm]': 'size() === "sm"',
    '[class.tng-result--lg]': 'size() === "lg"',
    '[attr.data-status]': 'status()',
    '[attr.role]': 'role()',
    '[attr.title]': 'null',
  },
  template: `
    <div class="tng-result__art">
      <ng-content select="[tngIcon]" />
      @if (icon()) {
        <tng-icon class="tng-result__icon" [name]="icon()" />
      } @else {
      @switch (status()) {
        @case ('success') {
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <circle class="tng-result__ring" cx="32" cy="32" r="28" />
            <path class="tng-result__glyph" d="M19 33l9 9 17-19" />
          </svg>
        }
        @case ('error') {
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <circle class="tng-result__ring" cx="32" cy="32" r="28" />
            <path class="tng-result__glyph" d="M22 22l20 20M42 22L22 42" />
          </svg>
        }
        @case ('warning') {
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <circle class="tng-result__ring" cx="32" cy="32" r="28" />
            <path class="tng-result__glyph" d="M32 18v18" />
            <circle class="tng-result__dot" cx="32" cy="45" r="2.6" />
          </svg>
        }
        @case ('info') {
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <circle class="tng-result__ring" cx="32" cy="32" r="28" />
            <path class="tng-result__glyph" d="M32 29v17" />
            <circle class="tng-result__dot" cx="32" cy="20" r="2.6" />
          </svg>
        }
        @default {
          <div class="tng-result__code">{{ status() }}</div>
        }
      }
      }
    </div>
    @if (shownTitle()) {
      <div class="tng-result__title" [attr.role]="headingLevel() ? 'heading' : null" [attr.aria-level]="headingLevel()">{{ shownTitle() }}</div>
    }
    @if (shownSubtitle()) {
      <p class="tng-result__sub">{{ shownSubtitle() }}</p>
    }
    <ng-content />
    <div class="tng-result__actions"><ng-content select="[tngActions]" /></div>
  `,
})
export class TngResult {
  /** The outcome shown: an icon for success, error, warning and info; the big code for 404, 403 and 500. */
  readonly status = input<TngResultStatus>('info');
  /** Heading. When empty a default English text for the status is shown. */
  readonly title = input('');
  /** Text under the heading. When empty a default English text for the status is shown. */
  readonly subtitle = input('');
  /** Overall size: `sm` for a card, `lg` for a whole page. */
  readonly size = input<TngEmptySize>('md');
  /** Makes the title a heading of this level (1 to 6). Default `null`: a plain text block, as before. */
  readonly headingLevel = input<TngHeadingLevel | null>(null);
  /** Icon name (see `tng-icon`) shown instead of the status icon or code; the status still sets the colour. Default `''`. */
  readonly icon = input('');

  protected readonly shownTitle = computed(() => this.title() || RESULT_TEXT[this.status()]?.title || '');
  protected readonly shownSubtitle = computed(() => this.subtitle() || RESULT_TEXT[this.status()]?.subtitle || '');
  /** Failures are announced when they appear; the rest are plain content. */
  protected readonly role = computed(() => {
    const s = this.status();
    return s === 'error' || s === '500' ? 'alert' : s === 'success' || s === 'info' || s === 'warning' ? 'status' : null;
  });
}
