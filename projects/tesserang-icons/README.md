# tesserang-icons

Icons for the [`tesserang`](https://www.npmjs.com/package/tesserang) Angular UI library (260+ components, docs at https://tesserang.dev, landing page https://tesserang.com), used one way:

- the **TesseraNG pack**: about 160 original line icons (24 grid, 2 px round strokes, current text colour) in your bundle, plus an extra set loaded on first use with about 190 more line icons, about 75 solid icons (`name-fill`, used by `<tng-icon filled>`) and simple payment-card and messenger marks (`brand-*`). All drawn for this library; `tngIconAlias()` maps Bootstrap Icons and Font Awesome names to them (names only);
- **the major open-source sets** (Lucide, Tabler, Heroicons, Bootstrap Icons, Material Design Icons and Symbols, Phosphor, Remix,
  Ionicons, Font Awesome, Feather, Carbon, Simple Icons), found by their plain names, as if they were TesseraNG's own.

This is an optional add-on: `tesserang` itself ships only the few icons its own components use.

```bash
ng add tesserang --icons
# or by hand
npm install tesserang-icons
```

By hand you also need the provider and an assets entry in `angular.json` (the sets are JSON files fetched on first use, not part of your bundle):

```ts
import { provideTesserang } from 'tesserang';
import { provideTesseraIcons } from 'tesserang-icons';

export const appConfig = { providers: [provideTesserang(), provideTesseraIcons()] };
```

```json
{ "glob": "**/*", "input": "node_modules/tesserang-icons/sets", "output": "/tng-icons" }
```

```html
<tng-icon name="search" />                      <!-- TesseraNG icon -->
<tng-icon name="rocket" size="1.5rem" />        <!-- a name the pack lacks: found in another set -->
<tng-icon name="lucide:home" />                 <!-- choose a set: prefix:name -->
<i class="tng-i tng-i-user"></i>                <!-- the TesseraNG icons as a class (add icons.css to styles) -->
```

A name that exists in the TesseraNG pack always uses the TesseraNG icon. Browse everything at <https://tesserang.dev/icons>.

## The library

These icons are the optional companion of [`tesserang`](https://www.npmjs.com/package/tesserang): `npm install tesserang`, or `ng add tesserang --icons` to install both and wire them up. Documentation: https://tesserang.dev.

## Licences

The TesseraNG pack is MIT, drawn for this library. The other sets are other projects' work, redistributed under their own licences
(MIT, ISC, Apache 2.0, CC0; Font Awesome is CC BY 4.0 and asks for a credit). Their credits are in `sets/NOTICE.md`; keep it with the
files you ship.
