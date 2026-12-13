import { Component, signal } from '@angular/core';
import { TngCopyButton, TngInputText } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './copy-button-page.en.json';

registerEn('copy-button', en);

@Component({
  imports: [TngCopyButton, TngInputText, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'copy-button.title' | t }}</h1>
    <p class="lead" [tHtml]="'copy-button.lead'"></p>

    <h2>{{ 'copy-button.variants.heading' | t }}</h2>
    <web-demo [title]="'copy-button.variants.demo' | t" [code]="variantCode" [ts]="variantTs">
      <tng-copy-button value="npm install tesserang" />
      <tng-copy-button variant="text" value="npm install tesserang" />
      <tng-copy-button variant="text" value="npm install tesserang" label="Copy command" [showIcon]="false" />
    </web-demo>

    <web-demo [title]="'copy-button.variants.inline' | t" [code]="inlineCode" [ts]="inlineTs">
      <div class="field">
        <input tngInputText readonly aria-label="Invite link" [value]="link" />
        <tng-copy-button [value]="link" label="Copy invite link" copiedLabel="Link copied" (copied)="note.set($event.length)" />
      </div>
      <span class="result">@if (note() !== null) { {{ 'copy-button.variants.copied' | t: { count: note() ?? 0 } }} }</span>
    </web-demo>

    <h2>{{ 'copy-button.computed.heading' | t }}</h2>
    <p [tHtml]="'copy-button.computed.intro'"></p>
    <web-demo [title]="'copy-button.computed.demo' | t" [code]="fnCode" [ts]="fnTs">
      <tng-copy-button variant="text" [value]="stamp" label="Copy timestamp" copiedLabel="Copied" />
      <tng-copy-button variant="text" [value]="broken" label="Copy (fails)" errorLabel="Could not copy" (failed)="failed.set(true)" />
      <span class="result">{{ failed() ? ('copy-button.computed.failed' | t) : '' }}</span>
    </web-demo>

    <h2>{{ 'copy-button.i18n.heading' | t }}</h2>
    <web-demo [title]="'copy-button.i18n.demo' | t" [code]="i18nCode" [ts]="i18nTs">
      <tng-copy-button variant="text" value="IBAN DE89 3704 0044 0532 0130 00" label="Copiar" copiedLabel="Copiado" errorLabel="Error al copiar" [timeout]="4000" />
      <tng-copy-button variant="text" value="nothing" label="Disabled" disabled />
    </web-demo>

    <h2>{{ 'copy-button.styling.heading' | t }}</h2>
    <p [tHtml]="'copy-button.styling.intro'"></p>

    <h2>{{ 'copy-button.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'copy-button.a11y.button'"></li>
      <li [tHtml]="'copy-button.a11y.name'"></li>
      <li [tHtml]="'copy-button.a11y.live'"></li>
      <li>{{ 'copy-button.a11y.colour' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .result { color: var(--tng-text-muted); font-size: 0.875rem; }
    .field { display: flex; align-items: center; gap: 0.5rem; width: min(100%, 28rem); }
    .field input { flex: 1; min-width: 0; }
    kbd { padding: 0.05rem 0.35rem; border: 1px solid var(--tng-border-strong); border-bottom-width: 2px; border-radius: 5px; background: var(--tng-surface-raised); font: inherit; font-size: 0.8em; }
  `,
})
export class CopyButtonPage {
  protected readonly link = 'https://example.com/invite/9f3a-77c2-b10e';
  protected readonly note = signal<number | null>(null);
  protected readonly failed = signal(false);
  protected readonly stamp = () => new Date().toISOString();
  protected readonly broken = () => {
    throw new Error('nothing to copy');
  };

  protected readonly variantCode = `<tng-copy-button value="npm install tesserang" />
<tng-copy-button variant="text" value="npm install tesserang" />
<tng-copy-button variant="text" value="npm install tesserang" label="Copy command" [showIcon]="false" />`;
  protected readonly variantTs = `// imports: [TngCopyButton]`;

  protected readonly inlineCode = `<input tngInputText readonly [value]="link" aria-label="Invite link" />
<tng-copy-button [value]="link" label="Copy invite link" copiedLabel="Link copied" (copied)="onCopied($event)" />`;
  protected readonly inlineTs = `link = 'https://example.com/invite/9f3a-77c2-b10e';
onCopied(text: string) { this.analytics.track('invite_copied', text.length); }`;

  protected readonly fnCode = `<tng-copy-button variant="text" [value]="stamp" label="Copy timestamp" />
<tng-copy-button variant="text" [value]="broken" errorLabel="Could not copy" (failed)="onFailed()" />`;
  protected readonly fnTs = `stamp = () => new Date().toISOString();
// may also be async: () => fetch('/api/token').then((r) => r.text())
broken = () => { throw new Error('nothing to copy'); };`;

  protected readonly i18nCode = `<tng-copy-button variant="text" value="IBAN DE89 3704 0044 0532 0130 00"
  label="Copiar" copiedLabel="Copiado" errorLabel="Error al copiar" [timeout]="4000" />
<tng-copy-button variant="text" value="nothing" label="Disabled" disabled />`;
  protected readonly i18nTs = `// every text is an input, so it can come from your translation service`;
}
