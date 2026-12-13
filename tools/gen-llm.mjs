// Generates the AI layer of TesseraNG from the repository as it is when this runs:
//   projects/website/public/llms.txt, llms-full.txt, tesserang.manifest.json, tesserang.manifest.schema.json,
//   projects/website/public/components/<slug>.md, projects/website/public/AGENTS.md
//   projects/tesserang/ai/ (manifest.json, manifest.schema.json, llms.txt, llms-full.txt, components/*.md) and projects/tesserang/AGENTS.md
//
// Inputs: shared/api.generated.ts and selectors.generated.ts (run tools/gen-selectors.mjs and tools/gen-api.mjs first,
// `npm run gen` does), nav.ts, app.routes.ts, the docs pages (their demo code strings) and the hand-written AGENTS.md at the root.
// Re-runnable: output is deterministic and files of pages that no longer exist are removed.
//
// Run: node tools/gen-llm.mjs
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { FAMILY_ENTRIES } from './entries.mjs';
import { join } from 'node:path';
import {
  LIB, PAGES, PUBLIC, ROOT, SITE, decode, libraryPackage, loadApi, loadNav, loadRoutes, pageDemos, pageProse, pageTemplate, read, readLiteral, slugOf, stringDefs, tsSnippet,
} from './llm-lib.mjs';
import { NOTES } from './llm-notes.mjs';

const { API, SELECTORS } = loadApi();
const nav = loadNav();
const routes = loadRoutes();
const pkg = libraryPackage();
const AI_DIR = join(LIB, 'ai');
const warnings = [];

const mkdir = (d) => mkdirSync(d, { recursive: true });
const write = (p, text) => {
  mkdir(join(p, '..'));
  writeFileSync(p, text.endsWith('\n') ? text : text + '\n');
};

// ------------------------------------------------------------------------------------------------------------
// Pages

const byLink = new Map(nav.components.map((c) => [c.link, c]));
const SKIP_ROUTES = new Set(['', 'components', '**']);

/** Resolves a nav tag (selector, attribute, class or pipe name) to a class name in the API. */
function classOfTag(tag) {
  if (SELECTORS[tag]) return SELECTORS[tag];
  if (API[tag]) return tag;
  return Object.keys(API).find((c) => API[c].kind === 'pipe' && API[c].selector === tag) ?? null;
}

const promptsFile = join(PAGES, 'ai-prompts.ts');
const prompts = existsSync(promptsFile) ? readLiteral(read(promptsFile), 'export const AI_PROMPTS: { title: string; text: string }[] = [', []) : [];

const pages = [];
for (const r of routes) {
  if (SKIP_ROUTES.has(r.path)) continue;
  const link = '/' + r.path;
  const navEntry = byLink.get(link);
  const source = r.file ? read(r.file) : '';
  const template = r.file ? pageTemplate(source) : '';
  const defs = r.file ? stringDefs(source) : new Map();
  const demos = pageDemos(template, defs);
  const prose = pageProse(template, defs);
  const tags = navEntry?.tags ?? nav.extraApiTags[link] ?? [];
  const classes = [...new Set(tags.map(classOfTag).filter(Boolean))];
  pages.push({
    slug: r.path,
    link,
    kind: navEntry ? 'component' : 'guide',
    label: navEntry?.label ?? r.title,
    category: navEntry?.category ?? 'Guides',
    desc: navEntry?.desc ?? NOTES[link]?.desc ?? prose.lead ?? '',
    tags,
    keywords: [navEntry?.keywords, nav.synonyms[link]].filter(Boolean).join(' '),
    classes,
    demos,
    prose,
    template,
    url: SITE + link,
    mdPath: `components/${r.path}.md`,
    mdUrl: `${SITE}/components/${r.path}.md`,
  });
}
const pageBySlug = new Map(pages.map((p) => [p.slug, p]));

// a class on no page of its own is attached to the first page whose demos use its selector
const usedOn = new Map();
for (const [cls, e] of Object.entries(API)) {
  const owner = pages.find((p) => p.classes.includes(cls));
  if (owner) {
    usedOn.set(cls, owner);
    continue;
  }
  const tokens = e.selector.split(',').map((s) => /\[([\w-]+)\]/.exec(s)?.[1] ?? s.trim());
  const user = pages.find((p) => p.demos.some((d) => tokens.some((t) => t && new RegExp(`[<\\s]${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`).test(d.html))));
  if (user) usedOn.set(cls, user);
}

// ------------------------------------------------------------------------------------------------------------
// Helpers

const STOP = new Set('with from that this have your into more than then when what where which about also using used uses use for and the are can how not its any all one two new each other make made'.split(' '));
const words = (text) => [...new Set((text ?? '').toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => w.length >= 3 && !STOP.has(w)))];
const oneLine = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const cell = (s) => oneLine(s).replace(/\|/g, '\\|');
const lowerFirst = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
const stripDot = (s) => oneLine(s).replace(/\.$/, '');

