import { ChangeDetectionStrategy, Component, computed, input, signal, ViewEncapsulation } from '@angular/core';
import { tngGuessLanguage, tngHighlight } from './highlight';

/** A syntax highlighted code listing with a language label and a copy button. */
@Component({
  selector: 'tng-code-block',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-code' },
  template: `
    <div class="tng-code__bar">
      <span class="tng-code__lang">{{ label() }}</span>
      <button type="button" class="tng-code__copy" [class.tng-code__copy--done]="copied()" [attr.aria-label]="copied() ? 'Copied' : 'Copy code'" (click)="copy()">
        @if (copied()) {
          <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
          Copied
        } @else {
          <svg viewBox="0 0 16 16" width="14" height="14"><rect x="5.5" y="5.5" width="8" height="8" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.5" /><path d="M10.5 3.5v-.2A1.8 1.8 0 0 0 8.7 1.5H3.8a1.8 1.8 0 0 0-1.8 1.8v4.9a1.8 1.8 0 0 0 1.8 1.8h.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" /></svg>
          Copy
        }
      </button>
    </div>
    <pre class="tng-code__pre"><code class="tng-code__src" [innerHTML]="html()"></code></pre>
  `,
  styles: `
    .tng-code {
      --c-bg: #f7f9fc; --c-bar: #eef2f8; --c-fg: #1e293b; --c-line: rgba(15, 23, 42, 0.1); --c-muted: #64748b;
      --c-comment: #7a8aa0; --c-string: #0f7a3d; --c-tag: #0b6fb0; --c-attr: #a8590a; --c-keyword: #8b3fd1; --c-number: #c2410c;
      --c-punct: #8794a8; --c-type: #0f766e; --c-fn: #3b5bdb; --c-interp: #be185d;
      position: relative; display: block; overflow: hidden; border-top: 1px solid var(--c-line);
      background: var(--c-bg); color: var(--c-fg);
    }
    .tng-code:not(.tng-code--flush) { border: 1px solid var(--c-line); border-radius: calc(var(--tng-radius) * 1.5); }
    :root[data-tng-mode='dark'] .tng-code {
      --c-bg: #0b1424; --c-bar: #111d33; --c-fg: #d6e2f0; --c-line: rgba(255, 255, 255, 0.08); --c-muted: #8fa3bd;
      --c-comment: #6f84a0; --c-string: #8fe3a0; --c-tag: #7cc8f5; --c-attr: #f6cf6b; --c-keyword: #d6a4f5; --c-number: #f9b27a;
      --c-punct: #6c7f99; --c-type: #5fd6c6; --c-fn: #9db4ff; --c-interp: #f59ac4;
    }
    @media (prefers-color-scheme: dark) {
      :root[data-tng-mode='system'] .tng-code {
        --c-bg: #0b1424; --c-bar: #111d33; --c-fg: #d6e2f0; --c-line: rgba(255, 255, 255, 0.08); --c-muted: #8fa3bd;
        --c-comment: #6f84a0; --c-string: #8fe3a0; --c-tag: #7cc8f5; --c-attr: #f6cf6b; --c-keyword: #d6a4f5; --c-number: #f9b27a;
        --c-punct: #6c7f99; --c-type: #5fd6c6; --c-fn: #9db4ff; --c-interp: #f59ac4;
      }
    }
    .tng-code__bar { display: flex; align-items: center; justify-content: space-between; padding: 0.35rem 0.5rem 0.35rem 1rem; background: var(--c-bar); border-bottom: 1px solid var(--c-line); }
    .tng-code__lang { font: 600 0.7rem/1 var(--tng-font); letter-spacing: 0.08em; text-transform: uppercase; color: var(--c-muted); }
    .tng-code__copy {
      display: inline-flex; align-items: center; gap: 0.35rem; height: 1.75rem; padding: 0 0.6rem; border: 0; border-radius: 6px;
      background: transparent; color: var(--c-muted); font: 600 0.75rem/1 var(--tng-font); cursor: pointer; transition: background 140ms, color 140ms;
    }
    .tng-code__copy:hover { background: var(--c-line); color: var(--c-fg); }
    .tng-code__copy--done { color: var(--tng-success); }
    .tng-code__copy:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .tng-code .tng-code__pre { margin: 0; padding: 1rem 1.25rem; overflow-x: auto; background: none; border: 0; font-size: 0.8125rem; line-height: 1.7; tab-size: 2; }
    .tng-code pre.tng-code__pre > code.tng-code__src {
      display: block; width: max-content; min-width: 100%; padding: 0; margin: 0; border: 0; border-radius: 0; background: none;
      color: var(--c-fg); font-family: ui-monospace, 'Cascadia Code', 'JetBrains Mono', Consolas, monospace; font-size: inherit; white-space: pre;
    }
    .tng-code .tk-c { color: var(--c-comment); font-style: italic; }
    .tng-code .tk-s { color: var(--c-string); }
    .tng-code .tk-t { color: var(--c-tag); font-weight: 600; }
    .tng-code .tk-a { color: var(--c-attr); }
    .tng-code .tk-k { color: var(--c-keyword); }
    .tng-code .tk-n { color: var(--c-number); }
    .tng-code .tk-p { color: var(--c-punct); }
    .tng-code .tk-y { color: var(--c-type); }
    .tng-code .tk-f { color: var(--c-fn); }
    .tng-code .tk-i { color: var(--c-interp); }
  `,
})
export class TngCodeBlock {
  readonly code = input.required<string>();
  /** Label shown in the header; guessed from the code when empty. */
  readonly language = input('');
  protected readonly copied = signal(false);
  protected readonly html = computed(() => tngHighlight(this.code()));
  protected readonly label = computed(() => this.language() || tngGuessLanguage(this.code()));

  protected copy(): void {
    void navigator.clipboard?.writeText(this.code()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1600);
    });
  }
}
