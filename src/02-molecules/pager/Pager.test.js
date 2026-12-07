import { describe, it, expect } from "vitest";
import { mount, shadowOf } from "../../../test/helpers.js";
import "./Pager.js";

const landmarkName = (pager) => shadowOf(pager).querySelector("nav").getAttribute("aria-label");

describe("ycl-pager label", () => {
	it("names the landmark from the label", () => {
		const pager = mount(`<ycl-pager current="1" total-pages="3" label="Search results pages"></ycl-pager>`);
		expect(landmarkName(pager)).toBe("Search results pages");
	});

	it("falls back to Pagination without a label", () => {
		const pager = mount(`<ycl-pager current="1" total-pages="3"></ycl-pager>`);
		expect(landmarkName(pager)).toBe("Pagination");
	});

	it("falls back to Pagination when the label is only spaces", () => {
		const pager = mount(`<ycl-pager current="1" total-pages="3" label="   "></ycl-pager>`);
		expect(landmarkName(pager)).toBe("Pagination");
	});

	it("falls back to Pagination when the label is changed to only spaces", () => {
		const pager = mount(`<ycl-pager current="1" total-pages="3" label="Results"></ycl-pager>`);
		pager.setAttribute("label", " \t ");
		expect(landmarkName(pager)).toBe("Pagination");
	});

	it("trims spaces around a label", () => {
		const pager = mount(`<ycl-pager current="1" total-pages="3" label="  Results  "></ycl-pager>`);
		expect(landmarkName(pager)).toBe("Results");
	});
});
