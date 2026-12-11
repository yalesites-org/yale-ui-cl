import { describe, expect, it } from "vitest";
import "./LinkGroup.js";
import { mount, settle, shadowOf } from "../../../test/helpers.js";

const part = (el, selector) => shadowOf(el).querySelector(selector);

describe("ycl-link-group", () => {
	it("hides a column's heading and list when nothing is slotted into them", () => {
		const el = mount(`<ycl-link-group><a slot="links-one" href="#">One</a></ycl-link-group>`);
		expect(part(el, ".link-group__heading--one").hidden).toBe(true);
		expect(part(el, ".link-group__heading--two").hidden).toBe(true);
		expect(part(el, ".link-group__links-column--two").hidden).toBe(true);
	});

	it("assigns each heading to its column's heading slot", () => {
		const el = mount(`
			<ycl-link-group>
				<h3 slot="heading-one">One</h3>
				<a slot="links-one" href="#">Link</a>
			</ycl-link-group>`);
		const heading = part(el, ".link-group__heading--one");
		expect(heading.hidden).toBe(false);
		expect(heading.querySelector("slot").assignedElements()).toEqual([el.querySelector("h3")]);
	});

	it("lists each link in its own list item in its column", () => {
		const el = mount(`
			<ycl-link-group>
				<a slot="links-one" href="#">A</a>
				<a slot="links-one" href="#">B</a>
				<a slot="links-two" href="#">C</a>
			</ycl-link-group>`);
		const one = [...part(el, ".link-group__links-column--one").children];
		expect(part(el, ".link-group__links-column--one").hidden).toBe(false);
		expect(one.map((item) => item.className)).toEqual(["link-group__list-item", "link-group__list-item"]);
		expect(one.map((item) => item.querySelector("slot").assignedElements()[0])).toEqual([...el.querySelectorAll('[slot="links-one"]')]);
		expect(part(el, ".link-group__links-column--two").children).toHaveLength(1);
	});

	it("hides a column again when its links are removed", async () => {
		const el = mount(`<ycl-link-group><a slot="links-two" href="#">C</a></ycl-link-group>`);
		el.querySelector("a").remove();
		await settle();
		expect(part(el, ".link-group__links-column--two").hidden).toBe(true);
		expect(part(el, ".link-group__links-column--two").children).toHaveLength(0);
	});
});
