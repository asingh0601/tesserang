import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

/** A key figure with a label and an optional change, e.g. "+12%". */
@Component({
  selector: 'tng-stat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-stat' },
  template: `
    <p class="tng-stat__label">{{ label() }}</p>
    <p class="tng-stat__line">
      <strong class="tng-stat__value">{{ value() }}</strong>
      @if (change()) {
        <span class="tng-stat__change" [class.is-up]="trend() === 'up'" [class.is-down]="trend() === 'down'">{{ change() }}</span>
      }
    </p>
  `,
  styles: `
    .tng-stat {
      display: block;
      padding: 1rem 1.1rem;
      border: 1px solid var(--tng-border);
      border-radius: calc(var(--tng-radius) * 1.5);
      background: var(--tng-surface);
    }
    .tng-stat__label { margin: 0; color: var(--tng-text-muted); font-size: 0.8125rem; }
    .tng-stat__line { margin: 0.15rem 0 0; display: flex; align-items: baseline; gap: 0.5rem; }
    .tng-stat__value { font-size: 1.6rem; font-weight: 750; letter-spacing: -0.02em; }
    .tng-stat__change { color: var(--tng-text-muted); font-size: 0.78rem; font-weight: 700; }
    .tng-stat__change.is-up { color: var(--tng-success); }
    .tng-stat__change.is-down { color: var(--tng-warning); }
  `,
})
export class TngStat {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly change = input('');
  readonly trend = input<'up' | 'down' | 'flat'>('flat');
}
