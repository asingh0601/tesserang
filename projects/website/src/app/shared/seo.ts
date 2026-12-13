import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { SEO_PAGES } from './seo.generated';
import { DOCS_ORIGIN } from './site-host';

const LANDING_ORIGIN = 'https://tesserang.com';
const SHARE_IMAGE = `${DOCS_ORIGIN}/og-image.png`;

/** Keeps the description, canonical link and the Open Graph and Twitter tags in step with the current page. */
@Injectable({ providedIn: 'root' })
export class Seo {
  private readonly router = inject(Router);
  private readonly meta = inject(Meta);
  private readonly doc = inject(DOCUMENT);

  start(): void {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.apply(this.router.url.split(/[?#]/)[0]));
  }

  private apply(path: string): void {
    const page = SEO_PAGES[path];
    const home = path === '/';
    const url = (home ? LANDING_ORIGIN : DOCS_ORIGIN) + (home ? '/' : path);
    const title = page?.title ?? 'TesseraNG';  // <title> itself comes from the route title
    const description = page?.description ?? SEO_PAGES['/']?.description ?? '';
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:image', content: SHARE_IMAGE });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:image', content: SHARE_IMAGE });
    // an unknown route (404) must not be indexed
    this.meta.updateTag({ name: 'robots', content: page ? 'index,follow' : 'noindex' });
    let link = this.doc.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.rel = 'canonical';
      this.doc.head.appendChild(link);
    }
    link.href = url;
    this.breadcrumbs(path, title, url);
  }

  /** A BreadcrumbList data block (not executable, so the strict CSP is unaffected) lets search results show Home > Page. */
  private breadcrumbs(path: string, title: string, url: string): void {
    let tag = this.doc.getElementById('ld-breadcrumbs');
    if (path === '/' || !SEO_PAGES[path]) {
      tag?.remove();
      return;
    }
    if (!tag) {
      tag = this.doc.createElement('script');
      tag.id = 'ld-breadcrumbs';
      tag.setAttribute('type', 'application/ld+json');
      this.doc.head.appendChild(tag);
    }
    tag.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'TesseraNG', item: LANDING_ORIGIN + '/' },
        { '@type': 'ListItem', position: 2, name: title.replace(/ · TesseraNG$/, ''), item: url },
      ],
    });
  }
}
