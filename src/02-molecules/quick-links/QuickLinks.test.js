import { describe, expect, it } from "vitest";
import "./QuickLinks.js";
import { mount, settle, shadowOf } from "../../../test/helpers.js";

const part = (el, name) => shadowOf(el).querySelector(`.quick-links__${name}`);

describe("ycl-quick-links", () => {
	it("hides the heading, description and image wrappers when nothing is slotted into them", () => {
		const el = mount(`<ycl-quick-links><a href="#">One</a></ycl-quick-links>`);
		["heading", "description", "image"].forEach((name) => expect(part(el, name).hidden).toBe(true));
	});

	it("shows a wrapper and assigns its content when something is slotted into it", () => {
		const el = mount(`
			<ycl-quick-links>
				<h2 slot="heading">Heading</h2>
				<p slot="description">Description</p>
				<a href="#">One</a>
			</ycl-quick-links>`);
		expect(part(el, "heading").hidden).toBe(false);
		expect(part(el, "heading").querySelector("slot").assignedElements()).toEqual([el.querySelector("h2")]);
		expect(part(el, "description").hidden).toBe(false);
		expect(part(el, "image").hidden).toBe(true);
	});

	it("lists each link in its own list item", () => {
		const el = mount(`<ycl-quick-links><a href="#">One</a><a href="#">Two</a></ycl-quick-links>`);
		const items = [...part(el, "links").children];
		expect(items.map((item) => item.className)).toEqual(["quick-links__list-item", "quick-links__list-item"]);
		expect(items.map((item) => item.querySelector("slot").assignedElements()[0])).toEqual([...el.querySelectorAll("a")]);
	});

	it("hides a wrapper again when its content is removed", async () => {
		const el = mount(`<ycl-quick-links><h2 slot="heading">Heading</h2><a href="#">One</a></ycl-quick-links>`);
		el.querySelector("h2").remove();
		await settle();
		expect(part(el, "heading").hidden).toBe(true);
		expect(part(el, "links").children).toHaveLength(1);
	});
});
