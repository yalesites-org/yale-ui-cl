import { describe, expect, it } from "vitest";
import "../main.js";
import { mount, settle } from "../../test/helpers.js";

// A pasted web address has no spaces or hyphens to wrap at, so without overflow-wrap it is one
// word wider than a phone screen and makes the page scroll sideways (issue #146).
const url = "https://www.example.yale.edu/departments/divinityschoolfinancialaidandadmissionsinformationforprospectivestudents";

// Mounts markup in a fixed-width column and returns the column. The column clips nothing, so any
// overflow shows up as a scrollWidth wider than the column.
function column(width, html) {
	return mount(`<div style="width: ${width}px">${html}</div>`);
}

const fits = (container) => expect(container.scrollWidth).toBeLessThanOrEqual(container.clientWidth);

const cases = {
	"ycl-text": `<ycl-text><p>Read more at ${url} today.</p></ycl-text>`,
	"a content card body": `<ycl-content-card href="#"><h3 slot="heading">Title</h3><p>See ${url}</p></ycl-content-card>`,
	"link text": `<p><ycl-text-link href="#">${url}</ycl-text-link></p>`,
	"plain page text": `<p>${url}</p>`,
	// Its content sits in a grid column, which keeps a long word's width without min-width: 0.
	"text with image": `<ycl-text-with-image><ycl-heading slot="heading" level="2">${url}</ycl-heading><p>See ${url}</p></ycl-text-with-image>`,
};

describe("long unbroken words", () => {
	// 360px and 375px are the narrow phone widths the issue names.
	for (const width of [360, 375]) {
		for (const [name, html] of Object.entries(cases)) {
			it(`breaks a web address in ${name} inside ${width}px`, async () => {
				const box = column(width, html);
				await settle();
				fits(box);
			});
		}
	}

	it("breaks a heading's long word inside a flex row's column", async () => {
		const row = mount(`<div style="display: flex; width: 300px"><ycl-heading level="2">${url}</ycl-heading></div>`);
		await settle();
		fits(row);
	});

	it("breaks a heading's long word inside a grid row's column", async () => {
		const row = mount(`<div style="display: grid; grid-template-columns: 1fr 1fr; width: 600px"><ycl-heading level="2">${url}</ycl-heading><p>Side</p></div>`);
		await settle();
		fits(row);
		const [heading, side] = row.children;
		expect(heading.getBoundingClientRect().right).toBeLessThanOrEqual(side.getBoundingClientRect().left + 0.5);
	});

	// break-word (not anywhere) only breaks a word that would overflow, so text with spaces still
	// wraps between words: a squeezed ycl-text keeps its longest word whole.
	it("leaves normal text wrapping between words", async () => {
		const squeezed = mount(`<div style="width: min-content"><ycl-text><p>Yale University</p></ycl-text></div>`);
		const word = mount(`<div style="width: max-content"><ycl-text><p>University</p></ycl-text></div>`);
		await settle();
		expect(squeezed.getBoundingClientRect().width).toBeCloseTo(word.getBoundingClientRect().width, 0);
	});
});
