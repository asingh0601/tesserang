import { Component, computed, input, signal, ViewEncapsulation } from '@angular/core';
import { TngCodeBlock, TngIcon } from 'tesserang';
import { tsSnippet } from './ts-snippet';
import { SiteTranslatePipe, registerEn } from './site-i18n';
import en from './demo-block.en.json';

registerEn('demoBlock', en);


/** A live demo with a copyable, highlighted source listing. */
@Component({
  selector: 'web-demo',
  encapsulation: ViewEncapsulation.None,
  imports: [TngIcon, TngCodeBlock, SiteTranslatePipe],
  template: `
    <section class="demo">
      <header class="demo__head">
        <h3 class="demo__title" data-toc [id]="slug()">{{ title() }}</h3>
        <div class="demo__actions">
          <button type="button" class="demo__btn" [attr.aria-expanded]="open()" (click)="open.set(!open())">
            <tng-icon name="code" />
            <span>{{ (open() ? 'demoBlock.hideCode' : 'demoBlock.viewCode') | t }}</span>
          </button>
        </div>
      </header>
      <div class="demo__stage"><ng-content /></div>
      @if (open()) {
        <div class="demo__tabs" role="tablist" [attr.aria-label]="'demoBlock.source' | t">
          <button type="button" role="tab" class="demo__tab" [class.is-on]="tab() === 'html'" [attr.aria-selected]="tab() === 'html'" (click)="tab.set('html')">HTML</button>
          <button type="button" role="tab" class="demo__tab" [class.is-on]="tab() === 'ts'" [attr.aria-selected]="tab() === 'ts'" (click)="tab.set('ts')">TypeScript</button>
        </div>
        @if (tab() === 'html') {
          <tng-code-block class="demo__code tng-code--flush" [code]="code()" language="html" />
        } @else {
          <tng-code-block class="demo__code tng-code--flush" [code]="tsCode()" language="ts" />
        }
      }
    </section>
  `,
  styles: `
    .demo {
      margin: 1.5rem 0;
      border: 1px solid var(--tng-border);
      border-radius: 16px;
      background: var(--tng-surface);
      /* not overflow: hidden: menus and pickers opened inside a demo (language, theme, dropdowns) must not be clipped by the card */
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 14px 28px -22px rgba(15, 23, 42, 0.28);
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .demo > :first-child {
      border-radius: 15px 15px 0 0;
    }
    .demo > :last-child {
      border-radius: 0 0 15px 15px;
    }
    .demo:hover {
      border-color: color-mix(in srgb, var(--tng-primary) 35%, var(--tng-border));
    }
    .demo__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.6rem 0.75rem 0.6rem 1.1rem;
      border-bottom: 1px solid var(--tng-border);
      background: color-mix(in srgb, var(--tng-primary) 4%, var(--tng-surface));
    }
    .demo__title {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      margin: 0;
      font-family: var(--web-display);
      font-size: 0.95rem;
      font-weight: 600;
      scroll-margin-top: 5rem;
    }
    .demo__actions {
      display: flex;
      gap: 0.25rem;
    }
    .demo__btn {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      height: 1.9rem;
      padding: 0 0.8rem;
      border: 1px solid var(--tng-border);
      border-radius: 999px;
      background: var(--tng-surface);
      color: var(--tng-text-muted);
      font: inherit;
      font-size: 0.8125rem;
      font-weight: 600;
      cursor: pointer;
    }
    .demo__btn:hover {
      border-color: var(--tng-primary);
      color: var(--tng-primary);
    }
    .demo__title::before {
      content: '';
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 2px;
      background: var(--tng-primary);
    }
    .demo__btn:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .demo__stage {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.85rem;
      padding: 2rem 1.5rem;
      background-image: radial-gradient(color-mix(in srgb, var(--tng-text) 9%, transparent) 1px, transparent 1px);
      background-size: 18px 18px;
    }
    .demo__tabs {
      display: flex;
      gap: 0.25rem;
      padding: 0.4rem 0.75rem 0;
      border-top: 1px solid var(--tng-border);
      background: var(--tng-surface);
    }
    .demo__tab {
      height: 2rem;
      padding: 0 0.85rem;
      border: 0;
      border-bottom: 2px solid transparent;
      background: none;
      color: var(--tng-text-muted);
      font: inherit;
      font-size: 0.8125rem;
      font-weight: 600;
      cursor: pointer;
    }
    .demo__tab:hover {
      color: var(--tng-text);
    }
    .demo__tab.is-on {
      border-bottom-color: var(--tng-primary);
      color: var(--tng-primary);
    }
    .demo__tab:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
      border-radius: 6px;
    }
    .demo .demo__code {
      border-radius: 0;
      border-top: 1px solid var(--tng-border);
    }
  `,
})
export class DemoBlock {
  readonly title = input.required<string>();
  readonly code = input.required<string>();
  /** Optional hand-written TypeScript; otherwise a starter is generated from the HTML. */
  readonly ts = input<string>('');

  protected readonly open = signal(false);
  protected readonly tab = signal<'html' | 'ts'>('html');
  protected readonly tsCode = computed(() => this.ts() || tsSnippet(this.code()));
  protected readonly slug = computed(() => this.title().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
}
