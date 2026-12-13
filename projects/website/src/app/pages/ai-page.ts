import { Component } from '@angular/core';
import { TngCodeBlock, TngCopyButton } from 'tesserang';
import { AI_PROMPTS } from './ai-prompts';

interface Resource {
  name: string;
  url: string;
  text: string;
}

@Component({
  imports: [TngCodeBlock, TngCopyButton],
  template: `
    <h1>AI agents</h1>
    <p class="lead">
      TesseraNG is built to be found and used correctly by AI coding agents (Claude Code, Cursor, Copilot, ChatGPT and others) in any Angular project,
      without reading the library source. Everything below is generated from the same code and docs you are reading, so it stays in step with the library.
    </p>

    <h2>What is available</h2>
    <div class="res">
      @for (r of resources; track r.name) {
        <div class="res__row">
          <div class="res__main">
            <strong>{{ r.name }}</strong>
            <span>{{ r.text }}</span>
            <code>{{ r.url }}</code>
          </div>
          <tng-copy-button class="res__copy" variant="text" [value]="r.url" label="Copy link" copiedLabel="Copied" [ariaLabel]="'Copy link to ' + r.name" [showIcon]="false" />
        </div>
      }
    </div>
    <p>
      The same files ship inside the npm package (<code>node_modules/tesserang/ai/</code> and <code>node_modules/tesserang/AGENTS.md</code>), so an agent
      always reads the documentation of the version that is installed.
    </p>

    <h2>On every docs page</h2>
    <p>
      Each page has a "For AI agents" bar under the breadcrumb. <strong>Copy page as Markdown</strong> puts the page's Markdown on your clipboard,
      <strong>View Markdown</strong> opens the file, and <strong>Open in ChatGPT</strong> and <strong>Open in Claude</strong> open that assistant with a prefilled prompt that
      contains the Markdown link. They are plain links: nothing is tracked and no data is sent by this site.
    </p>

    <h2>How an agent should work</h2>
    <ol>
      <li>Read <code>AGENTS.md</code> once: setup, conventions, forms, theming, overlays and the pitfalls.</li>
      <li>Find the component in <code>llms.txt</code> or search the manifest by name, selector or synonym.</li>
      <li>Fetch that component's Markdown page and copy its example: it has the import line, the full API and the gotchas.</li>
      <li>Use the exact selector and class from the page; never import from deep paths or create an NgModule.</li>
    </ol>

    <h2>Copy-ready prompts</h2>
    <p>Paste one into your agent. They point it at the files above so it uses the real API.</p>
    <div class="prompts">
      @for (p of prompts; track p.title) {
        <article class="prompt">
          <header>
            <h3>{{ p.title }}</h3>
            <tng-copy-button variant="text" [value]="p.text" label="Copy" copiedLabel="Copied" [ariaLabel]="'Copy prompt: ' + p.title" [showIcon]="false" />
          </header>
          <p>{{ p.text }}</p>
        </article>
      }
    </div>

    <h2>MCP server</h2>
    <p>
      A dependency-free MCP server ships in the package. It reads the bundled <code>ai/</code> folder, so it needs no network and always matches the installed
      version. Add it to an MCP client (Claude Code, Cursor, VS Code and others):
    </p>
    <tng-code-block [code]="mcpConfig" language="json" />
    <p>
      Tools: <code>list_components</code> (optional <code>category</code>), <code>search_components</code> (<code>query</code>), <code>get_component</code>
      (slug, class name or selector; returns the Markdown page), <code>get_manifest</code> and <code>get_setup_guide</code>.
      Inside a project that has <code>tesserang</code> installed you can also run it directly:
    </p>
    <tng-code-block [code]="mcpDirect" language="bash" />

    <h2>Manifest</h2>
    <p>
      <code>tesserang.manifest.json</code> lists every component with its selectors, import path (<code>tesserang</code>, <code>tesserang/chart</code> or
      <code>tesserang/captcha</code>), category, synonyms, inputs, two-way models, outputs, template slots, methods, examples, whether it is a form control and which extra npm
      packages it needs, plus the setup steps, theming tokens, dark mode attribute and i18n approach. A JSON Schema is published next to it.
    </p>
    <tng-code-block [code]="manifestSample" language="json" />

    <h2>Regenerating the files</h2>
    <p>
      In the repository, <code>npm run gen</code> rewrites the API reference, the search index and all AI files from the library source and the docs pages, and
      <code>npm run test:ai</code> checks them (manifest against its schema, every page has Markdown, every link in llms.txt resolves, the MCP server answers).
      <code>AGENTS.md</code> is the only hand-written file; its copy in the package is made by the same command.
    </p>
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
    { name: 'llms.txt', url: 'https://tesserang.dev/llms.txt', text: 'Index of every page with a one-line description (the llms.txt convention).' },
    { name: 'llms-full.txt', url: 'https://tesserang.dev/llms-full.txt', text: 'AGENTS.md and every component page in one file.' },
    { name: 'AGENTS.md', url: 'https://tesserang.dev/AGENTS.md', text: 'The rules: setup, conventions, forms, theming, overlays, pitfalls and an "I need X, use Y" table.' },
    { name: 'Component manifest', url: 'https://tesserang.dev/tesserang.manifest.json', text: 'Machine-readable catalogue of every component (JSON Schema next to it).' },
    { name: 'Per-page Markdown', url: 'https://tesserang.dev/components/select.md', text: 'One file per docs page at /components/<slug>.md: example, full API, forms, accessibility, gotchas.' },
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
