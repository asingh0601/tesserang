import { Component } from '@angular/core';

/** The TesseraNG mark: a "T" laid in staggered mosaic tiles. It paints from --tng-brand-* so it follows the active theme. */
@Component({
  selector: 'web-logo-mark',
  template: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="4" y="3" width="16" height="12" rx="3.5" style="fill: var(--tng-brand-700)" />
      <rect x="24" y="3" width="16" height="12" rx="3.5" style="fill: var(--tng-brand-600)" />
      <rect x="44" y="3" width="16" height="12" rx="3.5" style="fill: var(--tng-brand-500)" />
      <rect x="24" y="18" width="16" height="12" rx="3.5" style="fill: var(--tng-brand-600)" />
      <rect x="28" y="33" width="16" height="12" rx="3.5" style="fill: var(--tng-brand-500)" />
      <rect x="24" y="48" width="16" height="12" rx="3.5" style="fill: var(--tng-brand-300)" />
    </svg>
  `,
  styles: `
    :host { display: inline-flex; width: 1.8rem; height: 1.8rem; }
    svg { width: 100%; height: 100%; }
  `,
})
export class LogoMark {}
