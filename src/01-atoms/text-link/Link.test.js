import { describe, expect, it } from "vitest";
import "./Link.js";
import { mount, shadowOf } from "../../../test/helpers.js";

const link = (element) => shadowOf(element).querySelector("a");

describe("ycl-text-link", () => {
	it("forwards href, and target to the inner link", () => {
		const element = mount(`<ycl-text-link href="/about" target="_self">About</ycl-text-link>`);
		expect(link(element).getAttribute("href")).toBe("/about");
		expect(link(element).target).toBe("_self");
	});

	it("drops the inner link's href and target when they are removed", () => {
		const element = mount(`<ycl-text-link href="/about" target="_blank">About</ycl-text-link>`);
		element.removeAttribute("href");
		element.removeAttribute("target");
		expect(link(element).hasAttribute("href")).toBe(false);
		expect(link(element).hasAttribute("target")).toBe(false);
		expect(link(element).querySelector(".fa-icon")).toBeNull();
	});

	it("removes href and target when the properties are set to null", () => {
		const element = mount(`<ycl-text-link href="/about" target="_blank">About</ycl-text-link>`);
		element.href = null;
		element.target = null;
		expect(element.hasAttribute("href")).toBe(false);
		expect(element.hasAttribute("target")).toBe(false);
		expect(link(element).hasAttribute("href")).toBe(false);
		expect(link(element).hasAttribute("target")).toBe(false);
	});

	it("labels external links and keeps a single icon as href changes", () => {
		const element = mount(`<ycl-text-link href="https://example.com/">Out</ycl-text-link>`);
		expect(link(element).querySelector(".fa-icon").ariaLabel).toBe("(link is external)");
		element.href = "https://example.com/doc.pdf";
		expect(link(element).querySelectorAll(".fa-icon")).toHaveLength(1);
		expect(link(element).querySelector(".fa-icon").ariaLabel).toBe("(link is a download)");
	});

	it("reflects the link style, defaulting to underline", () => {
		const element = mount(`<ycl-text-link href="/about">About</ycl-text-link>`);
		expect(link(element).dataset.linkStyle).toBe("underline");
		element.setAttribute("link-style", "no-underline");
		expect(link(element).dataset.linkStyle).toBe("no-underline");
		element.setAttribute("link-style", "no-animation");
		expect(link(element).dataset.linkStyle).toBe("no-animation");
		element.removeAttribute("link-style");
		expect(link(element).dataset.linkStyle).toBe("underline");
	});

	it("shows a chevron in place of the link-type icon", () => {
		const element = mount(`<ycl-text-link href="https://example.com/" chevron>Next</ycl-text-link>`);
		const shown = () => [...link(element).querySelectorAll(".fa-icon")];
		expect(shown()).toHaveLength(1);
		expect(shown()[0].classList).toContain("link__chevron");
		expect(shown()[0].getAttribute("aria-hidden")).toBe("true");
		element.removeAttribute("chevron");
		expect(shown()).toHaveLength(1);
		expect(shown()[0].ariaLabel).toBe("(link is external)");
	});

	it.each([
		["external", `href="https://example.com/"`],
		["download", `href="https://example.com/report.pdf"`],
		["new-window", `href="/about" target="_blank"`],
	])("swaps the %s icon's wrapper for the chevron's when the chevron is turned on", (_, attrs) => {
		const element = mount(`<ycl-text-link ${attrs}>Out</ycl-text-link>`);
		expect(link(element).querySelectorAll(".link-icon")).toHaveLength(1);
		element.setAttribute("chevron", "");
		const wrappers = link(element).querySelectorAll(".link-icon");
		expect(wrappers).toHaveLength(1);
		const icons = link(element).querySelectorAll(".fa-icon");
		expect(icons).toHaveLength(1);
		expect(icons[0].classList).toContain("link__chevron");
		expect(icons[0].parentElement).toBe(wrappers[0]);
	});
});

describe("text-link icon wrapping", () => {
	it.each([
		["new-window icon", `href="https://example.com/" target="_blank"`, ".fa-icon"],
		["chevron on an internal link", `href="/about" chevron`, ".link__chevron"],
		["chevron on an external link", `href="https://example.com/" chevron`, ".link__chevron"],
		["chevron on a download link", `href="https://example.com/report.pdf" chevron`, ".link__chevron"],
		["chevron on a new-window link", `href="/about" target="_blank" chevron`, ".link__chevron"],
	])("keeps the %s on the same line as the last word", (_, attrs, iconSelector) => {
		const element = mount(
			// min-content rather than 0: in a zero-width column every word overflows, and overflow-wrap
			// then breaks it inside itself, so the icon would sit after a fragment of the word.
			`<div style="width: min-content"><ycl-text-link ${attrs}>Read the full report</ycl-text-link></div>`,
		).firstElementChild;
		const icon = link(element).querySelector(iconSelector);
		expect(icon).not.toBeNull();

		const text = element.firstChild;
		const range = document.createRange();
		range.setStart(text, text.data.lastIndexOf(" ") + 1);
		range.setEnd(text, text.data.length);
		const lastWord = range.getBoundingClientRect();
		const firstWord = element.getClientRects()[0];
		const iconBox = icon.getBoundingClientRect();

		// The narrow container puts every word on its own line, so the test would pass vacuously otherwise.
		expect(lastWord.top).toBeGreaterThan(firstWord.bottom - 1);
		// Same line: the icon's vertical extent overlaps the last word's line box.
		expect(iconBox.top).toBeLessThan(lastWord.bottom);
		expect(iconBox.bottom).toBeGreaterThan(lastWord.top);
		expect(iconBox.left).toBeGreaterThanOrEqual(lastWord.right - 1);
	});
});