function selectorsOf(entry) {
  return entry.selector ? entry.selector.split(',').map((s) => s.trim()).filter(Boolean) : [];
}

/** The tokens a class is found by in templates: `tng-x` elements and `tngX` attributes. */
function tokensOf(entry) {
  return selectorsOf(entry).map((s) => /\[([\w-]+)\]/.exec(s)?.[1] ?? s);
}

function usageOf(cls, entry) {
  if (entry.kind === 'service') return `inject(${cls})`;
  if (entry.kind === 'pipe') return `{{ value | ${entry.selector} }}`;
  return selectorsOf(entry)[0] ?? '';
}

function demosUsing(page, cls) {
  const entry = API[cls];
  const tokens = tokensOf(entry).filter(Boolean);
  const hit = page.demos.filter((d) => tokens.some((t) => new RegExp(`(?:^|[<\\s|:])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`).test(d.html)));
  return hit;
}

function requiresOf(entry) {
  if (entry.importPath === 'tesserang/chart') return ['@angx/ngx-chart-kit', 'chart.js'];
  if (entry.importPath === 'tesserang/captcha') return ['@angx/ngx-easy-captcha'];
  return [];
}

function rowsOf(list) {
  return (list ?? []).map((r) => ({ name: r.name, type: r.type, default: r.default ?? '', required: !!r.required, description: r.description ?? '' }));
}

