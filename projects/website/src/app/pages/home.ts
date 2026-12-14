import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TngAvatar, TngButton, TngCard, TngCodeBlock, TngCheckbox, TngIcon, TngInputText, TngSeverity, TngStat, TngTag, TngTheme, TngToggleSwitch } from 'tesserang';
import { TngDataGrid, TngGridCell, TngGridColumn } from 'tesserang/data';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './home.en.json';

registerEn('home', en);

interface OrderRow {
  id: string;
  placed: Date;
  customer: string;
  product: string;
  status: 'Paid' | 'Pending' | 'Shipped' | 'Refunded';
  amount: number;
}

interface Client {
  name: string;
  logo: string;
  /** Translation key of the one-line description. */
  what: string;
}

/** The products built on TesseraNG. Add one here and it joins the strip (the list is repeated to fill the width, so a few entries are enough). */
const CLIENTS: Client[] = [{ name: 'GoEzLaw', logo: '/clients/goezlaw.png', what: 'home.clients.goezlaw' }];

const SWATCHES = [
  { name: 'home.theming.colours.ocean', color: '#0369a1' },
  { name: 'home.theming.colours.navy', color: '#1e3a8a' },
  { name: 'home.theming.colours.slate', color: '#334155' },
  { name: 'home.theming.colours.teal', color: '#0f766e' },
  { name: 'home.theming.colours.forest', color: '#166534' },
  { name: 'home.theming.colours.claret', color: '#881337' },
];

