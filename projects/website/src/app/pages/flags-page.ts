import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TNG_COUNTRIES, TngFlag, TngInputText, TngPhoneFlag, TngPhoneInput, tngFlagCodes } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './flags-page.en.json';

registerEn('flags', en);

interface FlagRow {
  code: string;
  name: string;
}

@Component({
  imports: [FormsModule, TngFlag, TngInputText, TngPhoneFlag, TngPhoneInput, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'flags.title' | t }}</h1>
    <p class="lead">{{ 'flags.lead' | t }}</p>

    <h2>{{ 'flags.basic.heading' | t }}</h2>
    <p>{{ 'flags.basic.text' | t }}</p>
    <web-demo [title]="'flags.basic.demo' | t" [code]="basicCode">
      <div class="col">
        <span class="line"><tng-flag code="us" /> United States</span>
        <span class="line big"><tng-flag code="IN" /> India</span>
        <span class="line"><tng-flag code="xx" /> Unknown code</span>
      </div>
    </web-demo>

    <h2>{{ 'flags.sizes.heading' | t }}</h2>
    <web-demo [title]="'flags.sizes.sizes' | t" [code]="sizesCode">
      <p class="muted">{{ 'flags.sizes.sizesText' | t }}</p>
      <div class="row">
        <tng-flag code="de" [size]="14" />
        <tng-flag code="de" [size]="20" />
        <tng-flag code="de" size="32" />
        <tng-flag code="de" size="2.5rem" />
      </div>
    </web-demo>
    <web-demo [title]="'flags.sizes.ratios' | t" [code]="ratiosCode">
      <p class="muted">{{ 'flags.sizes.ratiosText' | t }}</p>
      <div class="row">
        <tng-flag code="fr" [size]="32" />
        <tng-flag code="fr" [size]="32" ratio="1x1" />
        <tng-flag code="fr" [size]="32" [rounded]="true" />
        <tng-flag code="fr" [size]="32" ratio="1x1" [rounded]="true" />
      </div>
    </web-demo>

    <h2>{{ 'flags.gallery.heading' | t }}</h2>
    <p>{{ 'flags.gallery.text' | t }}</p>
    <web-demo [title]="'flags.gallery.heading' | t" [code]="galleryCode">
      <div class="gallery">
        <input tngInputText type="search" [placeholder]="'flags.gallery.placeholder' | t" [attr.aria-label]="'flags.gallery.search' | t" [ngModel]="query()" (ngModelChange)="query.set($event)" />
        <p class="muted" role="status">
          {{ copied() ? ('flags.gallery.copied' | t: { code: copied() }) : ('flags.gallery.count' | t: { count: shown().length }) }}
        </p>
        @if (shown().length) {
          <ul class="grid">
            @for (f of shown(); track f.code) {
              <li>
                <button type="button" class="cell" [attr.title]="f.name" (click)="copy(f.code)">
                  <tng-flag [code]="f.code" [size]="24" [label]="f.name" />
                  <span class="code">{{ f.code }}</span>
                </button>
              </li>
            }
          </ul>
        } @else {
          <p class="muted">{{ 'flags.gallery.none' | t }}</p>
        }
      </div>
    </web-demo>

    <h2>{{ 'flags.phone.heading' | t }}</h2>
    <p>{{ 'flags.phone.text' | t }}</p>
    <web-demo [title]="'flags.phone.demo' | t" [code]="phoneCode">
      <div class="phone">
        <tng-phone-input [(ngModel)]="phone" country="GB" [ariaLabel]="'flags.phoneLabel' | t">
          <ng-template tngPhoneFlag let-c><tng-flag [code]="c.iso2" [size]="18" /></ng-template>
        </tng-phone-input>
      </div>
    </web-demo>

    <h2>{{ 'flags.label.heading' | t }}</h2>
    <p>{{ 'flags.label.text' | t }}</p>
    <web-demo [title]="'flags.label.heading' | t" [code]="labelCode">
      <div class="row">
        <tng-flag code="jp" [size]="28" label="Japan" />
        <tng-flag code="br" [size]="28" label="Brazil" ratio="1x1" [rounded]="true" />
      </div>
    </web-demo>

    <h2>{{ 'flags.helpers.heading' | t }}</h2>
    <p>{{ 'flags.helpers.text' | t }}</p>

    <h2>{{ 'flags.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'flags.a11y.one' | t }}</li>
      <li>{{ 'flags.a11y.two' | t }}</li>
      <li>{{ 'flags.a11y.three' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); }
    .lead { margin: 0 0 1rem; }
    .col { display: grid; gap: 0.5rem; }
    .line { display: inline-flex; align-items: center; gap: 0.5rem; }
    .big { font-size: 1.75rem; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
    .gallery { width: 100%; min-width: 0; }
    .gallery input { width: 100%; max-width: 22rem; box-sizing: border-box; }
    .grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(4.5rem, 1fr)); gap: 0.5rem; max-height: 22rem; overflow: auto; }
    .cell {
      width: 100%; display: flex; flex-direction: column; align-items: center; gap: 0.3rem; padding: 0.5rem 0.25rem; cursor: pointer; font: inherit;
      color: var(--tng-text); background: var(--tng-surface); border: 1px solid var(--tng-border); border-radius: var(--tng-radius, 8px);
    }
    .cell:hover { background: var(--tng-surface-raised, var(--tng-surface)); border-color: var(--tng-primary); }
    .cell:focus-visible { outline: 2px solid var(--tng-focus-ring, var(--tng-primary)); outline-offset: 2px; }
    .code { font-size: 0.75rem; color: var(--tng-text-muted); }
    .phone { width: 100%; max-width: 24rem; min-width: 0; }
  `,
})
export class FlagsPage {
  protected readonly query = signal('');
  protected readonly copied = signal('');
  protected readonly phone = signal('');

  private readonly rows: FlagRow[] = (() => {
    const names = new Map<string, string>(TNG_COUNTRIES.map((c) => [c.iso2.toUpperCase(), c.name]));
    return tngFlagCodes().map((code) => ({ code, name: names.get(code) ?? code }));
  })();

  protected readonly shown = computed(() => {
    const q = this.query().trim().toLowerCase();
    return q ? this.rows.filter((r) => r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)) : this.rows;
  });

  protected copy(code: string): void {
    this.copied.set(code);
    try {
      void navigator.clipboard?.writeText(code.toLowerCase());
    } catch {
      /* clipboard blocked: the status line still names the code */
    }
    setTimeout(() => this.copied.set(''), 1500);
  }

  protected readonly basicCode = `<tng-flag code="us" /> United States
<span style="font-size: 1.75rem"><tng-flag code="IN" /> India</span>
<tng-flag code="xx" /> <!-- unknown: a neutral box with the letters -->`;
  protected readonly sizesCode = `<tng-flag code="de" [size]="14" />
<tng-flag code="de" [size]="20" />
<tng-flag code="de" size="32" />
<tng-flag code="de" size="2.5rem" />`;
  protected readonly ratiosCode = `<tng-flag code="fr" [size]="32" />
<tng-flag code="fr" [size]="32" ratio="1x1" />
<tng-flag code="fr" [size]="32" [rounded]="true" />
<tng-flag code="fr" [size]="32" ratio="1x1" [rounded]="true" />`;
  protected readonly galleryCode = `<input tngInputText type="search" aria-label="Search flags" [(ngModel)]="query" />
@for (f of shown(); track f.code) {
  <button type="button" (click)="copy(f.code)">
    <tng-flag [code]="f.code" [size]="24" [label]="f.name" /> {{ f.code }}
  </button>
}

// import { tngFlagCodes } from 'tesserang';
// codes = tngFlagCodes();  // ['AC', 'AD', 'AE', ...]`;
  protected readonly phoneCode = `<tng-phone-input [(ngModel)]="phone" country="GB" ariaLabel="Phone number">
  <ng-template tngPhoneFlag let-c><tng-flag [code]="c.iso2" [size]="18" /></ng-template>
</tng-phone-input>`;
  protected readonly labelCode = `<tng-flag code="jp" [size]="28" label="Japan" />
<tng-flag code="br" [size]="28" label="Brazil" ratio="1x1" [rounded]="true" />`;
}
