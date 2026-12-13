import { Component, computed, signal, viewChild } from '@angular/core';
import { TngCopyButton } from 'tesserang';
import { TNG_EMAIL_STARTER_TAGS, TngEmailBuilder, TngEmailDesign, TngEmailExport, tngEmailLint, tngEmailStarterNewsletter, tngEmailToHtml, tngEmailToText } from 'tesserang/messaging';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './email-builder-page.en.json';

registerEn('email-builder', en);

@Component({
  imports: [TngEmailBuilder, TngCopyButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  styles: `
    .exp { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; margin-top: 0.75rem; }
    .exp__head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.35rem; font-weight: 600; }
    .exp pre { margin: 0; max-height: 22rem; overflow: auto; padding: 0.75rem; border: 1px solid var(--tng-border); border-radius: 8px; background: var(--tng-surface-raised); font-size: 0.75rem; white-space: pre-wrap; overflow-wrap: anywhere; }
    @media (max-width: 760px) { .exp { grid-template-columns: minmax(0, 1fr); } }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; margin: 0.5rem 0; }
  `,
  template: `
    <h1>{{ 'email-builder.title' | t }}</h1>
    <p class="lead">{{ 'email-builder.lead' | t }}</p>

    <web-demo [title]="'email-builder.demos.full.title' | t" [code]="fullCode" [ts]="fullTs">
      <tng-email-builder #builder [(design)]="design" [mergeTags]="tags" (blockSelect)="selected.set($event?.type ?? 'none')" (exported)="exported.set($event)" />
      <p class="muted" [tHtml]="'email-builder.demos.full.status'" [tHtmlParams]="{ selected: selected(), blocks: design().blocks.length, checks: issueCount() }"></p>
    </web-demo>

    <h2>{{ 'email-builder.blocks.heading' | t }}</h2>
    <p>{{ 'email-builder.blocks.intro' | t }}</p>
    <p [tHtml]="'email-builder.blocks.noHtml'"></p>

    <h2>{{ 'email-builder.mergeTags.heading' | t }}</h2>
    <p [tHtml]="'email-builder.mergeTags.intro'"></p>

    <web-demo [title]="'email-builder.demos.readonly.title' | t" [code]="readonlyCode" [ts]="readonlyTs">
      <tng-email-builder [design]="design()" [mergeTags]="tags" [readonly]="true" style="--tng-eb-height: 34rem" />
    </web-demo>

    <web-demo [title]="'email-builder.demos.export.title' | t" [code]="exportCode" [ts]="exportTs">
      <div class="row">
        <button type="button" class="demo__btn" (click)="refresh()">{{ 'email-builder.demos.export.button' | t }}</button>
        <span class="muted">{{ 'email-builder.demos.export.size' | t: { size: size() } }}</span>
      </div>
      <div class="exp">
        <div>
          <div class="exp__head">HTML <tng-copy-button [value]="html()" variant="text" [label]="'email-builder.demos.export.copyHtml' | t" /></div>
          <pre tabindex="0" [attr.aria-label]="'email-builder.demos.export.htmlLabel' | t">{{ html() }}</pre>
        </div>
        <div>
          <div class="exp__head">{{ 'email-builder.demos.export.plainText' | t }} <tng-copy-button [value]="text()" variant="text" [label]="'email-builder.demos.export.copyText' | t" /></div>
          <pre tabindex="0" [attr.aria-label]="'email-builder.demos.export.textLabel' | t">{{ text() }}</pre>
        </div>
      </div>
    </web-demo>

    <h2>{{ 'email-builder.exported.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'email-builder.exported.tables'"></li>
      <li>{{ 'email-builder.exported.outlook' | t }}</li>
      <li>{{ 'email-builder.exported.preheader' | t }}</li>
      <li>{{ 'email-builder.exported.buttons' | t }}</li>
      <li>{{ 'email-builder.exported.social' | t }}</li>
    </ul>

    <h2>{{ 'email-builder.checks.heading' | t }}</h2>
    <p [tHtml]="'email-builder.checks.intro'"></p>

    <h2>{{ 'email-builder.preview.heading' | t }}</h2>
    <p>{{ 'email-builder.preview.intro' | t }}</p>

    <h2>{{ 'email-builder.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'email-builder.a11y.palette' | t }}</li>
      <li>{{ 'email-builder.a11y.canvas' | t }}</li>
      <li>{{ 'email-builder.a11y.drag' | t }}</li>
      <li [tHtml]="'email-builder.a11y.announce'"></li>
    </ul>
  `,
})
export class EmailBuilderPage {
  private readonly builder = viewChild<TngEmailBuilder>('builder');
  protected readonly tags = TNG_EMAIL_STARTER_TAGS;
  protected readonly design = signal<TngEmailDesign>(tngEmailStarterNewsletter());
  protected readonly selected = signal('none');
  protected readonly exported = signal<TngEmailExport | null>(null);
  protected readonly issueCount = computed(() => tngEmailLint(this.design(), { mergeTags: this.tags }).length);
  protected readonly html = signal('');
  protected readonly text = signal('');
  protected readonly size = computed(() => (this.html().length / 1000).toFixed(1));

  constructor() {
    this.refresh();
  }

  protected refresh(): void {
    const b = this.builder();
    const out = b ? b.exportNow() : { html: tngEmailToHtml(this.design(), { mergeTags: this.tags }), text: tngEmailToText(this.design(), { mergeTags: this.tags }) };
    this.html.set(out.html);
    this.text.set(out.text);
  }

  protected readonly fullCode = `<tng-email-builder
  [(design)]="design"
  [mergeTags]="tags"
  (blockSelect)="selected = $event"
  (exported)="send($event)" />`;
  protected readonly fullTs = `import { TngEmailBuilder, TngEmailDesign, tngEmailStarterNewsletter } from 'tesserang/messaging';

design = signal<TngEmailDesign>(tngEmailStarterNewsletter());
tags = [
  { label: 'First name', value: '{{first_name}}', sample: 'Priya' },
  { label: 'Unsubscribe link', value: '{{unsubscribe_url}}' },
];

send(e: { html: string; text: string }) {
  // hand both to your own sending service; the builder never sends anything
}`;
  protected readonly readonlyCode = `<tng-email-builder [design]="design()" [mergeTags]="tags" [readonly]="true" />`;
  protected readonly readonlyTs = `// Preview only: no palette or panels, with desktop/mobile and light/dark toggles.`;
  protected readonly exportCode = `<button (click)="export()">Export</button>
<pre>{{ '{{ html() }}' }}</pre>
<tng-copy-button [value]="html()" variant="text" label="Copy HTML" />`;
  protected readonly exportTs = `import { tngEmailToHtml, tngEmailToText } from 'tesserang/messaging';

// pure helpers, no component needed (also useful on a server)
html = tngEmailToHtml(design, { mergeTags: tags });
text = tngEmailToText(design, { mergeTags: tags });
// mergeMode: 'sample' replaces tags with their sample values`;
}