@Component({
  imports: [FormsModule, RouterLink, TngAvatar, TngButton, TngCard, TngCodeBlock, TngCheckbox, TngDataGrid, TngGridCell, TngIcon, TngInputText, TngStat, TngTag, TngToggleSwitch, SiteTranslatePipe, SiteHtml],
  template: `
    <!-- Hero -->
    <section class="hero">
      <div class="hero__mesh" aria-hidden="true"></div>
      <div class="wrap hero__grid">
        <div class="hero__copy">
          <a class="pill" routerLink="/grid"><span class="pill__new">{{ 'home.hero.featured' | t }}</span> {{ 'home.hero.featuredText' | t }} <tng-icon name="arrow-right" /></a>
          <h1 [tHtml]="'home.hero.title'"></h1>
          <p class="hero__lead">{{ 'home.hero.lead' | t }}</p>
          <div class="cta">
            <a tng-button size="lg" routerLink="/components">{{ 'home.hero.getStarted' | t }} <tng-icon name="arrow-right" /></a>
            <a tng-button size="lg" variant="outline" routerLink="/theming">{{ 'home.hero.themeDesigner' | t }}</a>
          </div>
          <div class="installs">
            @for (c of installCommands; track c.cmd) {
              <div class="install">
                <code><span>$</span> {{ c.cmd }}</code>
                <button type="button" (click)="copyInstall(c.cmd)" [attr.aria-label]="(copied() === c.cmd ? 'home.hero.copied' : 'home.hero.copy') | t: { cmd: c.cmd }">
                  <tng-icon [name]="copied() === c.cmd ? 'check' : 'copy'" />
                </button>
              </div>
            }
          </div>
          <p class="installs__hint">{{ 'home.hero.installHintBefore' | t }} <code>ng add tesserang</code> {{ 'home.hero.installHintAfter' | t }} <a routerLink="/installation">{{ 'home.hero.installHintLink' | t }}</a></p>
          <a class="ai-strip" routerLink="/ai">
            <tng-icon name="sparkles" />
            <span><strong>{{ 'home.hero.aiLead' | t }}</strong> {{ 'home.hero.aiPage' | t }} <code>llms.txt</code>, <code>AGENTS.md</code> {{ 'home.hero.aiRest' | t }}</span>
            <tng-icon name="arrow-right" />
          </a>
        </div>

        <div class="collage" aria-hidden="true">
          <tng-card class="c c--team" title="Team" subtitle="3 members online">
            @for (m of team; track m.name) {
              <div class="member">
                <tng-avatar [label]="m.name" size="sm" />
                <span>{{ m.name }}<small>{{ m.role }}</small></span>
                <tng-tag [severity]="m.sev">{{ m.tag }}</tng-tag>
              </div>
            }
          </tng-card>
          <tng-stat class="c c--stat" label="Monthly revenue" value="$48.2k" change="+12%" trend="up" />
          <tng-card class="c c--form">
            <div class="form">
              <input tngInputText fluid placeholder="Email address" tabindex="-1" />
              <div class="form__row">
                <label class="check"><tng-checkbox [binary]="true" [ngModel]="true" /> Remember me</label>
                <tng-toggle-switch ariaLabel="Notifications" [ngModel]="true" />
              </div>
              <button tng-button tabindex="-1">Save changes</button>
            </div>
          </tng-card>
        </div>
      </div>
    </section>

    <!-- Product in action -->
    <section class="action">
      <div class="wrap">
        <div class="showcase">
          <div class="showcase__bar" aria-hidden="true"><i></i><i></i><i></i><span>app.tesserang.dev / orders</span></div>
          <div class="showcase__body">
            <header class="sc-head">
              <div>
                <h2 class="sc-title">Sales overview</h2>
                <p class="sc-sub">Last 30 days</p>
              </div>
              <div class="sc-tools">
                <label class="sc-search">
                  <tng-icon name="search" />
                  <input tngInputText fluid placeholder="Search orders" aria-label="Search orders" [(ngModel)]="query" />
                </label>
                <button tng-button size="sm"><tng-icon name="download" /> Export</button>
              </div>
            </header>
            <div class="stats">
              <tng-stat label="Revenue" value="$48.2k" change="+12%" trend="up" />
              <tng-stat label="Orders" value="1,284" change="+4%" trend="up" />
              <tng-stat label="Refund rate" value="1.8%" change="-0.3%" trend="down" />
            </div>
            <tng-data-grid label="Recent orders" [data]="rows" [columns]="columns" [paginator]="false" density="compact" hover>
              <ng-template tngCell="customer" let-value>
                <span class="who"><tng-avatar [label]="value" size="sm" />{{ value }}</span>
              </ng-template>
              <ng-template tngCell="id" let-value><span class="oid">{{ value }}</span></ng-template>
              <ng-template tngCell="placed" let-value>
                <span class="ago" [title]="value.toLocaleString()"><i></i>{{ ago(value) }}</span>
              </ng-template>
              <ng-template tngCell="amount" let-value><span class="amt">{{ fmt(value) }}</span></ng-template>
              <ng-template tngCell="status" let-value>
                <tng-tag [severity]="severity[value]">{{ value }}</tng-tag>
              </ng-template>
            </tng-data-grid>
          </div>
        </div>
      </div>
    </section>

    <!-- Clients: a slow moving strip of the products that run on TesseraNG (paused on hover or focus, still when the visitor prefers less motion) -->
    <section class="wrap block clients" [attr.aria-label]="'home.clients.heading' | t">
      <p class="eyebrow">{{ 'home.clients.eyebrow' | t }}</p>
      <h2 class="block__title">{{ 'home.clients.heading' | t }}</h2>
      <div class="marquee">
        <ul class="marquee__track">
          @for (c of marqueeItems; track $index) {
            <li class="client" [attr.aria-hidden]="c.hidden ? 'true' : null">
              <img class="client__logo" [src]="c.logo" alt="" width="40" height="38" loading="lazy" decoding="async" />
              <span class="client__text"><strong>{{ c.name }}</strong><small>{{ c.what | t }}</small></span>
            </li>
          }
        </ul>
      </div>
    </section>

    <!-- Component gallery: plain images (light and dark), no live components, loaded only when scrolled to -->
    <section class="wrap block gallery">
      <p class="eyebrow">{{ 'home.gallery.eyebrow' | t }}</p>
      <h2 class="block__title">{{ 'home.gallery.heading' | t }}</h2>
      <p class="block__lead">{{ 'home.gallery.lead' | t }}</p>
      <div class="shots">
        @for (s of shots; track s.slug) {
          <a class="shot" [routerLink]="s.link">
            <span class="shot__frame" [style.aspect-ratio]="s.w + ' / ' + s.h">
              <img class="shot__img shot__img--light" [src]="'/home/' + s.slug + '-light.webp'" [alt]="s.alt | t" [attr.width]="s.w" [attr.height]="s.h" loading="lazy" decoding="async" />
              <img class="shot__img shot__img--dark" [src]="'/home/' + s.slug + '-dark.webp'" [alt]="s.alt | t" [attr.width]="s.w" [attr.height]="s.h" loading="lazy" decoding="async" />
            </span>
            <span class="shot__cap"><strong>{{ s.title | t }}</strong><small>{{ s.text | t }}</small></span>
          </a>
        }
      </div>
    </section>

    <!-- Features -->
    <section class="wrap block">
      <p class="eyebrow">{{ 'home.features.eyebrow' | t }}</p>
      <h2 class="block__title">{{ 'home.features.heading' | t }}</h2>
      <p class="block__lead">{{ 'home.features.lead' | t }}</p>
      <div class="features">
        @for (f of features; track f.title) {
          <article class="feature" [style.--f]="f.hue">
            <span class="feature__icon"><tng-icon [name]="f.icon" /></span>
            <h3>{{ f.title | t }}</h3>
            <p>{{ f.text | t }}</p>
          </article>
        }
      </div>
    </section>

    <!-- Modern Angular -->
    <section class="wrap block modern">
      <p class="eyebrow">{{ 'home.modern.eyebrow' | t }}</p>
      <h2 class="block__title">{{ 'home.modern.heading' | t }}</h2>
      <p class="block__lead">{{ 'home.modern.lead' | t }}</p>
      <div class="modern__grid">
        <ul class="modern__list">
          @for (m of modern; track m.title) {
            <li>
              <span class="modern__tick"><tng-icon name="check" /></span>
              <div><h3>{{ m.title | t }}</h3><p>{{ m.text | t }}</p></div>
            </li>
          }
        </ul>
        <div class="modern__code">
          <tng-code-block [code]="signalSample" language="ts" />
        </div>
      </div>
      <div class="compat" [attr.aria-label]="'home.modern.compatLabel' | t">
        <span class="compat__label">{{ 'home.modern.supported' | t }}</span>
        @for (v of versions; track v.n) {
          <span class="compat__chip" [class.is-current]="v.current">{{ 'home.modern.version' | t: { n: v.n } }} @if (v.current) { <small>{{ 'home.modern.current' | t }}</small> }</span>
        }
        <span class="compat__note">{{ 'home.modern.note' | t }}</span>
      </div>
    </section>

    <!-- Theming -->
    <section class="wrap block theming">
      <p class="eyebrow">{{ 'home.theming.eyebrow' | t }}</p>
      <h2 class="block__title">{{ 'home.theming.heading' | t }}</h2>
      <p class="block__lead">{{ 'home.theming.lead' | t }}</p>

      <div class="stage">
        <div class="stage__controls">
          <div class="ctl">
            <span class="ctl__label">{{ 'home.theming.brandColour' | t }} <b>{{ brandName() | t }}</b></span>
            <div class="swatches" role="radiogroup" [attr.aria-label]="'home.theming.brandColour' | t">
              @for (s of swatches; track s.name) {
                <button type="button" class="sw" role="radio" [attr.aria-checked]="isBrand(s.color)" [attr.aria-label]="s.name | t" [title]="s.name | t" [style.--c]="s.color" (click)="brand(s.color)">
                  @if (isBrand(s.color)) {
                    <tng-icon name="check" />
                  }
                </button>
              }
            </div>
          </div>
          <label class="ctl">
            <span class="ctl__label">{{ 'home.theming.cornerRadius' | t }} <b>{{ radius() }}px</b></span>
            <input class="range" type="range" min="0" max="20" [value]="radius()" (input)="setRadius(+$any($event.target).value)" />
          </label>
          <div class="ctl">
            <span class="ctl__label">{{ 'home.theming.whatChanges' | t }}</span>
            <pre class="tokens"><code><span class="k">--tng-primary</span>: {{ brandNow() }};
<span class="k">--tng-radius</span>: {{ radius() }}px;</code></pre>
          </div>
        </div>

        <div class="stage__preview">
          <tng-card title="Account settings" subtitle="Live preview">
            <div class="form">
              <input tngInputText fluid placeholder="Display name" aria-label="Display name" />
              <div class="form__row">
                <button tng-button>Primary</button>
                <button tng-button variant="outline">Outline</button>
                <button tng-button variant="text">Text</button>
              </div>
              <div class="form__row form__row--split">
                <label class="check"><tng-checkbox [binary]="true" [ngModel]="true" /> Email me updates</label>
                <tng-toggle-switch ariaLabel="Dark panels" [ngModel]="true" />
              </div>
              <div class="form__row">
                <tng-tag severity="primary">Primary</tng-tag>
                <tng-tag severity="success">Success</tng-tag>
                <tng-tag severity="warn">Warning</tng-tag>
                <tng-tag severity="danger">Danger</tng-tag>
              </div>
            </div>
          </tng-card>
        </div>
      </div>
    </section>

    <!-- Closing -->
    <section class="wrap block block--last">
      <div class="final">
        <h2>{{ 'home.closing.heading' | t }}</h2>
        <p>{{ 'home.closing.lead' | t }}</p>
        <div class="cta cta--center">
          <a tng-button size="lg" routerLink="/components">{{ 'home.closing.browse' | t }}</a>
          <a tng-button size="lg" variant="outline" routerLink="/shell">{{ 'home.closing.shell' | t }}</a>
        </div>
      </div>
    </section>
  `,
  styleUrl: './home.scss',
})
export class HomePage {
  private readonly theme = inject(TngTheme);

