import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TngCopyButton } from 'tesserang';
import { SiteTranslatePipe, registerEn } from './site-i18n';
import en from './requires-note.en.json';

registerEn('requiresNote', en);

/** A callout for components that need an extra npm package: it is required to use them. */
@Component({
  selector: 'web-requires',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TngCopyButton, SiteTranslatePipe],
  template: `
    <aside class="req" [attr.aria-label]="'requiresNote.aria' | t">
      <div class="req__head">
        <span class="req__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M12 2 3 6.5v6.2c0 4.7 3.8 7.8 9 9.3 5.2-1.5 9-4.6 9-9.3V6.5L12 2zm-1 14-3.500-3.500 1.400-1.400L11 13.200l4.600-4.600 1.400 1.400L11 16z"/></svg>
        </span>
        <div>
          <strong>{{ 'requiresNote.title' | t }}</strong>
          <span class="req__sub">
            <code>{{ component() }}</code> {{ 'requiresNote.needs' | t }}
          </span>
        </div>
      </div>

      <div class="req__cmd">
        <code>{{ command() }}</code>
        <tng-copy-button variant="text" [value]="command()" [label]="'requiresNote.copy' | t" [ariaLabel]="'requiresNote.copyAria' | t" [showIcon]="false" />
      </div>

      <dl class="req__facts">
        <div>
          <dt>{{ 'requiresNote.importFrom' | t }}</dt>
          <dd><code>{{ entry() }}</code></dd>
        </div>
        <div>
          <dt>{{ 'requiresNote.package' | t }}</dt>
          <dd>{{ packages() }}</dd>
        </div>
        <div>
          <dt>{{ 'requiresNote.angular' | t }}</dt>
          <dd>{{ angular() || ('requiresNote.angularDefault' | t) }}</dd>
        </div>
      </dl>
    </aside>
  `,
  styles: `
    :host { display: block; margin: 1.1rem 0 1.4rem; }
    /* plain monospace: no chip, underline or border from the page's inline-code style */
    :host .req code { padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; text-decoration: none; font-size: 0.85rem; color: var(--tng-text); }
    :host .req__sub code { font-weight: 600; }
    .req { padding: 1rem 1.15rem; border: 1px solid color-mix(in srgb, var(--tng-primary) 35%, var(--tng-border)); border-left: 4px solid var(--tng-primary); border-radius: 14px; background: color-mix(in srgb, var(--tng-primary) 6%, var(--tng-surface)); }
    .req__head { display: flex; gap: 0.75rem; align-items: flex-start; }
    .req__icon { display: inline-grid; place-items: center; flex: none; width: 2rem; height: 2rem; border-radius: 10px; background: var(--tng-primary); color: #fff; }
    .req__head strong { display: block; font-family: var(--web-display); font-size: 1rem; }
    .req__sub { display: block; margin-top: 0.15rem; color: var(--tng-text-muted); font-size: 0.875rem; line-height: 1.5; }
    .req__cmd { display: flex; align-items: center; gap: 0.75rem; margin-top: 0.85rem; padding: 0.5rem 0.5rem 0.5rem 0.9rem; border: 1px solid var(--tng-border); border-radius: 10px; background: var(--tng-surface); }
    .req__cmd code { flex: 1; min-width: 0; overflow-x: auto; white-space: nowrap; font-size: 0.85rem; }
    .req__cmd code::before { content: '$ '; color: var(--tng-text-muted); }
    .req__cmd tng-copy-button { flex: none; --tng-copy-height: auto; --tng-copy-padding: 0.75rem; --tng-copy-radius: 8px; --tng-copy-font-size: 0.78rem; --tng-copy-bg: var(--tng-surface-raised); --tng-copy-fg: var(--tng-text); --tng-copy-hover-bg: var(--tng-surface-raised); --tng-copy-hover-border: var(--tng-primary); }
    .req__cmd tng-copy-button .tng-copy__btn { padding-block: 0.3rem; min-width: 0; font-weight: 600; }
    .req__facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 0.75rem 1.5rem; margin: 0.9rem 0 0; }
    .req__facts div { min-width: 0; }
    .req__facts dt { color: var(--tng-text-muted); font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
    .req__facts dd { margin: 0.15rem 0 0; font-size: 0.875rem; overflow-wrap: anywhere; }
  `,
})
export class RequiresNote {
  /** The component this page documents, for example `tng-captcha`. */
  readonly component = input.required<string>();
  /** The library entry point to import from. */
  readonly entry = input.required<string>();
  /** The npm install command. */
  readonly command = input.required<string>();
  /** The package names and versions, as text. */
  readonly packages = input.required<string>();
  /** The Angular versions needed; empty shows the default text. */
  readonly angular = input('');
}
