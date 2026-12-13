# Migrating docs pages to keyed texts

You convert pages of the TesseraNG docs site (Angular, standalone components, inline templates) from hard-coded English to translation keys. Work in `D:\Projects\npm-libraries\tesserang\projects\website\src\app`.

## Reference

Read these first, they are the whole pattern:

- `pages/badge-page.ts` and `pages/badge-page.en.json` (a finished page).
- `shared/site-i18n.ts` (`registerEn`, the `t` pipe, the `tHtml` directive).

## What to do per page `pages/<name>-page.ts`

1. Create `pages/<name>-page.en.json`: a nested JSON tree of the English texts. The **namespace** is the page's route path (the `path` of its entry in `app.routes.ts`, e.g. `badge`, `data-display`, `input-text`). Keys inside the file are relative to the namespace; the full key is `<namespace>.<path>`.
2. In the page `.ts` add:
   ```ts
   import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
   import en from './<name>-page.en.json';
   registerEn('<namespace>', en);
   ```
   (import `SiteHtml` only if you use it) and add `SiteTranslatePipe` (and `SiteHtml`) to the component `imports`.
3. Replace every piece of visible English with a key:
   - Text node: `{{ 'badge.title' | t }}`.
   - Attribute that is plain text (`title="..."`, `label="..."`, `placeholder="..."`, `ariaLabel="..."`, `aria-label="..."`, `alt="..."`, `summary`/`caption` inputs, etc.): bind it, `[title]="'badge.badge.overlay' | t"`, `[attr.aria-label]="'k' | t"` for native attributes.
   - A sentence that contains inline markup (`<code>`, `<strong>`, `<em>`, `<kbd>`, `<a href="/other-page">`): put the whole sentence including its tags in the JSON string and render it with `<p [tHtml]="'ns.intro'"></p>` (keep the element and its classes). Use `<a href="/path">` for in-site links inside such a string (never routerLink there; `tHtml` routes clicks without a reload). A sentence that has a `routerLink` or a component inside it that cannot be written as plain HTML: split it into pieces around the component and key each piece.
   - Text with a value from the page (`{{ count() }} rows`): use a placeholder, `'ns.rows' | t: { count: count() }`, with `"rows": "{{count}} rows"` in the JSON.
   - Text built in the class (strings in arrays or objects that end up on screen, e.g. table rows, option labels, step titles): keep the data in the class but make the visible parts keys. Either hold the key in the data and bind `item.label | t`, or register nested objects in the JSON and build the data from `inject(SiteI18n).t(...)` inside a `computed`. Prefer the first.
4. **Do not translate**: code samples (the `[code]` strings and `<pre>`/`<code>` blocks, class and attribute names), the demo widgets' own sample data and labels (a button that says "Inbox", sample rows like "Row 12", names, prices, dates, example emails), keyboard key names, and library or product names. Do translate every sentence, heading, table header and cell that is documentation prose, demo block titles, descriptions, captions, button/aria labels that belong to the docs page itself (not to the widget being demonstrated), and notes.
5. **Key names are hand-written and meaningful**, lowerCamelCase segments, grouped by section: `grid.features.sorting.title`, `grid.api.rowSelected`, `datepicker.demos.range.title`. Never numbers (`s001`), never a slug of the whole sentence. Reuse one key where the same text appears twice on the page. Keep `title` for the h1 and `lead` for the lead paragraph; sections use the heading's meaning (`overlay`, `horizontal`).
6. Keep every English text **byte-identical** to what is rendered now (same punctuation, spacing, capitalisation): a script later checks that the rendered English did not change. Collapse of whitespace is fine; inline tags inside a `tHtml` string must stay as they were.
7. Do not change layout, classes, behaviour, imports of other things, or any non-text code. Do not touch other pages. Do not run the Angular build (other agents are editing at the same time and builds would collide); instead re-read your edited files once and make sure each template still parses (balanced tags and quotes, every key you used exists in the JSON, JSON is valid).
8. When done, run `node tools/check-site-i18n.mjs` from `D:\Projects\npm-libraries\tesserang`. Lines `MISSING in English:` for **your** keys must be fixed; ignore missing keys from pages that are not yours. Then reply with one line: pages converted, number of keys, and anything you left English on purpose or could not convert.

Typed attributes: a component input typed as a string literal that you bind (`[title]=...`) stays fine; if an input is typed `string` and the template used a plain attribute, binding is allowed.

Ignore the old files `tools/i18n/*` and `shared/site-translator.ts`.
