import { describe, expect, it, vi } from "vitest";
import * as utility from "../../utility.js";
import "./LinkGroup.js";
import { mount, settle, shadowOf } from "../../../test/helpers.js";

vi.mock("../../utility.js", { spy: true });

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

	it("hides a column again when its links are removed", async () => {
		const el = mount(`<ycl-link-group><a slot="links-two" href="#">C</a></ycl-link-group>`);
		el.querySelector("a").remove();
		await settle();
		expect(part(el, ".link-group__links-column--two").hidden).toBe(true);
		expect(part(el, ".link-group__links-column--two").children).toHaveLength(0);
	});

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

	it("builds its lists with the shared listOrHide helper", async () => {
		utility.listOrHide.mockClear();
		mount(`<ycl-link-group><a slot="links-one" href="#a">A</a></ycl-link-group>`);
		await settle();
		expect(utility.listOrHide).toHaveBeenCalled();
	});
});
