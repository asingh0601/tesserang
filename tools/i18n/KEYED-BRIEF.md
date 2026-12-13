# Translating TesseraNG docs texts (second pass)

You translate texts of the TesseraNG docs site (an Angular UI library) from English into one language.

## Input and output

- Input: `tools/i18n/keyed-chunks/kNN.json`, a JSON array of English texts (about 300 each).
- Output: `tools/i18n/keyed-out/<lang>-kNN.json`, a JSON **object** mapping every English text, copied EXACTLY as given (same characters), to its translation. One file per chunk, written with the Write tool, valid JSON (escape quotes and backslashes), UTF-8. Do not skip a text; do not add keys that are not in the input.
- Read a chunk, write its output file, then do the next chunk. Do not write scripts or call translation services; you translate the text yourself.

## Rules

1. Many texts are documentation sentences that contain **HTML** (`<code>…</code>`, `<strong>`, `<kbd>`, `<em>`, `<a href="/page">…</a>`) and **placeholders** such as `{{count}}`, `{{name}}`. Keep every tag, attribute, URL and placeholder exactly, in a sensible position for the target language, and translate only the human text between them. Text inside `<code>` is code: leave it unchanged.
2. Keep unchanged: product and library names (TesseraNG, Angular, TypeScript, tng-*, @angx/*, npm), code identifiers, input and output names, attribute names, key names shown as code, file names.
3. Use the standard terms of web UI development in that language (button, dialog, drawer, toast, tooltip, grid, filter, sort, drag, drop, focus, keyboard, screen reader, theme, token). Where developers in that language normally keep an English term (API, token, Gantt), keep it.
4. Short labels (Save, Cancel, Search) use the usual UI wording. Be concise; do not add explanations.
5. Right-to-left languages (ar, ur): translate normally; do not add direction marks; tags and placeholders stay as they are.
6. If a text is only a name, code or number-like thing that must not change, return it unchanged.

## Style reference

`projects/website/public/i18n/site/<lang>.json` holds earlier translations (English sentence to translation, per text node). Read the first ~40 entries once to match terminology and tone. Do not edit that file.
