// Storybook's web-components framework turns each event in the custom elements manifest into a
// hidden on<Event> arg (input -> onInput, ycl-page-change -> onYclPageChange) whose argType names
// the event in `action`, and fills that arg with an action. The Actions panel only logs the event
// when something listens with that action, so this decorator adds the listeners for every story:
// on each element of the story's component, whether the story returns markup or a live element.

const eventName = ({ action } = {}) => (typeof action === 'string' ? action : action?.name);

// A story's output as a node to add listeners to: a live node as is, markup parsed into a fragment.
// Anything else (a lit template) is left alone, unwired. Storybook doesn't re-run <script> tags in a
// returned node as it does for returned markup, so a story with events can't rely on inline scripts.
const asNode = (output) => {
  if (output instanceof Node) return output;
  if (typeof output !== 'string') return null;
  const template = document.createElement('template');
  template.innerHTML = output;
  return template.content;
};

export const withEventActions = (storyFn, { component, argTypes = {}, args = {} }) => {
  const output = storyFn();
  const handlers = Object.entries(argTypes).flatMap(([key, argType]) => {
    const type = eventName(argType);
    return type && typeof args[key] === 'function' ? [[type, args[key]]] : [];
  });
  if (!component || !handlers.length) return output;

  // component is the story's tag name, so it works as a selector. Only the component's own
  // elements are wired; events of other components nested in the story are not logged.
  const node = asNode(output);
  if (!node) return output;
  const elements = [...(node.matches?.(component) ? [node] : []), ...node.querySelectorAll(component)];
  if (!elements.length) return output;

  for (const element of elements) {
    for (const [type, handler] of handlers) element.addEventListener(type, handler);
  }
  return node;
};
