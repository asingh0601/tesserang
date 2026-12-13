import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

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
  host: { class: 'tng-card' },
  template: `
    @if (title() || subtitle()) {
      <header class="tng-card__head">
        <div>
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
}
