# Giving library components translatable built-in texts

Library: `D:\Projects\npm-libraries\tesserang\projects\tesserang` (Angular standalone components, signals). Every component that shows a built-in English text (an input default such as `label = input('Copy')`, a default `labels`/`texts`/`messages` object, an aria-label or placeholder written in a template, an announcement built in a class) must look that text up through the translation layer, falling back to the **same English** when there is none. English output must stay exactly as it is today for anyone who does not provide translations.

## The tools (already written, read them first)

- `src/lib/i18n/i18n.ts`: `TngI18n.tr(key, fallback, params?)`, the function `tngText(i18n, key, value, fallback, params?)` and the pipe `tngText`.
- `src/lib/copy-button/copy-button.ts`: the finished pilot (class usage with `tngText` inside a `computed`).

Rules of `tngText(i18n, key, value, fallback)`: if the app passed a `value` different from the English `fallback`, that value wins; otherwise the text is `i18n.tr(key, fallback)`, i.e. the translation for `key` when the app provides one, else the English.

## Per file in your list (`tools/i18n/libbatch-N.txt`, paths relative to `projects/tesserang`)

1. Find every text the component shows by default: input defaults (`input('Close')`, `input<string>('No results')`), `model`s with a text default, default objects (`labels = input<Partial<Labels>>({})` merged with a `DEFAULT_LABELS` object), strings in templates (`aria-label="Close"`, `title="..."`, `placeholder="..."`, visible words), strings built in the class (live-region announcements, formatted messages, default `emptyText`).
2. Route each through the translation layer:
   - In a class: `private readonly i18n = inject(TngI18n);` and `tngText(this.i18n, 'tng.<component>.<input>', this.theInput(), '<English default>')`. Import `TngI18n, tngText` from the relative `'../i18n/i18n'` inside `src/lib`, and from `'tesserang'` inside the secondary entry points (editors, chat, messaging, data, planning, viz, media, files, diagrams, geo, blocks, payments, forms, chart, captcha). Use it inside `computed`/templates-called methods so it stays reactive.
   - In a template: `{{ theInput() | tngText: 'tng.<component>.<input>' : '<English default>' }}`, and for attributes `[attr.aria-label]="ariaLabel() | tngText: 'tng.<component>.ariaLabel' : 'Close'"`. Add `TngTextPipe` to the component `imports` (import it like the class helpers above).
   - Keep the input itself (`readonly label = input('Copy')`) unchanged: same name, same type, same default. Never change public API, selectors, outputs, behaviour or markup.
   - Templates with a fixed text and no input (`aria-label="Close"`): key `tng.<component>.<name>` and fallback = that text; use the pipe with `undefined` as value (`undefined | tngText: ...`) or call `tngText(this.i18n, key, undefined, 'Close')` from the class.
   - Default objects (for example `labels`): resolve each field with `tngText(this.i18n, 'tng.<component>.labels.<field>', userLabels?.field, DEFAULT.field)` where the user's own labels object still overrides.
   - Placeholders in texts: texts that already use `{n}`/`{count}`/`{{name}}` keep that exact form and pass `params` (the 5th argument / pipe argument) so a translation can reorder them.
3. **Key names** are hand-written: `tng.<componentCamelCase>.<inputOrPurpose>`, e.g. `tng.dataGrid.labels.noRows`, `tng.copyButton.copiedLabel`, `tng.dialog.closeLabel`. The component part is the class name without `Tng` in lowerCamelCase (`TngDataGrid` → `dataGrid`). Use the same key for the same purpose within a component.
4. **Do not translate**: code-like values (variants, sizes, severities, icon names, CSS, date format patterns like `yyyy-MM-dd`, units, separators), field names, keyboard key names, brand names, example/demo data in doc comments, anything inside `@example`/JSDoc. Only texts a visitor would read or a screen reader would announce.
5. Keep the English text byte-identical to the current default (same capitalisation, punctuation, spaces).
6. Do not edit specs except when a spec fails only because the component now needs `TngI18n` and cannot create it (it is `providedIn: 'root'`, so this should not happen). Do not touch files that are not in your list.
7. When all files are done run the specs of the folders you touched, from `D:\Projects\npm-libraries\tesserang`: `npx ng test tesserang --watch=false --include='**/<folder>/**/*.spec.ts'` (one run per folder or a few folders together; other agents are running at the same time, so if a run fails with a build or cache error that is not about your files, run it again once). Fix failures you caused. Do not run the whole suite or `ng build`.
8. Reply with one line: files changed, number of keys added, anything you left untranslated on purpose, and any spec you could not get green.
