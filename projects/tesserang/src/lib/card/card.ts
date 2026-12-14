import { booleanAttribute, ChangeDetectionStrategy, Component, input, output, ViewEncapsulation } from '@angular/core';
import { TngIcon } from '../shell/icon';

/**
 * A bordered surface with an optional title bar and footer.
 *
 * @example
 * ```html
 * <tng-card title="Invoice 1042" subtitle="Due 30 June">
 *   <button actions tng-button variant="outline" size="sm">Edit</button>
 *   <p>Design retainer for June.</p>
 *   <div footer><tng-tag severity="warn">Pending</tng-tag></div>
 * </tng-card>
 * ```
 */
@Component({
  selector: 'tng-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngIcon],
  host: {
    '[class]': '"tng-card" + (tone() ? " tng-card--" + tone() : "") + (interactive() ? " tng-card--interactive" : "")',
    '[attr.tabindex]': 'interactive() ? 0 : null',
    '[attr.role]': 'interactive() ? "button" : null',
    '(click)': 'interactive() && activated.emit($event)',
    '(keydown.enter)': 'interactive() && onKey($event)',
    '(keydown.space)': 'interactive() && onKey($event)',
  },
  template: `
    @if (title() || subtitle() || icon()) {
      <header class="tng-card__head">
        @if (icon(); as ic) {
          <span class="tng-card__icon"><tng-icon [name]="ic" /></span>
        }
        <div class="tng-card__titles">
          @if (title()) {
            <h3 class="tng-card__title">{{ title() }}</h3>
          }
          @if (subtitle()) {
            <p class="tng-card__sub">{{ subtitle() }}</p>
          }
        </div>
        <ng-content select="[actions]" />
      </header>
    }
    <div class="tng-card__body"><ng-content /></div>
    <footer class="tng-card__foot"><ng-content select="[footer]" /></footer>
  `,
  styles: `
    .tng-card {
      display: block;
      overflow: hidden;
      border: 1px solid var(--tng-border);
      border-radius: calc(var(--tng-radius) * 1.5);
      background: var(--tng-surface);
      color: var(--tng-text);
    }
    .tng-card__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 1rem 1.25rem 0;
    }
    .tng-card { --_tone: var(--tng-primary); }
    .tng-card--primary { --_tone: var(--tng-primary); border-left: 4px solid var(--_tone); }
    .tng-card--success { --_tone: var(--tng-success); border-left: 4px solid var(--_tone); }
    .tng-card--warning { --_tone: var(--tng-warning); border-left: 4px solid var(--_tone); }
    .tng-card--danger { --_tone: var(--tng-danger); border-left: 4px solid var(--_tone); }
    .tng-card--info { --_tone: var(--tng-info); border-left: 4px solid var(--_tone); }
    .tng-card__icon { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 2.2rem; height: 2.2rem; border-radius: var(--tng-radius-sm); background: color-mix(in srgb, var(--_tone) 14%, transparent); color: var(--_tone); }
    .tng-card__titles { flex: 1; min-width: 0; }
    .tng-card--interactive { cursor: pointer; transition: box-shadow var(--tng-transition), border-color var(--tng-transition); }
    .tng-card--interactive:hover { border-color: var(--tng-primary); box-shadow: var(--tng-shadow-md); }
    .tng-card--interactive:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .tng-card__title { margin: 0; font-size: 1.05rem; font-weight: 700; letter-spacing: -0.01em; }
    .tng-card__sub { margin: 0.1rem 0 0; color: var(--tng-text-muted); font-size: 0.8125rem; }
    .tng-card__body { padding: 1.25rem; }
    .tng-card__foot:empty { display: none; }
    .tng-card__foot { padding: 0.8rem 1.25rem; border-top: 1px solid var(--tng-border); background: var(--tng-surface-raised); }
  `,
})
export class TngCard {
  /** Title shown in the card header. */
  readonly title = input('');
  /** Secondary line shown under the title. */
  readonly subtitle = input('');
  /** A `tng-icon` name shown in a tinted square before the title. */
  readonly icon = input<string | null | undefined>();
  /** Accent colour: a stripe on the left edge and the icon tint. `primary`, `success`, `warning`, `danger` or `info`; none by default. */
  readonly tone = input<'primary' | 'success' | 'warning' | 'danger' | 'info' | null | undefined>();
  /** Makes the whole card clickable: it gets the button role, a hover and focus style, and Enter or Space activates it. Listen to `(activated)`. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** Emits when an interactive card is clicked or activated with the keyboard. */
  readonly activated = output<Event>();

  protected onKey(e: Event): void {
    e.preventDefault();
    this.activated.emit(e);
  }
}
