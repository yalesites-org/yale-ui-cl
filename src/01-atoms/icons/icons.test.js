import { describe, expect, it } from "vitest";
import iconsSource from "./icons.js?raw";

// CI's build job checks that the credit reaches the built JS; these guard its source form.
describe("Font Awesome Free credit in icons.js", () => {
	const legalComments = [...iconsSource.matchAll(/^\/\*![\s\S]*?\*\//gm)].map((m) => m[0]);
	const credit = legalComments.find((comment) => comment.includes("Font Awesome Free"));

	it("credits Font Awesome Free in a legal comment that survives minification", () => {
		expect(credit).toBeDefined();
	});

	it("links the Font Awesome Free license in that comment", () => {
		expect(credit).toContain("https://fontawesome.com/license/free");
	});

	it("puts the credit before the icon data", () => {
		const creditAt = iconsSource.indexOf(credit);
		expect(creditAt).toBeGreaterThanOrEqual(0);
		expect(creditAt).toBeLessThan(iconsSource.indexOf("export const icons"));
	});
});
