# Yale UI Component Library

`yale-ui-cl` is an open set of framework-free Web Components (Custom Elements v1). It is for developers who build Yale web pages and apps, in plain HTML or alongside any framework.

- Components are plain `HTMLElement` subclasses. No framework is needed.
- Styles come from the YaleSites design tokens in [`@yalesites-org/tokens`](https://github.com/yalesites-org).
- Each component renders into a closed shadow DOM.
- Every tag starts with `ycl-` (for example `ycl-button`, `ycl-alert`, `ycl-tabs`).

The components are built with [Vite](https://vite.dev) and documented in [Storybook](https://storybook.js.org).

## How to load it

UICL is published to npm as [`yale-ui-cl`](https://www.npmjs.com/package/yale-ui-cl). You do not need a GitHub token to use it: the design tokens are already built into the package.

### In a plain HTML page

Add one stylesheet and one script from the jsDelivr CDN. `@1` gets the latest 1.x release; pin a full version such as `@1.2.0` if you want the page never to change.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/yale-ui-cl@1/dist/yale-ui-cl.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/yale-ui-cl@1/dist/yale-ui-cl.js"></script>
```

Then use the tags:

```html
<ycl-button variant="filled" href="https://www.yale.edu">Visit Yale</ycl-button>
```

To load only some components, keep the stylesheet and swap the full bundle for one script per component. The file name is the tag with the `ycl-` prefix removed:

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/yale-ui-cl@1/dist/button.js"></script>
```

Child tags have no file of their own and load with their parent: `ycl-accordion-item` comes from `accordion.js`, `ycl-tab` from `tabs.js`, and the `-item` tags of callout, related content and taxonomy display from their parent's file.

### Fonts

UICL styles text in Yale's typefaces, Mallory, Mallory Compact and YaleNew, but does not ship the font files, because they are licensed. A page that wants them loads them itself with its own `@font-face` rules, using the family names `Mallory`, `Mallory Compact` and `YaleNew`. Without them, text falls back to the browser's sans-serif and serif fonts. Everything still works; it just looks less like Yale.

### With a bundler

```bash
npm install yale-ui-cl
```

```js
import 'yale-ui-cl/style.css';

// Every component:
import 'yale-ui-cl';

// Or just one:
import 'yale-ui-cl/button';
```

Always load the stylesheet. Loading the same component from a single entry and from the full bundle is safe; each tag is registered once.

### Why npm

UICL is published to the public npm registry rather than to GitHub Pages or GitHub Packages:

- Every npm version stays available, so a page that pins a version keeps working. A GitHub Pages deploy replaces the previous one.
- jsDelivr and unpkg serve any npm package as a CDN with no extra setup, which gives the one-script-tag page.
- Bundler users get a normal `npm install`, and the per-component entries (`yale-ui-cl/<name>`) work the same on npm and on the CDN.
- GitHub Packages needs a token even to read, which would stop a plain HTML page from loading it.

## Requirements

These are for working on the library itself, not for using it.

- Node.js and npm.
- Access to GitHub Packages. `@yalesites-org/tokens` is installed from `npm.pkg.github.com` (see `.npmrc`). Set a GitHub token with `read:packages` access in the `YALESITES_BUILD_TOKEN` environment variable before installing.

## Install

```bash
export YALESITES_BUILD_TOKEN=<your GitHub token>
npm ci
npx playwright install chromium   # once per machine, for the tests
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server for `index.html`, the manual smoke-test page. |
| `npm run storybook` | Start Storybook on port 6006. |
| `npm run build` | Build the library into `dist/`. |
| `npm run build-storybook` | Build a static Storybook into `storybook-static/`. |
| `npm run preview` | Serve the Vite build locally. |
| `npm test` | Run all tests once: unit tests and Storybook story tests in headless Chromium, build-tooling tests in Node. |
| `npm run test:watch` | Run the tests in watch mode. |
| `npx eslint .` | Lint the project. |

To run one test project only, use `npm test -- --project unit`, `npm test -- --project storybook` or `npm test -- --project node` (the `postcss/` build plugin).

The Storybook tests render every story and run accessibility (axe) checks on it. Any violation fails the run.

## What the build writes

`npm run build` writes:

- `dist/yale-ui-cl.js`: the full bundle as an ES module (also `dist/yale-ui-cl.umd.cjs` for UMD/CommonJS).
- `dist/yale-ui-cl.css`: the document styles (design tokens, reset, typography, component styles).
- `dist/<name>.js`: one ES entry per component, named after its tag with the `ycl-` prefix removed (for example `button`, `accordion`, `data-table`, `table`, `cta-link`).

These files are what the npm package ships, so the paths above are also the CDN paths.

## Publishing

Publishing is automatic. When the release-please pull request is merged into `main`, the `publish-npm` job in `.github/workflows/release.yaml` builds the release tag, then runs `npm publish --provenance --ignore-scripts` (the build runs in its own step, so no build tool sees the npm token). The version is the one release-please wrote to `package.json`.

The job needs an `NPM_TOKEN` repository secret: an npm granular access token that can publish `yale-ui-cl`. Write-capable granular tokens expire, so renew the secret before it lapses. Without a valid token the job fails and nothing is published, even though the GitHub release is still created.

## Project layout

```text
src/
  00-tokens/       Token-level styles (typography)
  01-atoms/        Small single-purpose components (button, text input, icon, ...)
  02-molecules/    Components built from atoms (alert, accordion, tabs, cards, ...)
  styles/          Document styles (base.css) and shared shadow-root styles (shadow.css, shadow.js)
  main.js          Public entry point: imports base.css and exports every component class
  input.js         Shared form-input behaviour
  utility.js       Shared DOM helpers
  Welcome.mdx      Storybook landing page
postcss/
  lock-tokens.js   Build-time PostCSS plugin that locks token values in component CSS
.storybook/        Storybook configuration
test/              Test helpers and setup
index.html         Manual smoke-test page served by `npm run dev`
```

Each component directory holds the component class, its CSS, its stories (`*.stories.js`) and its unit tests (`*.test.js`).

`postcss/lock-tokens.js` replaces most token references in component CSS with literal values at build time, so a page cannot restyle components by redefining tokens. Tokens listed in its `THEMEABLE` set stay as `var()` with the resolved value as a fallback. It also fails the build when component CSS reads a name that looks like a token (it starts with the same word, such as `--color-`) but isn't in the tokens file and no component declares it, even inside a `var()` fallback. Names a page sets on purpose, such as the `--color-theme-*` palette, are listed in its `PAGE_PROVIDED` set.

### Tokens version

- **Pin:** `@yalesites-org/tokens` uses a tilde range on the minor YaleSites uses (1.40), so `npm install` only takes patch releases. Don't switch to a caret: tokens has shipped renames in patch releases (1.40.2).
- **Check:** `src/tokens.test.js` checks the pin. It also fails when component CSS reads a custom property, with no fallback, that neither the tokens nor this repo defines. A renamed token read with a fallback is caught by `postcss/lock-tokens.js` at build time instead.
- **Upgrade:** change the range in `package.json`, run `npm install` and `npm test`, then compare the stories with the published `main` Storybook.

`index.html` is not part of Storybook. It is a plain page that loads `src/main.js` and shows the components with their slots and attributes. Use it for manual smoke testing with `npm run dev`.

## Theming

Components share one color theme. A page sets its palette with five custom properties on any
ancestor of the components (usually `:root`). Custom properties inherit into the components' shadow
roots, so this works without the document stylesheet (`yale-ui-cl/style.css`). Any property a page
leaves unset falls back to its Old Blues default:

| Custom property            | Option name | Default (Old Blues token) |
| -------------------------- | ----------- | ------------------------- |
| `--color-theme-primary`    | `primary`   | `--color-blue-yale`       |
| `--color-theme-secondary`  | `secondary` | `--color-blue-medium`     |
| `--color-theme-tertiary`   | `tertiary`  | `--color-blue-light`      |
| `--color-theme-accent-1`   | `accent-1`  | `--color-gray-100`        |
| `--color-theme-accent-2`   | `accent-2`  | `--color-gray-800`        |

```css
:root {
  --color-theme-primary: #00366b;
  --color-theme-secondary: #276bbe;
}
```

Each themed component picks a palette color with its `theme` attribute, named after the palette
color it takes its background (or accent) from. Without the attribute a component uses its
default option, so the attribute is only needed for the others:

```html
<ycl-callout theme="secondary">…</ycl-callout>
```

| Component                          | Options (palette order, the component's default in bold)               |
| ---------------------------------- | ---------------------------------------------------------------------- |
| `ycl-accordion`                    | **`default`** (no accent), `primary`, `secondary`, `tertiary`, `accent-1`, `accent-2` |
| `ycl-action-banner`                | **`primary`**, `secondary`, `tertiary`, `accent-1`, `accent-2`         |
| `ycl-banner-content`               | **`primary`**, `secondary`, `tertiary`, `accent-1`, `accent-2`         |
| `ycl-callout`                      | **`primary`**, `secondary`, `tertiary`, `accent-1`, `accent-2`         |
| `ycl-content-spotlight-portrait`   | **`default`** (no background), `primary`, `secondary`, `tertiary`, `accent-1`, `accent-2` |
| `ycl-facts-and-figures`            | **`primary`**, `secondary`, `tertiary`, `accent-1`, `accent-2`         |
| `ycl-facts-and-figures-item`       | `default` (no background), **`primary`**, `secondary`, `tertiary`, `accent-1`, `accent-2` |
| `ycl-image-banner`                 | **`primary`**, `secondary`, `tertiary`, `accent-1`, `accent-2`         |
| `ycl-inline-message`               | `primary`, `secondary`, `tertiary`, **`accent-1`**, `accent-2`         |
| `ycl-link-grid`                    | **`primary`**, `secondary`, `tertiary`, `accent-1`, `accent-2`         |
| `ycl-pull-quote`                   | **`primary`**, `tertiary`, `accent-2`                                  |
| `ycl-quick-links`                  | **`primary`**, `accent-1`, `accent-2`                                  |
| `ycl-quote-callout`                | **`primary`**, `secondary`, `tertiary`, `accent-1`, `accent-2`         |
| `ycl-tabs`                         | **`primary`**, `secondary`, `accent-2`                                 |
| `ycl-taxonomy-display`             | **`default`** (no background), `primary`, `secondary`, `tertiary`, `accent-1`, `accent-2` |
| `ycl-text-with-image`              | **`default`** (no background), `primary`, `secondary`, `tertiary`, `accent-1`, `accent-2` |
| `ycl-tile-item`                    | **`primary`**, `secondary`, `tertiary`, `accent-1`, `accent-2`         |
| `ycl-wrapped-callout`              | `default` (no border color), **`primary`**, `secondary`, `tertiary`, `accent-1`, `accent-2` |

What each option does, with the default palette (Storybook shows the same lines in each
component's "Color Option" control):

- `default`: no background
- `primary`: Yale blue background, white text
- `secondary`: medium blue background, white text
- `tertiary`: light blue background, gray-800 text
- `accent-1`: light gray background, gray-800 text
- `accent-2`: dark gray background, white text

Some components use the option to color one part instead of the background. There, the option
colors only that part, for example "`primary`: Yale blue left bar on light gray items":

| Component             | The option colors                                   | `default`             |
| --------------------- | --------------------------------------------------- | --------------------- |
| `ycl-accordion`       | the left bar on light gray items                    | no bar, no background |
| `ycl-image-banner`    | the background behind the image                     |                       |
| `ycl-link-grid`       | the column lines                                    |                       |
| `ycl-pull-quote`      | the quote bar or quote mark                         |                       |
| `ycl-tabs`            | the top border on the selected tab                  |                       |
| `ycl-wrapped-callout` | the callout border                                  | no border color       |

Two components differ in one option: `ycl-facts-and-figures-item`'s `default` has no background and takes
the text color around it, and `ycl-inline-message`'s `accent-1` has Yale blue text.

Inside a `ycl-facts-and-figures` group the stats take the group's colors, whatever their own `theme`.

`ycl-text-copy-button`, `ycl-custom-card` and `ycl-content-card` have no options but use the
palette too (`secondary` for link hover, `primary`/`secondary` for card accents).

Text colors on each option are fixed (generally white on `primary`, `secondary` and `accent-2`; gray-800 on
`tertiary` and `accent-1`) and, with link, hover and visited link colors, meet WCAG 2.1 AA with the
default palette. Visited links on `secondary` and `tertiary` keep the text color, as the light and
purple visited colors fall short of 4.5:1 there. If you change the
palette, keep each color's contrast with that text at 4.5:1 or more. The Storybook
"Tokens/Theme Builder" story previews a palette on a set of components.

To see any story in another YaleSites palette, use the palette switcher (the paint-brush
**Palette** menu) in the Storybook toolbar. It lists every palette by the name editors see in
YaleSites site settings, read from `@yalesites-org/tokens`, and repaints the current story without
a reload. The choice stays as you move between stories. Storybook starts on Old Blues, the
components' default, so stories and their tests render as before.

The switcher also copies the color changes YaleSites makes for particular components in some
palettes, so a story is closer to the YaleSites block. On Onha, for example, callouts, banners and
several other blocks swap the palette's second and fifth colors, so `secondary` shows gray and
`accent-2` green. These swaps live only in Storybook (`PALETTE_SWAPS` in
`.storybook/palettes.js`); a page that sets the `--color-theme-*` properties itself gets the
palette's colors in order.

Other design tokens (`--color-blue-yale` and so on) are locked into the component styles at build
time, so redefining them on a page doesn't restyle components; only the `--color-theme-*`
properties and the themeable text, heading, background and link colors do.

## Component tiers

Components live in `src/01-atoms`, `src/02-molecules` and `src/03-organisms`, and the Storybook sidebar uses the same tiers (Atoms, Molecules, Organisms).

These components moved tiers:

- Audio Player: to Molecules
- Action Banner, Image Banner, Content Spotlight Portrait, Content Spotlight Landscape (`text-with-image`) and Tabs: to Organisms
- Link Skip and Read Time: to Atoms
- Tile Item and Facts and Figures: to Organisms, as `ycl-tiles` and the `ycl-facts-and-figures` group with their items

Package import paths such as `yale-ui-cl/tabs` are unchanged, because build entries are named after the element tag. Source paths under `src/` did change, so anything importing from `src/` directly must update the path.

## Layout

UICL ships no page or section layouts; how a page is laid out is up to whoever builds it. To keep pages built with UICL lined up, wrap content in `ycl-container`. Its spacing comes from the spacing tokens: it centers the content, caps it at a layout width (`width="site"` by default, or `content`, `highlight`, `max` or `full`), pads the sides with the responsive site gutter, and with `spacing="section"` adds the page section spacing above and below. `gutter="none"` drops the side padding for a container nested in another.

Full-width pieces such as banners, the site header and the site footer go outside the container, not inside it. A container caps whatever it holds at its width and adds its gutter, so a banner placed inside it loses its edge-to-edge look.

```html
<ycl-container width="content" spacing="section">
  <ycl-heading level="2">Admissions</ycl-heading>
  <p>Apply online through the admissions office.</p>
  <ycl-cta-link href="https://www.yale.edu">Apply</ycl-cta-link>
</ycl-container>
```

## Using UICL with AI coding tools

[llms.txt](llms.txt) is a short guide for AI coding tools: the available components, naming rules, the tokens-only color rule and example markup. [custom-elements.json](custom-elements.json) is the machine-readable list of every element with its attributes, slots and events; it is generated from the components' JSDoc by `npm run analyze`, which `npm test`, `npm run storybook`, `npm run build` and `npm run build-storybook` run first. Commit the regenerated file with the component change; a stale manifest shows up as a diff after running any of them, CI fails the pull request when the committed file is stale, and `src/manifest.test.js` fails when the JSDoc and the code disagree. Both files ship in the package.

## Migration: one naming pattern and attribute-based options

Every custom element now uses the `ycl-` prefix, and options are set with attributes instead of `class`. The old tag names and class-based options were removed, not deprecated, so existing markup needs updating. Per-component entry names (`yale-ui-cl/cta-link`, `yale-ui-cl/table`, ...) are unchanged.

### Renamed tags

| Old tag | New tag |
|---------|---------|
| `cta-link` | `ycl-cta-link` |
| `text-link` | `ycl-text-link` |
| `text-input` | `ycl-text-input` |
| `select-input` | `ycl-select-input` |
| `yc-table` | `ycl-table` |

### Options moved from `class` to attributes

| Element | Old | New |
|---------|-----|-----|
| `ycl-cta-link`, `ycl-button` | `class="filled radius-pill animate-wipe"` | `variant="filled" radius="pill" animate="wipe"` |
| `ycl-list` | `class="tags"` or `class="categories"` | `type="tags"` or `type="categories"` |
| `ycl-text-input`, `ycl-select-input` | `class="required"` | `required` |
| `ycl-text-link` | `class="subtle"` | removed (it had no styles) |

For CTAs, fade is the default animation and needs no attribute; `animate` takes `none`, `rise` or `wipe`.

CTAs now match the YaleSites CTA: a CTA with no `variant` is filled (it used to look like an outline), so add `variant="outline"` where you relied on the old default. `variant` takes `filled` or `outline`; the `size` attribute and `variant="secondary"` were removed. `outline-weight="1"`, `"2"` (the default) or `"4"` sets the border thickness.

### Renamed attribute

The `variation` attribute on `ycl-quick-links`, `ycl-page-title` and `ycl-text` is now `variant`, matching `ycl-pull-quote` and `ycl-quote-callout`. For example, `<ycl-page-title variation="event">` becomes `<ycl-page-title variant="event">`.

### Facts and Figures is now a group

`<ycl-facts-and-figures>` (entry `yale-ui-cl/facts-and-figures`) is now the group: a heading, intro, link and image slot plus a list of stats. A single stat is now `<ycl-facts-and-figures-item>` (entry `yale-ui-cl/facts-and-figures-item`). Old single-stat markup using `<ycl-facts-and-figures>` still loads but renders as an empty group, so rename it. For example, `<ycl-facts-and-figures><span slot="stat">14</span>Residential colleges</ycl-facts-and-figures>` becomes `<ycl-facts-and-figures-item><span slot="stat">14</span>Residential colleges</ycl-facts-and-figures-item>`. When it is one of several stats, wrap the items in a `<ycl-facts-and-figures>` group.

The group takes one `theme` for all its stats; stats inside it have no background of their own. A stat with a background now always has horizontal padding, so `padded` only matters for a stat with no background (`theme="default"`, or inside a group).

### Tiles go in a group, content sits at the bottom

Lay tiles out with `<ycl-tiles>`, which lists each `<ycl-tile-item>` and copies `alignment`, `vertical-alignment` and `presentation` onto every tile. A tile's content now sits at the bottom by default, as in YaleSites; add `vertical-alignment="top"` (on the tile or the group) to keep the old look.

## Migration: Reference Card is now Content Card

| | Old | New |
|-|-----|-----|
| Tag | `ycl-reference-card` | `ycl-content-card` |
| Export | `ReferenceCard` | `ContentCard` |
| Per-component entry | `yale-ui-cl/reference-card` | `yale-ui-cl/content-card` |

The old tag, export, and entry names were removed, not aliased.

## License

UICL is released under the [MIT License](LICENSE). It is meant to be loaded from public npm and CDNs by any YaleSites site or Yale team, so it needs a license that lets anyone use, copy and change it; `UNLICENSED` would grant nobody those rights, and license scanners would flag it. MIT is short, widely recognized and accepted by those scanners.
