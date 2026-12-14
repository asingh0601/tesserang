import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { TngFlagRatio, tngFlagShapes } from './flag-data';

/**
 * A country or territory flag drawn as inline SVG from artwork that ships with the library (about 240 codes, simplified
 * drawings that read well from 12 to 48 px). No file is fetched and no `img-src data:` policy is needed. Works in `tng-phone-input`
 * through its `tngPhoneFlag` slot, and anywhere else a flag is wanted (language lists, country pickers, tables).
 * An unknown code draws a neutral box with the two letters.
 *
 * The flag data is only included in an app that uses this component (or the `tngFlag*` helpers).
 *
 * @example
 * ```html
 * <tng-flag code="us" />
 * <tng-phone-input [(ngModel)]="phone"><ng-template tngPhoneFlag let-c><tng-flag [code]="c.iso2" /></ng-template></tng-phone-input>
 * ```
 */
@Component({
  selector: 'tng-flag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './flag.scss',
  host: {
    class: 'tng-flag',
    '[class.tng-flag--square]': 'ratio() === "1x1"',
    '[class.tng-flag--round]': 'rounded()',
    '[class.tng-flag--unknown]': '!shapes()',
    '[style.--tng-flag-h]': 'height()',
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : "true"',
  },
  template: `
    @if (shapes(); as list) {
      <svg [attr.viewBox]="box()" preserveAspectRatio="xMidYMid slice" focusable="false" aria-hidden="true">
        @for (s of list; track $index) {
          @switch (s.t) {
            @case ('rect') {
              <svg:rect [attr.x]="s.x" [attr.y]="s.y" [attr.width]="s.w" [attr.height]="s.h" [attr.fill]="s.f" [attr.transform]="s.tr ?? null" />
            }
            @case ('circle') {
              <svg:circle [attr.cx]="s.x" [attr.cy]="s.y" [attr.r]="s.r" [attr.fill]="s.f" />
            }
            @case ('ellipse') {
              <svg:ellipse [attr.cx]="s.x" [attr.cy]="s.y" [attr.rx]="s.r" [attr.ry]="s.ry" [attr.fill]="s.f" />
            }
            @default {
              @if (s.sw) {
                <svg:path [attr.d]="s.d" fill="none" [attr.stroke]="s.f" [attr.stroke-width]="s.sw" [attr.transform]="s.tr ?? null" />
              } @else {
                <svg:path [attr.d]="s.d" [attr.fill]="s.f" />
              }
            }
          }
        }
      </svg>
    } @else {
      <span class="tng-flag__code" aria-hidden="true">{{ fallbackCode() }}</span>
    }
  `,
})
export class TngFlag {
  /** Two-letter ISO 3166-1 code, any case (`us`, `GB`). An unknown or empty code shows a neutral box with the letters. */
  readonly code = input<string | null | undefined>();
  /** Height of the flag: a number (or a plain number string such as `"24"`) is pixels, any other string is a CSS length (`1.25em`). Default `1em`, so the flag follows the text size. */
  readonly size = input<number | string>('1em');
  /** Shape: `4x3` (default) or `1x1`, the centre square of the flag. */
  readonly ratio = input<TngFlagRatio>('4x3');
  /** Rounds the corners fully (a circle for `1x1`). */
  readonly rounded = input(false, { transform: booleanAttribute });
  /** Accessible name, usually the country name. Empty (default) marks the flag as decoration for screen readers. */
  readonly label = input('');

  protected readonly shapes = computed(() => tngFlagShapes(this.code()));
  protected readonly box = computed(() => (this.ratio() === '1x1' ? '80 0 480 480' : '0 0 640 480'));
  protected readonly height = computed(() => {
    const s = this.size();
    return typeof s === 'number' ? s + 'px' : /^\d+(\.\d+)?$/.test(s) ? s + 'px' : s;
  });
  protected readonly fallbackCode = computed(() => (this.code() ?? '').toString().slice(0, 2).toUpperCase());
}
