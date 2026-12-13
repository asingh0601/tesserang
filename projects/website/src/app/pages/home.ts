import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TngAvatar, TngButton, TngCard, TngCodeBlock, TngCheckbox, TngIcon, TngInputText, TngSeverity, TngStat, TngTag, TngTheme, TngToggleSwitch } from 'tesserang';
import { TngDataGrid, TngGridCell, TngGridColumn } from 'tesserang/data';

interface OrderRow {
  id: string;
  placed: Date;
  customer: string;
  product: string;
  status: 'Paid' | 'Pending' | 'Shipped' | 'Refunded';
  amount: number;
}

const SWATCHES = [
  { name: 'Ocean', color: '#0369a1' },
  { name: 'Navy', color: '#1e3a8a' },
  { name: 'Slate', color: '#334155' },
  { name: 'Teal', color: '#0f766e' },
  { name: 'Forest', color: '#166534' },
  { name: 'Claret', color: '#881337' },
];

@Component({
  imports: [FormsModule, RouterLink, TngAvatar, TngButton, TngCard, TngCodeBlock, TngCheckbox, TngDataGrid, TngGridCell, TngIcon, TngInputText, TngStat, TngTag, TngToggleSwitch],
  template: `
    <!-- Hero -->
    <section class="hero">
      <div class="hero__mesh" aria-hidden="true"></div>
      <div class="wrap hero__grid">
        <div class="hero__copy">
          <a class="pill" routerLink="/grid"><span class="pill__new">Featured</span> Data grid with virtual scroll, selection and resizable columns <tng-icon name="arrow-right" /></a>
          <h1>Build Angular apps from <span class="grad">one design system</span>.</h1>
          <p class="hero__lead">
            Components, an app shell and a data grid that share a single set of design tokens. Change one colour and
            the whole interface follows, in light or dark.
          </p>
          <div class="cta">
            <a tng-button size="lg" routerLink="/components">Get started <tng-icon name="arrow-right" /></a>
            <a tng-button size="lg" variant="outline" routerLink="/theming">Theme designer</a>
          </div>
          <div class="installs">
            @for (c of installCommands; track c.cmd) {
              <div class="install">
                <code><span>$</span> {{ c.cmd }}</code>
                <button type="button" (click)="copyInstall(c.cmd)" [attr.aria-label]="copied() === c.cmd ? 'Copied' : 'Copy ' + c.cmd">
                  <tng-icon [name]="copied() === c.cmd ? 'check' : 'copy'" />
                </button>
              </div>
            }
          </div>
          <p class="installs__hint">Use <code>ng add tesserang</code> in an Angular app: it installs the package, adds the theme and sets up the providers. <a routerLink="/installation">All install steps</a></p>
          <a class="ai-strip" routerLink="/ai">
            <tng-icon name="sparkles" />
            <span><strong>Compatible with AI.</strong> Every component has a Markdown page, <code>llms.txt</code>, <code>AGENTS.md</code> and an MCP server, so coding agents can use it correctly.</span>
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

    <!-- Component gallery: plain images (light and dark), no live components, loaded only when scrolled to -->
    <section class="wrap block gallery">
      <p class="eyebrow">The components</p>
      <h2 class="block__title">More than a form kit</h2>
      <p class="block__lead">A virtual-scrolling data grid, Gantt, scheduler, charts, KPI tiles and a flow editor, all from the same design tokens.</p>
      <div class="shots">
        @for (s of shots; track s.slug) {
          <a class="shot" [routerLink]="s.link">
            <span class="shot__frame" [style.aspect-ratio]="s.w + ' / ' + s.h">
              <img class="shot__img shot__img--light" [src]="'/home/' + s.slug + '-light.webp'" [alt]="s.alt" [attr.width]="s.w" [attr.height]="s.h" loading="lazy" decoding="async" />
              <img class="shot__img shot__img--dark" [src]="'/home/' + s.slug + '-dark.webp'" [alt]="s.alt" [attr.width]="s.w" [attr.height]="s.h" loading="lazy" decoding="async" />
            </span>
            <span class="shot__cap"><strong>{{ s.title }}</strong><small>{{ s.text }}</small></span>
          </a>
        }
      </div>
    </section>

    <!-- Features -->
    <section class="wrap block">
      <p class="eyebrow">Why TesseraNG</p>
      <h2 class="block__title">Everything in one coherent system</h2>
      <p class="block__lead">One set of tokens drives every component, so screens stay consistent as the product grows.</p>
      <div class="features">
        @for (f of features; track f.title) {
          <article class="feature" [style.--f]="f.hue">
            <span class="feature__icon"><tng-icon [name]="f.icon" /></span>
            <h3>{{ f.title }}</h3>
            <p>{{ f.text }}</p>
          </article>
        }
      </div>
    </section>

    <!-- Modern Angular -->
    <section class="wrap block modern">
      <p class="eyebrow">Built for modern Angular</p>
      <h2 class="block__title">Signals all the way down</h2>
      <p class="block__lead">No decorators, no manual change detection, no module boilerplate. Just the current Angular APIs, end to end.</p>
      <div class="modern__grid">
        <ul class="modern__list">
          @for (m of modern; track m.title) {
            <li>
              <span class="modern__tick"><tng-icon name="check" /></span>
              <div><h3>{{ m.title }}</h3><p>{{ m.text }}</p></div>
            </li>
          }
        </ul>
        <div class="modern__code">
          <tng-code-block [code]="signalSample" language="ts" />
        </div>
      </div>
      <div class="compat" aria-label="Supported Angular versions">
        <span class="compat__label">Supported Angular</span>
        @for (v of versions; track v.n) {
          <span class="compat__chip" [class.is-current]="v.current">Angular {{ v.n }} @if (v.current) { <small>current</small> }</span>
        }
        <span class="compat__note">Angular 20 or newer. Peer dependencies only: no CDK, no extra runtime.</span>
      </div>
    </section>

    <!-- Theming -->
    <section class="wrap block theming">
      <p class="eyebrow">Theming</p>
      <h2 class="block__title">Change it once, see it everywhere</h2>
      <p class="block__lead">Pick a brand colour and a corner radius. Every component updates, and so does this whole page.</p>

      <div class="stage">
        <div class="stage__controls">
          <div class="ctl">
            <span class="ctl__label">Brand colour <b>{{ brandName() }}</b></span>
            <div class="swatches" role="radiogroup" aria-label="Brand colour">
              @for (s of swatches; track s.name) {
                <button type="button" class="sw" role="radio" [attr.aria-checked]="isBrand(s.color)" [attr.aria-label]="s.name" [title]="s.name" [style.--c]="s.color" (click)="brand(s.color)">
                  @if (isBrand(s.color)) {
                    <tng-icon name="check" />
                  }
                </button>
              }
            </div>
          </div>
          <label class="ctl">
            <span class="ctl__label">Corner radius <b>{{ radius() }}px</b></span>
            <input class="range" type="range" min="0" max="20" [value]="radius()" (input)="setRadius(+$any($event.target).value)" />
          </label>
          <div class="ctl">
            <span class="ctl__label">What changes</span>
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
        <h2>Start building with TesseraNG</h2>
        <p>Browse the components, then shape the theme to your product.</p>
        <div class="cta cta--center">
          <a tng-button size="lg" routerLink="/components">Browse components</a>
          <a tng-button size="lg" variant="outline" routerLink="/shell">See the app shell</a>
        </div>
      </div>
    </section>
  `,
  styleUrl: './home.scss',
})
export class HomePage {
  private readonly theme = inject(TngTheme);

