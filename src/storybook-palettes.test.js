import { afterEach, describe, expect, it } from "vitest";
import tokens from "@yalesites-org/tokens/build/json/tokens.json";
import preview from "../.storybook/preview.js";
import {
	DEFAULT_PALETTE,
	PALETTE_PROPERTIES,
	PALETTE_SWAPS,
	PALETTES,
	applyPalette,
	paletteSwapCss,
} from "../.storybook/palettes.js";
import "./main.js";
import { mount, rgb, settle, shadowOf } from "../test/helpers.js";

// The YaleSites palettes as the tokens package defines them, in the order editors see them: an
// oracle independent of .storybook/palettes.js.
const tokenPalettes = Object.values(tokens["global-themes"]);
const SLOTS = ["slot-one", "slot-two", "slot-three", "slot-four", "slot-five"];
const colorsOf = (label) => tokenPalettes.find((p) => p.label === label).colors;
const idOf = (label) => PALETTES.find((p) => p.label === label).id;

const root = document.documentElement;
const rootValues = () => PALETTE_PROPERTIES.map((property) => root.style.getPropertyValue(property));

afterEach(() => applyPalette(DEFAULT_PALETTE.id));

describe("Storybook palette switcher", () => {
	it("lists every YaleSites palette in the toolbar, by the name editors see", () => {
		const palette = preview.globalTypes?.palette;
		expect(palette, "globalTypes.palette").toBeDefined();
		expect(palette.toolbar.items.map((item) => item.title)).toEqual(tokenPalettes.map((p) => p.label));
		expect(palette.toolbar.items.map((item) => item.value)).toEqual(PALETTES.map((p) => p.id));
		expect(palette.toolbar.dynamicTitle).toBe(true);
	});

	it("defaults to Old Blues", () => {
		expect(preview.initialGlobals?.palette).toBe(idOf("Old Blues"));
	});

	it("applies the chosen palette through a decorator that re-renders the story", () => {
		const story = () => "rendered";
		const context = { globals: { palette: idOf("Shoreline Summer") } };
		const outputs = (preview.decorators ?? []).map((decorate) => decorate(story, context));
		expect(outputs).toContain("rendered");
		expect(root.style.getPropertyValue("--color-theme-tertiary")).toBe(colorsOf("Shoreline Summer")["slot-three"]);
	});

	it("sets the five palette properties from the palette's first five color slots", () => {
		for (const { label, colors } of tokenPalettes.slice(1)) {
			applyPalette(idOf(label));
			expect(rootValues(), label).toEqual(SLOTS.map((slot) => colors[slot]));
		}
	});

	it.each([
		["Old Blues, so components use their own defaults", DEFAULT_PALETTE.id],
		["an unknown palette id", "not-a-palette"],
	])("leaves the properties unset on %s", (_, id) => {
		applyPalette(idOf("New Haven Green"));
		applyPalette(id);
		expect(rootValues()).toEqual(PALETTE_PROPERTIES.map(() => ""));
	});

	it("repaints a themed component in the chosen palette", async () => {
		const callout = mount(`<ycl-callout theme="secondary"><ycl-callout-item><p>Text</p></ycl-callout-item></ycl-callout>`);
		await settle();
		const group = shadowOf(callout).querySelector(".callouts");
		applyPalette(idOf("New Haven Green"));
		expect(getComputedStyle(group).backgroundColor).toBe(rgb(colorsOf("New Haven Green")["slot-two"]));
	});

	describe("per-component color swaps, as YaleSites makes them", () => {
		// Read off a component's host: the swap rules set these there, so the shadow root inherits them.
		const hostColor = (el, property) => rgb(getComputedStyle(el).getPropertyValue(property).trim());
		const onha = colorsOf("Onha");

		// YaleSites (component-library-twig) swaps Onha's second and fifth colors for these blocks and
		// for layout sections, so they put the gray where the green would be and the reverse.
		it.each([
			"ycl-action-banner",
			"ycl-callout",
			"ycl-content-spotlight-portrait",
			"ycl-facts-and-figures",
			"ycl-image-banner",
			"ycl-link-grid",
			"ycl-pull-quote",
			"ycl-quote-callout",
			"ycl-taxonomy-display",
			"ycl-text-with-image",
		])("swaps the secondary and accent-2 colors on Onha for %s", (tag) => {
			const el = mount(`<${tag}></${tag}>`);
			applyPalette(idOf("Onha"));
			expect(hostColor(el, "--color-theme-secondary")).toBe(rgb(onha["slot-five"]));
			expect(hostColor(el, "--color-theme-accent-2")).toBe(rgb(onha["slot-two"]));
		});

		// These blocks set their own colors from the unswapped palette in YaleSites.
		it.each([
			"ycl-accordion",
			"ycl-custom-card",
			"ycl-facts-and-figures-item",
			"ycl-inline-message",
			"ycl-quick-links",
			"ycl-tabs",
			"ycl-text-copy-button",
			"ycl-tile-item",
			"ycl-wrapped-callout",
		])("keeps Onha's own order for %s", (tag) => {
			const el = mount(`<${tag}></${tag}>`);
			applyPalette(idOf("Onha"));
			expect(hostColor(el, "--color-theme-secondary")).toBe(rgb(onha["slot-two"]));
			expect(hostColor(el, "--color-theme-accent-2")).toBe(rgb(onha["slot-five"]));
		});

		it("paints an Onha callout's options in the YaleSites colors", async () => {
			const group = async (theme) => {
				const callout = mount(`<ycl-callout theme="${theme}"><ycl-callout-item><p>Text</p></ycl-callout-item></ycl-callout>`);
				await settle();
				return getComputedStyle(shadowOf(callout).querySelector(".callouts"));
			};
			applyPalette(idOf("Onha"));
			// YaleSites' second callout option takes the fourth color, which UICL names accent-1.
			const accent1 = await group("accent-1");
			expect(accent1.backgroundColor).toBe(rgb(onha["slot-four"]));
			expect(accent1.color, "text").toBe(rgb(onha["slot-six"]));
			expect((await group("secondary")).backgroundColor).toBe(rgb(onha["slot-five"]));
			expect((await group("accent-2")).backgroundColor).toBe(rgb(onha["slot-two"]));
		});

		it("keeps the default text color on accent-1 callouts in other palettes", async () => {
			const callout = mount(`<ycl-callout theme="accent-1"><ycl-callout-item><p>Text</p></ycl-callout-item></ycl-callout>`);
			await settle();
			const group = shadowOf(callout).querySelector(".callouts");
			const before = getComputedStyle(group).color;
			applyPalette(idOf("New Haven Green"));
			expect(getComputedStyle(group).color).toBe(before);
		});

		it.each([
			["primary", "New Haven Green", "slot-two"],
			["primary", "It’s Your Yale", "slot-two"],
			["primary", "AI", "slot-two"],
			["primary", "Whitney Humanities Center", "slot-two"],
			["primary", "Shoreline Summer", "slot-three"],
			["primary", "Onha", "slot-three"],
			["tertiary", "Shoreline Summer", "slot-one"],
			["tertiary", "Onha", "slot-two"],
		])("gives a %s tile item the YaleSites hover bar color on %s", (theme, label, slot) => {
			const tile = mount(`<ycl-tile-item theme="${theme}"></ycl-tile-item>`);
			applyPalette(idOf(label));
			expect(hostColor(tile, "--color-tile-animation-border")).toBe(rgb(colorsOf(label)[slot]));
		});

		it.each([
			["ycl-content-spotlight-portrait", "accent-2"],
			["ycl-quote-callout", "accent-2"],
			["ycl-taxonomy-display", "accent-2"],
			["ycl-text-with-image", "accent-2"],
			["ycl-tile-item", "secondary"],
		])("lightens visited links on an Onha %s (%s), as YaleSites does", (tag, theme) => {
			const el = mount(`<${tag} theme="${theme}"></${tag}>`);
			applyPalette(idOf("Onha"));
			expect(hostColor(el, "--color-link-visited-base")).toBe(rgb("var(--color-gray-100)"));
			expect(hostColor(el, "--color-link-visited-hover")).toBe(rgb(onha["slot-eight"]));
		});

		it("names only real palettes and slots in the swap rules", () => {
			const labels = tokenPalettes.map((p) => p.label);
			for (const swap of PALETTE_SWAPS) {
				for (const label of swap.palettes) expect(labels, swap.selector).toContain(label);
			}
			for (const palette of PALETTES) expect(() => paletteSwapCss(palette), palette.label).not.toThrow();
		});

		it("adds no swap rules for Old Blues and removes them when switching back", () => {
			const tile = mount(`<ycl-tile-item></ycl-tile-item>`);
			const before = getComputedStyle(tile).getPropertyValue("--color-tile-animation-border");
			applyPalette(idOf("New Haven Green"));
			applyPalette(DEFAULT_PALETTE.id);
			expect(getComputedStyle(tile).getPropertyValue("--color-tile-animation-border")).toBe(before);
			expect(document.querySelectorAll("style[data-palette-swaps]")).toHaveLength(0);
		});
	});

	it("explains how to switch palettes in the README", async () => {
		const { default: readme } = await import("../README.md?raw");
		expect(readme).toMatch(/palette switcher/i);
	});
});
