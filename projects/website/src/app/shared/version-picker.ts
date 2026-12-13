import { Component, computed, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TngIcon } from 'tesserang';
import { DOCS_VERSION } from '../version';

interface DocsVersion {
  major: string;
  label: string;
  url: string;
  note?: string;
}

interface VersionsFile {
  latest: string;
  versions: DocsVersion[];
}

const LATEST_URL = 'https://tesserang.dev/versions.json';

/** Header dropdown listing the documented major versions; each one lives on its own subdomain. */
@Component({
  selector: 'web-version-picker',
  imports: [TngIcon],
  template: `
    <button type="button" class="vp__btn" aria-haspopup="menu" [attr.aria-expanded]="open()" (click)="open.set(!open())">
      <span>v{{ current }}</span>
      <tng-icon name="chevron-down" />
    </button>
    @if (open()) {
      <ul class="vp__menu" role="menu">
        @for (v of versions(); track v.major) {
          <li role="none">
            <a role="menuitem" [href]="target(v)" [class.is-current]="v.major === current">
              <span>{{ v.label }}</span>
              @if (v.note) {
                <small>{{ v.note }}</small>
              }
            </a>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host { position: relative; display: inline-flex; }
    .vp__btn {
      display: inline-flex; align-items: center; gap: 0.3rem; height: 2rem; padding: 0 0.65rem;
      border: 1px solid var(--tng-border); border-radius: 999px; background: var(--tng-surface);
      color: var(--tng-text); font: inherit; font-size: 0.8125rem; font-weight: 600; cursor: pointer;
    }
    .vp__btn:hover { border-color: var(--tng-primary); color: var(--tng-primary); }
    .vp__btn:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .vp__btn .tng-icon { width: 0.85rem; height: 0.85rem; }
    .vp__menu {
      position: absolute; z-index: 60; top: calc(100% + 0.4rem); right: 0; min-width: 10rem; margin: 0; padding: 0.35rem;
      list-style: none; border: 1px solid var(--tng-border); border-radius: 12px; background: var(--tng-surface);
      box-shadow: 0 18px 40px -16px rgba(15, 23, 42, 0.35);
    }
    .vp__menu a {
      display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.45rem 0.65rem;
      border-radius: 8px; color: var(--tng-text); font-size: 0.875rem; text-decoration: none;
    }
    .vp__menu a:hover { background: var(--tng-surface-raised); }
    .vp__menu a.is-current { color: var(--tng-primary); font-weight: 600; }
    .vp__menu small { color: var(--tng-text-muted); font-size: 0.75rem; }
  `,
})
export class VersionPicker {
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly current = DOCS_VERSION;
  protected readonly open = signal(false);
  private readonly file = signal<VersionsFile | null>(null);

  /** Falls back to the current version alone until the list loads (or when it cannot). */
  protected readonly versions = computed<DocsVersion[]>(
    () => this.file()?.versions ?? [{ major: DOCS_VERSION, label: `v${DOCS_VERSION}`, url: '' }],
  );

  constructor() {
    void this.load();
  }

  protected target(v: DocsVersion): string {
    if (!v.url) return '#';
    return v.url.replace(/\/$/, '') + this.router.url;
  }

  /** Accepts only a plain https origin on tesserang.dev (or a subdomain of it); anything else is dropped. */
  private static safeUrl(raw: unknown): string | null {
    if (typeof raw !== 'string') return null;
    try {
      const u = new URL(raw);
      const host = u.hostname.toLowerCase();
      if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
      if (host !== 'tesserang.dev' && !host.endsWith('.tesserang.dev')) return null;
      return u.origin;
    } catch {
      return null;
    }
  }

  /** Keeps only well-formed entries; returns null when nothing usable is left. */
  private static clean(data: unknown): VersionsFile | null {
    if (!data || typeof data !== 'object') return null;
    const d = data as Partial<VersionsFile>;
    if (!Array.isArray(d.versions)) return null;
    const versions: DocsVersion[] = [];
    for (const v of d.versions as unknown[]) {
      if (!v || typeof v !== 'object') continue;
      const r = v as Record<string, unknown>;
      if (typeof r['major'] !== 'string' || typeof r['label'] !== 'string') continue;
      const url = VersionPicker.safeUrl(r['url']);
      if (!url) continue;
      versions.push({
        major: r['major'].slice(0, 16),
        label: r['label'].slice(0, 40),
        url,
        note: typeof r['note'] === 'string' ? r['note'].slice(0, 60) : undefined,
      });
    }
    return versions.length ? { latest: typeof d.latest === 'string' ? d.latest : '', versions } : null;
  }

  @HostListener('document:click', ['$event'])
  protected outside(e: Event): void {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.open.set(false);
  }

  @HostListener('document:keydown.escape')
  protected close(): void {
    this.open.set(false);
  }

  /** The newest site owns the list, so old versions also see newer releases; the local copy is the fallback. */
  private async load(): Promise<void> {
    for (const url of [LATEST_URL, '/versions.json']) {
      try {
        const res = await fetch(url, { cache: 'no-cache' });
        if (!res.ok) continue;
        const data = VersionPicker.clean(await res.json());
        if (data) {
          this.file.set(data);
          return;
        }
      } catch {
        // try the next source
      }
    }
  }
}
