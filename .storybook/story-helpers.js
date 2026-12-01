// Shared building blocks for the stories files.

// Serializes an attribute map for a start tag, each attribute with a leading space.
// Unset values (undefined, null, false, '') are left off; true writes a bare attribute.
// Functions (the on<Event> action handlers Storybook adds to args) are left off too, or their
// source would print as an attribute.
export const attrs = (map) =>
  Object.entries(map)
    .filter(
      ([, value]) =>
        value !== undefined && value !== null && value !== false && value !== '' && typeof value !== 'function',
    )
    .map(([name, value]) => (value === true ? ` ${name}` : ` ${name}="${value}"`))
    .join('');

// Turns a story's markup into a live element listening for each event in handlers (event name ->
// the on<Event> arg Storybook fills with that event's action), so the Actions panel logs them.
// html must have exactly one root element; anything else is a mistake in the story, so it throws.
export const listening = (html, handlers) => {
  const template = document.createElement('template');
  template.innerHTML = html;
  if (template.content.childElementCount !== 1) throw new Error('listening() needs markup with exactly one root element');
  const element = template.content.firstElementChild;
  for (const [type, handler] of Object.entries(handlers)) {
    if (typeof handler === 'function') element.addEventListener(type, handler);
  }
  return element;
};

const documented = (category, description, extra) => ({
  description,
  ...extra,
  table: { ...extra.table, category },
});

// argTypes entries for the docs page's Attributes, Slots and Events tables.
export const attributeArg = (description, extra = {}) => documented('Attributes', description, extra);
export const slotArg = (description, extra = {}) => documented('Slots', description, extra);
export const eventArg = (description, extra = {}) => documented('Events', description, { control: false, ...extra });

// Inline SVG placeholder image so stories don't depend on an image host. The label defaults to
// the dimensions; pass '' for a plain grey box.
export const placeholder = (width, height, label = `${width} x ${height}`) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#dddddd"/>${label ? `<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="${Math.round(height / 8)}" fill="#4a4a4a">${label}</text>` : ''}</svg>`,
  )}`;
