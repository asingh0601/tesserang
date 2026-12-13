import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  TngAvatar,
  TngButton,
  TngCard,
  TngCheckbox,
  TngDataGrid,
  TngGridCell,
  TngGridColumn,
  TngIcon,
  TngInputText,
  TngSeverity,
  TngStat,
  TngTag,
  TngTheme,
  TngToggleSwitch,
} from 'tesserang';

interface OrderRow {
  customer: string;
  product: string;
  status: 'Paid' | 'Pending' | 'Shipped' | 'Refunded';
  amount: number;
}

const SWATCHES = [
  { name: 'Ocean', color: '#0369a1' },
  { name: 'Indigo', color: '#4338ca' },
  { name: 'Violet', color: '#7c3aed' },
  { name: 'Rose', color: '#e11d48' },
  { name: 'Amber', color: '#b45309' },
  { name: 'Forest', color: '#15803d' },
];

@Component({
  imports: [FormsModule, RouterLink, TngAvatar, TngButton, TngCard, TngCheckbox, TngDataGrid, TngGridCell, TngIcon, TngInputText, TngStat, TngTag, TngToggleSwitch],
  template: `
    <!-- Hero -->
    <section class="hero">
      <div class="hero__mesh" aria-hidden="true"></div>
      <div class="wrap hero__grid">
        <div class="hero__copy">
          <a class="pill" routerLink="/grid"><span class="pill__new">New</span> Data grid with virtual scroll <tng-icon name="arrow-right" /></a>
          <h1>Build Angular apps from <span class="grad">one design system</span>.</h1>
          <p class="hero__lead">
            Components, an app shell and a data grid that share a single set of design tokens. Change one colour and
            the whole interface follows, in light or dark.
          </p>
          <div class="cta">
            <a tng-button size="lg" routerLink="/components">Get started <tng-icon name="arrow-right" /></a>
            <a tng-button size="lg" variant="outline" routerLink="/theming">Theme designer</a>
          </div>
          <div class="install">
            <code><span>$</span> npm install tesserang</code>
            <button type="button" (click)="copyInstall()" [attr.aria-label]="copied() ? 'Copied' : 'Copy command'">
              <tng-icon [name]="copied() ? 'check' : 'copy'" />
            </button>
          </div>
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
              <ng-template tngCell="status" let-value>
                <tng-tag [severity]="severity[value]">{{ value }}</tng-tag>
              </ng-template>
            </tng-data-grid>
          </div>
        </div>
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

    <!-- Theming -->
    <section class="theming">
      <div class="theming__glow" aria-hidden="true"></div>
      <div class="wrap play">
        <div class="play__copy">
          <p class="eyebrow eyebrow--left">Theming</p>
          <h2 class="block__title block__title--left">Change it once, see it everywhere</h2>
          <p class="block__lead block__lead--left">Pick a brand colour and a corner radius. Every component updates, and so does this whole page.</p>
          <div class="swatches" role="radiogroup" aria-label="Brand colour">
            @for (s of swatches; track s.name) {
              <button type="button" class="sw" role="radio" [attr.aria-checked]="isBrand(s.color)" [attr.aria-label]="s.name" [style.background]="s.color" (click)="brand(s.color)">
                @if (isBrand(s.color)) {
                  <tng-icon name="check" />
                }
              </button>
            }
          </div>
          <label class="radius">
            <span>Corner radius <b>{{ radius() }}px</b></span>
            <input type="range" min="0" max="20" [value]="radius()" (input)="setRadius(+$any($event.target).value)" />
          </label>
        </div>
        <tng-card class="play__card" title="Account settings" subtitle="Live preview">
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

  protected readonly query = signal('');
  protected readonly copied = signal(false);
  protected readonly radius = signal(8);
  protected readonly swatches = SWATCHES;
  protected readonly severity: Record<string, TngSeverity> = { Paid: 'success', Pending: 'warn', Shipped: 'primary', Refunded: 'danger' };

  protected readonly team: { name: string; role: string; tag: string; sev: TngSeverity }[] = [
    { name: 'Asha Sharma', role: 'Designer', tag: 'Online', sev: 'success' },
    { name: 'Ravi Iyer', role: 'Engineer', tag: 'Away', sev: 'warn' },
    { name: 'Meera Nair', role: 'Product', tag: 'Online', sev: 'success' },
  ];

  protected readonly rows: OrderRow[] = [
    { customer: 'Asha Sharma', product: 'Studio headphones', status: 'Paid', amount: 180 },
    { customer: 'Ravi Iyer', product: 'Mechanical keyboard', status: 'Pending', amount: 240 },
    { customer: 'Meera Nair', product: 'Ultrawide monitor', status: 'Shipped', amount: 520 },
    { customer: 'Kabir Das', product: 'Standing desk', status: 'Refunded', amount: 310 },
  ];

  protected readonly columns: TngGridColumn<OrderRow>[] = [
    { field: 'customer', header: 'Customer' },
    { field: 'product', header: 'Product' },
    { field: 'status', header: 'Status' },
    { field: 'amount', header: 'Amount', type: 'number', format: (v) => `$${(v as number).toLocaleString()}` },
  ];

  protected readonly features = [
    { icon: 'sliders', hue: '#0369a1', title: 'Token driven theming', text: 'Colours, radius, type and spacing are CSS variables, so a re-brand is one call.' },
    { icon: 'moon', hue: '#6366f1', title: 'Light and dark', text: 'Follows the system or the visitor’s choice. Every component ships both looks.' },
    { icon: 'layers', hue: '#0d9488', title: 'App shell included', text: 'Header, sidebar, search, notifications, language and zoom tools.' },
    { icon: 'grid', hue: '#d97706', title: 'A real data grid', text: 'Sort, filter, page, select, resize, export and scroll ten thousand rows.' },
    { icon: 'shield', hue: '#16a34a', title: 'Accessible', text: 'Native elements first, with keyboard support, labels and focus rings.' },
    { icon: 'zap', hue: '#db2777', title: 'Modern Angular', text: 'Standalone, signal based and OnPush. Import what you use and nothing else.' },
  ];

  protected copyInstall(): void {
    void navigator.clipboard?.writeText('npm install tesserang').then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1600);
    });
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
