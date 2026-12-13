# New components brief (shared by all builder agents)

Repo: `D:\Projects\npm-libraries\tesserang` (Angular 22 workspace). Library `projects/tesserang` (selector prefix `tng-`, tokens `--tng-*`),
docs site `projects/website`. A dev server runs at **http://localhost:4300** and rebuilds on save. Do not start, stop or restart servers.

## What exists already

Every component you build has been **scaffolded**: a stub class in `projects/tesserang/src/lib/<folder>/<file>.ts`, already exported from
`public-api.ts`, a stub docs page `projects/website/src/app/pages/<route>-page.ts`, a route in `app.routes.ts` and an entry in `nav.ts`. Replace the
stubs with the real thing. Do not edit `public-api.ts`, `app.routes.ts` or `nav.ts` except to add an export line for an extra file in your own
folder or to change the `desc`/`tags` of your own nav entry. Other agents work at the same time on other folders.

## Standards (match the existing library: read two or three existing components first, e.g. `checkbox`, `rating`, `dialog`, `tabs`)

- Standalone, OnPush, `ViewEncapsulation.None`, signals only: `input()`, `output()`, `model()`, `computed()`, `effect()` where needed. No
  `@Input`/`@Output`/`EventEmitter`, no NgModules, no new npm dependencies.
- Form controls implement `ControlValueAccessor` like the other controls (value signal inside, disabled, touched) so they work with ngModel, reactive
  forms and Signal Forms (`[formField]`).
- Styles in a `.scss` file next to the component (`styleUrl`), using `--tng-*` tokens only; **ship the dark design** (`:root[data-tng-mode='dark']` plus
  tokens). Visible focus rings, `prefers-reduced-motion` respected for animation.
- Accessibility: correct roles and names, full keyboard operation, focus management and return for overlays, live regions where state changes.
- SSR-safe (no unguarded `window`/`document`; use `DestroyRef` for listeners and timers). No `innerHTML` of untrusted text, no eval.
- **A one-line JSDoc above every public `input()`, `output()`, `model()`, template slot (`contentChild`) and public method** (the API reference is
  generated from them; run `node tools/gen-selectors.mjs && node tools/gen-api.mjs` and check your members appear). Every user-visible text is an input
  with an English default so apps can translate it.
- Clean-room: never copy PrimeNG or any other library's code, markup or CSS. Design from the behaviour described in the task.
- Docs page: replace the stub with a real page like the existing ones (look at `pages/select-page.ts` or `pages/button-page.ts`): `<h1>`, `.lead`,
  `<h2>` sections each with a `<web-demo title="..." [code]="..." [ts]="...">` live demo (HTML code and TypeScript tabs), states and variants,
  accessibility and keyboard notes. **No hand-written API tables**; the API reference is generated. Use real-looking demo data.
- A unit test (`*.spec.ts` next to the component, vitest + Angular TestBed, see `src/lib/checkbox/forms.spec.ts`) covering the core behaviour.
  Run `npx ng test tesserang --watch=false` (must pass) .

## Verify in the browser (rule: every component is verified)

Use Claude in Chrome (load tools with one ToolSearch call, create your OWN tab with tabs_create_mcp, close it when finished; never touch other tabs).
Check your page at desktop and at 390px (same-origin iframe 390px wide: `scrollWidth` about 375), light and dark
(`document.documentElement.setAttribute('data-tng-mode','dark')`), keyboard operation (Tab, Enter, Space, Escape, arrows, Home/End), console errors
(read_console_messages), and look at screenshots for visual defects. The JS tool refuses output that looks like cookies/query strings: return counts.

## Rules

- Do **not** run `ng build`, `ng serve`, `git`, `npm install`. Type check with `npx tsc -p projects/tesserang/tsconfig.lib.json --noEmit` and
  `npx tsc -p projects/website/tsconfig.app.json --noEmit` (both must print nothing).
- Do not publish, push or touch Cloudflare/GitHub.
- Report (final message): what you built (files, public API: selectors, inputs, outputs), what you verified and how, what you did NOT verify.
  Be honest; do not claim a check you did not run.
