// Hand-written, verified notes that tools/gen-llm.mjs adds to the generated markdown pages (keyed by docs route).
// Everything here was checked against the library source; keep entries short and factual.
// Fields: use (when to use), avoid (when not to), gotchas (list), forms (extra forms note), related (list of routes).
export const NOTES = {
  '/button': {
    use: 'Use it for every click action and for links that should look like buttons. It is a directive on a native `<button>` or `<a>`, so keyboard, form submit and `routerLink` behave natively.',
    avoid: 'Do not wrap it in another `<button>`; for a menu of actions use `tng-split-button`, for a two-state control use the toggle button or switch.',
    gotchas: [
      'The selector is `button[tng-button], a[tng-button]`: write `<button tng-button>`, not `<tng-button>`.',
      '`variant` and `size` are string inputs (`solid` and `md` by default); `loading` shows a spinner and blocks clicks.',
    ],
  },
  '/input-text': {
    use: 'Use the `tngInputText` directive on a native `<input>` (and `tngTextarea` on a `<textarea>`) for single and multi line text with the library styling.',
    avoid: 'For numbers, masks, passwords, one-time codes, phone or currency use the dedicated inputs; they handle formatting and parsing.',
    gotchas: ['It is an attribute directive on `input[tngInputText]`, there is no `<tng-input-text>` tag.', 'Use `fluid` for full width and `invalid` to show the error state.'],
  },
  '/forms': {
    use: 'Read this when wiring any TesseraNG control into a form: all value controls support `ngModel`, reactive forms and Signal Forms.',
    avoid: 'Do not mix `ngModel` and `formControl` on the same element.',
    gotchas: [
      'Signal Forms: import `FormField` and `form` from `@angular/forms/signals` and bind `[formField]="f.name"` (the library specs cover slider, toggle switch, address autocomplete and currency input).',
      'The `invalid` input is only a style switch; bind it to your own validity state.',
    ],
  },
  '/choice': {
    use: 'Use the checkbox for a yes/no or a multi pick, the radio button for exactly one of a few, the toggle switch for an immediately applied on/off setting.',
    gotchas: [
      '`tng-checkbox` has two modes. With `[binary]="true"` the model is a boolean (or `trueValue`/`falseValue`). Without `binary` it is a group checkbox: the model must be an array and the box adds or removes its `[value]`. A non-binary checkbox bound to a boolean never shows as checked.',
      'The inner element is a native `<input>`; give each control an `ariaLabel` or an external `<label>` through `inputId`.',
    ],
  },
  '/select': {
    use: 'Use `tng-select` for one choice from a list that is too long for radio buttons, `tng-multi-select` for several, `tng-autocomplete` when options come from a search.',
    avoid: 'For three or four options use `tng-select-button` or radio buttons; for a tree of options use tree select; for typed free text use `tngInputText`.',
    gotchas: [
      '`options` is an array. With objects set `optionLabel` (and `optionValue` to store only that field; otherwise the whole object is the model).',
      'Turn on `[filter]="true"` for a search box in the panel and `virtualScroll` for very long lists.',
      'The panel is attached to the page body so scrolling cards do not clip it.',
    ],
  },
  '/datepicker': {
    use: 'Use it for a date, a date range, a time, or a date with time.',
    gotchas: [
      'The model is a `Date` in `single` mode, and a `[Date | null, Date | null]` tuple in `selectionMode="range"`.',
      '`min`, `max`, `disabledDays` (0 is Sunday) and `disabledDates` limit what can be picked; set `locale` for month names and the first weekday.',
    ],
  },
  '/grid': {
    use: 'Use `tng-data-grid` for tabular data with sorting, filtering, selection, paging or virtual scrolling, column tools and CSV export.',
    avoid: 'For a handful of static rows a plain `<table>` is enough; for editable cells with formulas use the spreadsheet; for cards or a list/grid toggle use the data view.',
    gotchas: [
      '`columns` is required; `data` is the row array. Set `dataKey` (a property that identifies a row, such as `id`) so selection matches rows by that value instead of by object identity, which matters when rows are reloaded.',
      '`virtual` needs a `height` and replaces paging; `rowHeight` must match your row height.',
      'For server side paging, sorting and filtering set `lazy` and `totalRecords` and answer the `lazyLoad` output.',
      'Selection, sort, filters, paging and grouping are `model()` members: bind them with `[(selection)]`, `[(sort)]` and so on.',
    ],
  },
  '/dialog': {
    use: 'Use `tng-dialog` for a modal whose content lives in your template; open it by setting the `visible` model.',
    avoid: 'To open a component from code and get a result back use `TngDialogService`; for a yes/no question use `TngConfirm`.',
    gotchas: ['Bind with `[(visible)]="open"`; it closes itself on Escape and (with `dismissableMask`) on a backdrop click.', 'Focus is trapped while open and returned to the opener afterwards.', '`TngConfirm` (on this page) needs one `<tng-confirm-dialog />` in the app, next to `<router-outlet />`; without it `confirm()` and `ask()` show nothing.'],
  },
  '/dynamic-dialog': {
    use: 'Use `TngDialogService.open(Component, config)` to show any standalone component in a dialog from code and receive its result.',
    gotchas: ['No tag is needed in a template: the service creates the dialog host and attaches it to the page.', 'Inside the opened component inject `TngDialogRef` to close it with a result and `TNG_DIALOG_DATA` to read the data.'],
  },
  '/toast': {
    use: 'Use `TngToast` for short, non-blocking feedback (saved, failed, copied).',
    avoid: 'For anything the user must answer, use a confirm dialog; for a permanent inline message use `tng-message`.',
    gotchas: ['`TngToast` is the service you inject and call (`add()`); the `<tng-toast />` element is the class `TngToastHost`, imported into the component whose template holds it.', 'Place `<tng-toast />` once, near the root (for example in `app.html`). Without it `TngToast.add()` shows nothing.', 'Toasts disappear after 4000 ms unless `life` or `sticky` is set.'],
  },
  '/tooltip': {
    gotchas: ['`tngTooltip` is a directive and its text is the attribute itself: `<button tngTooltip="Save" tooltipPosition="bottom">`. The other inputs are `tooltipShowDelay`, `tooltipHideDelay` (milliseconds) and `tooltipDisabled`.'],
  },
  '/chart': {
    use: 'Use `tng-chart` for bar, line, area, pie, doughnut and radar charts that follow the theme and include a screen reader table.',
    gotchas: [
      'Import it from `tesserang/chart`, not `tesserang`, and install `@angx/ngx-chart-kit` and `chart.js` (needs Angular 21 or newer). chart.js loads lazily on the first chart.',
      'For heatmaps, treemaps, funnels, Sankey, waterfall, candlestick, bullet and radar SVG charts there are separate components that need no chart library.',
    ],
  },
  '/captcha': {
    use: 'Use `tng-captcha` to get a Cloudflare Turnstile or Google reCAPTCHA v3 token for a form.',
    gotchas: ['Import from `tesserang/captcha` and install `@angx/ngx-easy-captcha`.', 'The token proves nothing by itself: verify it on your server with your secret key.'],
  },
  '/i18n': {
    use: 'Use the built-in layer when you want translated library labels and your own strings without another package.',
    gotchas: [
      'Configure it with `provideTngI18n({ languages, defaultLanguage, url })` (or through `provideTesserang({ i18n })`); a language file is fetched from `url(lang)` the first time it is chosen.',
      'Already on ngx-translate or Angular i18n? Skip `provideTngI18n` and bind `tng-language-switcher` yourself with `[languages]`, `[(value)]` and `(changed)`; every label of every component is an input anyway.',
    ],
  },
  '/theming': {
    body: `
## What it is

Every colour, radius, font and spacing value of every component is a CSS custom property with the \`--tng-\` prefix, declared on \`:root\`. Re-branding means changing a few of them; no component needs touching. The theme designer on the docs page edits them live and exports the result.

## Change tokens in CSS

\`\`\`css
:root {
  --tng-primary: #1e3a8a;
  --tng-radius: 6px;
  --tng-font: 'Inter', system-ui, sans-serif;
}
\`\`\`

Main tokens: \`--tng-brand-50\` to \`--tng-brand-700\` (brand scale), \`--tng-primary\`, \`--tng-primary-hover\`, \`--tng-on-primary\`, \`--tng-bg\`, \`--tng-surface\`, \`--tng-surface-raised\`, \`--tng-border\`, \`--tng-text\`, \`--tng-text-muted\`, \`--tng-focus-ring\`, \`--tng-danger\`, \`--tng-success\`, \`--tng-warning\`, \`--tng-radius\`, \`--tng-radius-sm\`, \`--tng-font\`, \`--tng-font-size\`, \`--tng-control-height\`, \`--tng-header-height\`, \`--tng-sidebar-width\`.

## Change tokens at runtime

\`\`\`ts
import { inject } from '@angular/core';
import { TngTheme } from 'tesserang';

const theme = inject(TngTheme);
theme.setBrand('#0f766e');          // plain hex only; rebuilds the brand shades and remembers the choice
theme.set('dark');                  // 'light' | 'dark' | 'system'; stored under tng-mode
theme.tokens({ radius: '12px' });   // writes --tng-radius on <html>; names without the prefix
theme.resetTokens();                // back to the stylesheet values
const css = theme.exportTokens('css');   // 'w3c' | 'tokens-studio' | 'css' | 'scss' | 'tailwind'
\`\`\`

Or set the defaults once with \`provideTesserang({ brand: '#0f766e', mode: 'dark', font: "'Inter Variable', system-ui, sans-serif" })\`. A mode or brand the visitor saved always wins over the configured default.

## Dark mode

\`TngTheme\` sets the \`data-tng-mode\` attribute on \`<html>\` to \`light\`, \`dark\` or \`system\`. Dark tokens apply under \`:root[data-tng-mode='dark']\`, and under \`system\` when the OS prefers dark. For your own CSS write the dark variant against the same attribute, for example \`:root[data-tng-mode='dark'] .my-card { ... }\`, or just use the tokens, which flip by themselves. Ready-made switchers: \`tng-color-mode-switch\`, \`tng-theme-changer\` (brand colour), \`tng-text-zoom\`.
`,
  },
  '/ai': {
    desc: 'How AI coding agents find and use TesseraNG: llms.txt, a component manifest, AGENTS.md, per-page Markdown and an MCP server.',
    body: ({ prompts, site }) =>
      [
        '## What is available',
        '',
        '| Resource | Where | What it is |',
        '| --- | --- | --- |',
        `| llms.txt | ${site}/llms.txt | Index of every page with a one-line description, following the llms.txt convention |`,
        `| llms-full.txt | ${site}/llms-full.txt | AGENTS.md and every component page in one file |`,
        `| Per-page Markdown | ${site}/components/<slug>.md | One page per component: example, full API, forms, accessibility, gotchas |`,
        `| Manifest | ${site}/tesserang.manifest.json (schema: tesserang.manifest.schema.json) | Machine-readable catalogue: selectors, import paths, inputs, models, outputs, slots, methods, examples |`,
        `| AGENTS.md | ${site}/AGENTS.md | The rules: setup, conventions, forms, theming, overlays, pitfalls, an "I need X, use Y" table |`,
        '| In the package | node_modules/tesserang/ai/ and node_modules/tesserang/AGENTS.md | The same files, shipped with the library so they match the installed version |',
        '| MCP server | npx -y tesserang mcp | Search and read the docs from an MCP client, no network needed |',
        '',
        'Every docs page has a "For AI agents" bar: copy the page as Markdown, view the Markdown, or open it in ChatGPT or Claude with a prefilled prompt.',
        '',
        '## Copy-ready prompts',
        '',
        ...prompts.flatMap((p) => ['### ' + p.title, '', '```text', p.text, '```', '']),
        '## MCP server',
        '',
        'Add it to an MCP client (Claude Code, Cursor, VS Code and others):',
        '',
        '```json',
        '{ "mcpServers": { "tesserang": { "command": "npx", "args": ["-y", "tesserang", "mcp"] } } }',
        '```',
        '',
        'Tools: list_components (optional category), search_components (query), get_component (slug, class name or selector, returns the Markdown page), get_manifest, get_setup_guide.',
      ].join('\n'),
  },
  '/playground': {
    body: `
The playground is an interactive page on the docs site: edit an HTML template and a plain JavaScript class body and see the component run. Every TesseraNG component, \`FormsModule\` and the common pipes are in scope. Code runs only in your own browser and is never loaded from a URL or server unless you press Run. It has no API of its own; use it to try a snippet from these pages before pasting it into your app.
`,
  },
  '/shell': {
    use: 'Use the app shell for an admin or docs layout with header, sidebar, body and footer.',
    gotchas: ['Compose `tng-app-shell` with `tng-header`, `tng-sidebar`, `tng-body` and `tng-footer`; the sidebar is an off canvas drawer on phones.', '`tng-sidebar` takes `items: TngNavItem[]` (`label`, `link`, `icon`, `category`, `children`).'],
  },
  '/tree': {
    use: 'Use `tng-tree` for an expandable hierarchy with single, multiple or checkbox selection.',
    gotchas: ['`value` is a `TngTreeNode[]`; `selectionMode` is null (none), single, multiple or checkbox, and `selection` is a model.'],
  },
};
