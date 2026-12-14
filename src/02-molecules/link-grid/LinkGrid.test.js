import { describe, expect, it, vi } from "vitest";
import * as utility from "../../utility.js";
import "./LinkGrid.js";
import { mount, settle, shadowOf } from "../../../test/helpers.js";

vi.mock("../../utility.js", { spy: true });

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

	it("drops a column when its links are removed", async () => {
		const el = mount(`<ycl-link-grid><a slot="links-one" href="#">A</a><a slot="links-two" href="#">B</a></ycl-link-grid>`);
		el.querySelector('[slot="links-one"]').remove();
		await settle();
		expect(part(el, ".link-grid__column-wrapper--one")).toBeNull();
		expect(part(el, ".link-grid__column-wrapper--two ul").children).toHaveLength(1);
	});

	it("lists each column's links in their own list items, only for columns with links", async () => {
		const grid = mount(`
			<ycl-link-grid>
				<span slot="heading-one">One</span>
				<a slot="links-one" href="#a">A</a>
				<a slot="links-one" href="#b">B</a>
				<a slot="links-three" href="#c">C</a>
			</ycl-link-grid>
		`);
		await settle();
		const shadow = shadowOf(grid);
		expect([...shadow.querySelectorAll(".link-grid__column-wrapper")].map((w) => w.className)).toEqual([
			"link-grid__column-wrapper link-grid__column-wrapper--one link-grid__column-wrapper--has-heading",
			"link-grid__column-wrapper link-grid__column-wrapper--three",
		]);
		const items = [...shadow.querySelector(".link-grid__links-column--one").children];
		expect(items.map((li) => li.className)).toEqual(["link-grid__list-item", "link-grid__list-item"]);
		expect(items.map((li) => li.querySelector("slot").assignedElements()[0])).toEqual([...grid.querySelectorAll('[slot="links-one"]')]);
		expect(shadow.querySelector(".link-grid__column-heading slot").assignedElements()).toEqual([grid.querySelector('[slot="heading-one"]')]);
	});

	it("adds a list item when a link is added", async () => {
		const grid = mount(`<ycl-link-grid><a slot="links-two" href="#a">A</a></ycl-link-grid>`);
		await settle();
		grid.append(Object.assign(document.createElement("a"), { href: "#b", slot: "links-two", textContent: "B" }));
		await settle();
		expect(shadowOf(grid).querySelectorAll(".link-grid__links-column--two > li")).toHaveLength(2);
	});

	it("builds its lists with the shared slotEachInListItem helper", async () => {
		utility.slotEachInListItem.mockClear();
		mount(`<ycl-link-grid><a slot="links-one" href="#a">A</a></ycl-link-grid>`);
		await settle();
		expect(utility.slotEachInListItem).toHaveBeenCalled();
	});
});
