// The YaleSites color palettes for Storybook's palette switcher (the paint-brush menu in the
// toolbar). Read from the tokens package, which is also where YaleSites site settings get the
// palette names, so the list and labels stay in step with what editors pick from.
import tokens from '@yalesites-org/tokens/build/json/tokens.json';

// The page-level custom properties components take their palette from (see README "Theming"),
// fed by the first five color slots of a YaleSites palette, in order.
export const PALETTE_PROPERTIES = [
  '--color-theme-primary',
  '--color-theme-secondary',
  '--color-theme-tertiary',
  '--color-theme-accent-1',
  '--color-theme-accent-2',
];
const SLOTS = ['slot-one', 'slot-two', 'slot-three', 'slot-four', 'slot-five'];

const slug = (label) =>
  label
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// In the tokens' order; the first, Old Blues, is the components' own default.
export const PALETTES = Object.values(tokens['global-themes']).map(({ label, colors }) => ({
  id: slug(label),
  label,
  colors: SLOTS.map((slot) => colors[slot]),
  slots: colors,
}));
export const [DEFAULT_PALETTE] = PALETTES;

// Where YaleSites (component-library-twig) gives a component other colors than the palette's
// slots in order. Each rule applies to the palettes it names: a value that names a slot
// (`slot-two`) takes that palette's color, anything else is used as written. The rules go in a
// document stylesheet, which outranks the components' own :host colors. Old Blues needs none.
// Not mirrored here: Onha's lighter visited links on accent-2 action and image banners (their
// visited colors are set inside the shadow root), and YaleSites' section-dial rules for the
// accordion and inline message (UICL has no sections).
const ONHA = ['Onha'];
export const PALETTE_SWAPS = [
  {
    // Onha swaps its second and fifth colors in these blocks and in layout sections, so the
    // options that take the green show the gray and the reverse (`@if $globalTheme == 'four'`).
    palettes: ONHA,
    selector: [
      'ycl-action-banner',
      'ycl-callout',
      'ycl-content-spotlight-portrait',
      'ycl-facts-and-figures',
      'ycl-image-banner',
      'ycl-link-grid',
      'ycl-pull-quote',
      'ycl-quote-callout',
      'ycl-taxonomy-display',
      'ycl-text-with-image',
    ].join(', '),
    properties: { '--color-theme-secondary': 'slot-five', '--color-theme-accent-2': 'slot-two' },
  },
  {
    // The light blue callout (YaleSites' second option) takes Yale blue text on Onha.
    palettes: ONHA,
    selector: 'ycl-callout[theme="accent-1"]',
    properties: { '--color-text': 'slot-six', '--color-heading': 'slot-six', '--color-action': 'slot-six' },
  },
  {
    // Visited links get lighter on the dark green blocks of Onha.
    palettes: ONHA,
    selector: [
      'ycl-content-spotlight-portrait[theme="accent-2"]',
      'ycl-quote-callout[theme="accent-2"]',
      'ycl-taxonomy-display[theme="accent-2"]',
      'ycl-text-with-image[theme="accent-2"]',
      'ycl-tile-item[theme="secondary"]',
    ].join(', '),
    properties: { '--color-link-visited-base': 'var(--color-gray-100)', '--color-link-visited-hover': 'slot-eight' },
  },
  {
    // A primary tile's hover bar takes the second color, except on the palettes below, where it
    // keeps the third (the components' default, from Old Blues).
    palettes: ['New Haven Green', 'It’s Your Yale', 'AI', 'Whitney Humanities Center'],
    selector: 'ycl-tile-item:not([theme]), ycl-tile-item[theme="primary"]',
    properties: { '--color-tile-animation-border': 'slot-two' },
  },
  {
    palettes: ['Shoreline Summer'],
    selector: 'ycl-tile-item[theme="tertiary"]',
    properties: { '--color-tile-animation-border': 'slot-one' },
  },
];

// A swap value: a slot name takes the palette's color, so a misspelled slot fails loudly
// instead of becoming an invalid color; anything else is used as written.
function swapValue(palette, value) {
  if (!value.startsWith('slot-')) return value;
  const color = palette.slots[value];
  if (!color) throw new Error(`Palette "${palette.label}" has no ${value}`);
  return color;
}

// The swap rules for a palette as CSS, or '' when it has none.
export function paletteSwapCss(palette) {
  return PALETTE_SWAPS.filter((swap) => swap.palettes.includes(palette.label))
    .map(({ selector, properties }) => {
      const declarations = Object.entries(properties).map(
        ([property, value]) => `${property}: ${swapValue(palette, value)};`,
      );
      return `${selector} { ${declarations.join(' ')} }`;
    })
    .join('\n');
}

// Sets the palette on the document root. Old Blues (or an unknown id) clears the properties
// instead, so components fall back to their built-in defaults and the default render is unchanged.
export function applyPalette(id, root = document.documentElement) {
  const palette = PALETTES.find((p) => p.id === id);
  const colors = palette && palette !== DEFAULT_PALETTE ? palette.colors : null;
  PALETTE_PROPERTIES.forEach((property, i) => {
    if (colors) root.style.setProperty(property, colors[i]);
    else root.style.removeProperty(property);
  });
  applySwaps(colors ? paletteSwapCss(palette) : '', root.ownerDocument);
}

// Keeps one stylesheet of swap rules in the document, and none when there are no rules.
function applySwaps(css, doc) {
  let style = doc.querySelector('style[data-palette-swaps]');
  if (!css) {
    style?.remove();
    return;
  }
  if (!style) {
    style = doc.createElement('style');
    style.dataset.paletteSwaps = '';
    doc.head.append(style);
  }
  // The decorator runs on every render; rewriting unchanged rules would restyle the page anyway.
  if (style.textContent !== css) style.textContent = css;
}

export const paletteGlobalType = {
  description: 'YaleSites color palette',
  toolbar: {
    title: 'Palette',
    icon: 'paintbrush',
    items: PALETTES.map(({ id, label }) => ({ value: id, title: label })),
    dynamicTitle: true,
  },
};

// Re-runs on every render, so picking a palette repaints the current story without a reload.
export const withPalette = (story, { globals }) => {
  applyPalette(globals.palette);
  return story();
};
