# Feedback from the GoEzLaw website migration (tesserang 1.0.0)

Sent by the Website session (GoEzLaw, Angular 22 SSR + hydration, `dev/angular-22`). Workarounds are in that project's `docs/claude/tesserang-migration.md`. When a new version is published, tell the session `local_d032db08-887c-42f3-b25f-15b6ae32e1ef` what changed, especially any renamed selector, input, output or CSS class.

## A. Bugs

1. `tng-icon` + SSR hydration: NG0500 "expected a comment node but found <svg>" for a pack icon (`<tng-icon name="arrow-right">`): the server emits the svg, the client template starts with an `@if` container. Mismatch on every SSR page with pack icons.
2. `tesserang-icons` on the server: sets are fetched from the relative URL `/tng-icons/...`, which rejects in Node, so every non-pack icon (`bi:...`) is empty in server HTML. Needs a base URL option / absolute URL from REQUEST / transfer state. Also: a bare name costs a 1.35 MB `index.json` fetch, `bi.json` is about 1.07 MB (a build-time subset of used icons would help), no machine-readable list of pack icon names, default `tng-icon` size is 1.15rem rather than 1em.
3. `tng-phone-input` inside `tng-float-label` + `tng-input-group`: label, placeholder and country button overlap; country button showed letters instead of a flag on Windows (cause pending from the app). No `changed` output; only a digit-level object value.
4. Manifest/docs: TngTooltip inputs listed as text/position/showDelay/hideDelay/disabled but real names are tngTooltip/tooltipPosition/tooltipShowDelay/tooltipHideDelay/tooltipDisabled (same for TngHotkey, TngAnnounce, TngCheckoutStep). AGENTS.md entry points list is incomplete (data, files, viz, forms, chat, planning...). Toast docs example imports TngToastHost while the text says TngToast. `tng-datepicker.close(focusInput)` requires an argument. `tng-autocomplete (selected)` is typed unknown. CSS class names (select-button, popover panel, paginator bar, tabs strip, dialog header/mask, overlay pane) undocumented.
5. `tng-copy-button` errorLabel default is English only and it has no `size` input (labels are being keyed now); `tng-json-viewer` `texts` has about 29 strings with undocumented placeholders.

## B. Missing features that blocked adoption

- file-upload: upload-on-pick (auto) mode with busy state, programmatic `clear()`, paste support, per-file extra control slot, folder/extra field (hit 4 times).
- tabs: label slot (icon + count badge), scrollable strip on phones, option to hide the header strip (hit 4 times).
- dialog: hide header (`showHeader`), content style / max-height body, panel class, resizable, breakpoints.
- select: loading, editable, checkmark, ariaLabelledBy, filled-state class.
- datepicker: display-format string (e.g. yy-mm-dd), size.
- data-grid: card/stacked row layout on phones (why every rich table became a plain table); a plain styled table element would also help.
- kanban: `canDrop(card, from, to)`, per-column disabled and collapsible, cancelable/async move (cardMoved fires after the model changed), add button per lane, Enter-to-open vs pick-up.
- stepper: per-step done/error/disabled-locked state; docs on whether inactive steps are destroyed.
- timeline: "current" event state and `<time datetime>` markup; order-tracking: custom steps.
- comment-thread / comment-editor: per-comment flag/badge (e.g. internal), extra composer control slot, server round-trip hook instead of optimistic add.
- file-manager: flat list mode, per-file toggle/badge, auto upload on drop and paste.
- TngConfirm: icon, reject button style/variant, key.
- search / autocomplete: option groups and disabled rows; command-palette: query output (server search), description and badge per row.
- stat / kpi-grid: tone (danger etc.), note line, accent colour; gauge: separate centre text and sub-label.
- empty-state / result: heading-level input, custom icon instead of fixed illustrations.
- slot-picker: naive local-time slots (date + HH:mm, no offset), per-day free count, AM/PM grouping.
- permissions-matrix: levelled rows (none/view/edit/admin, higher includes lower) and single-subject mode.
- radio-button: `changed` output. paginator: switch to hide the report; placeholders {first} {last} {total}.
- button: only solid/outline/text/danger; the app added severity classes (success, secondary, warn, info, help, contrast), rounded, icon-only, raised.
- Global label defaults (close, empty, aria...) through `provideTesserang`. (Covered by the library keys work in progress: `tngText` with keys `tng.<component>.<input>`.)
- Overlay z-index tokens (the app overrides with `!important`).

