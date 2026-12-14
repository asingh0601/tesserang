import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  TngAvatar, TngCard, TngCheckbox, TngChoiceCards, TngChoiceOption, TngClearable, TngInputText, TngMessage, TngSelectButton,
  TngTab, TngTabContent, TngTabs, TngTag, TngToggleSwitch, TngButton,
} from 'tesserang';
import { TngTable } from 'tesserang/data';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './variants-page.en.json';

registerEn('variants', en);

@Component({
  imports: [DemoBlock, SiteTranslatePipe, FormsModule, TngTag, TngMessage, TngCard, TngAvatar, TngTabs, TngTab, TngTabContent, TngSelectButton, TngTable, TngChoiceCards, TngClearable, TngInputText, TngCheckbox, TngToggleSwitch, TngButton],
  template: `
    <h1>{{ 'variants.title' | t }}</h1>
    <p class="lead">{{ 'variants.lead' | t }}</p>

    <h2>{{ 'variants.tag.heading' | t }}</h2>
    <web-demo [title]="'variants.tag.demo' | t" [code]="codes.tag">
      <div class="row">
        <tng-tag severity="success" dot>Paid</tng-tag>
        <tng-tag severity="info" icon="info">Info</tng-tag>
        <tng-tag severity="danger" size="sm">Overdue</tng-tag>
        <tng-tag size="lg" color="#7c3aed">Custom</tng-tag>
      </div>
    </web-demo>

    <h2>{{ 'variants.message.heading' | t }}</h2>
    <web-demo [title]="'variants.message.demo' | t" [code]="codes.message">
      <tng-message severity="error" [title]="'variants.message.title' | t" [text]="'variants.message.text' | t">
        <button actions tng-button size="sm" severity="danger" variant="outline">{{ 'variants.message.retry' | t }}</button>
      </tng-message>
      <tng-message severity="success" icon="check" [showIcon]="true" [text]="'variants.message.plain' | t" />
    </web-demo>

    <h2>{{ 'variants.card.heading' | t }}</h2>
    <web-demo [title]="'variants.card.demo' | t" [code]="codes.card">
      <tng-card [title]="'variants.card.title' | t" [subtitle]="'variants.card.sub' | t" icon="file-text" tone="warning" interactive (activated)="clicks.set(clicks() + 1)">
        {{ 'variants.card.body' | t }} ({{ clicks() }})
      </tng-card>
    </web-demo>

    <h2>{{ 'variants.avatar.heading' | t }}</h2>
    <web-demo [title]="'variants.avatar.demo' | t" [code]="codes.avatar">
      <div class="row">
        <tng-avatar label="Ravi Kumar Singh" [size]="48" tone="success" status="online" initialsMode="first-last" />
        <tng-avatar label="Asha Rao" tone="danger" status="busy" />
        <tng-avatar label="Acme Law" icon="building" shape="square" size="lg" tone="info" />
        <tng-avatar label="Zed" size="xs" tone="neutral" />
      </div>
    </web-demo>

    <h2>{{ 'variants.tabs.heading' | t }}</h2>
    <web-demo [title]="'variants.tabs.demo' | t" [code]="codes.tabs">
      <tng-tabs [(value)]="tab" keepAlive>
        <tng-tab value="notes" [label]="'variants.tabs.one' | t"><input tngInputText [placeholder]="'variants.tabs.typed' | t" /></tng-tab>
        <tng-tab value="heavy" [label]="'variants.tabs.two' | t"><ng-template tngTabContent><p>Built on first open.</p></ng-template></tng-tab>
      </tng-tabs>
    </web-demo>

    <h2>{{ 'variants.select.heading' | t }}</h2>
    <web-demo [title]="'variants.select.demo' | t" [code]="codes.select">
      <tng-select-button [(ngModel)]="status" [options]="statuses" optionLabel="label" optionValue="value" optionBadge="count" optionIcon="icon" overflow="wrap" />
    </web-demo>

    <h2>{{ 'variants.table.heading' | t }}</h2>
    <web-demo [title]="'variants.table.demo' | t" [code]="codes.table">
      <table tngTable class="tng-table--bare tng-table--caps tng-table--cards">
        <thead><tr><th>Invoice</th><th>Status</th><th class="tng-cell-hide-sm">Owner</th></tr></thead>
        <tbody>
          <tr><td class="tng-cell-title" data-label="Invoice">#1042</td><td data-label="Status">Paid</td><td class="tng-cell-hide-sm" data-label="Owner">Asha</td></tr>
          <tr class="tng-row--danger"><td class="tng-cell-title" data-label="Invoice">#1043</td><td data-label="Status">Overdue</td><td class="tng-cell-hide-sm" data-label="Owner">Ravi</td></tr>
          <tr class="tng-row--muted"><td class="tng-cell-title" data-label="Invoice">#1044</td><td data-label="Status">Draft</td><td class="tng-cell-hide-sm" data-label="Owner">Asha</td></tr>
        </tbody>
      </table>
    </web-demo>

    <h2>{{ 'variants.choice.heading' | t }}</h2>
    <web-demo [title]="'variants.choice.demo' | t" [code]="codes.choice">
      <tng-choice-cards [(ngModel)]="plan" [options]="plans" ariaLabel="Plan" />
      <p><tng-clearable><input tngInputText [(ngModel)]="query" placeholder="Search" /></tng-clearable></p>
    </web-demo>

    <h2>{{ 'variants.toggle.heading' | t }}</h2>
    <web-demo [title]="'variants.toggle.demo' | t" [code]="codes.toggle">
      <div class="row">
        <tng-checkbox [binary]="true" size="sm" ariaLabel="Small" />
        <tng-checkbox [binary]="true" size="lg" tone="success" ariaLabel="Allowed" [(ngModel)]="allowed" />
        <tng-toggle-switch [label]="'variants.toggle.alerts' | t" [hint]="'variants.toggle.alertsHint' | t" />
      </div>
    </web-demo>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { margin: 0 0 1rem; color: var(--tng-text-muted); }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
    tng-message { display: flex; margin-bottom: 0.5rem; }
  `,
})
export class VariantsPage {
  protected readonly clicks = signal(0);
  protected tab: 'notes' | 'heavy' | undefined = 'notes';
  protected status = 1;
  protected allowed = true;
  protected plan: string | null = 'pro';
  protected query = 'invoice';
  protected readonly statuses = [{ label: 'Open', value: 1, count: 12, icon: 'inbox' }, { label: 'Paid', value: 2, count: 40 }, { label: 'Overdue', value: 3, count: 3 }, { label: 'Void', value: 4 }, { label: 'Draft', value: 5, count: 1 }];
  protected readonly plans: TngChoiceOption<string>[] = [
    { value: 'free', label: 'Free', description: 'For trying it out', meta: '$0', icon: 'user' },
    { value: 'pro', label: 'Pro', description: 'For a small office', meta: '$29', icon: 'zap' },
    { value: 'team', label: 'Team', description: 'Unlimited seats', meta: '$99', icon: 'users' },
  ];
  protected readonly codes = {
    tag: `<tng-tag severity="success" dot>Paid</tng-tag>\n<tng-tag icon="info" severity="info" size="sm">Info</tng-tag>\n<tng-tag color="#7c3aed">Custom</tng-tag>`,
    message: `<tng-message severity="error" title="Payment failed" text="Your card was declined.">\n  <button actions tng-button size="sm" severity="danger" variant="outline">Retry</button>\n</tng-message>`,
    card: `<tng-card title="Open invoices" icon="file-text" tone="warning" interactive (activated)="open()">...</tng-card>`,
    avatar: `<tng-avatar label="Ravi Kumar Singh" [size]="48" tone="success" status="online" initialsMode="first-last" />\n<tng-avatar label="Acme" icon="building" shape="square" />`,
    tabs: `<tng-tabs [(value)]="tab" keepAlive>\n  <tng-tab value="a" label="Notes">...</tng-tab>\n  <tng-tab value="b" label="Heavy"><ng-template tngTabContent><app-heavy /></ng-template></tng-tab>\n</tng-tabs>\n<!-- hidePanels: strip only, read [(value)] -->`,
    select: `<tng-select-button [(ngModel)]="status" [options]="statuses" optionLabel="label" optionValue="value" optionBadge="count" optionIcon="icon" overflow="wrap" />`,
    table: `<table tngTable class="tng-table--bare tng-table--caps tng-table--cards tng-table--sticky">\n  <tr class="tng-row--danger"><td class="tng-cell-title" data-label="Invoice">#1043</td>...</tr>\n</table>`,
    choice: `<tng-choice-cards [(ngModel)]="plan" [options]="plans" [columns]="3" />\n<tng-clearable><input tngInputText [(ngModel)]="query" /></tng-clearable>`,
    toggle: `<tng-checkbox [binary]="true" size="lg" tone="success" />\n<tng-toggle-switch label="E-mail alerts" hint="Send a mail when an invoice is overdue." />`,
  };
}
