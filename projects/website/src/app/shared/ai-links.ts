import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AI_PAGES } from './ai-pages.generated';

/** The public address of the docs; links handed to AI assistants must work from anywhere, so they never use the current origin. */
export const AI_SITE = 'https://tesserang.dev';

/** The slug of the docs page at a URL when it has a Markdown version, else null. */
export function aiSlug(url: string): string | null {
  const slug = url.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '');
  return slug && Object.prototype.hasOwnProperty.call(AI_PAGES, slug) ? slug : null;
}

/**
 * Keeps one `<link rel="alternate" type="text/markdown">` in the document head that points at the Markdown version of the
 * current docs page, so crawlers and agents that read the HTML can find it. Created once at start-up (see app.config.ts).
 */
@Injectable({ providedIn: 'root' })
export class AiLinks {
  private readonly doc = inject(DOCUMENT);
  private readonly router = inject(Router);
  private link: HTMLLinkElement | null = null;

  constructor() {
    this.update(this.router.url);
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => this.update(e.urlAfterRedirects));
  }

  private update(url: string): void {
    const slug = aiSlug(url);
    if (!slug) {
      this.link?.remove();
      this.link = null;
      return;
    }
    if (!this.link) {
      this.link = this.doc.createElement('link');
      this.link.rel = 'alternate';
      this.link.type = 'text/markdown';
      this.link.setAttribute('data-ai-markdown', '');
      this.doc.head.appendChild(this.link);
    }
    this.link.href = `${AI_SITE}/components/${slug}.md`;
    this.link.title = `${AI_PAGES[slug]} (Markdown)`;
  }
}
