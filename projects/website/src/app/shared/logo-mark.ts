import { Component } from '@angular/core';

/** The TesseraNG mark. It paints from --tng-brand-* so it follows the active theme. */
@Component({
  selector: 'web-logo-mark',
  template: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <g class="ghost">
        <rect x="4" y="24" width="16" height="16" rx="3.5" />
        <rect x="44" y="24" width="16" height="16" rx="3.5" />
        <rect x="4" y="44" width="16" height="16" rx="3.5" />
        <rect x="44" y="44" width="16" height="16" rx="3.5" />
      </g>
      <rect x="4" y="4" width="16" height="16" rx="3.5" style="fill: var(--tng-brand-700)" />
      <rect x="24" y="4" width="16" height="16" rx="3.5" style="fill: var(--tng-brand-600)" />
      <rect x="44" y="4" width="16" height="16" rx="3.5" style="fill: var(--tng-brand-500)" />
      <rect x="24" y="24" width="16" height="16" rx="3.5" style="fill: var(--tng-brand-600)" />
      <rect x="24" y="44" width="16" height="16" rx="3.5" style="fill: var(--tng-brand-300)" />
    </svg>
  `,
  styles: `
    :host { display: inline-flex; width: 1.7rem; height: 1.7rem; }
    svg { width: 100%; height: 100%; }
    .ghost rect { fill: var(--tng-brand-500); fill-opacity: 0.22; }
  `,
})
export class LogoMark {}
