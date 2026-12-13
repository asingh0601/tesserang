import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { TngCopyButton } from 'tesserang';
import { importPathOf } from './selectors.generated';
import { COMPONENTS, EXTRA_API_TAGS } from '../nav';
import type { ApiEntry } from './api.generated';
import { SiteTranslatePipe, SiteTranslateOrPipe, SiteHtml, registerEn } from './site-i18n';
import en from './api-reference.en.json';

registerEn('apiReference', en);
import { SELECTOR_CLASSES } from './selectors.generated';

interface ClassDoc {
  name: string;
  entry: ApiEntry;
  usage: string;
}

/** Full API reference of every component on the current page, read from the library source. */
@Component({
  selector: 'web-api',
  imports: [TngCopyButton, SiteTranslatePipe, SiteTranslateOrPipe, SiteHtml],
  template: `
    @if (docs().length) {
      <h2 id="api-reference">{{ 'apiReference.title' | t }}</h2>
      <p class="api__intro" [tHtml]="'apiReference.intro'"></p>
      @for (d of docs(); track d.name) {
        <details class="api" open [id]="'api-' + d.name">
          <summary>
            <span class="api__name">{{ d.name }}</span>
            <code class="api__sel">{{ d.entry.selector }}</code>
          </summary>
          <div class="api__importrow">
            <pre class="api__import"><code>import {{ '{' }} {{ d.name }} {{ '}' }} from '{{ importFrom(d.name) }}';</code></pre>
            <tng-copy-button class="api__copy" variant="text" [value]="importLine(d.name)" [label]="'apiReference.copy' | t" [ariaLabel]="'apiReference.copyAria' | t" />
          </div>

          @if (d.entry.inputs.length) {
            <h4>{{ 'apiReference.inputs' | t }}</h4>
            <div class="api__scroll">
              <table>
                <thead><tr><th>{{ 'apiReference.th.name' | t }}</th><th>{{ 'apiReference.th.type' | t }}</th><th>{{ 'apiReference.th.default' | t }}</th><th>{{ 'apiReference.th.description' | t }}</th></tr></thead>
                <tbody>
                  @for (r of d.entry.inputs; track r.name) {
                    <tr>
                      <td><code>{{ r.name }}</code>@if (r.required) { <span class="api__req">{{ 'apiReference.required' | t }}</span> }</td>
                      <td><code class="api__type">{{ r.type }}</code></td>
                      <td>@if (r.default) { <code>{{ r.default }}</code> } @else { <span class="api__dash">-</span> }</td>
                      <td>{{ r.description | tOr: 'api-' + d.name + '.inputs.' + r.name }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          @if (d.entry.models.length) {
            <h4>{{ 'apiReference.twoWay' | t }}</h4>
            <div class="api__scroll">
              <table>
                <thead><tr><th>{{ 'apiReference.th.name' | t }}</th><th>{{ 'apiReference.th.type' | t }}</th><th>{{ 'apiReference.th.default' | t }}</th><th>{{ 'apiReference.th.description' | t }}</th></tr></thead>
                <tbody>
                  @for (r of d.entry.models; track r.name) {
                    <tr>
                      <td><code>[({{ r.name }})]</code></td>
                      <td><code class="api__type">{{ r.type }}</code></td>
                      <td>@if (r.default) { <code>{{ r.default }}</code> } @else { <span class="api__dash">-</span> }</td>
                      <td>{{ r.description | tOr: 'api-' + d.name + '.models.' + r.name }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          @if (d.entry.templates.length) {
            <h4>{{ 'apiReference.slots' | t }}</h4>
            <div class="api__scroll">
              <table>
                <thead><tr><th>{{ 'apiReference.th.slot' | t }}</th><th>{{ 'apiReference.th.type' | t }}</th><th>{{ 'apiReference.th.description' | t }}</th></tr></thead>
                <tbody>
                  @for (r of d.entry.templates; track r.name) {
                    <tr>
                      <td><code>{{ r.name }}</code></td>
                      <td><code class="api__type">{{ r.type }}</code></td>
                      <td>{{ r.description | tOr: 'api-' + d.name + '.templates.' + r.name }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          @if (d.entry.outputs.length) {
            <h4>{{ 'apiReference.outputs' | t }}</h4>
            <div class="api__scroll">
              <table>
                <thead><tr><th>{{ 'apiReference.th.name' | t }}</th><th>{{ 'apiReference.th.payload' | t }}</th><th>{{ 'apiReference.th.description' | t }}</th></tr></thead>
                <tbody>
                  @for (r of d.entry.outputs; track r.name) {
                    <tr>
                      <td><code>({{ r.name }})</code></td>
                      <td><code class="api__type">{{ r.type }}</code></td>
                      <td>{{ r.description | tOr: 'api-' + d.name + '.outputs.' + r.name }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </details>
      }
    }
  `,
  styles: `
    .api__intro { color: var(--tng-text-muted); font-size: 0.925rem; }
    .api { margin: 1rem 0; border: 1px solid var(--tng-border); border-radius: 14px; background: var(--tng-surface); }
    .api > summary {
      display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 0.9rem; padding: 0.8rem 1.1rem; cursor: pointer; list-style: none;
    }
    .api > summary::-webkit-details-marker { display: none; }
    .api[open] > summary { border-bottom: 1px solid var(--tng-border); }
    .api__name { font-family: var(--web-display); font-size: 1.05rem; font-weight: 700; }
    .api__sel { color: var(--tng-text-muted); font-size: 0.8rem; }
    .api__importrow { position: relative; margin: 0.9rem 1.1rem 1.1rem; }
    .api__copy {
      position: absolute; top: 50%; right: 0.55rem; transform: translateY(-50%);
      --tng-copy-height: 1.9rem; --tng-copy-padding: 0.75rem; --tng-copy-radius: 8px; --tng-copy-font-size: 0.8125rem;
      --tng-copy-bg: var(--tng-surface); --tng-copy-fg: var(--tng-text); --tng-copy-border: var(--tng-border-strong, var(--tng-border));
      --tng-copy-hover-bg: color-mix(in srgb, var(--tng-primary) 8%, var(--tng-surface)); --tng-copy-hover-fg: var(--tng-primary);
      --tng-copy-hover-border: var(--tng-primary);
    }
    .api__copy .tng-copy__btn { gap: 0.4rem; font-weight: 600; min-width: 0; }
    .api__import { margin: 0; padding: 0.7rem 6rem 0.7rem 0.9rem; border-radius: 8px; background: var(--tng-surface-raised); font-size: 0.8rem; overflow-x: auto; }
    .api h4 { margin: 1.1rem 1.1rem 0.4rem; color: var(--tng-text-muted); font-size: 0.75rem; letter-spacing: 0.08em; text-transform: uppercase; }
    .api__scroll { margin: 0 1.1rem 1.1rem; overflow-x: auto; }
    .api table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
    .api th { padding: 0.45rem 0.6rem; border-bottom: 1px solid var(--tng-border); color: var(--tng-text-muted); font-size: 0.72rem; text-align: left; text-transform: uppercase; letter-spacing: 0.05em; }
    .api td { padding: 0.5rem 0.6rem; border-bottom: 1px solid color-mix(in srgb, var(--tng-border) 60%, transparent); vertical-align: top; }
    .api tr:last-child td { border-bottom: 0; }
    .api td:first-child { white-space: nowrap; }
    .api__type { color: var(--tng-primary); word-break: break-word; }
    .api__req { margin-left: 0.4rem; padding: 0.05rem 0.4rem; border-radius: 999px; background: color-mix(in srgb, var(--tng-primary) 14%, var(--tng-surface)); color: var(--tng-primary); font-size: 0.65rem; font-weight: 700; text-transform: uppercase; }
    .api__dash { color: var(--tng-text-muted); }
  `,
})
export class ApiReference {
  protected importFrom(name: string): string {
    return importPathOf(name);
  }