function exampleFor(page, cls, entry) {
  const list = [];
  if (entry.example) {
    const html = entry.kind === 'service' || /^\s*(?:import |const |let |private |protected |public |readonly |inject\(|\w+ = inject)/.test(entry.example) ? '' : entry.example;
    list.push({ title: 'Minimal usage', html, ts: html ? '' : entry.example, tsGenerated: false, source: 'jsdoc' });
  }
  const demos = page ? demosUsing(page, cls) : [];
  const chosen = demos.length ? demos : page && !entry.example ? page.demos.slice(0, 2) : [];
  for (const d of chosen.slice(0, 4 - list.length)) {
    const ts = d.ts || tsSnippet(d.html, SELECTORS, API);
    list.push({ title: d.title || 'Example', html: d.html, ts, tsGenerated: !d.ts, source: d.source });
  }
  return list;
}

// ------------------------------------------------------------------------------------------------------------
// Related pages

const pageWords = new Map(pages.map((p) => [p.slug, new Set(words(`${p.label} ${p.desc} ${p.keywords} ${p.tags.join(' ')}`))]));
function relatedOf(page) {
  if (NOTES[page.link]?.related) return NOTES[page.link].related.map((l) => pageBySlug.get(slugOf(l))).filter(Boolean);
  const mine = pageWords.get(page.slug);
  const scored = pages
    .filter((o) => o.slug !== page.slug && o.kind === 'component')
    .map((o) => {
      let s = o.category === page.category ? 1.5 : 0;
      for (const w of pageWords.get(o.slug)) if (mine.has(w)) s += 1;
      return { o, s };
    })
    .filter((x) => x.s >= 3.5)
    .sort((a, b) => b.s - a.s || a.o.slug.localeCompare(b.o.slug))
    .slice(0, 4);
  return scored.map((x) => x.o);
}

// ------------------------------------------------------------------------------------------------------------
// Components for the manifest

const components = [];
for (const [cls, entry] of Object.entries(API).sort(([a], [b]) => a.localeCompare(b))) {
  const page = usedOn.get(cls) ?? null;
  const own = page && page.classes.includes(cls);
  const sels = selectorsOf(entry);
  const tokens = tokensOf(entry);
  const synonyms = page ? words(`${nav.synonyms[page.link] ?? ''}`).slice(0, 40) : [];
  components.push({
    name: cls,
    selector: sels[0] ?? '',
    selectors: sels,
    className: cls,
    classNames: [cls],
    kind: entry.kind,
    importPath: entry.importPath ?? 'tesserang',
    importStatement: `import { ${cls} } from '${entry.importPath ?? 'tesserang'}';`,
    category: page?.category ?? '',
    description: entry.description ?? (own ? page.desc : ''),
    synonyms,
    standalone: true,
    inputs: rowsOf(entry.inputs),
    models: rowsOf(entry.models),
    outputs: (entry.outputs ?? []).map((r) => ({ name: r.name, type: r.type, description: r.description ?? '' })),
    slots: (entry.templates ?? []).map((r) => ({ name: r.name, type: r.type, description: r.description ?? '' })),
    methods: (entry.methods ?? []).map((r) => ({ name: r.name, type: r.type, description: r.description ?? '' })),
    examples: exampleFor(page, cls, entry),
    formControl: !!entry.formControl,
    requiresPackages: requiresOf(entry),
    docsUrl: page ? page.url : SITE + '/components',
    markdownUrl: page ? page.mdUrl : null,
    page: page ? page.slug : null,
    related: page ? relatedOf(page).map((o) => ({ slug: o.slug, title: o.label, className: o.classes[0] ?? null })) : [],
    tokens,
  });
}
const byName = new Map(components.map((c) => [c.name, c]));

// ------------------------------------------------------------------------------------------------------------
// Markdown of one page

function table(headers, rows) {
  if (!rows.length) return '';
  return [`| ${headers.join(' | ')} |`, `| ${headers.map(() => '---').join(' | ')} |`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n') + '\n';
}

function fence(lang, code, max = 3000) {
  let body = code.replace(/\s+$/, '');
  if (body.length > max) body = body.slice(0, max).replace(/\n[^\n]*$/, '') + '\n<!-- ... shortened; see the docs page for the full listing -->';
  return '```' + lang + '\n' + body + '\n```\n';
}

function apiMarkdown(cls) {
  const c = byName.get(cls);
  const e = API[cls];
  const out = [];
  out.push(`### ${cls}${c.selector ? ` (\`${c.selector}\`)` : ''}\n`);
  out.push(`Import: \`${c.importStatement}\`${c.requiresPackages.length ? ` (also needs: ${c.requiresPackages.map((p) => '`' + p + '`').join(', ')})` : ''}\n`);
  if (c.description) out.push(c.description + '\n');
  if (e.inputs?.length)
    out.push('**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)\n\n' + table(['Name', 'Type', 'Default', 'Description'], e.inputs.map((r) => [`\`${r.name}\`${r.required ? ' (required)' : ''}`, `\`${cell(r.type)}\``, r.default ? `\`${cell(r.default)}\`` : '', cell(r.description)])));
  if (e.models?.length)
    out.push('**Two-way models** (bind with `[(name)]="signalOrProperty"`)\n\n' + table(['Name', 'Type', 'Default', 'Description'], e.models.map((r) => [`\`[(${r.name})]\``, `\`${cell(r.type)}\``, r.default ? `\`${cell(r.default)}\`` : '', cell(r.description)])));
  if (e.outputs?.length)
    out.push('**Outputs**\n\n' + table(['Name', 'Payload', 'Description'], e.outputs.map((r) => [`\`(${r.name})\``, `\`${cell(r.type)}\``, cell(r.description)])));
  if (e.templates?.length)
    out.push('**Template slots** (`<ng-template #name let-item>` as a content child)\n\n' + table(['Slot', 'Type', 'Description'], e.templates.map((r) => [`\`${r.name}\``, `\`${cell(r.type)}\``, cell(r.description)])));
  if (e.methods?.length)
    out.push('**Methods** (call through a template reference or `viewChild`)\n\n' + table(['Method', 'Signature', 'Description'], e.methods.map((r) => [`\`${r.name}\``, `\`${cell(r.type)}\``, cell(r.description)])));
  if (!e.inputs?.length && !e.models?.length && !e.outputs?.length && !e.templates?.length && !e.methods?.length) out.push('No inputs, outputs or public methods.\n');
  return out.join('\n');
}

function formsNote(page, cvaClasses) {
  const first = byName.get(cvaClasses[0]);
  const tag = first.selector;
  const binary = cvaClasses.includes('TngCheckbox');
  const lines = [
    'These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.\n',
    `- **Template-driven:** import \`FormsModule\`, then \`<${tag} [(ngModel)]="value" />\`.`,
    `- **Reactive:** import \`ReactiveFormsModule\`, then \`<${tag} formControlName="field" />\` or \`<${tag} [formControl]="control" />\`.`,
    `- **Signal Forms:** import \`FormField\` from \`@angular/forms/signals\`, then \`<${tag} [formField]="f.field" />\` where \`f = form(model)\`.`,
    '- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).',
  ];
  if (cvaClasses.some((c) => (API[c].inputs ?? []).some((r) => r.name === 'invalid')))
    lines.push('- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).');
  if (binary) lines.push('- **Checkbox:** with `binary` the model is a boolean (or `trueValue`/`falseValue`); without it the model must be an array and the checkbox adds or removes its `value`.');
  return lines.join('\n') + '\n';
}

const A11Y = /keyboard|arrow keys|screen reader|\baria-|assistive|\bescape\b|focus (?:is|ring|moves|trap)|announce/i;

function a11yOf(page, classes) {
  const out = [];
  const shown = new Set([page.prose.lead, ...(page.prose.sections[0]?.blocks ?? []).filter((b) => b.type === 'p').slice(0, 4).map((b) => b.text)]);
  for (const s of page.prose.sections) {
    if (/access|keyboard|a11y|aria|screen reader|focus/i.test(s.heading)) {
      for (const b of s.blocks) if (b.type === 'p' || b.type === 'li') out.push(b.type === 'li' ? '- ' + b.text : b.text);
    }
  }
  for (const s of page.prose.sections) {
    if (/access|keyboard|a11y|aria|screen reader|focus/i.test(s.heading)) continue;
    for (const b of s.blocks) if ((b.type === 'p' || b.type === 'li') && !shown.has(b.text) && A11Y.test(b.text) && !out.includes(b.text) && !out.includes('- ' + b.text)) out.push(b.type === 'li' ? '- ' + b.text : b.text);
  }
  for (const cls of classes) {
    const d = API[cls].description ?? '';
    for (const sentence of d.split(/(?<=[.!?])\s+/)) if (A11Y.test(sentence) && !out.some((o) => o.includes(sentence))) out.push(`${cls}: ${sentence}`);
  }
  return out.slice(0, 14);
}

/** Page blocks as markdown lines (rows become a table, code stays fenced, demos are mentioned). */
function blocksMarkdown(blocks) {
  const out = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type === 'p') out.push(b.text + '\n');
    else if (b.type === 'li') out.push('- ' + b.text);
    else if (b.type === 'code') out.push(fence(b.lang && /^(ts|html|css|scss|json|bash|js|text|md)$/.test(b.lang) ? b.lang : /^\s*</.test(b.text) ? 'html' : /^(npm|ng|node|npx) /.test(b.text) ? 'bash' : 'ts', b.text, 2500));
    else if (b.type === 'demo') out.push(`(Live demo on the docs page: ${b.text}.)\n`);
    else if (b.type === 'row') {
      const rows = [];
      while (blocks[i]?.type === 'row') rows.push(blocks[i++].cells);
      i--;
      const head = rows[0];
      out.push(table(head.map(cell), rows.slice(1).map((r) => r.map(cell))));
    }
  }
  return out;
}