## A3 details (phone-input), from the Website session

1. Flags are emoji only; Windows draws "US". Wanted: image/SVG flag option, a `flagUrl(iso2)` input or a flag template slot (button and list rows).
2. Inside `tng-float-label` the resting label sits at `left: .75rem` on top of the country button (about 90px); the placeholder stays visible under a resting label. Wanted: float-label awareness (or a documented `--tng-float-label-offset`) and hiding the placeholder while the label rests.
3. No way to hide the dial code in the button / no compact mode; fixed `min-width: 16rem`.
4. Its own 4-corner radius stays round next to a `tng-input-group-addon` when wrapped in a div (input group only squares direct children).
5. The country list is an overlay outside the component, so a host `(focusout)` fires when focus moves into the list's search box. Wanted: `blurred`/`touched` output that fires only when focus leaves the control including its overlay, plus `opened`/`closed` and `changed` outputs.

## Round 3 (browser QA of the GoEzLaw public pages)

1. `TngIcon` hydration: svg inserted before the `@if` anchor. **Fixed** (svg is appended after the template's nodes).
2. `.tng-input-group > .tng-password|.tng-input-number|.tng-input-mask .tng-inputtext { border-radius: inherit }` inherits from a wrapper with no radius, so the outer corners are square inside an input group. Open.
3. Border tokens differ: `.tng-inputtext` uses `--tng-border`, `.tng-phone-input` and `.tng-select` use `--tng-border-strong`. Open (pick one token for all fields).
4. `tng-float-label` + `tng-select`: the label floats only on `.tng-filled`, which select never set. **Fixed** by the select's new `tng-filled` host class (to verify with float-label in the browser).
5. Library styles load after the app's global stylesheet, so equal-specificity app overrides lose. Wanted: `@layer tesserang` or `:where()` selectors, documented. Open (affects every stylesheet; needs a decision).
6. `tng-icon` is inline with a fixed box: with `display:block` it needs `margin-inline:auto`. Wanted: a block/centred option or a doc note. Open.

## Round 4 (GoEzLaw signed-in pages)

1. `tng-timeline`: `.tng-timeline--vertical .tng-timeline__opposite` collapses only on `:empty`, but Angular leaves a comment node in it, so the opposite column is always reserved (content starts at 50%). Fix: `:not(:has(*))` or do not render it without content. Also: events take plain-text fields only (no template for a chip/tooltip in the description), and with `date` the 50/50 split is too cramped at 390 px (wanted: a left-aligned mode with the date above the title).
2. `tng-dialog`: on open it focuses the first tabbable element, which can be inside the projected `tngHeader` (a copy chip) and shows a focus ring there. Prefer the first tabbable in the body, an `[tngAutoFocus]` element, or the dialog itself.
3. `tesserang-icons`: Font Awesome 4 names (`fa fa-dashboard`, `university`, `map-marker`) do not resolve in the fa6 sets and render an empty box silently. Wanted: an FA4 alias table, or a dev-mode console warning for an unknown icon name.

## Round 5 (GoEzLaw second QA pass)

1. `tng-dialog` moves its mask/panel to `document.body` on open, so a class on `<tng-dialog class="x">` stays on the empty host and app rules like `.x .tng-dialog__content` never match. `panelClass` and `showHeader`/`contentStyle` now exist (part B); still open: copy the host's classes to the mask/panel and keep them in sync while open, a `maskClass` input, and fixing the docs that say the panel is rendered inside the host.
2. `tng-popover`: same (host class stays on the host, panel goes to the body overlay; no class input). Open.
3. `tng-kanban` renders its own `.tng-kanban__count` badge even with a `#columnHeader` template, so custom headers show two counts. Open.
