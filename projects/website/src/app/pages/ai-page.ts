import { Component } from '@angular/core';
import { TngCodeBlock, TngCopyButton } from 'tesserang';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import { AI_PROMPTS } from './ai-prompts';
import en from './ai-page.en.json';

registerEn('ai', en);

interface Resource {
  nameKey: string;
  url: string;
  textKey: string;
}

@Component({
  imports: [TngCodeBlock, TngCopyButton, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'ai.title' | t }}</h1>
    <p class="lead">{{ 'ai.lead' | t }}</p>

    <h2>{{ 'ai.available.heading' | t }}</h2>
    <div class="res">
      @for (r of resources; track r.url) {
        <div class="res__row">
          <div class="res__main">
            <strong>{{ r.nameKey | t }}</strong>
            <span>{{ r.textKey | t }}</span>
            <code>{{ r.url }}</code>
          </div>
          <tng-copy-button class="res__copy" variant="text" [value]="r.url" [label]="'ai.available.copyLink' | t" [copiedLabel]="'ai.available.copied' | t" [ariaLabel]="'ai.available.copyLinkTo' | t: { name: (r.nameKey | t) }" [showIcon]="false" />
        </div>
      }
    </div>
    <p [tHtml]="'ai.available.package'"></p>

    <h2>{{ 'ai.pages.heading' | t }}</h2>
    <p [tHtml]="'ai.pages.intro'"></p>

    <h2>{{ 'ai.how.heading' | t }}</h2>
    <ol>
      <li [tHtml]="'ai.how.read'"></li>
      <li [tHtml]="'ai.how.find'"></li>
      <li [tHtml]="'ai.how.fetch'"></li>
      <li [tHtml]="'ai.how.use'"></li>
    </ol>

    <h2>{{ 'ai.prompts.heading' | t }}</h2>
    <p>{{ 'ai.prompts.intro' | t }}</p>
    <div class="prompts">
      @for (p of prompts; track p.title) {
        <article class="prompt">
          <header>
            <h3>{{ p.title }}</h3>
            <tng-copy-button variant="text" [value]="p.text" [label]="'ai.prompts.copy' | t" [copiedLabel]="'ai.prompts.copied' | t" [ariaLabel]="'ai.prompts.copyPrompt' | t: { title: p.title }" [showIcon]="false" />
          </header>
          <p>{{ p.text }}</p>
        </article>
      }
    </div>

    <h2>{{ 'ai.mcp.heading' | t }}</h2>
    <p [tHtml]="'ai.mcp.intro'"></p>
    <tng-code-block [code]="mcpConfig" language="json" />
    <p [tHtml]="'ai.mcp.tools'"></p>
    <tng-code-block [code]="mcpDirect" language="bash" />

    <h2>{{ 'ai.manifest.heading' | t }}</h2>
    <p [tHtml]="'ai.manifest.intro'"></p>
    <tng-code-block [code]="manifestSample" language="json" />

    <h2>{{ 'ai.regen.heading' | t }}</h2>
    <p [tHtml]="'ai.regen.intro'"></p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .res { display: grid; gap: 0.5rem; margin: 0.75rem 0 1rem; }
    .res__row {
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
      padding: 0.65rem 0.8rem 0.65rem 1rem; border: 1px solid var(--tng-border); border-radius: 12px; background: var(--tng-surface);
    }
    .res__main { display: grid; gap: 0.15rem; min-width: 0; }
    .res__main span { color: var(--tng-text-muted); font-size: 0.875rem; }
    .res__main code { font-size: 0.8rem; overflow-wrap: anywhere; }
    .res__copy, .prompt tng-copy-button { flex: none; }
    .prompts { display: grid; gap: 0.75rem; margin: 0.75rem 0 1rem; }
    .prompt { padding: 0.8rem 1rem; border: 1px solid var(--tng-border); border-radius: 12px; background: var(--tng-surface); }
    .prompt header { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
    .prompt h3 { margin: 0; font-size: 1rem; }
    .prompt p { margin: 0.4rem 0 0; color: var(--tng-text-muted); font-size: 0.9rem; overflow-wrap: anywhere; }
    @media (max-width: 520px) {
      .res__row { flex-direction: column; align-items: stretch; }
    }
  `,
})
export class AiPage {
  protected readonly prompts = AI_PROMPTS;
  protected readonly resources: Resource[] = [
    { nameKey: 'ai.resources.llms.name', url: 'https://tesserang.dev/llms.txt', textKey: 'ai.resources.llms.text' },
    { nameKey: 'ai.resources.llmsFull.name', url: 'https://tesserang.dev/llms-full.txt', textKey: 'ai.resources.llmsFull.text' },
    { nameKey: 'ai.resources.agents.name', url: 'https://tesserang.dev/AGENTS.md', textKey: 'ai.resources.agents.text' },
    { nameKey: 'ai.resources.manifest.name', url: 'https://tesserang.dev/tesserang.manifest.json', textKey: 'ai.resources.manifest.text' },
    { nameKey: 'ai.resources.markdown.name', url: 'https://tesserang.dev/components/select.md', textKey: 'ai.resources.markdown.text' },
  ];

  protected readonly mcpConfig = `{ "mcpServers": { "tesserang": { "command": "npx", "args": ["-y", "tesserang", "mcp"] } } }`;
  protected readonly mcpDirect = `node node_modules/tesserang/mcp/server.mjs`;
  protected readonly manifestSample = `{
  "name": "TngSelect",
  "selector": "tng-select",
  "importPath": "tesserang",
  "category": "Form",
  "formControl": true,
  "inputs": [{ "name": "options", "type": "readonly unknown[]", "default": "", "required": false, "description": "..." }],
  "outputs": [{ "name": "changed", "type": "TngSelectChange", "description": "..." }],
  "examples": [{ "title": "Select", "html": "<tng-select ... />", "ts": "..." }],
  "markdownUrl": "https://tesserang.dev/components/select.md"
}`;
}
