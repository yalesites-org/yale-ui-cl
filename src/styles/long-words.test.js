import { describe, expect, it } from "vitest";
import "../main.js";
import { longAddress as url, mount, settle } from "../../test/helpers.js";

// Without overflow-wrap a pasted web address is one word wider than a phone screen and makes the
// page scroll sideways (issue #146).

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
	// The link slot sits straight in the callout's centered column, so the link is a flex item.
	"a callout's text link": `<ycl-callout><ycl-callout-item><p>Text</p><ycl-text-link slot="link" href="#">${url}</ycl-text-link></ycl-callout-item></ycl-callout>`,
	// These lay out their text in an internal grid or flex box, and their stories wrap them in other
	// markup, so the story sweep (long-words-stories.test.js) doesn't reach them.
	"a custom card": `<ycl-custom-card href="#"><ycl-heading level="3" slot="heading">${url}</ycl-heading><p>See ${url}</p></ycl-custom-card>`,
	"a directory listing card": `<ycl-directory-listing-card><ycl-heading level="3" slot="heading">${url}</ycl-heading><span slot="subheading">${url}</span><p slot="phone">${url}</p></ycl-directory-listing-card>`,
	"a facts and figures item": `<ycl-facts-and-figures><span slot="stat">42</span><p>See ${url}</p></ycl-facts-and-figures>`,
	"a tile item": `<ycl-tile-item href="#"><span slot="heading">${url}</span><p>See ${url}</p></ycl-tile-item>`,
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

	// A flex or grid item keeps its min-content width (the whole address) unless it may shrink, so
	// the component host has to allow it (issue #152).
	const rows = {
		"a flex row": "display: flex",
		"a one-column grid": "display: grid; grid-template-columns: 1fr",
	};
	for (const name of ["ycl-text", "a content card body"]) {
		const html = cases[name];
		for (const [where, layout] of Object.entries(rows)) {
			it(`breaks a web address in ${name} placed directly in ${where}`, async () => {
				const row = mount(`<div style="${layout}; width: 360px">${html}</div>`);
				await settle();
				fits(row);
			});
		}
	}

	// With room to spare, controls in a flex row are as wide as they are on their own.
	describe("controls in a flex row", () => {
		const labelled = {
			"ycl-cta-link": `<ycl-cta-link href="#">Apply now</ycl-cta-link>`,
			"ycl-button": `<ycl-button>Apply now</ycl-button>`,
		};
		const controls = { ...labelled, "ycl-icon": `<ycl-icon name="arrow-right"></ycl-icon>` };
		for (const [name, html] of Object.entries(controls)) {
			it(`keeps ${name} its own size`, async () => {
				const alone = mount(`<div style="width: max-content">${html}</div>`).firstElementChild;
				const row = mount(`<div style="display: flex; width: 360px">${html}<ycl-text><p>Next</p></ycl-text></div>`).firstElementChild;
				await settle();
				const width = alone.getBoundingClientRect().width;
				expect(width).toBeGreaterThan(0);
				expect(row.getBoundingClientRect().width).toBeCloseTo(width, 0);
			});
		}

		// In a row too tight for both, controls and other inline-sized atoms still shrink only to their
		// min-content width (the longest word of a label), as they did before hosts got min-width: 0,
		// so a label wraps rather than spilling out or squeezing the control.
		const inline = {
			...labelled,
			"ycl-read-time": `<ycl-read-time minutes="5"></ycl-read-time>`,
			"ycl-date-time": `<ycl-date-time datetime="2026-11-30T10:00"></ycl-date-time>`,
			"ycl-wordmark": `<ycl-wordmark></ycl-wordmark>`,
			"ycl-checkbox": `<ycl-checkbox label="Subscribe to news"></ycl-checkbox>`,
			"ycl-radio": `<ycl-radio label="Option one"></ycl-radio>`,		};
		for (const [name, html] of Object.entries(inline)) {
			it(`keeps ${name} at least its min-content width in a tight row`, async () => {
				const word = mount(`<div style="width: min-content">${html}</div>`).firstElementChild;
				const tight = mount(`<div style="display: flex; width: 120px">${html}<ycl-text><p>${url}</p></ycl-text></div>`).firstElementChild;
				await settle();
				expect(tight.getBoundingClientRect().width).toBeCloseTo(word.getBoundingClientRect().width, 0);
			});
		}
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
