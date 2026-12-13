# Addendum for the second batch of components

Read `docs/NEW-COMPONENTS-BRIEF.md` first. Everything in it applies. Changes and extra rules for this batch:

- The stub classes, `public-api.ts` export lines, docs pages, routes and nav entries are already scaffolded for your components (see the folder
  names in your task). Replace the stubs. If you split a file into several, add the extra `export *` lines for your own files only.
- Other agents (about ten) work at the same time in other folders and the dev server rebuilds on every save. **Never leave `public-api.ts` pointing
  at a file that does not exist, and never leave a file that does not compile for long**: write each file in one go, finish a file before starting
  the next. If the dev server shows an error in someone else's folder, wait 30 seconds and look again; do not edit their files.
- Run the generators (`node tools/gen-selectors.mjs && node tools/gen-api.mjs`) only at the end of your work and once more after your last edit.
- `npx ng test tesserang --watch=false` runs everyone's specs; if another agent's spec fails, ignore it, but make your own pass (use
  `--include` with your folder to run only yours: `npx ng test tesserang --watch=false --include "**/<folder>/*.spec.ts"`).
- Extending an existing component (the data grid, stat, breadcrumb): keep every current input, output and behaviour working; add new inputs with
  defaults that keep the old behaviour; add a docs section to its existing page and tests.
- No new npm dependencies. A component that normally needs a data set (country list, currency list, address provider) must ship a small built-in
  set and accept the app's own data through an input.
- Sanitise anything rendered from user text: no `innerHTML` of untrusted strings; a markdown preview must build DOM from a parsed tree or use
  an escaping renderer with a link-protocol allowlist.
- Final message: files, public API, what you verified and how, what you did not verify. Be honest.
