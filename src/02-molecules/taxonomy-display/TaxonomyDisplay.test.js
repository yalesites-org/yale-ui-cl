import { describe, expect, it } from "vitest";
import "./TaxonomyDisplay.js";
import "../../01-atoms/text-link/Link.js";
import { mount, shadowOf } from "../../../test/helpers.js";

describe("ycl-taxonomy-display", () => {
	it("is a list, so axe sees its items' parent", () => {
		const list = mount(`<ycl-taxonomy-display><ycl-taxonomy-display-item label="Tags"></ycl-taxonomy-display-item></ycl-taxonomy-display>`);
		expect(list.getAttribute("role")).toBe("list");
	});
});

describe("ycl-taxonomy-display-item", () => {
	it("is a listitem, as an attribute axe can see", () => {
		const item = mount(`<ycl-taxonomy-display-item label="Tags"></ycl-taxonomy-display-item>`);
		expect(item.getAttribute("role")).toBe("listitem");
	});

	it("keeps a role the author set", () => {
		const item = mount(`<ycl-taxonomy-display-item role="none" label="Tags"></ycl-taxonomy-display-item>`);
		expect(item.getAttribute("role")).toBe("none");
	});
});

describe("ycl-taxonomy-display halo", () => {
	// A parent such as a modal sets --color-text-shadow; a themed display paints its own
	// background, so its links' descender halo must match that, not the parent's.
	it("draws a text link's halo in the themed background even inside a parent that sets --color-text-shadow", () => {
		const wrap = mount(`<div style="--color-text-shadow: rgb(255, 255, 255)"><ycl-taxonomy-display theme="primary"><ycl-text-link href="https://example.com">Tag</ycl-text-link></ycl-taxonomy-display></div>`);
		const display = wrap.querySelector("ycl-taxonomy-display");
		const background = getComputedStyle(display).backgroundColor;
		const anchor = shadowOf(wrap.querySelector("ycl-text-link")).querySelector("a");
		expect(background).not.toBe("rgb(255, 255, 255)");
		expect(getComputedStyle(anchor).textShadow).toContain(background);
	});
});
