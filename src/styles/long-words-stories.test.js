import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
// The page styles (yale-ui-cl.css) a site loads alongside the components.
import "../main.js";
import { longAddress, settle } from "../../test/helpers.js";
import { renderStory, storiesOf, storyModules } from "../../test/stories.js";

// Every component story, with a long web address added to its text, has to fit a phone-width
// column: on its own, and when the component is a flex or grid item in that column (issue #152).
// The stories give each component realistic slotted content.
const WIDTH = 360;

const layouts = {
	"a column": "",
	"a flex row": "display: flex",
	"a one-column grid": "display: grid; grid-template-columns: 1fr",
};

// Only a story that is one component checks the component: a story that also lays out plain page
// markup (a paragraph or a form beside it) would be measuring that markup instead.
function single(html) {
	const template = document.createElement("template");
	template.innerHTML = html.trim();
	const [el, ...rest] = template.content.children;
	return !rest.length && el?.localName.startsWith("ycl-");
}

const stories = Object.values(storyModules).flatMap((module) =>
	storiesOf(module)
		.map(([name, story]) => {
			const meta = module.default;
			const html = renderStory(meta, story, { ...meta.args, ...story.args }, { ...meta.argTypes, ...story.argTypes });
			return { title: `${meta.title} / ${name}`, html };
		})
		.filter(({ html }) => single(html)),
);

// Text a reader would paste an address into: the first heading, the first paragraph or list item,
// and the first text link. CTAs and buttons are left out: they keep their label's width by design.
const TEXT = ["ycl-heading, h1, h2, h3, h4, h5, h6, [slot=heading]", "p, li, figcaption, ycl-text", "a, ycl-text-link"];

function withAddress(root) {
	let added = 0;
	for (const selector of TEXT) {
		const el = root.querySelector(selector);
		if (!el) continue;
		const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, (n) => (n.data.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP));
		const text = walker.nextNode();
		if (!text) continue;
		text.data += ` ${longAddress}`;
		added++;
	}
	return added;
}

// A box holding the story, sized like a phone column. It clips nothing, so overflow shows up as a
// scrollWidth wider than it.
function box(layout, html) {
	const outer = document.createElement("div");
	outer.style.cssText = `width: ${WIDTH}px; ${layout}`;
	outer.innerHTML = html;
	document.body.append(outer);
	return outer;
}

const overflows = (el) => el.scrollWidth > el.clientWidth;

describe("long web addresses in every component story", () => {
	let size;
	beforeAll(async () => {
		size = [window.innerWidth, window.innerHeight];
		await page.viewport(375, 812);
	});
	afterAll(() => page.viewport(...size));

	it("finds stories to check", () => {
		expect(stories.length).toBeGreaterThan(20);
	});

	for (const { title, html } of stories) {
		it(`${title} fits ${WIDTH}px with a long web address`, async (ctx) => {
			const boxes = Object.entries(layouts).map(([where, layout]) => [where, box(layout, html)]);
			await settle();
			// The story has to fit before the address goes in; overflowing a phone column without it is
			// a bug of its own, so it fails here rather than hiding the address check.
			const column = new Map(boxes).get("a column");
			expect(overflows(column), "overflows without the address").toBe(false);

			if (!boxes.every(([, outer]) => withAddress(outer))) ctx.skip("no heading, paragraph or link text");
			await settle();
			await new Promise(requestAnimationFrame);
			expect(boxes.filter(([, outer]) => overflows(outer)).map(([where]) => where)).toEqual([]);
		});
	}
});
