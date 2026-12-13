import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { TngCopyButton, TngIcon } from 'tesserang';
import { filter } from 'rxjs';
import { AI_PAGES } from './ai-pages.generated';
import { AI_SITE, aiSlug } from './ai-links';
import { SiteTranslatePipe, registerEn } from './site-i18n';
import en from './ai-bar.en.json';

registerEn('aiBar', en);

/** "For AI agents" bar of a docs page: copy the page as Markdown, open the file, or hand its link to ChatGPT or Claude. */
@Component({
  selector: 'web-ai-bar',
  imports: [RouterLink, TngCopyButton, TngIcon, SiteTranslatePipe],
  template: `
    @if (slug(); as s) {
      <div class="ai" role="group" [attr.aria-label]="'aiBar.forAgents' | t">
        <span class="ai__label"><tng-icon name="zap" /> {{ 'aiBar.forAgents' | t }}</span>
        <tng-copy-button
          class="ai__copy"
          variant="text"
          [value]="markdown"
          [label]="'aiBar.copyMarkdown' | t"
          [copiedLabel]="'aiBar.copied' | t"
          [errorLabel]="'aiBar.copyFailed' | t"
          [ariaLabel]="'aiBar.copyAria' | t"
          [showIcon]="false"
        />
        <a class="ai__link" [href]="path()" target="_blank" rel="noopener">{{ 'aiBar.viewMarkdown' | t }}</a>
        <a class="ai__link" [href]="chatgpt()" target="_blank" rel="noopener noreferrer">{{ 'aiBar.openChatgpt' | t }}</a>
        <a class="ai__link" [href]="claude()" target="_blank" rel="noopener noreferrer">{{ 'aiBar.openClaude' | t }}</a>
        @if (s !== 'ai') {
          <a class="ai__link ai__more" routerLink="/ai">{{ 'aiBar.aboutAi' | t }}</a>
        }
      </div>
    }
  `,
  styles: `
    :host { display: block; }
    .ai {
      display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem 0.6rem; margin: 0 0 1.1rem; padding: 0.4rem 0.7rem;
      border: 1px solid var(--tng-border); border-radius: 12px; background: color-mix(in srgb, var(--tng-primary) 4%, var(--tng-surface)); font-size: 0.8125rem;
    }
    .ai__label { display: inline-flex; align-items: center; gap: 0.35rem; color: var(--tng-text-muted); font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
    .ai__copy {
      --tng-copy-height: 2rem; --tng-copy-padding: 0.7rem; --tng-copy-radius: 999px; --tng-copy-font-size: 0.78rem;
      --tng-copy-bg: var(--tng-surface); --tng-copy-fg: var(--tng-text); --tng-copy-hover-bg: var(--tng-surface-raised); --tng-copy-hover-border: var(--tng-primary);
    }
    .ai__link {
      display: inline-flex; align-items: center; min-height: 2rem; box-sizing: border-box; padding: 0 0.7rem; border: 1px solid var(--tng-border); border-radius: 999px;
      background: var(--tng-surface); color: var(--tng-text); font-size: 0.78rem; text-decoration: none;
    }
    .ai__link:hover { border-color: var(--tng-primary); color: var(--tng-primary); }
    .ai__link:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    .ai__more { border-style: dashed; color: var(--tng-text-muted); }
  `,
})
export class AiBar {
  private readonly router = inject(Router);
  private readonly url = signal(this.router.url);

  protected readonly slug = computed(() => aiSlug(this.url()));
  protected readonly path = computed(() => `/components/${this.slug()}.md`);
  private readonly mdUrl = computed(() => `${AI_SITE}/components/${this.slug()}.md`);
  private readonly prompt = computed(() => {
    const s = this.slug() ?? '';
    return `Read ${this.mdUrl()} and use it to help me with the TesseraNG "${AI_PAGES[s] ?? s}" page in my Angular app. General rules for TesseraNG are in ${AI_SITE}/AGENTS.md.`;
  });
  protected readonly chatgpt = computed(() => `https://chatgpt.com/?q=${encodeURIComponent(this.prompt())}`);
  protected readonly claude = computed(() => `https://claude.ai/new?q=${encodeURIComponent(this.prompt())}`);

  /** Fetched when the button is pressed, so the page is never downloaded unless someone asks for it. */
  protected readonly markdown = async (): Promise<string> => {
    const res = await fetch(this.path());
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  };

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.url.set(this.router.url));
  }
}
