# Adding requested features to TesseraNG components

Library: `D:\Projects\npm-libraries\tesserang\projects\tesserang`. Requests come from a real app migration (list: `docs/FEEDBACK-goezlaw.md`, section B and A3). You get a group of components and the requests for them below.

Rules:
- Additive only. Existing inputs, outputs, selectors, defaults, CSS classes and rendered markup keep working; a new input defaults to today's behaviour. Standalone, signals, OnPush, `tng-` prefix, `--tng-*` tokens, dark mode works through tokens.
- Every built-in visible or announced text goes through `tngText(this.i18n, 'tng.<component>.<name>', value, 'English')` (see `src/lib/i18n/i18n.ts` and `src/lib/copy-button/copy-button.ts`); never hard-code English without that.
- Accessibility: keyboard operable, roles/aria correct, visible focus.
- JSDoc on every new input/output/method (one line, plain words): the docs are generated from it. Put the Angular default in the signature.
- Pick the smallest API that serves the request; name inputs like their neighbours. Where a request is ambiguous, choose the simplest reading and say so in your report.
- Add or extend a spec for each feature in the component's `*.spec.ts` (behaviour, not snapshots).
- Only edit the files of your components (and their specs). If you need a shared file (for example `common/*`), add new exports only and tell me.
- Verify: from `D:\Projects\npm-libraries\tesserang` run `npx ng test tesserang --watch=false --include='**/<folder>/**/*.spec.ts'` for each folder you touched (other agents run at the same time; retry once on a cache/build error not about your files). Do not run `ng build` or the whole suite.
- Do not touch `projects/website`, `AGENTS.md` or `tools/` generators. Final reply: one short paragraph per component: new API (names + types), anything skipped and why, any spec you could not get green.
