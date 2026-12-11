import { describe, expect, it } from "vitest";
import "./LinkGrid.js";
import { mount, settle, shadowOf } from "../../../test/helpers.js";

const part = (el, selector) => shadowOf(el).querySelector(selector);

describe("ycl-link-grid", () => {
	it("hides the grid heading when nothing is slotted into it", () => {
		const el = mount(`<ycl-link-grid><a slot="links-one" href="#">One</a></ycl-link-grid>`);
		expect(part(el, ".link-grid__heading").hidden).toBe(true);
	});

	it("shows the grid heading and assigns it when one is slotted", () => {
		const el = mount(`<ycl-link-grid><h2 slot="heading">Links</h2><a slot="links-one" href="#">One</a></ycl-link-grid>`);
		const heading = part(el, ".link-grid__heading");
		expect(heading.hidden).toBe(false);
		expect(heading.querySelector("slot").assignedElements()).toEqual([el.querySelector("h2")]);
	});

	it("lists each link in its own list item and builds only columns with links", () => {
		const el = mount(`
			<ycl-link-grid>
				<h3 slot="heading-two">Two</h3>
				<a slot="links-two" href="#">A</a>
				<a slot="links-two" href="#">B</a>
			</ycl-link-grid>`);
		expect(shadowOf(el).querySelectorAll(".link-grid__column-wrapper")).toHaveLength(1);
		const wrapper = part(el, ".link-grid__column-wrapper--two");
		expect(wrapper.classList.contains("link-grid__column-wrapper--has-heading")).toBe(true);
		expect(wrapper.querySelector(".link-grid__column-heading slot").assignedElements()).toEqual([el.querySelector("h3")]);
		const items = [...wrapper.querySelector("ul").children];
		expect(items.map((item) => item.className)).toEqual(["link-grid__list-item", "link-grid__list-item"]);
		expect(items.map((item) => item.querySelector("slot").assignedElements()[0])).toEqual([...el.querySelectorAll("a")]);
	});

	it("drops a column when its links are removed", async () => {
		const el = mount(`<ycl-link-grid><a slot="links-one" href="#">A</a><a slot="links-two" href="#">B</a></ycl-link-grid>`);
		el.querySelector('[slot="links-one"]').remove();
		await settle();
		expect(part(el, ".link-grid__column-wrapper--one")).toBeNull();
		expect(part(el, ".link-grid__column-wrapper--two ul").children).toHaveLength(1);
	});
});
