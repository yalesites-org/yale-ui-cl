import { describe, expect, it, vi } from "vitest";
import * as utility from "../../utility.js";
import "./QuickLinks.js";
import { mount, settle, shadowOf } from "../../../test/helpers.js";

vi.mock("../../utility.js", { spy: true });

describe("ycl-quick-links", () => {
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
