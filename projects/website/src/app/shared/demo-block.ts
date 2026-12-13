import { Component, computed, input, signal, ViewEncapsulation } from '@angular/core';
import { TngCodeBlock, TngIcon } from 'tesserang';


/** A live demo with a copyable, highlighted source listing. */
@Component({
  selector: 'web-demo',
  encapsulation: ViewEncapsulation.None,
  imports: [TngIcon, TngCodeBlock],
  template: `
    <section class="demo">
      <header class="demo__head">
        <h3 class="demo__title" data-toc [id]="slug()">{{ title() }}</h3>
        <div class="demo__actions">
          <button type="button" class="demo__btn" [attr.aria-expanded]="open()" (click)="open.set(!open())">
            <tng-icon name="code" />
            <span>{{ open() ? 'Hide code' : 'View code' }}</span>
          </button>
        </div>
      </header>
      <div class="demo__stage"><ng-content /></div>
      @if (open()) {
        <tng-code-block class="demo__code tng-code--flush" [code]="code()" />
      }
    </section>
  `,
  styles: `
    .demo {
      margin: 1.5rem 0;
      border: 1px solid var(--tng-border);
      border-radius: 14px;
      background: var(--tng-surface);
      overflow: hidden;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
    }
    .demo__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.55rem 0.75rem 0.55rem 1.1rem;
      border-bottom: 1px solid var(--tng-border);
    }
    .demo__title {
      margin: 0;
      font-size: 0.95rem;
      font-weight: 650;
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
      height: 2rem;
      padding: 0 0.65rem;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: var(--tng-text-muted);
      font: inherit;
      font-size: 0.8125rem;
      font-weight: 600;
      cursor: pointer;
    }
    .demo__btn:hover {
      background: var(--tng-surface-raised);
      color: var(--tng-text);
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
      padding: 1.75rem 1.25rem;
      background-image: radial-gradient(color-mix(in srgb, var(--tng-text) 9%, transparent) 1px, transparent 1px);
      background-size: 18px 18px;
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

  protected readonly open = signal(false);
  protected readonly slug = computed(() => this.title().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
}
