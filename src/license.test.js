import { describe, expect, it } from "vitest";
import noProArtwork, { PRO_ARTWORK } from "../plugins/no-pro-artwork.js";

// The package is public on npm and jsDelivr, so nothing it ships may carry Font Awesome Pro
// artwork, which is under a commercial license. Every source file that can reach dist/ is
// scanned here, and the build itself fails through the no-pro-artwork plugin (vite.config.js).
const MARKER = "Font Awesome Pro";

const shipped = import.meta.glob(["./**/*.js", "./**/*.css", "!**/*.stories.js", "!**/*.test.js"], {
	query: "?raw",
	import: "default",
	eager: true,
});

describe("Font Awesome Pro artwork", () => {
	it("is in no source file that feeds the build", () => {
		expect(Object.keys(shipped).length).toBeGreaterThan(0);
		const offenders = Object.entries(shipped)
			.filter(([, text]) => PRO_ARTWORK.test(text))
			.map(([file]) => file);
		expect(offenders).toEqual([]);
	});

	// CC BY 4.0 needs the credit to ship with the icons. A CSS comment is stripped by minification,
	// so every Font Awesome data URI must carry its license comment inside the SVG itself.
	it("keeps the Font Awesome Free credit inside every icon data URI", () => {
		const uris = Object.values(shipped).flatMap((text) => text.match(/url\("data:image\/svg\+xml,[^"]*"\)/g) ?? []);
		expect(uris.length).toBeGreaterThan(0);
		expect(uris.filter((uri) => !uri.includes("Font Awesome Free"))).toEqual([]);
	});

	describe("the build guard", () => {
		const run = (bundle) => {
			const errors = [];
			noProArtwork().generateBundle.call({ error: (message) => errors.push(message) }, {}, bundle);
			return errors;
		};

		it("passes a bundle with no Pro artwork", () => {
			expect(run({ "a.js": { type: "chunk", code: "export {}" }, "a.css": { type: "asset", source: ".a{}" } })).toEqual([]);
		});

		it("fails on Pro artwork in a chunk, a text asset or a binary asset", () => {
			expect(run({ "a.js": { type: "chunk", code: `/* ${MARKER} 6.1.1 */` } })).toHaveLength(1);
			expect(run({ "a.css": { type: "asset", source: `url("data:image/svg+xml,%3C!--! ${MARKER} --%3E")` } })).toHaveLength(1);
			expect(run({ "a.map": { type: "asset", source: new TextEncoder().encode(MARKER) } })).toHaveLength(1);
		});

		it("catches the marker when it is URL-encoded", () => {
			expect(run({ "a.css": { type: "asset", source: "Font%20Awesome%20Pro" } })).toHaveLength(1);
			expect(run({ "a.css": { type: "asset", source: "Font+Awesome+Pro" } })).toHaveLength(1);
		});
	});
});