  protected readonly clients = CLIENTS;
  /** One half of the strip is the list repeated until it is wider than a large screen; the strip shows it twice so the loop has no gap. */
  protected readonly marqueeItems = (() => {
    const half = Array.from({ length: Math.max(1, Math.ceil(8 / CLIENTS.length)) * CLIENTS.length }, (_, i) => CLIENTS[i % CLIENTS.length]);
    return [...half, ...half].map((c, i) => ({ ...c, hidden: i > 0 }));
  })();
  protected readonly shots = [
    { slug: 'grid', link: '/grid', w: 778, h: 668, title: 'home.gallery.shots.grid.title', text: 'home.gallery.shots.grid.text', alt: 'home.gallery.shots.grid.alt' },
    { slug: 'gantt', link: '/gantt', w: 778, h: 545, title: 'home.gallery.shots.gantt.title', text: 'home.gallery.shots.gantt.text', alt: 'home.gallery.shots.gantt.alt' },
    { slug: 'chart', link: '/chart', w: 778, h: 275, title: 'home.gallery.shots.chart.title', text: 'home.gallery.shots.chart.text', alt: 'home.gallery.shots.chart.alt' },
    { slug: 'scheduler', link: '/scheduler', w: 778, h: 743, title: 'home.gallery.shots.scheduler.title', text: 'home.gallery.shots.scheduler.text', alt: 'home.gallery.shots.scheduler.alt' },
    { slug: 'kpi-grid', link: '/kpi-grid', w: 778, h: 449, title: 'home.gallery.shots.kpiGrid.title', text: 'home.gallery.shots.kpiGrid.text', alt: 'home.gallery.shots.kpiGrid.alt' },
    { slug: 'flow-editor', link: '/flow-editor', w: 778, h: 576, title: 'home.gallery.shots.flowEditor.title', text: 'home.gallery.shots.flowEditor.text', alt: 'home.gallery.shots.flowEditor.alt' },
  ];
  protected readonly query = signal('');
  protected readonly copied = signal('');
  protected readonly installCommands = [{ cmd: 'npm install tesserang' }, { cmd: 'ng add tesserang' }];
  protected readonly radius = signal(8);
  protected readonly swatches = SWATCHES;
  protected readonly severity: Record<string, TngSeverity> = { Paid: 'success', Pending: 'warn', Shipped: 'primary', Refunded: 'danger' };

