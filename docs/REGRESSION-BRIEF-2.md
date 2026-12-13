# Regression brief for the new components (smoke and negative tests)

Read `docs/REGRESSION-BRIEF.md` (the shared rules from the first regression round) and `docs/NEW-COMPONENTS-BRIEF.md` first. You are a
tester-fixer for the components of your slice. You may fix bugs in the library and the docs pages of your slice. Do not run `ng build`, `ng serve`,
`git` or `npm install`; type check with `npx tsc -p projects/tesserang/tsconfig.lib.json --noEmit` and
`npx tsc -p projects/website/tsconfig.app.json --noEmit` (both must print nothing); unit tests with
`npx ng test tesserang --watch=false --include "**/<folder>/*.spec.ts"`. Dev server: http://localhost:4300 (never restart it).
Use Claude in Chrome with your OWN tab (load tools with one ToolSearch call), close it at the end.

## Every component of your slice gets

1. **Smoke test** (the happy path, in the real browser): the docs page loads without console errors; every live demo renders and responds to a
   real interaction (click, type, drag, key); each public input and output you can reach from a demo is exercised at least once; the code tabs
   (HTML and TypeScript) are present and the Copy buttons work; page checked at desktop and 390px (same-origin iframe, `scrollWidth` about 375),
   light and dark. Look at screenshots, not only numbers.
2. **Negative tests** (things that must not break it), each recorded as pass or fail:
   - Bad inputs: `null`, `undefined`, empty array/string, wrong type, NaN, huge values, very long text (10k chars), unicode, RTL text, emoji,
     duplicate ids, missing required inputs, an input changed while open or mid-drag, inputs changed to invalid then back.
   - Abuse: HTML/script payloads in every text input and data field (`<img src=x onerror=alert(1)>`, `javascript:` URLs, `"><svg onload=...>`,
     `{{7*7}}`, `__proto__`/`constructor` keys): nothing may execute or render as markup; verify in the DOM.
   - Interaction abuse: double click, rapid repeated clicks, Escape at every step, Tab in and out, click outside while open, resize the window
     while open, switch language (including Arabic RTL) and dark mode while open, destroy the component while a timer, drag or request is running
     (navigate to another route and check for leaked listeners/overlays/scroll lock: count `document.querySelectorAll` of leftover overlay
     hosts, check `body` style and `inert`).
   - Forms (controls): disabled, readonly, reset, `setValue(null)`, touched/dirty/invalid state through reactive forms and ngModel; value
     round-trip; paste; browser autofill; keyboard only.
   - Failure paths: a provider/loader that rejects or never resolves, a clipboard that is denied, storage that throws (set `localStorage`
     methods to throw via the page console), canvas/ResizeObserver absent, no layout space (zero width host).
   - Performance sanity: render 1,000 to 5,000 items where it makes sense and report timings; no long freeze.
3. **Accessibility**: roles and names present, keyboard-only operation of every action, focus visible, focus returns after overlays close,
   live-region text is sensible, contrast looks fine in dark.
4. Fix every real bug you find (library or docs). Add a regression test for each fix in the component's spec file.

## Report (final message)

For each component: SMOKE pass/fail, NEGATIVE tests run (list each with pass/fail), bugs found and fixed, bugs found and not fixed with why,
what you did not test. Be honest; do not claim a check you did not run.
