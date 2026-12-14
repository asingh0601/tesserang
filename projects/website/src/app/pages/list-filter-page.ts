import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngFilterBar, TngFilterGroup, TngInputText, TngListRow, TngListRowTone, TngSelect, TngTag } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './list-filter-page.en.json';

registerEn('list-filter', en);

interface CaseRow {
  ref: string;
  client: string;
  status: string;
  tone: TngListRowTone;
  court: string;
}

@Component({
  imports: [FormsModule, TngListRow, TngFilterBar, TngFilterGroup, TngSelect, TngInputText, TngTag, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'list-filter.title' | t }}</h1>
    <p class="lead">{{ 'list-filter.lead' | t }}</p>

    <h2>{{ 'list-filter.row.heading' | t }}</h2>
    <p [tHtml]="'list-filter.row.intro'"></p>
    <web-demo [title]="'list-filter.row.demo' | t" [code]="rowCode">
      <div class="list">
        @for (c of cases; track c.ref) {
          <tng-list-row [tone]="c.tone" interactive [ariaLabel]="c.ref" (activated)="opened.set(c.ref)">
            <div>
              <strong>{{ c.ref }}</strong
              ><br />{{ c.client }}
            </div>
            <span meta class="meta">{{ c.court }}</span>
            <tng-tag status [severity]="c.tone === 'success' ? 'success' : c.tone === 'warn' ? 'warn' : 'info'" dot>{{ c.status }}</tng-tag>
            <div actions><button tng-button size="sm" variant="outline">{{ 'list-filter.row.edit' | t }}</button></div>
          </tng-list-row>
        }
        <p class="note" aria-live="polite">{{ 'list-filter.row.opened' | t: { ref: opened() || '-' } }}</p>
      </div>
    </web-demo>

    <h2>{{ 'list-filter.bar.heading' | t }}</h2>
    <p [tHtml]="'list-filter.bar.intro'"></p>
    <web-demo [title]="'list-filter.bar.demo' | t" [code]="barCode">
      <div class="list">
        <tng-filter-bar [(value)]="filters" showChips [collapseBelow]="640" [label]="'list-filter.bar.label' | t" (reset)="status = ''; search = ''">
          <tng-filter-group [label]="'list-filter.bar.status' | t" name="status">
            <tng-select [options]="statuses" [(ngModel)]="status" showClear (ngModelChange)="set('status', $event)" />
          </tng-filter-group>
          <tng-filter-group [label]="'list-filter.bar.search' | t" name="q" grow>
            <input tngInputText [(ngModel)]="search" (ngModelChange)="set('q', $event)" />
          </tng-filter-group>
        </tng-filter-bar>
        @for (c of shown(); track c.ref) {
          <tng-list-row [tone]="c.tone">
            <div>
              <strong>{{ c.ref }}</strong
              ><br />{{ c.client }}
            </div>
            <tng-tag status severity="neutral">{{ c.status }}</tng-tag>
          </tng-list-row>
        } @empty {
          <p class="note">{{ 'list-filter.bar.none' | t }}</p>
        }
      </div>
    </web-demo>

    <h2>{{ 'list-filter.url.heading' | t }}</h2>
    <p [tHtml]="'list-filter.url.intro'"></p>
    <web-demo [title]="'list-filter.url.demo' | t" [code]="urlCode">
      <p class="note">{{ 'list-filter.url.note' | t }}</p>
    </web-demo>

    <h2>{{ 'list-filter.api.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'list-filter.api.row'"></li>
      <li [tHtml]="'list-filter.api.bar'"></li>
      <li [tHtml]="'list-filter.api.group'"></li>
      <li [tHtml]="'list-filter.api.events'"></li>
    </ul>

    <h2>{{ 'list-filter.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'list-filter.a11y.row'"></li>
      <li [tHtml]="'list-filter.a11y.bar'"></li>
      <li [tHtml]="'list-filter.a11y.chips'"></li>
      <li>{{ 'list-filter.a11y.dark' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .list { display: grid; gap: 0.6rem; width: 100%; min-width: 0; }
    .meta { color: var(--tng-text-muted); }
    .note { color: var(--tng-text-muted); margin: 0; }
  `,
})
export class ListFilterPage {
  protected readonly cases: CaseRow[] = [
    { ref: 'DV-1042', client: 'Ada Lovelace', status: 'Filed', tone: 'success', court: 'Kings County' },
    { ref: 'DV-1043', client: 'Grace Hopper', status: 'Waiting', tone: 'warn', court: 'Queens County' },
    { ref: 'DV-1044', client: 'Alan Turing', status: 'New', tone: 'primary', court: 'Nassau County' },
  ];
  protected readonly statuses = ['Filed', 'Waiting', 'New'];
  protected readonly opened = signal('');
  protected readonly filters = signal<Record<string, unknown>>({});
  protected status = '';
  protected search = '';

  protected readonly shown = computed(() => {
    const f = this.filters();
    const q = String(f['q'] ?? '').toLowerCase();
    return this.cases.filter((c) => (!f['status'] || c.status === f['status']) && (!q || (c.ref + c.client).toLowerCase().includes(q)));
  });

  protected set(name: string, value: unknown): void {
    this.filters.update((f) => ({ ...f, [name]: value ?? '' }));
  }

  protected readonly rowCode = `<tng-list-row tone="success" interactive ariaLabel="DV-1042" (activated)="open(c)">
  <div><strong>DV-1042</strong><br />Ada Lovelace</div>
  <span meta>Kings County</span>
  <tng-tag status severity="success" dot>Filed</tng-tag>
  <div actions><button tng-button size="sm" variant="outline">Edit</button></div>
</tng-list-row>`;
  protected readonly barCode = `<tng-filter-bar [(value)]="filters" showChips [collapseBelow]="640" label="Case filters" (reset)="clear()">
  <tng-filter-group label="Status" name="status">
    <tng-select [options]="statuses" [(ngModel)]="status" showClear (ngModelChange)="set('status', $event)" />
  </tng-filter-group>
  <tng-filter-group label="Search" name="q" grow>
    <input tngInputText [(ngModel)]="search" (ngModelChange)="set('q', $event)" />
  </tng-filter-group>
</tng-filter-bar>`;
  protected readonly urlCode = `<!-- ?status=Filed&q=ada ; 'f_' gives ?f_status=Filed -->
<tng-filter-bar [(value)]="filters" queryParams>...</tng-filter-bar>
<tng-filter-bar [(value)]="filters" queryParams="f_">...</tng-filter-bar>`;
}
