# Own icon pack

> The TesseraNG icon pack: core, extra and solid line icons, brand marks, alias names and a searchable gallery, plus a migration note from bare Bootstrap names.

- Docs page: https://tesserang.dev/icons-pack
- Category: Display
- Selectors: `tng-icon`
- Classes: `TngIcon`
- Import from: `tesserang`

## When to use

Use own icon pack when you need this: the TesseraNG icon pack: core, extra and solid line icons, brand marks, alias names and a searchable gallery, plus a migration note from bare Bootstrap names.

## When not to use

If this is not quite what you need, look at: [Icons](https://tesserang.dev/components/icons.md) (the optional tesserang-icons package: the TesseraNG pack plus Lucide, Tabler, Heroicons, Bootstrap, Material, Phosphor and more, all used by plain name, e.g. tng-icon name="home"); [Flags](https://tesserang.dev/components/flags.md) (country flags as inline SVG, with a searchable gallery); [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md) (tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngIcon } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-icon name="search" />
<tng-icon name="lucide:home" size="1.5rem" />
<tng-icon name="bell" label="Notifications" />
```

```ts
import { Component } from '@angular/core';
import { TngIcon } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngIcon],
  template: `
    <tng-icon name="search" />
    <tng-icon name="lucide:home" size="1.5rem" />
    <tng-icon name="bell" label="Notifications" />
  `,
})
export class Example {}
```

## More examples

### icons-pack.install.code

```html
import { provideTesserang } from 'tesserang';
import { provideTesseraIcons } from 'tesserang-icons';

export const appConfig = {
  providers: [provideTesserang(), provideTesseraIcons()],   // ng add tesserang --icons does this
};
```

### icons-pack.filled.demo

```html
<tng-icon name="lock" />                 <!-- line -->
<tng-icon name="lock" filled />          <!-- solid: shows lock-fill -->
<tng-icon name="lock-fill" />            <!-- the same, written out -->
```

### icons-pack.brands.demo

```html
<tng-icon name="brand-visa" />
<tng-icon name="brand-mastercard" />
<tng-icon name="brand-whatsapp" />
<tng-icon name="tng-plus:brand-visa" />   <!-- exact set -->
```

### icons-pack.alias.demo

```html
import { tngIconAlias } from 'tesserang-icons';

tngIconAlias('bi bi-trash3');        // 'trash'
tngIconAlias('bi:arrow-clockwise');  // 'refresh'
tngIconAlias('fa-solid fa-gavel');   // 'gavel'
tngIconAlias('fa6-brands:cc-visa');  // 'brand-visa'
tngIconAlias('lock');                // 'lock' (no pair listed: unchanged)
tngIconAlias('bi:chat', { extra: { chat: 'message-dots' } });  // your own pair wins
```

### icons-pack.alias.tableDemo

```html
import { TESSERA_ICON_ALIASES } from 'tesserang-icons';

// { bi: {...}, fa: {...}, brands: {...} }, each a map of legacy name to TesseraNG name
Object.entries(TESSERA_ICON_ALIASES.bi).slice(0, 12);
```

### icons-pack.migrate.code

```html
<!-- before: a bare Bootstrap name -->
<tng-icon name="trash3" />

<!-- after, option 1: the pack's own icon -->
<tng-icon name="trash" />

<!-- after, option 2: keep the exact Bootstrap glyph -->
<tng-icon name="bi:trash3" />

<!-- data from a server: map it once, where it is read -->
<tng-icon [name]="icon()" />      // icon = computed(() => tngIconAlias(item.icon))
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngIcon (`tng-icon`)

Import: `import { TngIcon } from 'tesserang';`

An icon drawn as SVG in the current text colour. `name` is an icon of the built-in TesseraNG pack (`search`, `home`, `arrow-right`, ...), or `prefix:name` for any registered icon set (`lucide:home`, `tabler:bell`; see `provideTngIcons()`). A name that no set knows is treated as an icon font class (for example `bi bi-gear`), so existing icon fonts keep working.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` |  | Name of the icon: `search` for the built-in pack, `prefix:name` for another registered set, or an icon font class. |
| `size` | `string \| number` |  | Width and height: a CSS length (`1.5rem`) or a number of pixels. Default is 1.15rem. |
| `block` | `boolean` | `false` | Shows the icon as a block centred in its container (large state icons); it stays inline by default. |
| `filled` | `boolean` | `false` | Draws the solid (filled) style of the icon: `<tng-icon name="lock" filled />` shows `lock-fill` when the set has it and the normal icon when it does not. You can also write the name yourself (`lock-fill`, or `tng-plus:lock-fill`). The solid icons are in the `tng-plus` set of `tesserang-icons`. |
| `spin` | `boolean` | `false` | Turns the icon round and round, for a busy state (use it with a `loader`/`refresh` style icon). Slower under reduced motion. |
| `label` | `string` |  | Accessible name. Without it the icon is decorative and hidden from screen readers; with it the icon is an image with this name. |

## Related

- [Icons](https://tesserang.dev/components/icons.md): The optional tesserang-icons package: the TesseraNG pack plus Lucide, Tabler, Heroicons, Bootstrap, Material, Phosphor and more, all used by plain name, e.g. tng-icon name="home".
- [Flags](https://tesserang.dev/components/flags.md): Country flags as inline SVG, with a searchable gallery.
- [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md): Tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button.

---

Source of truth: https://tesserang.dev/icons-pack (this file is generated by `tools/gen-llm.mjs`).
