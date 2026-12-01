import { describe, expect, it, vi } from "vitest";
import * as previewModule from "../.storybook/preview.js";
import { withEventActions } from "../.storybook/event-actions.js";
import manifest from "../custom-elements.json";

// Every component stories file (atoms and up), imported for real so their component modules
// register their elements. The 00-tokens tier holds pages like the Theme Builder, which show
// several components at once rather than documenting one, and 05-page-examples holds full sample
// pages for the same reason.
const modules = import.meta.glob(["./0[1-9]-*/**/*.stories.js", "!./05-page-examples/**"], { eager: true });

// The exported stories, plus the meta's own render as its own entry when every story overrides it
// (otherwise a story already exercises it).
const storiesOf = (module) => {
	const stories = Object.entries(module).filter(([name, value]) => name !== "default" && value && typeof value === "object");
	if (module.default.render && stories.every(([, story]) => story.render)) stories.push(["(meta render)", {}]);
	return stories;
};

const controlType = (argType) => (typeof argType?.control === "object" ? argType.control?.type : argType?.control);

// Storybook maps an option through argTypes mapping before render sees it.
const mapArgs = (args, argTypes) =>
	Object.fromEntries(
		Object.entries(args).map(([key, value]) => {
			const mapping = argTypes[key]?.mapping;
			return [key, mapping && value in mapping ? mapping[value] : value];
		}),
	);

// A user can clear any text control or untick any boolean; selects and numbers keep their value.
const clearControls = (args, argTypes) =>
	Object.fromEntries(
		Object.entries(args).map(([key, value]) => {
			const type = controlType(argTypes[key]);
			return [key, type === "text" ? "" : type === "boolean" ? false : value];
		}),
	);

// What the story's render returns (a string or a live element), as Storybook would call it.
const renderRaw = (meta, story, args, argTypes) => {
	const render = story.render ?? meta.render;
	if (!render) return "";
	const mapped = mapArgs(args, argTypes);
	return render(mapped, { args: mapped, argTypes });
};

const renderStory = (meta, story, args, argTypes) => {
	const result = renderRaw(meta, story, args, argTypes);
	return result instanceof Node ? result.outerHTML : String(result);
};

// The arg Storybook's web-components framework fills with an event's action handler, named the
// way it names them from the custom elements manifest (input -> onInput, ycl-page-change ->
// onYclPageChange).
const actionArg = (eventName) => {
	const camel = eventName.replace(/[-_:.\s]+(.)?/g, (_match, chr) => (chr ? chr.toUpperCase() : ""));
	return `on${camel.charAt(0).toUpperCase()}${camel.slice(1)}`;
};

const kebab = (name) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

// "false" and "null" are only real attribute values when an arg's selected option is that literal
// string, and then only on the attribute named after that arg (controlType -> control-type).
const literalAttributes = (args, argTypes) => {
	const mapped = mapArgs(args, argTypes);
	return new Set(
		Object.keys(args)
			.filter((key) => (argTypes[key]?.options ?? []).includes(args[key]))
			.filter((key) => ["false", "null"].includes(String(mapped[key])))
			.map((key) => `${kebab(key)}="${mapped[key]}"`),
	);
};

