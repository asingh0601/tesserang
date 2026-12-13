import { Component, computed, inject, signal } from '@angular/core';
import { TngButton, TngTheme } from 'tesserang';

const PRESETS = [
  { name: 'Teal', color: '#0d9488' },
  { name: 'Violet', color: '#7c3aed' },
  { name: 'Rose', color: '#e11d48' },
  { name: 'Blue', color: '#2563eb' },
  { name: 'Amber', color: '#b45309' },
];

@Component({
  imports: [TngButton],
  template: `
    <h1>Theme designer</h1>
    <p class="lead">Change the tokens and watch the whole site follow. Copy the result into your own styles.</p>

    <div class="layout">
      <div class="panel">
        <h2>Brand</h2>
        <div class="swatches">
          @for (p of presets; track p.name) {
            <button type="button" class="swatch" [style.background]="p.color" [attr.aria-label]="p.name" (click)="setBrand(p.color)"></button>
          }
          <input type="color" [value]="brand()" (input)="setBrand($any($event.target).value)" aria-label="Custom colour" />
        </div>

        <h2>Shape</h2>
        <label>Radius: {{ radius() }}px
          <input type="range" min="0" max="20" [value]="radius()" (input)="setRadius(+$any($event.target).value)" />
        </label>

        <h2>Mode</h2>
        <div class="row">
          <button tng-button size="sm" variant="outline" (click)="theme.set('light')">Light</button>
          <button tng-button size="sm" variant="outline" (click)="theme.set('dark')">Dark</button>
          <button tng-button size="sm" variant="outline" (click)="theme.set('system')">System</button>
        </div>

        <button tng-button variant="text" (click)="reset()">Reset</button>
      </div>

      <div class="panel">
        <h2>Preview</h2>
        <div class="row">
          <button tng-button>Solid</button>
          <button tng-button variant="outline">Outline</button>
          <button tng-button variant="text">Text</button>
        </div>
        <h2>CSS</h2>
        <pre><code>{{ css() }}</code></pre>
      </div>
    </div>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1.25rem; }
    .layout { display: grid; grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr)); gap: 1rem; }
    .panel { padding: 1rem 1.25rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); min-width: 0; }
    h2 { margin: 1rem 0 0.6rem; font-size: 0.95rem; }
    h2:first-child { margin-top: 0; }
    .swatches, .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; }
    .swatch { width: 2rem; height: 2rem; border-radius: 50%; border: 2px solid var(--tng-border); cursor: pointer; }
    input[type='color'] { width: 2.4rem; height: 2.2rem; padding: 0; border: 1px solid var(--tng-border); border-radius: 6px; background: none; }
    label { display: grid; gap: 0.4rem; }
    pre { margin: 0; padding: 0.75rem; overflow-x: auto; border-radius: var(--tng-radius-sm); background: var(--tng-surface-raised); font-size: 0.8rem; }
  `,
})
export class ThemingPage {
  protected readonly theme = inject(TngTheme);
  protected readonly presets = PRESETS;
  protected readonly brand = signal('#0369a1');
  protected readonly radius = signal(8);

  protected readonly css = computed(
    () => `:root {
  --tng-brand-600: ${this.brand()};
  --tng-radius: ${this.radius()}px;
}`,
  );

  protected setBrand(color: string): void {
    this.brand.set(color);
    this.theme.tokens({
      'brand-300': `color-mix(in srgb, ${color} 40%, white)`,
      'brand-500': color,
      'brand-600': color,
      'brand-700': `color-mix(in srgb, ${color} 80%, black)`,
    });
  }

  protected setRadius(px: number): void {
    this.radius.set(px);
    this.theme.tokens({ radius: `${px}px`, 'radius-sm': `${Math.max(0, px - 2)}px` });
  }

  protected reset(): void {
    this.theme.resetTokens();
    this.brand.set('#0369a1');
    this.radius.set(8);
  }
}
