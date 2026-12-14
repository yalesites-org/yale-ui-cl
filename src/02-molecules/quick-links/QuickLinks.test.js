import { describe, expect, it, vi } from "vitest";
import * as utility from "../../utility.js";
import "./QuickLinks.js";
import { mount, settle, shadowOf } from "../../../test/helpers.js";

vi.mock("../../utility.js", { spy: true });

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

	it("hides a wrapper again when its content is removed", async () => {
		const el = mount(`<ycl-quick-links><h2 slot="heading">Heading</h2><a href="#">One</a></ycl-quick-links>`);
		el.querySelector("h2").remove();
		await settle();
		expect(part(el, "heading").hidden).toBe(true);
		expect(part(el, "links").children).toHaveLength(1);
	});

	it("lists each unnamed child in its own list item", async () => {
		const quick = mount(`
			<ycl-quick-links>
				<a href="#a">A</a>
				<a href="#b">B</a>
			</ycl-quick-links>
		`);
		await settle();
		const items = [...shadowOf(quick).querySelector(".quick-links__links").children];
		expect(items.map((li) => li.localName)).toEqual(["li", "li"]);
		expect(items.map((li) => li.className)).toEqual(["quick-links__list-item", "quick-links__list-item"]);
		expect(items.map((li) => li.querySelector("slot").assignedElements()[0])).toEqual([...quick.querySelectorAll("a")]);
	});

	it("adds a list item when a link is added", async () => {
		const quick = mount(`<ycl-quick-links><a href="#a">A</a></ycl-quick-links>`);
		await settle();
		quick.append(Object.assign(document.createElement("a"), { href: "#b", textContent: "B" }));
		await settle();
		expect(shadowOf(quick).querySelectorAll(".quick-links__links > li")).toHaveLength(2);
	});

	it("builds its list with the shared slotEachInListItem helper", async () => {
		utility.slotEachInListItem.mockClear();
		mount(`<ycl-quick-links><a href="#a">A</a></ycl-quick-links>`);
		await settle();
		expect(utility.slotEachInListItem).toHaveBeenCalled();
	});
});
