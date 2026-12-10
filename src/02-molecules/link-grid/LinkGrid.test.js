import { describe, expect, it, vi } from "vitest";
import * as utility from "../../utility.js";
import "./LinkGrid.js";
import { mount, settle, shadowOf } from "../../../test/helpers.js";

vi.mock("../../utility.js", { spy: true });

describe("ycl-link-grid", () => {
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
