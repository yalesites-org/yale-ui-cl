import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import "./BannerContent.js";
import "../../01-atoms/headings/Heading.js";
import "../../01-atoms/cta/Cta.js";
import { mount, settle, shadowOf } from "../../../test/helpers.js";

const markup = (attrs = "") => `
	<ycl-banner-content${attrs}>
		<ycl-heading level="2" slot="heading">Heading</ycl-heading>
		<p>Some text</p>
		<ycl-cta-link slot="actions" href="/one" variant="filled">One</ycl-cta-link>
		<ycl-cta-link slot="actions" href="/two" variant="outline">Two</ycl-cta-link>
	</ycl-banner-content>`;

const part = (element, selector) => shadowOf(element).querySelector(selector);
const assigned = (element, name) => {
	const selector = name ? `slot[name="${name}"]` : "slot:not([name])";
	return part(element, selector).assignedElements();
};

describe("ycl-banner-content", () => {
	it("puts the heading, text and every action in their own slots", async () => {
		const element = mount(markup());
		await settle();
		expect(assigned(element, "heading").map((el) => el.localName)).toEqual(["ycl-heading"]);
		expect(assigned(element).map((el) => el.localName)).toEqual(["p"]);
		expect(assigned(element, "actions").map((el) => el.getAttribute("href"))).toEqual(["/one", "/two"]);
	});

	it("defaults to the primary theme, contained placement and left-aligned actions", () => {
		const element = mount(markup());
		const root = part(element, ".banner-content");
		expect(root.dataset.componentTheme).toBe("primary");
		expect(root.dataset.bannerPlacement).toBe("contained");
		expect(part(element, ".banner-content__actions").dataset.buttonAlignment).toBe("left");
	});

	it("sets theme, placement and button alignment from attributes, and follows changes", () => {
		const element = mount(markup(' theme="accent-2" placement="full" button-alignment="center"'));
		const root = part(element, ".banner-content");
		expect(root.dataset.componentTheme).toBe("accent-2");
		expect(root.dataset.bannerPlacement).toBe("full");
		element.setAttribute("placement", "contained");
		element.removeAttribute("theme");
		expect(root.dataset.bannerPlacement).toBe("contained");
		expect(root.dataset.componentTheme).toBe("primary");
		expect(part(element, ".banner-content__actions").dataset.buttonAlignment).toBe("center");
	});

	it("ignores an unknown placement", () => {
		const root = part(mount(markup(' placement="sideways"')), ".banner-content");
		expect(root.dataset.bannerPlacement).toBe("contained");
	});

	it("hides the actions area until something is slotted in it", async () => {
		const element = mount(`<ycl-banner-content><ycl-heading level="2" slot="heading">Only a heading</ycl-heading></ycl-banner-content>`);
		await settle();
		expect(part(element, ".banner-content__actions").hidden).toBe(true);
		element.append(Object.assign(document.createElement("ycl-cta-link"), { slot: "actions", textContent: "Go" }));
		await settle();
		expect(part(element, ".banner-content__actions").hidden).toBe(false);
	});

	it("keeps the actions area hidden when a wrapper forwards an empty actions slot", async () => {
		const wrapper = document.createElement("div");
		wrapper.attachShadow({ mode: "open" }).innerHTML = `<ycl-banner-content><ycl-heading level="2" slot="heading">Title</ycl-heading><slot name="actions" slot="actions"></slot></ycl-banner-content>`;
		document.body.append(wrapper);
		await settle();
		const element = wrapper.shadowRoot.querySelector("ycl-banner-content");
		expect(part(element, ".banner-content__actions").hidden).toBe(true);
		wrapper.append(Object.assign(document.createElement("ycl-cta-link"), { slot: "actions", textContent: "Go" }));
		await settle();
		expect(part(element, ".banner-content__actions").hidden).toBe(false);
		wrapper.remove();
	});

	it("is a block, and a contained placement boxes the whole panel, background included", () => {
		const contained = mount(markup());
		const full = mount(markup(' placement="full"'));
		expect(getComputedStyle(contained).display).toBe("block");
		const panelWidth = (el) => getComputedStyle(part(el, ".banner-content")).maxWidth;
		expect(panelWidth(contained)).not.toBe("none");
		expect(panelWidth(full)).toBe("none");
	});

	it("leaves a gap between the text and the actions", async () => {
		const element = mount(markup());
		await settle();
		const text = part(element, ".banner-content__text").getBoundingClientRect();
		const actions = part(element, ".banner-content__actions").getBoundingClientRect();
		expect(actions.top - text.bottom).toBeGreaterThanOrEqual(16);
	});

	it("insets the contained text by the site gutter", () => {
		const element = mount(markup());
		const probe = document.createElement("div");
		probe.style.paddingLeft = "var(--size-spacing-site-gutter)";
		part(element, ".banner-content").append(probe);
		const gutter = getComputedStyle(probe).paddingLeft;
		expect(getComputedStyle(part(element, ".banner-content__inner")).paddingLeft).toBe(gutter);
	});

	it.each([
		["left", "start"],
		["center", "center"],
		["right", "end"],
	])("moves the actions to the %s when button-alignment is %s", async (alignment, edge) => {
		const element = mount(markup(` button-alignment="${alignment}"`));
		await settle();
		const panel = part(element, ".banner-content__inner").getBoundingClientRect();
		const first = element.querySelector('[slot="actions"]').getBoundingClientRect();
		const last = [...element.querySelectorAll('[slot="actions"]')].pop().getBoundingClientRect();
		const leftSpace = first.left - panel.left;
		const rightSpace = panel.right - last.right;
		if (edge === "start") expect(leftSpace).toBeLessThan(rightSpace);
		if (edge === "end") expect(rightSpace).toBeLessThan(leftSpace);
		if (edge === "center") expect(Math.abs(leftSpace - rightSpace)).toBeLessThan(2);
	});
	it("puts full-width actions at the far right by default, like Action Banner", async () => {
		await page.viewport(1200, 800);
		const element = mount(markup(' placement="full"'));
		await settle();
		expect(part(element, ".banner-content__actions").dataset.buttonAlignment).toBe("right");
		expect(window.innerWidth).toBeGreaterThanOrEqual(992);
		const inner = part(element, ".banner-content__inner").getBoundingClientRect();
		const last = [...element.querySelectorAll('[slot="actions"]')].pop().getBoundingClientRect();
		expect(inner.right - last.right).toBeLessThan(inner.width / 2);
		const first = element.querySelector('[slot="actions"]').getBoundingClientRect();
		const text = part(element, ".banner-content__text").getBoundingClientRect();
		expect(first.left).toBeGreaterThan(text.right);
	});

	it("drops full-width left-aligned actions onto their own row under the text", async () => {
		await page.viewport(1200, 800);
		const element = mount(markup(' placement="full" button-alignment="left"'));
		await settle();
		const text = part(element, ".banner-content__text").getBoundingClientRect();
		const first = element.querySelector('[slot="actions"]').getBoundingClientRect();
		expect(first.top).toBeGreaterThanOrEqual(text.bottom);
	});

	it("leaves 24px between the text and left-aligned full-width actions on their own row", async () => {
		await page.viewport(1200, 800);
		const element = mount(markup(' placement="full" button-alignment="left"'));
		await settle();
		const text = part(element, ".banner-content__text").getBoundingClientRect();
		const actions = part(element, ".banner-content__actions").getBoundingClientRect();
		expect(Math.round(actions.top - text.bottom)).toBe(24);
	});

	it.each(["", ' button-alignment="right"', ' button-alignment="center"'])("lines stacked full-width actions up with the text at 768px (%s)", async (attr) => {
		await page.viewport(768, 800);
		const element = mount(markup(` placement="full"${attr}`));
		await settle();
		const text = part(element, ".banner-content__text").getBoundingClientRect();
		const first = element.querySelector('[slot="actions"]').getBoundingClientRect();
		expect(first.top).toBeGreaterThanOrEqual(text.bottom);
		expect(Math.abs(first.left - text.left)).toBeLessThan(2);
	});

	// Every placement x alignment x width cell, so a rule that fixes one cell cannot quietly break
	// another. Stacked actions sit 24px under the text; side-by-side actions sit past the text.
	const cells = [];
	for (const placement of ["contained", "full"])
		for (const alignment of ["", "left", "center", "right"])
			for (const width of [360, 768, 991, 992, 1440]) cells.push([placement, alignment, width]);

	it.each(cells)("lays out %s placement, alignment '%s' at %ipx", async (placement, alignment, width) => {
		await page.viewport(width, 900);
		const attr = alignment ? ` button-alignment="${alignment}"` : "";
		const element = mount(markup(` placement="${placement}"${attr}`));
		await settle();
		const text = part(element, ".banner-content__text").getBoundingClientRect();
		const first = element.querySelector('[slot="actions"]').getBoundingClientRect();
		const last = [...element.querySelectorAll('[slot="actions"]')].pop().getBoundingClientRect();
		const effective = alignment || (placement === "full" ? "right" : "left");
		const beside = placement === "full" && width >= 992 && effective !== "left";
		if (beside) {
			expect(first.left).toBeGreaterThanOrEqual(text.right);
			return;
		}
		expect(Math.round(first.top - text.bottom)).toBe(24);
		const inner = part(element, ".banner-content__inner").getBoundingClientRect();
		const stackedFull = placement === "full" && width < 992;
		const align = stackedFull && effective !== "left" ? "left" : effective;
		if (align === "left") expect(Math.abs(first.left - text.left)).toBeLessThan(2);
		if (align === "right") expect(inner.right - last.right).toBeLessThan(first.left - inner.left);
		if (align === "center") expect(Math.abs(first.left - inner.left - (inner.right - last.right))).toBeLessThan(2);
	});
});