// Everything that shows an unset arg leaked into the markup: "undefined" anywhere (including
// suffixes like animate-undefined), attributes set to "null" or "false" that no selected option
// accounts for, and false/null/undefined/NaN tokens inside a class list.
const leaksIn = (html, args, argTypes) => {
	const leaks = [...html.matchAll(/[^\s"'<>=]*undefined[^\s"'<>]*/g)].map(([match]) => match);
	const allowed = literalAttributes(args, argTypes);
	leaks.push(...[...html.matchAll(/[\w-]+="(?:null|false)"/g)].map(([match]) => match).filter((match) => !allowed.has(match)));
	for (const [, classes] of html.matchAll(/\sclass="([^"]*)"/g)) {
		const bad = classes.split(/\s+/).filter((token) => /^(false|null|undefined|NaN)$|-(false|null|undefined|NaN)$|\[object/.test(token));
		if (bad.length) leaks.push(`class="${classes}"`);
	}
	if (html.includes("[object Object]")) leaks.push("[object Object]");
	return [...new Set(leaks)];
};

const OPTION_CONTROLS = ["select", "radio", "inline-radio"];

// The arg sets a user can reach from the story's defaults: the defaults themselves, every text
// control cleared and boolean unticked, each option of each select or radio control on its own,
// and each boolean ticked on its own.
const variantsOf = (args, argTypes) => {
	const variants = [
		["default args", args],
		["controls cleared", clearControls(args, argTypes)],
	];
	for (const [key, argType] of Object.entries(argTypes)) {
		const type = controlType(argType);
		if (OPTION_CONTROLS.includes(type)) {
			for (const option of argType.options ?? []) {
				if (option !== args[key]) variants.push([`${key}: ${JSON.stringify(option)}`, { ...args, [key]: option }]);
			}
		} else if (type === "boolean" && args[key] !== true) {
			variants.push([`${key}: true`, { ...args, [key]: true }]);
		}
	}
	return variants;
};

describe("stories", () => {
	it("finds stories files", () => {
		expect(Object.keys(modules).length).toBeGreaterThan(0);
	});

	describe.each(Object.entries(modules))("%s", (_path, module) => {
		const meta = module.default;

		it("names a registered custom element as its component", () => {
			expect(meta.component).toBeTruthy();
			expect(customElements.get(meta.component), `${meta.component} is not registered`).toBeDefined();
		});

		describe.each(storiesOf(module))("%s", (_name, story) => {
			const args = { ...meta.args, ...story.args };
			const argTypes = { ...meta.argTypes, ...story.argTypes };

			it("renders its component without leaking unset values, for every control variant", () => {
				const problems = [];
				for (const [label, variant] of variantsOf(args, argTypes)) {
					const html = renderStory(meta, story, variant, argTypes);
					if (!html.includes(`<${meta.component}`)) problems.push(`${label}: does not render <${meta.component}>`);
					for (const leak of leaksIn(html, variant, argTypes)) problems.push(`${label}: ${leak}`);
				}
				expect(problems).toEqual([]);
			});

			// Storybook passes each event's action handler as a hidden on<Event> arg (input -> onInput,
			// ycl-page-change -> onYclPageChange); none of them belong in the markup, or the handler's
			// source prints next to the component.
			it("leaves event handler args out of the markup", () => {
				const handler = () => "storybook-action-handler";
				const events = Object.entries(argTypes)
					.filter(([, argType]) => argType?.table?.category === "Events")
					.map(([key, argType]) => actionArg(argType.name ?? key));
				const withHandlers = { ...args, ...Object.fromEntries(events.map((key) => [key, handler])) };
				const html = renderStory(meta, story, withHandlers, argTypes);
				expect(html).not.toContain("storybook-action-handler");
			});
		});
	});

	// Storybook fills each manifest event's hidden on<Event> arg with an action, but the Actions panel
	// only logs the event when something listens with it. withEventActions does that for every story.
	describe("withEventActions", () => {
		const decorate = (output, { component = "ycl-test-thing", argTypes = {}, args = {} } = {}) =>
			withEventActions(() => output, { component, argTypes, args });
		const mergeArgTypes = (...layers) =>
			layers.reduce((merged, layer = {}) => {
				for (const [key, argType] of Object.entries(layer)) merged[key] = { ...merged[key], ...argType };
				return merged;
			}, {});
		const eventArgTypes = (...events) => Object.fromEntries(events.map((name) => [actionArg(name), { name: actionArg(name), action: { name } }]));

		it("is one of the preview's decorators", () => {
			const preview = previewModule.default ?? previewModule;
			expect(preview.decorators).toContain(withEventActions);
		});

		it("leaves a story with no event handlers as it was", () => {
			const html = "<ycl-test-thing></ycl-test-thing>";
			expect(decorate(html, { argTypes: eventArgTypes("ping") })).toBe(html);
		});

		it("listens on every component element in string markup, and nothing else", () => {
			const onPing = vi.fn();
			const node = decorate('<div id="wrap"><ycl-test-thing></ycl-test-thing></div><ycl-test-thing></ycl-test-thing>', {
				argTypes: eventArgTypes("ping"),
				args: { onPing },
			});
			expect(node).toBeInstanceOf(Node);
			node.querySelector("#wrap").dispatchEvent(new Event("ping"));
			expect(onPing).not.toHaveBeenCalled();
			for (const element of node.querySelectorAll("ycl-test-thing")) element.dispatchEvent(new Event("ping"));
			expect(onPing).toHaveBeenCalledTimes(2);
		});

		it("adds its listener to a live element and keeps the story's own", () => {
			const own = vi.fn();
			const onYclPageChange = vi.fn();
			const element = document.createElement("ycl-test-thing");
			element.addEventListener("ycl-page-change", own);
			const result = decorate(element, { argTypes: eventArgTypes("ycl-page-change"), args: { onYclPageChange } });
			expect(result).toBe(element);
			element.dispatchEvent(new Event("ycl-page-change"));
			expect(own).toHaveBeenCalledOnce();
			expect(onYclPageChange).toHaveBeenCalledOnce();
		});

		// The same wiring, run over the real stories: every event a story's component declares in the
		// manifest reaches its action handler, with nothing wired in the stories files.
		it("logs every manifest event of every story's component", () => {
			const eventsByTag = new Map(
				manifest.modules
					.flatMap((module) => module.declarations ?? [])
					.filter((declaration) => declaration.tagName && declaration.events?.length)
					.map((declaration) => [declaration.tagName, declaration.events.map((event) => event.name)]),
			);
			const missed = [];
			for (const [path, module] of Object.entries(modules)) {
				const meta = module.default;
				const events = eventsByTag.get(meta.component);
				if (!events) continue;
				for (const [name, story] of storiesOf(module)) {
					const handlers = Object.fromEntries(events.map((event) => [actionArg(event), vi.fn()]));
					// Storybook merges a story's argTypes over the manifest's key by key, so a story's own
					// onOpen entry (Modal) keeps the manifest's action.
					const argTypes = mergeArgTypes(eventArgTypes(...events), meta.argTypes, story.argTypes);
					const args = { ...meta.args, ...story.args, ...handlers };
					const output = renderRaw(meta, story, args, argTypes);
					const node = decorate(output, { component: meta.component, argTypes, args });
					const container = document.createElement("div");
					container.append(node);
					const element = container.querySelector(meta.component);
					for (const event of events) {
						// Pager's own listener reads detail.page.
						element?.dispatchEvent(new CustomEvent(event, { detail: { page: 1 } }));
						if (!handlers[actionArg(event)].mock.calls.length) missed.push(`${path} ${name}: ${event}`);
					}
				}
			}
			expect(missed).toEqual([]);
		});
	});

	it("turns on autodocs in the preview", () => {
		const preview = previewModule.default ?? previewModule;
		expect(preview.tags ?? []).toContain("autodocs");
	});
});
