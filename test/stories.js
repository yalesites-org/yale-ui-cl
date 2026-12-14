// Every component stories file (atoms and up), imported for real so their component modules
// register their elements. The 00-tokens tier holds pages like the Theme Builder, which show
// several components at once rather than documenting one, and 05-page-examples holds full sample
// pages for the same reason.
export const storyModules = import.meta.glob(["../src/0[1-9]-*/**/*.stories.js", "!../src/05-page-examples/**"], { eager: true });

// The exported stories, plus the meta's own render as its own entry when every story overrides it
// (otherwise a story already exercises it).
export const storiesOf = (module) => {
	const stories = Object.entries(module).filter(([name, value]) => name !== "default" && value && typeof value === "object");
	if (module.default.render && stories.every(([, story]) => story.render)) stories.push(["(meta render)", {}]);
	return stories;
};

// Storybook maps an option through argTypes mapping before render sees it.
export const mapArgs = (args, argTypes) =>
	Object.fromEntries(
		Object.entries(args).map(([key, value]) => {
			const mapping = argTypes[key]?.mapping;
			return [key, mapping && value in mapping ? mapping[value] : value];
		}),
	);

// What a story's render returns for the given args (a string or a live element), as Storybook
// would call it.
export const renderRaw = (meta, story, args, argTypes) => {
	const render = story.render ?? meta.render;
	if (!render) return "";
	const mapped = mapArgs(args, argTypes);
	return render(mapped, { args: mapped, argTypes });
};

// A story's markup for the given args, as Storybook would render it.
export const renderStory = (meta, story, args, argTypes) => {
	const result = renderRaw(meta, story, args, argTypes);
	return result instanceof Node ? result.outerHTML : String(result);
};
