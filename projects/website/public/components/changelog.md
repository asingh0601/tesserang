# Changelog

> A release notes timeline with versions, change types and filters.

- Docs page: https://tesserang.dev/changelog
- Category: Display
- Selectors: `tng-changelog`
- Classes: `TngChangelog`
- Import from: `tesserang/editors`

## Overview

A release notes timeline: newest version first (semver, pre-releases handled), changes grouped by type with an icon and a text label, filter chips, search, collapsed older releases, links to a version, absolute and relative dates, and a NEW badge since the last version a user saw.

## When to use

Use changelog when you need this: a release notes timeline with versions, change types and filters.

## When not to use

If this is not quite what you need, look at: [What's new](https://tesserang.dev/components/whats-new.md) (a changelog popup that shows only unseen entries); [Activity feed](https://tesserang.dev/components/activity-feed.md) (a step by step history of what happened and who did it); [Order tracking](https://tesserang.dev/components/order-tracking.md) (a shipment timeline with status, dates and carrier events).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngChangelog } from 'tesserang/editors';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-changelog [entries]="releases" lastSeen="2.3.0" [collapseAfter]="2" />
```

```ts
import { Component } from '@angular/core';
import { TngChangelog } from 'tesserang/editors';

@Component({
  selector: 'app-example',
  imports: [TngChangelog],
  template: `
    <tng-changelog [entries]="releases" lastSeen="2.3.0" [collapseAfter]="2" />
  `,
})
export class Example {
  protected readonly releases = []; // your data
}
```

## More examples

### Release notes with filters, search and NEW badges

```html
<tng-changelog [entries]="entries" lastSeen="2.2.0" [collapseAfter]="2" [markdown]="true" />
```

```ts
import { TngChangelog, TngChangelogEntry } from 'tesserang/editors';

entries: TngChangelogEntry[] = [
  {
    version: '3.0.0-rc.1',
    date: '2026-12-11',
    title: 'Signal forms and a new grid',
    breaking: 'The **rows** input was renamed to **value**.',
    changes: [
      { type: 'added', text: 'Signal Forms support (`[formField]`).' },
      { type: 'security', text: 'Escape cell text in the CSV export.' },
    ],
  },
  // type: added | changed | fixed | removed | security | deprecated
];
```

### Plain text only, no tools

```html
<tng-changelog [entries]="entries" [searchable]="false" [filterable]="false" dateMode="absolute" />
```

```ts
// markdown is off by default: tags and links in text stay visible as typed.
```

### Empty and no-match states

```html
<tng-changelog [entries]="[]" emptyLabel="Nothing has shipped yet. Check back soon." />
```

```ts
// With entries but no match for a search, a "No releases match your search." state with a Clear filters button shows.
```

### Sorting helper with odd versions

```html
<p>{{ sorted }}</p>
```

```ts
import { tngChangelogSort } from 'tesserang/editors';

tngChangelogSort([{ version: '1.9.0' }, { version: 'v1.10.0' }, { version: '2.0.0-rc.1' }, { version: '2.0.0' }, { version: 'weird' }]);
// 2.0.0, 2.0.0-rc.1, v1.10.0, 1.9.0, weird
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngChangelog (`tng-changelog`)

Import: `import { TngChangelog } from 'tesserang/editors';`

A release notes timeline. Entries are sorted newest first by semver, grouped by change type with an icon and a text label, and can be filtered by type, searched, collapsed (older releases start closed), linked to by version, and flagged NEW since a last seen version or date. Change text is plain text unless `markdown` is on (then it goes through the safe markdown renderer). Dates show in absolute and relative form with Intl.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `entries` | `readonly TngChangelogEntry[]` | `[]` | The releases, in any order; they are sorted newest first. |
| `lastSeen` | `TngTimeValue` | `null` | The last version (`'2.3.0'`) or date the user has seen; newer releases get a NEW badge. |
| `collapseAfter` | `number` | `3` | How many of the newest releases start open; older ones start collapsed. 0 opens every release. |
| `markdown` | `boolean` | `false` | Renders change text as markdown-lite through the safe renderer instead of plain text. |
| `dateMode` | `'absolute' \| 'relative' \| 'both'` | `'both'` | How dates show: absolute (Mar 4, 2026), relative (2 months ago) or both. |
| `locale` | `string` | `undefined` | Locale for dates and relative times, for example en-GB. |
| `searchable` | `boolean` | `true` | Shows the search box. |
| `filterable` | `boolean` | `true` | Shows the change type filter chips. |
| `idPrefix` | `string` | `'release-'` | Prefix of the element id of each release (`release-2-4-0`), used by the copy link buttons and the URL hash. |
| `label` | `string` | `'Release notes'` | Accessible name of the changelog. |
| `typeLabels` | `Partial<Record<TngChangelogType, string>>` | `{}` | Names of the change types; give only the ones you want to translate. |
| `searchLabel` | `string` | `'Search releases'` | Accessible name of the search box. |
| `searchPlaceholder` | `string` | `'Search versions and changes'` | Placeholder of the search box. |
| `filterLabel` | `string` | `'Filter by change type'` | Accessible name of the type filter group. |
| `clearLabel` | `string` | `'Clear filters'` | Label of the button that resets the search and the filters. |
| `newLabel` | `string` | `'NEW'` | Text of the badge on releases newer than `lastSeen`. |
| `breakingLabel` | `string` | `'Breaking'` | Text of the badge on releases with breaking changes. |
| `preReleaseLabel` | `string` | `'Pre-release'` | Text of the badge on pre-releases such as `1.0.0-beta.1`. |
| `copyLinkLabel` | `string` | `'Copy link'` | Label of the copy link button. |
| `linkCopiedLabel` | `string` | `'Link copied'` | Screen reader text after a link was copied. |
| `copyFailedLabel` | `string` | `'Could not copy the link'` | Screen reader text when copying failed. |
| `emptyLabel` | `string` | `'No releases yet.'` | Text shown when there are no releases. |
| `noMatchLabel` | `string` | `'No releases match your search.'` | Text shown when the search and filters match nothing. |
| `noChangesLabel` | `string` | `'No changes listed.'` | Text shown inside a release that lists no changes. |
| `matchCountLabel` | `string` | `'{count} releases shown'` | Screen reader text for the result count; `{count}` is replaced. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(linkCopied)` | `string` | Emits the URL after a release link was copied. |

## Accessibility and keyboard

- Releases are an ordered list; each heading holds a button with `aria-expanded` that opens or closes it. Filter chips are toggle buttons with `aria-pressed`.
- Change types always have a text label next to the icon, so colour is never the only signal. Result counts and copy results are announced politely.
- Search: type to filter, Escape clears. Every text is an input.

## Related

- [What's new](https://tesserang.dev/components/whats-new.md): A changelog popup that shows only unseen entries.
- [Activity feed](https://tesserang.dev/components/activity-feed.md): A step by step history of what happened and who did it.
- [Order tracking](https://tesserang.dev/components/order-tracking.md): A shipment timeline with status, dates and carrier events.

---

Source of truth: https://tesserang.dev/changelog (this file is generated by `tools/gen-llm.mjs`).