  protected readonly shots = [
    { slug: 'grid', link: '/grid', w: 778, h: 668, title: 'Data grid', text: 'Virtual scrolling, sorting, filters and selection.', alt: 'Data grid with sortable columns and row selection' },
    { slug: 'gantt', link: '/gantt', w: 778, h: 545, title: 'Gantt chart', text: 'Drag to plan, with dependencies and today marker.', alt: 'Gantt chart with tasks, dependencies and a today line' },
    { slug: 'chart', link: '/chart', w: 778, h: 275, title: 'Charts', text: 'Bar, line, area, pie and more, themed by the same tokens.', alt: 'Chart styled with the TesseraNG design tokens' },
    { slug: 'scheduler', link: '/scheduler', w: 778, h: 743, title: 'Scheduler', text: 'Day, week and month views for events.', alt: 'Calendar scheduler showing a week of events' },
    { slug: 'kpi-grid', link: '/kpi-grid', w: 778, h: 449, title: 'KPI tiles', text: 'Metrics with trends and sparklines.', alt: 'Grid of KPI tiles with trend badges and sparklines' },
    { slug: 'flow-editor', link: '/flow-editor', w: 778, h: 576, title: 'Flow editor', text: 'Nodes and connections for workflows and diagrams.', alt: 'Flow editor with connected nodes' },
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
    { title: 'Signal inputs, outputs and model()', text: 'Every component uses input(), output() and model(). There is not a single @Input or @Output in the library.' },
    { title: 'OnPush with computed state', text: 'All components are OnPush and derive their view from signals, so only what changed re-renders.' },
    { title: 'Works with every forms API', text: 'ngModel, reactive forms and Signal Forms ([formField]) bind to the same controls.' },
    { title: 'Standalone and tree-shakeable', text: 'Import the one component you need. No NgModules, and unused components never reach your bundle.' },
    { title: 'Typed and accessible', text: 'Strict types for every input and event, native elements first, keyboard support and visible focus.' },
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
    { icon: 'sparkles', hue: '#7c3aed', title: 'Compatible with AI', text: 'Markdown pages, llms.txt, AGENTS.md and an MCP server let coding agents use every component correctly.' },
    { icon: 'terminal', hue: '#0891b2', title: 'One command setup', text: 'Run ng add tesserang: it installs the package, the theme and the providers for you.' },
    { icon: 'sliders', hue: '#0369a1', title: 'Token driven theming', text: 'Colours, radius, type and spacing are CSS variables, so a re-brand is one call.' },
    { icon: 'moon', hue: '#6366f1', title: 'Light and dark', text: 'Follows the system or the visitor’s choice. Every component ships both looks.' },
    { icon: 'layers', hue: '#0d9488', title: 'App shell included', text: 'Header, sidebar, search, notifications, language and zoom tools.' },
    { icon: 'grid', hue: '#d97706', title: 'A real data grid', text: 'Sort, filter, page, select, resize, export and scroll ten thousand rows.' },
    { icon: 'shield', hue: '#16a34a', title: 'Accessible', text: 'Native elements first, with keyboard support, labels and focus rings.' },
    { icon: 'zap', hue: '#db2777', title: 'Modern Angular', text: 'Standalone, signal based and OnPush. Import what you use and nothing else.' },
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
    return SWATCHES.find((s) => s.color === this.brandNow())?.name ?? 'Custom';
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