function pageMarkdown(page) {
  const classes = page.classes.filter((c) => byName.has(c));
  const note = NOTES[page.link] ?? {};
  const out = [];
  out.push(`# ${page.label}\n`);
  const summary = stripDot(page.desc || page.prose.lead || '');
  if (summary) out.push(`> ${summary}.\n`);

  const facts = [];
  facts.push(`- Docs page: ${page.url}`);
  facts.push(`- Category: ${page.category}`);
  if (classes.length) {
    facts.push(`- ${classes.every((c) => API[c].kind === 'service') ? 'Usage' : 'Selectors'}: ${classes.flatMap((c) => (API[c].kind === 'service' || API[c].kind === 'pipe' ? ['`' + usageOf(c, API[c]) + '`'] : selectorsOf(API[c]).map((s) => '`' + s + '`'))).join(', ')}`);
    facts.push(`- Classes: ${classes.map((c) => '`' + c + '`').join(', ')}`);
    const paths = [...new Set(classes.map((c) => byName.get(c).importPath))];
    facts.push(`- Import from: ${paths.map((p) => '`' + p + '`').join(', ')}`);
    const reqs = [...new Set(classes.flatMap((c) => byName.get(c).requiresPackages))];
    if (reqs.length) facts.push(`- Requires: \`npm install ${reqs.join(' ')}\``);
    if (classes.some((c) => API[c].formControl)) facts.push('- Form control: yes (ngModel, reactive forms, Signal Forms)');
  }
  out.push(facts.join('\n') + '\n');

  // overview from the page text
  const intro = [];
  if (page.prose.lead && page.prose.lead !== summary) intro.push(page.prose.lead);
  for (const s of page.prose.sections.slice(0, 1)) for (const b of s.blocks) if (b.type === 'p') intro.push(b.text);
  if (intro.length) out.push('## Overview\n\n' + intro.slice(0, 4).join('\n\n') + '\n');
  const body = typeof note.body === 'function' ? note.body({ prompts, site: SITE }) : note.body;
  if (body) out.push(body.trim() + '\n');
  else if (page.kind === 'guide' && !classes.length) {
    for (const s of page.prose.sections) {
      const lines = blocksMarkdown(s.blocks);
      if (!lines.length) continue;
      if (s.heading) out.push(`## ${s.heading}\n`);
      out.push(lines.join('\n') + '\n');
    }
  }

  if (page.kind === 'component') {
    // when to use
    const related = relatedOf(page);
    out.push('## When to use\n');
    const use = note.use ?? `Use ${page.label.toLowerCase() === page.label ? page.label : lowerFirst(page.label)} when you need this: ${lowerFirst(stripDot(page.desc))}.`;
    out.push(use + '\n');
    out.push('## When not to use\n');
    if (note.avoid) out.push(note.avoid + '\n');
    else if (related.length) out.push('If this is not quite what you need, look at: ' + related.map((o) => `[${o.label}](${o.mdUrl}) (${lowerFirst(stripDot(o.desc))})`).join('; ') + '.\n');
    else out.push('Prefer a native element when the browser already gives you the control and you need no styling or behaviour beyond it.\n');
  }

  if (classes.length) {
    // install and import
    out.push('## Install and import\n');
    out.push('TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).\n');
    const byPath = {};
    for (const c of classes) (byPath[byName.get(c).importPath] ??= []).push(c);
    out.push(fence('ts', Object.entries(byPath).map(([p, l]) => `import { ${l.join(', ')} } from '${p}';`).join('\n')));
    out.push('Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: ' + `${SITE}/AGENTS.md\n`);

    // minimal example
    const primary = classes[0];
    const prim = byName.get(primary);
    const ex = prim.examples.find((e) => e.html) ?? page.demos.find((d) => d.html.split('\n').length <= 14) ?? page.demos[0];
    out.push('## Minimal example\n');
    let html = ex?.html;
    if (!html && prim.kind === 'component') html = `<${prim.selector} />`;
    if (html) {
      out.push(fence('html', html, 2000));
      out.push(fence('ts', tsSnippet(html, SELECTORS, API), 2500));
    } else if (prim.examples[0]?.ts) {
      out.push(fence('ts', prim.examples[0].ts, 2500));
    } else {
      out.push(`Use \`${usageOf(primary, API[primary])}\`.\n`);
    }

    // more examples
    const more = page.demos.filter((d) => d.html !== ex?.html).slice(0, 7);
    if (more.length) {
      out.push('## More examples\n');
      for (const d of more) {
        out.push(`### ${d.title || 'Example'}\n`);
        out.push(fence('html', d.html, 2200));
        if (d.ts) out.push(fence('ts', d.ts, 2200));
      }
    }

    // API
    out.push('## API\n');
    out.push('Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.\n');
    for (const c of classes) out.push(apiMarkdown(c));
    const used = [...new Set(page.demos.flatMap((d) => classes.length ? [] : []))];
    void used;

    // forms
    const cva = classes.filter((c) => API[c].formControl);
    if (cva.length) {
      out.push('## Forms integration\n');
      out.push(formsNote(page, cva));
      if (note.forms) out.push(note.forms + '\n');
    } else if (note.forms) {
      out.push('## Forms integration\n');
      out.push(note.forms + '\n');
    }
  }

  // accessibility
  const a11y = a11yOf(page, classes);
  if (a11y.length) out.push('## Accessibility and keyboard\n\n' + a11y.map((l) => (l.startsWith('- ') ? l : '- ' + l)).join('\n') + '\n');

  // gotchas
  const gotchas = [...(note.gotchas ?? [])];
  for (const c of classes) {
    const e = API[c];
    const req = (e.inputs ?? []).filter((r) => r.required).map((r) => '`' + r.name + '`');
    if (req.length) gotchas.push(`\`${c}\` has required inputs: ${req.join(', ')}.`);
    if (e.kind === 'directive' && /\[/.test(e.selector)) gotchas.push(`\`${c}\` is a directive: put \`${e.selector}\` on an element, it is not a tag of its own.`);
    if (e.kind === 'service') gotchas.push(`\`${c}\` is a service provided in root: use \`inject(${c})\`, do not add it to \`providers\`.`);
    const reqs = byName.get(c).requiresPackages;
    if (reqs.length) gotchas.push(`\`${c}\` needs \`${reqs.join(' ')}\` installed in the app; it is imported from \`${byName.get(c).importPath}\`, not from \`tesserang\`.`);
  }
  if (gotchas.length) out.push('## Gotchas\n\n' + [...new Set(gotchas)].map((g) => '- ' + g).join('\n') + '\n');

  // related
  if (page.kind === 'component') {
    const related = relatedOf(page);
    if (related.length) out.push('## Related\n\n' + related.map((o) => `- [${o.label}](${o.mdUrl}): ${stripDot(o.desc)}.`).join('\n') + '\n');
  }
  out.push('---\n\nSource of truth: ' + page.url + ' (this file is generated by `tools/gen-llm.mjs`).\n');
  return out.join('\n');
}

// ------------------------------------------------------------------------------------------------------------
// Write the per-page files

const compDir = join(PUBLIC, 'components');
const aiCompDir = join(AI_DIR, 'components');
mkdir(compDir);
mkdir(aiCompDir);
const md = new Map();
for (const p of pages) {
  const text = pageMarkdown(p);
  md.set(p.slug, text);
  write(join(compDir, p.slug + '.md'), text);
  write(join(aiCompDir, p.slug + '.md'), text);
}
for (const dir of [compDir, aiCompDir]) {
  for (const f of readdirSync(dir)) if (f.endsWith('.md') && !md.has(f.slice(0, -3))) rmSync(join(dir, f));
}

// ------------------------------------------------------------------------------------------------------------
// AGENTS.md (hand-written at the root; copied into the package and the public folder)

const agentsRoot = join(ROOT, 'AGENTS.md');
let agents = '';
if (existsSync(agentsRoot)) {
  agents = read(agentsRoot);
  copyFileSync(agentsRoot, join(LIB, 'AGENTS.md'));
  copyFileSync(agentsRoot, join(PUBLIC, 'AGENTS.md'));
} else warnings.push('AGENTS.md is missing at the repository root');

// ------------------------------------------------------------------------------------------------------------
// Global info and manifest

const tokensScss = existsSync(join(LIB, 'src', 'lib', 'theme', 'tokens.scss')) ? read(join(LIB, 'src', 'lib', 'theme', 'tokens.scss')) : '';
const tokenNames = [...new Set([...tokensScss.matchAll(/(--tng-[a-z0-9-]+)\s*:/g)].map((m) => m[1]))];

const peers = pkg.peerDependencies ?? {};
const manifest = {
  $schema: `${SITE}/tesserang.manifest.schema.json`,
  name: 'tesserang',
  title: 'TesseraNG',
  description:
    'Angular UI suite: forms, data grid, Gantt, charts, overlays, navigation and an app shell, all standalone components with signal inputs, themed by one set of CSS design tokens in light and dark.',
  version: pkg.version,
  homepage: SITE,
  llms: `${SITE}/llms.txt`,
  llmsFull: `${SITE}/llms-full.txt`,
  agentsGuide: `${SITE}/AGENTS.md`,
  angular: { peer: peers['@angular/core'] ?? '', standalone: true, signals: true, changeDetection: 'OnPush', ngModules: false },
  entryPoints: [
    { importPath: 'tesserang', description: 'The core: light components, the theme, the app shell, services and pipes. Heavy component families are in the entry points below, so an app only loads the ones it uses.' },
    ...FAMILY_ENTRIES.map((e) => ({ importPath: `tesserang/${e.name}`, description: e.description })),
    { importPath: 'tesserang/chart', description: 'tng-chart (needs @angx/ngx-chart-kit and chart.js, Angular 21 or newer).', requiresPackages: ['@angx/ngx-chart-kit', 'chart.js'] },
    { importPath: 'tesserang/captcha', description: 'tng-captcha (needs @angx/ngx-easy-captcha, Angular 21 or newer).', requiresPackages: ['@angx/ngx-easy-captcha'] },
  ],
  setup: [
    { step: 1, title: 'Install', command: 'npm install tesserang', alternative: 'ng add tesserang (installs the package, adds the stylesheet and provideTesserang)' },
    { step: 2, title: 'Add the stylesheet', detail: 'Add "node_modules/tesserang/styles/tesserang.css" to the "styles" array of the app in angular.json (ng add does this).' },
    { step: 3, title: 'Provide the theme (optional)', code: "provideTesserang({ brand: '#0369a1', mode: 'system' })", detail: 'Add it to the providers of app.config.ts. Without it the library works with the stylesheet defaults.' },
    { step: 4, title: 'Import components', detail: "Import the standalone classes into a component's imports array, for example import { TngButton } from 'tesserang'." },
    { step: 5, title: 'Host elements for overlays (only if used)', detail: 'Place <tng-toast /> once for TngToast, <tng-confirm-dialog /> once for TngConfirm, <tng-dynamic-dialog-host /> is created by TngDialogService itself.' },
  ],
  theming: {
    tokenPrefix: '--tng-',
    tokens: tokenNames,
    darkModeAttribute: 'data-tng-mode',
    darkModeValues: ['light', 'dark', 'system'],
    darkModeSelector: ":root[data-tng-mode='dark']",
    service: 'TngTheme (set(mode), setBrand(hex), tokens({ name: value }), exportTokens(format))',
    storageKeys: ['tng-mode', 'tng-brand'],
  },
  i18n: {
    approach:
      'Every user-visible string is an input with an English default (labels, placeholders, aria labels), so any translation system can bind them. An optional built-in layer (provideTngI18n, TngI18n, the tngT pipe, tng-language-switcher) loads JSON per language.',
    provider: 'provideTngI18n({ languages, defaultLanguage, url })',
    pipe: 'tngT',
  },
  forms: {
    supports: ['ngModel', 'reactive forms (formControl, formControlName)', 'Signal Forms ([formField] from @angular/forms/signals)'],
    note: 'Controls implement ControlValueAccessor. tng-checkbox needs [binary]="true" for a boolean model; without it the model is an array.',
  },
  conventions: [
    'Selector prefix tng-, directive attributes tngXxx, CSS classes tng-xxx, tokens --tng-*.',
    'Inputs are signal inputs, two-way members are model() and bind with [(name)].',
    'Template slots are <ng-template #name let-item> content children.',
    'Components render no HTML from untrusted text.',
  ],
  counts: { components: components.length, pages: pages.length },
  pages: pages.map((p) => ({
    slug: p.slug,
    title: p.label,
    kind: p.kind,
    category: p.category,
    description: oneLine(p.desc),
    url: p.url,
    markdownUrl: p.mdUrl,
    markdownPath: p.mdPath,
    classNames: p.classes,
  })),
  components,
};

const manifestText = JSON.stringify(manifest, null, 1) + '\n';

const SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: `${SITE}/tesserang.manifest.schema.json`,
  title: 'TesseraNG manifest',
  description: 'Machine-readable catalogue of every TesseraNG component, generated from the library source and the docs site.',
  type: 'object',
  required: ['name', 'version', 'angular', 'entryPoints', 'setup', 'theming', 'i18n', 'forms', 'pages', 'components'],
  properties: {
    $schema: { type: 'string' },
    name: { type: 'string' },
    title: { type: 'string' },
    description: { type: 'string' },
    version: { type: 'string' },
    homepage: { type: 'string' },
    llms: { type: 'string' },
    llmsFull: { type: 'string' },
    agentsGuide: { type: 'string' },
    angular: { type: 'object', required: ['peer', 'standalone'], properties: { peer: { type: 'string' }, standalone: { type: 'boolean' }, signals: { type: 'boolean' }, changeDetection: { type: 'string' }, ngModules: { type: 'boolean' } } },
    entryPoints: { type: 'array', items: { type: 'object', required: ['importPath', 'description'], properties: { importPath: { type: 'string' }, description: { type: 'string' }, requiresPackages: { type: 'array', items: { type: 'string' } } } } },
    setup: { type: 'array', items: { type: 'object', required: ['step', 'title'], properties: { step: { type: 'integer' }, title: { type: 'string' } } } },
    theming: { type: 'object', required: ['tokenPrefix', 'darkModeAttribute'], properties: { tokenPrefix: { type: 'string' }, tokens: { type: 'array', items: { type: 'string' } }, darkModeAttribute: { type: 'string' }, darkModeValues: { type: 'array', items: { type: 'string' } } } },
    i18n: { type: 'object', required: ['approach'], properties: { approach: { type: 'string' } } },
    forms: { type: 'object', required: ['supports'], properties: { supports: { type: 'array', items: { type: 'string' } } } },
    conventions: { type: 'array', items: { type: 'string' } },
    counts: { type: 'object' },
    pages: {
      type: 'array',
      items: {
        type: 'object',
        required: ['slug', 'title', 'kind', 'category', 'url', 'markdownUrl', 'markdownPath', 'classNames'],
        properties: {
          slug: { type: 'string' }, title: { type: 'string' }, kind: { enum: ['component', 'guide'] }, category: { type: 'string' }, description: { type: 'string' },
          url: { type: 'string' }, markdownUrl: { type: 'string' }, markdownPath: { type: 'string' }, classNames: { type: 'array', items: { type: 'string' } },
        },
      },
    },
    components: {
      type: 'array',
      items: {
        type: 'object',
        required: ['name', 'selector', 'selectors', 'className', 'classNames', 'kind', 'importPath', 'category', 'description', 'synonyms', 'standalone', 'inputs', 'models', 'outputs', 'slots', 'methods', 'examples', 'formControl', 'requiresPackages', 'docsUrl', 'related'],
        properties: {
          name: { type: 'string' },
          selector: { type: 'string' },
          selectors: { type: 'array', items: { type: 'string' } },
          className: { type: 'string' },
          classNames: { type: 'array', items: { type: 'string' } },
          kind: { enum: ['component', 'directive', 'service', 'pipe'] },
          importPath: { enum: ['tesserang', 'tesserang/chart', 'tesserang/captcha', ...FAMILY_ENTRIES.map((e) => `tesserang/${e.name}`)] },
          importStatement: { type: 'string' },
          category: { type: 'string' },
          description: { type: 'string' },
          synonyms: { type: 'array', items: { type: 'string' } },
          standalone: { const: true },
          inputs: { type: 'array', items: { $ref: '#/$defs/input' } },
          models: { type: 'array', items: { $ref: '#/$defs/input' } },
          outputs: { type: 'array', items: { $ref: '#/$defs/member' } },
          slots: { type: 'array', items: { $ref: '#/$defs/member' } },
          methods: { type: 'array', items: { $ref: '#/$defs/member' } },
          examples: { type: 'array', items: { type: 'object', required: ['title', 'html', 'ts'], properties: { title: { type: 'string' }, html: { type: 'string' }, ts: { type: 'string' }, tsGenerated: { type: 'boolean' }, source: { type: 'string' } } } },
          formControl: { type: 'boolean' },
          requiresPackages: { type: 'array', items: { type: 'string' } },
          docsUrl: { type: 'string' },
          markdownUrl: { type: ['string', 'null'] },
          page: { type: ['string', 'null'] },
          related: { type: 'array', items: { type: 'object', required: ['slug', 'title'], properties: { slug: { type: 'string' }, title: { type: 'string' }, className: { type: ['string', 'null'] } } } },
          tokens: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
  $defs: {
    input: { type: 'object', required: ['name', 'type', 'default', 'required', 'description'], properties: { name: { type: 'string' }, type: { type: 'string' }, default: { type: 'string' }, required: { type: 'boolean' }, description: { type: 'string' } } },
    member: { type: 'object', required: ['name', 'type', 'description'], properties: { name: { type: 'string' }, type: { type: 'string' }, description: { type: 'string' } } },
  },
};
const schemaText = JSON.stringify(SCHEMA, null, 2) + '\n';

// ------------------------------------------------------------------------------------------------------------
// llms.txt and llms-full.txt

function llmsTxt(rel) {
  const link = (p) => (rel ? `./${p.mdPath}` : p.mdUrl);
  const out = [];
  out.push('# TesseraNG\n');
  out.push(
    `> TesseraNG is an Angular UI suite of ${Math.floor(components.length / 10) * 10}+ standalone components, directives and services (forms, data grid, Gantt, charts, overlays, navigation, an app shell) with signal inputs, OnPush change detection, full keyboard support and one set of \`--tng-*\` CSS design tokens in light and dark. Works with ngModel, reactive forms and Signal Forms. Version ${pkg.version}, MIT licensed.\n`,
  );
  out.push('Install and set up:\n');
  out.push('```bash\nnpm install tesserang   # or: ng add tesserang\n```\n');
  out.push(
    `1. Add \`node_modules/tesserang/styles/tesserang.css\` to the \`styles\` array in angular.json (\`ng add\` does it).\n2. Optional: add \`provideTesserang({ brand: '#0369a1', mode: 'system' })\` to \`app.config.ts\`.\n3. Import the standalone classes you need from \`'tesserang'\` (charts: \`'tesserang/chart'\`, captcha: \`'tesserang/captcha'\`) into a component's \`imports\`. No NgModules.\n4. Dark mode is the \`data-tng-mode="dark"\` attribute on \`<html>\`; every colour is a \`--tng-*\` token.\n`,
  );
  out.push('Read AGENTS.md first for the rules, then pick a component below and fetch its markdown page. Each page has an example, the full API and gotchas.\n');
  out.push('## Start here\n');
  out.push(`- [AGENTS.md](${rel ? '../AGENTS.md' : SITE + '/AGENTS.md'}): rules, setup, forms, theming, pitfalls and an "I need X, use Y" table`);
  out.push(`- [Component manifest](${rel ? './manifest.json' : SITE + '/tesserang.manifest.json'}): machine-readable catalogue of every component (selectors, inputs, outputs, examples)`);
  out.push(`- [llms-full.txt](${rel ? './llms-full.txt' : SITE + '/llms-full.txt'}): AGENTS.md and every component page in one file`);
  for (const g of pages.filter((p) => p.kind === 'guide')) out.push(`- [${g.label}](${link(g)}): ${stripDot(g.desc || g.prose.lead || g.label)}`);
  out.push('');
  const order = [...nav.categories, ...new Set(pages.filter((p) => p.kind === 'component').map((p) => p.category))].filter((v, i, a) => a.indexOf(v) === i);
  for (const cat of order) {
    const list = pages.filter((p) => p.kind === 'component' && p.category === cat);
    if (!list.length) continue;
    out.push(`## ${cat}\n`);
    for (const p of list) out.push(`- [${p.label}](${link(p)}): ${stripDot(p.desc)}${p.classes.length ? ` (${p.classes.map((c) => '`' + (selectorsOf(API[c])[0] ?? c) + '`').slice(0, 4).join(', ')})` : ''}`);
    out.push('');
  }
  out.push('## Optional\n');
  out.push(`- [Documentation site](${SITE}): live demos, theme designer, search`);
  out.push(`- [Sitemap of component pages](${rel ? './manifest.json' : SITE + '/tesserang.manifest.json'}): the "pages" array lists every docs page with its markdown file`);
  return out.join('\n') + '\n';
}

function llmsFull() {
  const out = [];
  out.push('# TesseraNG: full documentation for AI agents\n');
  out.push(`Version ${pkg.version}. Site: ${SITE}. Everything below is also available per page under ${SITE}/components/<slug>.md.\n`);
  if (agents) out.push('\n---\n\n' + agents.trim() + '\n');
  for (const p of pages) out.push('\n---\n\n' + md.get(p.slug).trim() + '\n');
  return out.join('\n');
}

const llmsPublic = llmsTxt(false);
const llmsPackage = llmsTxt(true);
const fullText = llmsFull();

write(join(PUBLIC, 'llms.txt'), llmsPublic);
write(join(PUBLIC, 'llms-full.txt'), fullText);
write(join(PUBLIC, 'tesserang.manifest.json'), manifestText);
write(join(PUBLIC, 'tesserang.manifest.schema.json'), schemaText);
write(join(AI_DIR, 'llms.txt'), llmsPackage);
write(join(AI_DIR, 'llms-full.txt'), fullText);
write(join(AI_DIR, 'manifest.json'), manifestText);
write(join(AI_DIR, 'manifest.schema.json'), schemaText);

write(join(ROOT, 'projects', 'website', 'src', 'app', 'shared', 'ai-pages.generated.ts'), `// Generated by tools/gen-llm.mjs. Do not edit.\n// Docs pages that have a markdown version under /components/<slug>.md, with their titles.\nexport const AI_PAGES: Record<string, string> = ${JSON.stringify(Object.fromEntries(pages.map((p) => [p.slug, p.label])), null, 2)};\n`);

const noDemo = pages.filter((p) => p.kind === 'component' && !p.demos.length).map((p) => p.slug);
console.log(`gen-llm: ${pages.length} pages, ${components.length} classes, ${pages.reduce((n, p) => n + p.demos.length, 0)} demos; manifest ${(manifestText.length / 1024).toFixed(0)} KB, llms-full ${(fullText.length / 1024).toFixed(0)} KB`);
if (noDemo.length) console.log(`  pages without demo code (stubs or not written yet): ${noDemo.join(', ')}`);
for (const w of warnings) console.log('  warning: ' + w);
void decode;
