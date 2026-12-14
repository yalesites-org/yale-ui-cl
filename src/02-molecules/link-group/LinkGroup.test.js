import { describe, expect, it, vi } from "vitest";
import * as utility from "../../utility.js";
import "./LinkGroup.js";
import { mount, settle, shadowOf } from "../../../test/helpers.js";

vi.mock("../../utility.js", { spy: true });

describe("ycl-link-group", () => {
	it("lists each column's links in their own list items", async () => {
		const group = mount(`
			<ycl-link-group>
				<a slot="links-one" href="#a">A</a>
				<a slot="links-one" href="#b">B</a>
				<a slot="links-two" href="#c">C</a>
			</ycl-link-group>
		`);
		await settle();
		const column = (n) => shadowOf(group).querySelector(`.link-group__links-column--${n}`);
		const assigned = (list) => [...list.children].map((li) => li.querySelector("slot").assignedElements()[0]);
		expect([...column("one").children].map((li) => li.className)).toEqual(["link-group__list-item", "link-group__list-item"]);
		expect(assigned(column("one"))).toEqual([...group.querySelectorAll('[slot="links-one"]')]);
		expect(assigned(column("two"))).toEqual([group.querySelector('[slot="links-two"]')]);
		expect(column("two").hidden).toBe(false);
	});

	it("hides a column with no links", async () => {
		const group = mount(`<ycl-link-group><a slot="links-one" href="#a">A</a></ycl-link-group>`);
		await settle();
		const two = shadowOf(group).querySelector(".link-group__links-column--two");
		expect(two.hidden).toBe(true);
		expect(two.children).toHaveLength(0);
	});

	it("adds a list item when a link is added", async () => {
		const group = mount(`<ycl-link-group><a slot="links-one" href="#a">A</a></ycl-link-group>`);
		await settle();
		const link = Object.assign(document.createElement("a"), { href: "#b", slot: "links-one", textContent: "B" });
		group.append(link);
		await settle();
		const items = shadowOf(group).querySelectorAll(".link-group__links-column--one > li");
		expect(items).toHaveLength(2);
		expect(items[1].querySelector("slot").assignedElements()).toEqual([link]);
	});

	it("builds its lists with the shared slotEachInListItem helper", async () => {
		utility.slotEachInListItem.mockClear();
		mount(`<ycl-link-group><a slot="links-one" href="#a">A</a></ycl-link-group>`);
		await settle();
		expect(utility.slotEachInListItem).toHaveBeenCalled();
	});
});
