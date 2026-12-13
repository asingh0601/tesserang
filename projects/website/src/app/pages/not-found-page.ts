import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TngButton } from 'tesserang';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './not-found-page.en.json';

registerEn('notFound', en);

/** Shown for any address that is not a docs page. */
@Component({
  selector: 'web-not-found-page',
  imports: [RouterLink, TngButton, SiteTranslatePipe, SiteHtml],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="nf" aria-labelledby="nf-title">
      <p class="nf__code" aria-hidden="true">404</p>
      <h1 id="nf-title">{{ 'notFound.title' | t }}</h1>
      <p class="nf__text">{{ 'notFound.text' | t }}</p>
      <div class="nf__actions">
        <a tng-button routerLink="/components">{{ 'notFound.browse' | t }}</a>
        <a tng-button variant="outline" routerLink="/">{{ 'notFound.home' | t }}</a>
      </div>
      <p class="nf__hint" [tHtml]="'notFound.hint'"></p>
    </section>
  `,
  styles: `
    :host { display: block; }
    .nf { max-width: 34rem; margin: 3rem auto; padding: 2.5rem 1.5rem; text-align: center; border: 1px solid var(--tng-border); border-radius: 24px; background: radial-gradient(24rem 10rem at 50% 0%, color-mix(in srgb, var(--tng-primary) 14%, transparent), transparent 70%), var(--tng-surface); }
    .nf__code { margin: 0; font-size: 4.5rem; font-weight: 700; line-height: 1; letter-spacing: -0.04em; color: var(--tng-primary); }
    h1 { margin: 0.75rem 0 0.5rem; font-size: 1.6rem; font-weight: 600; }
    .nf__text { margin: 0 auto; max-width: 26rem; color: var(--tng-text-muted); line-height: 1.6; }
    .nf__actions { display: flex; flex-wrap: wrap; gap: 0.6rem; justify-content: center; margin-top: 1.5rem; }
    .nf__hint { margin: 1.25rem 0 0; color: var(--tng-text-muted); font-size: 0.85rem; }
    kbd { padding: 0.05rem 0.4rem; border: 1px solid var(--tng-border); border-radius: 6px; background: var(--tng-surface-raised); font: inherit; font-size: 0.8rem; }
    @media (max-width: 480px) { .nf { margin: 1rem 0; padding: 2rem 1rem; } .nf__code { font-size: 3.5rem; } }
  `,
})
export class NotFoundPage {
  constructor() {
    // keep search engines from indexing wrong addresses
    const doc = inject(DOCUMENT);
    const meta = doc.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    doc.head.appendChild(meta);
    inject(DestroyRef).onDestroy(() => meta.remove());
  }
}