  protected readonly team: { name: string; role: string; tag: string; sev: TngSeverity }[] = [
    { name: 'Asha Sharma', role: 'Designer', tag: 'Online', sev: 'success' },
    { name: 'Ravi Iyer', role: 'Engineer', tag: 'Away', sev: 'warn' },
    { name: 'Meera Nair', role: 'Product', tag: 'Online', sev: 'success' },
  ];

  private readonly minutes = (m: number): Date => new Date(Date.now() - m * 60_000);
  private readonly money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

  protected readonly rows: OrderRow[] = [
    { id: '#10482', placed: this.minutes(2), customer: 'Asha Sharma', product: 'Studio headphones', status: 'Paid', amount: 1249 },
    { id: '#10481', placed: this.minutes(47), customer: 'Ravi Iyer', product: 'Mechanical keyboard', status: 'Pending', amount: 2480.5 },
    { id: '#10480', placed: this.minutes(60 * 5), customer: 'Meera Nair', product: 'Ultrawide monitor', status: 'Shipped', amount: 12960 },
    { id: '#10479', placed: this.minutes(60 * 26), customer: 'Kabir Das', product: 'Standing desk', status: 'Refunded', amount: 389.99 },
  ];

  protected readonly columns: TngGridColumn<OrderRow>[] = [
    { field: 'id', header: 'Order' },
    { field: 'customer', header: 'Customer' },
    { field: 'product', header: 'Product' },
    { field: 'status', header: 'Status' },
    { field: 'placed', header: 'Ordered' },
    { field: 'amount', header: 'Amount', type: 'number' },
  ];

