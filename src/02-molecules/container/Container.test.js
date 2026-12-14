import { describe, expect, it } from "vitest";
import "./Container.js";
import stories from "./Container.stories.js";
import { gutter, longAddress, mount, pageSection, rem, shadowOf } from "../../../test/helpers.js";

// The --size-component-layout-width-* tokens, in rem.
const widths = { site: 84, content: 56, highlight: 70, max: 100 };

const style = (element) => getComputedStyle(element);
const px = (value) => parseFloat(value);

// The container's rendered width in a parent far wider than any cap, so the cap is what sizes it.
const wideWidth = (html) => mount(`<div style="width: 3000px">${html}</div>`).firstElementChild.getBoundingClientRect().width;

describe("ycl-container", () => {
	it("renders its children through a slot", () => {
		const element = mount(`<ycl-container><p>Inside</p></ycl-container>`);
		const slot = shadowOf(element).querySelector("slot");
		expect(slot.assignedElements()).toEqual([element.querySelector("p")]);
	});

	it("pads its sides with the site gutter", () => {
		const element = mount(`<ycl-container></ycl-container>`);
		expect(style(element).paddingLeft).toBe(gutter());
		expect(style(element).paddingRight).toBe(gutter());
	});

	it.each([
		...Object.keys(widths).map((width) => [width, width, width]),
		["no", undefined, "site"],
		["an unknown", "huge", "site"],
	])("caps the content for %s width at the matching layout width", (_, width, expected) => {
		const actual = wideWidth(width ? `<ycl-container width="${width}"></ycl-container>` : `<ycl-container></ycl-container>`);
		expect(actual).toBeCloseTo(px(rem(widths[expected])) + 2 * px(gutter()), 0);
	});

	it("has no width cap when full", () => {
		expect(wideWidth(`<ycl-container width="full"></ycl-container>`)).toBe(3000);
	});

	// In a grid, auto margins size an item to fit its content, so without a cap at the grid area a
	// long word (a web address) would widen the container past the page (issue #152).
	it.each(["site", "full"])("stays inside a grid column with width=%s and a long word", (width) => {
		const grid = mount(`<div style="display: grid; width: 360px"><ycl-container width="${width}"><p>${longAddress}</p></ycl-container></div>`);
		expect(grid.firstElementChild.getBoundingClientRect().width).toBeLessThanOrEqual(360);
	});

	it("centers itself in a wider parent", () => {
		const element = mount(`<div style="width: 3000px"><ycl-container width="content"></ycl-container></div>`).firstElementChild;
		const { left, right } = element.getBoundingClientRect();
		const parent = element.parentElement.getBoundingClientRect();
		expect(left - parent.left).toBeCloseTo(parent.right - right, 0);
		expect(left - parent.left).toBeGreaterThan(0);
	});

	it("adds no vertical spacing by default", () => {
		const element = mount(`<ycl-container></ycl-container>`);
		expect(style(element).paddingTop).toBe("0px");
		expect(style(element).paddingBottom).toBe("0px");
	});

	it("adds page section spacing above and below with spacing=\"section\"", () => {
		const element = mount(`<ycl-container spacing="section"></ycl-container>`);
		expect(style(element).paddingTop).toBe(pageSection());
		expect(style(element).paddingBottom).toBe(pageSection());
	});

	it("drops the gutter with gutter=\"none\"", () => {
		const element = mount(`<div style="width: 3000px"><ycl-container gutter="none" width="content"></ycl-container></div>`).firstElementChild;
		expect(style(element).paddingLeft).toBe("0px");
		expect(style(element).paddingRight).toBe("0px");
		expect(element.getBoundingClientRect().width).toBeCloseTo(px(rem(widths.content)), 0);
	});

	it("is listed as a molecule in Storybook, since it holds other components", () => {
		expect(stories.title).toBe("Molecules/Container");
	});

	it("tells builders to keep full-width pieces outside the container", () => {
		expect(stories.parameters.docs.description.component).toMatch(/full-width/i);
	});
});
