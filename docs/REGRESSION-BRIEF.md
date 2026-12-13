# Regression brief (shared by all review agents)

Repo: `D:\Projects\npm-libraries\tesserang` (Angular 22 workspace). Library `projects/tesserang` (selector prefix `tng-`),
chart entry `projects/tesserang/chart`, docs site `projects/website`. A dev server is already running at
**http://localhost:4300** and rebuilds on save. Do not start, stop or restart servers.

## What to do for each assigned component and docs page

1. **Browser regression** (Claude in Chrome: load the tools with one ToolSearch call, create your OWN tab with tabs_create_mcp,
   close it when finished; never touch other tabs).
   - Desktop width (about 1280) and phone width: append a same-origin iframe 390px wide, e.g.
     `const f=document.createElement('iframe'); f.style.cssText='position:fixed;left:0;top:0;width:390px;height:850px'; document.body.appendChild(f); f.src='/route'`
     then inspect `f.contentDocument` (scrollWidth should be about 375, list elements whose box passes the viewport except inside
     intentional scrollers). Store async results on `window` and read them in a second call; one JS call times out near 45 s.
   - Light and dark: `document.documentElement.setAttribute('data-tng-mode','dark'|'light')`.
   - Console errors: read_console_messages (errors only) after loading and after interacting.
   - Interact with every demo: click, type, keyboard (Tab, Enter, Space, Escape, arrows, Home/End), open and close overlays,
     check focus rings, disabled and invalid states, values reaching the bound model, outputs firing. Check a11y basics: roles,
     accessible names, focus order, focus returns after closing overlays.
   - Look at screenshots for visual defects: clipping, overlap, misalignment, unreadable contrast in dark, missing hover or focus
     states, broken spacing at 390px.
2. **Code review of the component sources** in `projects/tesserang/src/lib/<folder>/`: logic bugs, off-by-one, unhandled edge cases
   (empty data, null, very long text, RTL not required), leaked listeners and timers (use DestroyRef), SSR safety (no unguarded
   `window`/`document`), signal misuse, stale-closure bugs, wrong ARIA.
3. **Security review** of the same sources: XSS (any `innerHTML`, `[innerHTML]`, `insertAdjacentHTML`, `bypassSecurityTrust*`, sanitiser
   bypasses: test real payloads such as `<img src=x onerror=...>`, `<svg onload>`, `javascript:` and `data:` URLs, `<a target=_blank>` without
   `rel="noopener noreferrer"`), prototype pollution in field-path helpers (`__proto__`, `constructor`), regex denial of service, `eval` or
   `new Function`, unvalidated URLs, object URLs not revoked, JSON.parse on storage without try/catch, clipboard misuse.

## Rules

- **Fix what you find** in your own files. Keep the public API (inputs, outputs, selectors) unchanged unless it is itself the bug; if you must
  change it, say so in the report. Stay signal-based (`input()`, `output()`, `model()`, `computed()`), standalone, OnPush. Add no dependencies.
- Clean-room: never copy PrimeNG code, markup or CSS.
- Ship dark mode with any visual fix (`:root[data-tng-mode='dark']` and tokens such as `--tng-text`, `--tng-border`).
- **Files you do not own: do not edit.** Other agents edit their own folders at the same time. If a fix needs a file outside your list (for example
  `projects/website/src/styles.scss`, `projects/website/src/app/app.*`, `projects/website/src/app/shared/*`, `projects/tesserang/src/lib/theme/*`,
  `projects/tesserang/src/lib/common/*`), describe the exact change in your report instead.
- **Do not run `ng build`, `ng serve`, `git`, `npm install`.** For a type check run
  `npx tsc -p projects/tesserang/tsconfig.lib.json --noEmit` and `npx tsc -p projects/website/tsconfig.app.json --noEmit` (both must print nothing).
  The dev server rebuilds automatically; reload the page to see your change.
- The JS tool refuses to return raw page text that looks like cookies or query strings. Return counts and short summaries instead.
- Do not publish anything, do not push, do not touch the Cloudflare or GitHub setup.

## Report (your final message)

1. Issues found and fixed (file, what, how verified).
2. Issues found and NOT fixed (why; exact change needed, including files owned by others).
3. What you tested and what you did not. Be honest; do not claim a check you did not run.