  protected importLine(name: string): string {
    return `import { ${name} } from '${importPathOf(name)}';`;
  }

  private readonly router = inject(Router);
  private readonly url = signal(this.router.url.split(/[?#]/)[0]);

  /** The generated API data is large, so it is its own chunk, fetched the first time a page needs it. */
  private readonly api = signal<Record<string, ApiEntry> | null>(null);
  private apiRequested = false;

  protected readonly docs = computed<ClassDoc[]>(() => {
    const API = this.api();
    if (!API) return [];
    const tags = COMPONENTS.find((c) => c.link === this.url())?.tags ?? EXTRA_API_TAGS[this.url()];
    if (!tags) return [];
    const seen = new Set<string>();
    const out: ClassDoc[] = [];
    for (const tag of tags) {
      const cls = SELECTOR_CLASSES[tag];
      const entry = cls ? API[cls] : undefined;
      if (!cls || !entry || seen.has(cls)) continue;
      seen.add(cls);
      out.push({ name: cls, entry, usage: tag });
    }
    return out;
  });

  constructor() {
    if (!this.apiRequested) {
      this.apiRequested = true;
      void import('./api.generated').then((m) => this.api.set(m.API as Record<string, ApiEntry>));
    }
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.url.set(this.router.url.split(/[?#]/)[0]));
  }
}