  /** "2 min ago", "5 hr ago", "Yesterday". */
  protected ago(d: Date): string {
    const m = Math.round((Date.now() - d.getTime()) / 60_000);
    if (m < 1) return 'Just now';
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} hr ago`;
    const days = Math.round(h / 24);
    return days === 1 ? 'Yesterday' : `${days} days ago`;
  }

  protected fmt(n: number): string {
    return this.money.format(n);
  }

  protected readonly versions = [{ n: 22, current: true }, { n: 21, current: false }, { n: 20, current: false }];

  protected readonly modern = [
    { title: 'home.modern.items.signals.title', text: 'home.modern.items.signals.text' },
    { title: 'home.modern.items.onPush.title', text: 'home.modern.items.onPush.text' },
    { title: 'home.modern.items.forms.title', text: 'home.modern.items.forms.text' },
    { title: 'home.modern.items.standalone.title', text: 'home.modern.items.standalone.text' },
    { title: 'home.modern.items.typed.title', text: 'home.modern.items.typed.text' },
  ];

  protected readonly signalSample = `import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { TngSelect, TngSlider, TngToggleSwitch } from 'tesserang';

@Component({
  selector: 'app-settings',
  imports: [FormField, TngSelect, TngSlider, TngToggleSwitch],
  template: \`
    <tng-select [formField]="f.plan" [options]="plans" />
    <tng-slider [formField]="f.seats" />
    <tng-toggle-switch [formField]="f.on" />
  \`,
})
export class Settings {
  protected readonly plans = ['Free', 'Team', 'Business'];
  private readonly model = signal({ plan: 'Team', seats: 12, on: true });
  protected readonly f = form(this.model);
}`;

  protected readonly features = [
    { icon: 'sparkles', hue: '#7c3aed', title: 'home.features.items.ai.title', text: 'home.features.items.ai.text' },
    { icon: 'terminal', hue: '#0891b2', title: 'home.features.items.setup.title', text: 'home.features.items.setup.text' },
    { icon: 'sliders', hue: '#0369a1', title: 'home.features.items.theming.title', text: 'home.features.items.theming.text' },
    { icon: 'moon', hue: '#6366f1', title: 'home.features.items.darkMode.title', text: 'home.features.items.darkMode.text' },
    { icon: 'layers', hue: '#0d9488', title: 'home.features.items.shell.title', text: 'home.features.items.shell.text' },
    { icon: 'grid', hue: '#d97706', title: 'home.features.items.grid.title', text: 'home.features.items.grid.text' },
    { icon: 'shield', hue: '#16a34a', title: 'home.features.items.accessible.title', text: 'home.features.items.accessible.text' },
    { icon: 'globe', hue: '#0284c7', title: 'home.features.items.i18n.title', text: 'home.features.items.i18n.text' },
    { icon: 'zap', hue: '#db2777', title: 'home.features.items.modern.title', text: 'home.features.items.modern.text' },
  ];

  protected copyInstall(cmd: string): void {
    void navigator.clipboard
      ?.writeText(cmd)
      .then(() => {
        this.copied.set(cmd);
        setTimeout(() => this.copied.set(''), 1600);
      })
      .catch(() => this.copied.set(''));
  }

  protected brandNow(): string {
    return (this.theme.brand() ?? '#0369a1').toLowerCase();
  }

  protected brandName(): string {
    return SWATCHES.find((s) => s.color === this.brandNow())?.name ?? 'home.theming.colours.custom';
  }

  protected isBrand(color: string): boolean {
    return (this.theme.brand() ?? '#0369a1').toLowerCase() === color;
  }

  protected brand(color: string): void {
    this.theme.setBrand(color);
  }

  protected setRadius(px: number): void {
    this.radius.set(px);
    this.theme.tokens({ radius: `${px}px`, 'radius-sm': `${Math.max(0, px - 2)}px` });
  }
}
