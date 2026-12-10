import { describe, expect, it } from "vitest";
import "./Table.js";
import "../text-link/Link.js";
import "../../styles/base.css";
import { mount, settle, shadowOf } from "../../../test/helpers.js";

const wrapper = (element) => shadowOf(element).querySelector(".table-wrapper");
const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

const table = (columns) => `
	<table>
		<caption>Results</caption>
		<thead><tr>${"<th>Heading</th>".repeat(columns)}</tr></thead>
		<tbody><tr>${"<td>Cell</td>".repeat(columns)}</tr></tbody>
	</table>`;

describe("ycl-table", () => {
	it("scrolls sideways instead of overflowing the page", async () => {
		const element = mount(`<ycl-table style="display: block; width: 300px">${table(10)}</ycl-table>`);
		await frame();
		const scroller = wrapper(element);
		expect(getComputedStyle(scroller).overflowX).toBe("auto");
		expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
		expect(element.getBoundingClientRect().width).toBe(300);
	});

	it.each(["display: flex", "display: grid"])("scrolls inside a 300px parent with %s instead of stretching it", async (style) => {
		const parent = mount(`<div style="${style}; width: 300px"><ycl-table>${table(10)}</ycl-table></div>`);
		await frame();
		expect(parent.scrollWidth).toBe(300);
		expect(wrapper(parent.firstElementChild).scrollWidth).toBeGreaterThan(300);
	});

	it("still hides with the hidden attribute", () => {
		const element = mount(`<ycl-table hidden>${table(2)}</ycl-table>`);
		expect(getComputedStyle(element).display).toBe("none");
	});

	it("makes the wrapper a labelled, focusable region only while it scrolls", async () => {
		const element = mount(`<ycl-table style="display: block; width: 300px">${table(10)}</ycl-table>`);
		await frame();
		const scroller = wrapper(element);
		expect(scroller.tabIndex).toBe(0);
		expect(scroller.getAttribute("role")).toBe("region");
		expect(scroller.getAttribute("aria-label")).toBe("Results");

		element.style.width = "2000px";
		await frame();
		expect(scroller.hasAttribute("tabindex")).toBe(false);
		expect(scroller.hasAttribute("role")).toBe(false);
		expect(scroller.hasAttribute("aria-label")).toBe(false);
	});

	it("relabels the region when the caption text changes", async () => {
		const element = mount(`<ycl-table style="display: block; width: 300px">${table(10)}</ycl-table>`);
		await frame();
		element.querySelector("caption").textContent = "Updated results";
		await frame();
		expect(wrapper(element).getAttribute("aria-label")).toBe("Updated results");
	});

	it("keeps the tab stop while focused, and drops it on blur once the table fits", async () => {
		const element = mount(`<ycl-table style="display: block; width: 300px">${table(10)}</ycl-table>`);
		await frame();
		const scroller = wrapper(element);
		scroller.focus();
		expect(shadowOf(element).activeElement).toBe(scroller);

		element.style.width = "2000px";
		await frame();
		expect(scroller.tabIndex).toBe(0);
		expect(shadowOf(element).activeElement).toBe(scroller);

		scroller.blur();
		await frame();
		expect(scroller.hasAttribute("tabindex")).toBe(false);
		expect(scroller.hasAttribute("role")).toBe(false);
		expect(scroller.hasAttribute("aria-label")).toBe(false);
	});

	it("does not add a tab stop to a table that fits", async () => {
		const element = mount(`<ycl-table style="display: block; width: 2000px">${table(2)}</ycl-table>`);
		await frame();
		expect(wrapper(element).hasAttribute("tabindex")).toBe(false);
	});

	it("sets table text in the body-s-condensed style", () => {
		const element = mount(`<ycl-table>${table(2)}</ycl-table>`);
		const style = getComputedStyle(element.querySelector("td"));
		expect(style.fontFamily).toContain("Mallory Compact");
		expect(style.lineHeight).not.toBe("normal");
	});

	// The text link's descender halo falls back to the page background, which shows as a pale
	// outline on gray striped rows and gray header cells unless each cell sets the halo color.
	it("draws a text link's descender halo in the color of the cell it sits in", async () => {
		document.documentElement.style.setProperty("--color-background", "rgb(1, 2, 3)");
		try {
			const element = mount(`
				<ycl-table>
					<table>
						<thead><tr><th><ycl-text-link href="https://example.com/c">Typography</ycl-text-link></th><th>Link</th></tr></thead>
						<tbody>
							<tr><th scope="row"><ycl-text-link href="https://example.com/h">Typography</ycl-text-link></th><td><ycl-text-link href="https://example.com/a">Typography</ycl-text-link></td></tr>
							<tr><td>Name</td><td><ycl-text-link href="https://example.com/b">Typography</ycl-text-link></td></tr>
						</tbody>
					</table>
				</ycl-table>`);
			await settle();
			const links = element.querySelectorAll("ycl-text-link");
			expect(links).toHaveLength(4);
			links.forEach((link) => {
				const cell = link.closest("td, th");
				// The header row paints its fill on the tr; body cells paint their own.
				const painted = cell.closest("thead") ? cell.parentElement : cell;
				const background = getComputedStyle(painted).backgroundColor;
				const label = link.getAttribute("href");
				expect(background, label).not.toBe("rgba(0, 0, 0, 0)");
				expect(getComputedStyle(shadowOf(link).querySelector("a")).textShadow, label).toContain(background);
			});
		} finally {
			document.documentElement.style.removeProperty("--color-background");
		}
	});
});
