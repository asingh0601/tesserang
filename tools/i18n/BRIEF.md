# Translating TesseraNG docs strings

You translate UI and documentation text of the TesseraNG docs site (an Angular UI library) from English into one language.

## Input and output

- Input: `tools/i18n/chunks-new/cNN.json`, a JSON array of English strings (about 350 each).
- Output: `tools/i18n/out-new/<lang>-cNN.json`, a JSON **object** mapping every English string, copied EXACTLY as given (same characters, spaces, punctuation), to its translation. Write it with the Write tool, one file per chunk, valid JSON (escape quotes and backslashes), UTF-8. Do not skip any string; do not add keys that are not in the input.
- Read a chunk, write its output file, then do the next chunk. Do not write scripts or call translation services; you translate the text yourself.

## Rules

1. Keep unchanged: placeholders such as `{{name}}`, `{n}`, `{0}`; text inside backticks; HTML tags; product and library names (TesseraNG, Angular, TypeScript, tng-*, @angx/*, npm, ng add, Signal Forms, Markdown, CSV, JSON, WebSocket, ISO, RRULE, ...); code identifiers, attribute names, keyboard key names written as code, URLs, file names.
2. Many strings are fragments cut around inline code, for example `, so assistive technology still reads them.` or `Emits the new value when`. Translate the fragment so it still reads naturally when the code is put back in the same place, and keep leading and trailing spaces, commas, colons and full stops exactly like the source (use the target language's equivalent punctuation only where the language requires, e.g. Arabic and Urdu use `،` and `؟`, Chinese and Japanese use `，` `。`).
3. Use the standard terms of web UI development in that language (button, dialog, drawer, toast, tooltip, grid, filter, sort, drag, drop, focus, keyboard, screen reader, theme, token). When the target-language developer community normally leaves a term in English (for example `API`, `token`, `Gantt`), leave it.
4. Short labels (Save, Cancel, Search) use the usual UI wording. Keep sentences concise; do not add explanations.
5. Right-to-left languages (ar, ur): translate normally; do not add direction marks.
6. If a string is only a name, code or number-like thing that must not change, return it unchanged.

## Style reference

`projects/website/public/i18n/site/<lang>.json` holds the earlier translations of the same site (English string to translation). Read the first ~40 entries once to match terminology and tone. Do not edit that file.
