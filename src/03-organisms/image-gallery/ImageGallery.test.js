import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { ImageGallery } from "./ImageGallery.js";
import { iconSvg } from "../../01-atoms/icons/icons.js";
import componentStyles from "./image-gallery.css?inline";
import "../../02-molecules/image/ImageBlock.js";
import { atLeast, mount, settle, shadowOf } from "../../../test/helpers.js";

const items = (gallery) => [...shadowOf(gallery).querySelectorAll(".gallery__item")];
const triggers = (gallery) => [...shadowOf(gallery).querySelectorAll(".gallery__trigger")];
const modal = (gallery) => shadowOf(gallery).querySelector("dialog.viewer");
const viewerImage = (gallery) => shadowOf(gallery).querySelector(".viewer__stage img");
const stage = (gallery) => shadowOf(gallery).querySelector(".viewer__stage");
const offCenter = (box, area) => Math.abs(box.left - area.left - (area.right - box.right));
const pager = (gallery) => shadowOf(gallery).querySelector(".viewer__pager").textContent.trim();
const caption = (gallery) => shadowOf(gallery).querySelector(".viewer__caption-text");
const toggle = (gallery) => shadowOf(gallery).querySelector(".viewer__caption-toggle");
const previous = (gallery) => shadowOf(gallery).querySelector(".viewer__previous");
const next = (gallery) => shadowOf(gallery).querySelector(".viewer__next");
const closed = (el) => new Promise((resolve) => el.addEventListener("close", resolve, { once: true }));
const key = (target, name) => target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, composed: true }));

const pixel = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
const wide = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="400"/>');
const long = "A long caption. ".repeat(20);
const markup = (attrs = "", extra = "") => `
	<ycl-image-gallery label="Campus photos" ${attrs}>
		<ycl-image><img src="${pixel}" alt="Quad"></ycl-image>
		<ycl-image-block><ycl-image><img src="${pixel}" alt="Library"></ycl-image><span slot="caption">Sterling</span></ycl-image-block>
		<ycl-image><img src="${pixel}" alt="Gate"></ycl-image>${extra}
	</ycl-image-gallery>`;

const rich = (extra = "") => `
	<ycl-image-gallery label="Rich" interactive>
		<ycl-image-block><ycl-image><img src="${pixel}" alt="Library"></ycl-image><span slot="caption-heading" id="sterling">Sterling Library</span><span slot="caption">Open <a href="https://example.com">late</a>, <strong>bold</strong>, <div>inner text</div><script>window.x = 1</script>${extra}</span></ycl-image-block>
		<ycl-image-block><ycl-image><img src="${pixel}" alt="Gate"></ycl-image><span slot="caption-heading">No id</span></ycl-image-block>
		<ycl-image><img src="${pixel}" alt="Quad"></ycl-image>
	</ycl-image-gallery>`;

describe("ycl-image-gallery", () => {
	it("lists each child in its own named list item", () => {
		const gallery = mount(markup());
		const list = shadowOf(gallery).querySelector("ul");
		expect(list.getAttribute("aria-label")).toBe("Campus photos");
		expect(items(gallery)).toHaveLength(3);
		expect(items(gallery).map((li) => li.querySelector("slot").assignedElements()[0])).toEqual([...gallery.children]);
	});

	it("has no buttons or viewer unless interactive", () => {
		const gallery = mount(markup());
		expect(triggers(gallery)).toHaveLength(0);
		expect(modal(gallery)).toBeNull();
	});

	it("rebuilds when children are added", async () => {
		const gallery = mount(markup());
		gallery.append(document.createElement("ycl-image"));
		await settle();
		expect(items(gallery)).toHaveLength(4);
	});

	it("has no columns setting: width alone sets the columns", () => {
		expect(ImageGallery.observedAttributes).not.toContain("columns");
		expect(ImageGallery.observedAttributes).toContain("narrow");
	});

	it("lays out 2, 3 or 4 columns by width, and always 2 when narrow", () => {
		const tracks = (gallery) => getComputedStyle(shadowOf(gallery).querySelector("ul")).gridTemplateColumns.split(" ").length;
		const wide = atLeast(992) ? 4 : atLeast(768) ? 3 : 2;
		const gallery = mount(markup());
		expect(tracks(gallery)).toBe(wide);
		gallery.toggleAttribute("narrow", true);
		expect(tracks(gallery)).toBe(2);
		gallery.toggleAttribute("narrow", false);
		expect(tracks(gallery)).toBe(wide);
	});

	it("hides captions under the thumbnails", () => {
		const gallery = mount(markup());
		expect(getComputedStyle(gallery.children[1]).getPropertyValue("--image-block-caption-display").trim()).toBe("none");
	});

	describe("heading", () => {
		const heading = (gallery) => shadowOf(gallery).querySelector("ycl-heading");

		// A test cannot resize the viewport inside a closed shadow root, so the rules are read from the source.
		it("leaves 64px under the heading from 992px up and 40px below it", () => {
			expect(componentStyles).toMatch(/\.gallery__heading\s*\{[^}]*margin-bottom: (?:var\(--size-spacing-10\)|4rem|64px)/);
			expect(componentStyles).toMatch(/@media \(max-width: 991\.95px\)\s*\{\s*\.gallery__heading\s*\{[^}]*margin-bottom: (?:var\(--size-spacing-8\)|2\.5rem|40px)/);
		});

		it("keeps the viewer's phone layout at 47.99rem, apart from the heading gap", () => {
			expect(componentStyles).toMatch(/@media \(max-width: 47\.99rem\)\s*\{\s*\.viewer\[open\]/);
			expect(componentStyles).not.toMatch(/@media \(max-width: 991\.95px\)\s*\{\s*\.viewer\[open\]/);
		});

		it("shows no heading unless one is set", () => {
			expect(heading(mount(markup()))).toBeNull();
		});

		it("shows the heading above the grid at the chosen level", async () => {
			const gallery = mount(markup('heading="Around campus" heading-level="3"'));
			const el = heading(gallery);
			expect(el.textContent).toBe("Around campus");
			expect(el.getAttribute("level")).toBe("3");
			expect(el.nextElementSibling.localName).toBe("ul");
		});

		it("defaults to level 2 and follows attribute changes", async () => {
			const gallery = mount(markup('heading="Around campus"'));
			expect(heading(gallery).getAttribute("level")).toBe("2");
			gallery.setAttribute("heading", "New title");
			gallery.setAttribute("heading-level", "4");
			expect(heading(gallery).textContent).toBe("New title");
			expect(heading(gallery).getAttribute("level")).toBe("4");
			gallery.removeAttribute("heading");
			expect(heading(gallery)).toBeNull();
		});

		it("names the viewer after the heading, else Image viewer", async () => {
			const gallery = mount(markup('interactive heading="Around campus"'));
			expect(modal(gallery).getAttribute("aria-label")).toBe("Around campus");
			gallery.setAttribute("heading", "Renamed");
			expect(modal(gallery).getAttribute("aria-label")).toBe("Renamed");
			gallery.removeAttribute("heading");
			expect(modal(gallery).getAttribute("aria-label")).toBe("Image viewer");
		});

		it("treats a blank heading as none and falls back to level 2 for a bad level", () => {
			expect(heading(mount(markup('heading="   "')))).toBeNull();
			const gallery = mount(markup('heading="Around campus" heading-level="9"'));
			expect(getComputedStyle(heading(gallery)).display).toBe("block");
			expect(heading(gallery).getAttribute("level")).toBe("2");
			gallery.setAttribute("heading-level", "h3");
			expect(heading(gallery).getAttribute("level")).toBe("2");
			gallery.setAttribute("heading-level", "6");
			expect(heading(gallery).getAttribute("level")).toBe("6");
		});

		it("does not restyle a plain ycl-heading elsewhere on the page", () => {
			const plain = document.createElement("ycl-heading");
			plain.textContent = "Plain";
			document.body.append(plain);
			const before = getComputedStyle(plain).marginBottom;
			// base.css imports this file into the page stylesheet, so load it there too.
			const page = document.createElement("style");
			page.textContent = componentStyles;
			document.head.append(page);
			mount(markup('heading="Around campus"'));
			expect(getComputedStyle(plain).marginBottom).toBe(before);
			page.remove();
			plain.remove();
		});

		it("names a viewer built after the heading was set", async () => {
			const gallery = mount(markup('heading="Around campus"'));
			gallery.setAttribute("interactive", "");
			expect(modal(gallery).getAttribute("aria-label")).toBe("Around campus");
		});
	});

	describe("interactive", () => {
		it("wraps each item in a button that opens a viewer dialog", () => {
			const gallery = mount(markup("interactive"));
			expect(triggers(gallery)).toHaveLength(3);
			expect(triggers(gallery).every((b) => b.getAttribute("aria-haspopup") === "dialog")).toBe(true);
			expect(modal(gallery).open).toBe(false);
		});

		it("shows a decorative expand icon on each thumbnail and none without interactive", () => {
			const gallery = mount(markup("interactive"));
			for (const trigger of triggers(gallery)) {
				const icon = trigger.querySelector(".gallery__expand");
				expect(icon).not.toBeNull();
				expect(icon.getAttribute("aria-hidden")).toBe("true");
			}
			expect(triggers(gallery)[0].textContent.trim()).toBe("");
			expect(shadowOf(mount(markup())).querySelectorAll(".gallery__expand")).toHaveLength(0);
		});

		it("uses the arrows icon, gray on a white circle", () => {
			const icon = triggers(mount(markup("interactive")))[0].querySelector(".gallery__expand");
			const arrows = new DOMParser().parseFromString(iconSvg("maximize"), "image/svg+xml").querySelector("path");
			expect(arrows).not.toBeNull();
			expect(icon.querySelector("path").getAttribute("d")).toBe(arrows.getAttribute("d"));
			expect(componentStyles).toMatch(/\.gallery__expand\s*\{[^}]*background-color: (?:var\(--color-basic-white\)|hsl\(0, 0%, 100%\))/);
			expect(componentStyles).toMatch(/\.gallery__expand\s*\{[^}]*fill: (?:var\(--color-gray-|hsl\()/);
		});

		it("dims the photo by about 20%", () => {
			expect(componentStyles).toMatch(/\.gallery__trigger::after\s*\{[^}]*background-color: rgb\(0 0 0 \/ 20%\)/);
		});

		it("dims the photo on keyboard focus, and not otherwise", async () => {
			const gallery = mount(markup("interactive"));
			const trigger = triggers(gallery)[0];
			const dim = () => Number(getComputedStyle(trigger, "::after").opacity);
			expect(dim()).toBe(0);
			await userEvent.tab();
			expect(trigger.matches(":focus-visible")).toBe(true);
			await vi.waitFor(() => expect(dim()).toBe(1));
		});

		// A test cannot force :hover into a closed shadow root, so the rule is read from the source.
		it("dims the photo on hover as well", () => {
			expect(componentStyles).toMatch(/\.gallery__trigger:hover::after,\s*\.gallery__trigger:focus-visible::after\s*\{\s*opacity: 1;/);
		});

		it("keeps the focus outline outside the dimmed photo", async () => {
			const gallery = mount(markup("interactive"));
			const trigger = triggers(gallery)[0];
			await userEvent.tab();
			expect(trigger.matches(":focus-visible")).toBe(true);
			expect(getComputedStyle(trigger).outlineStyle).toBe("solid");
		});

		it("keeps the open viewer in step when the children change", async () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[2].click();
			expect(pager(gallery)).toBe("3 / 3");
			gallery.children[2].remove();
			await settle();
			expect(modal(gallery).open).toBe(true);
			expect(pager(gallery)).toBe("2 / 2");
			expect(viewerImage(gallery).getAttribute("alt")).not.toBe("Gate");
		});

		it("closes the open viewer when every child is removed", async () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[0].click();
			const done = closed(modal(gallery));
			gallery.replaceChildren();
			await done;
			expect(modal(gallery).open).toBe(false);
			expect(document.body.style.overflow).toBe("");
		});

		it("gives the page its scroll back when the gallery leaves the page while open", () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[0].click();
			expect(document.body.style.overflow).toBe("hidden");
			gallery.remove();
			expect(document.body.style.overflow).toBe("");
		});

		it("gives the page its scroll back when interactive is removed while open", () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[0].click();
			gallery.removeAttribute("interactive");
			expect(document.body.style.overflow).toBe("");
		});

		it("opens when the image itself is clicked, as a mouse does", () => {
			const gallery = mount(markup("interactive"));
			gallery.children[1].querySelector("img").dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
			expect(modal(gallery).open).toBe(true);
			expect(pager(gallery)).toBe("2 / 3");
		});

		it("is a full-screen dark viewer", () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[0].click();
			const style = getComputedStyle(modal(gallery));
			expect(style.width).toBe(`${window.innerWidth}px`);
			expect(style.height).toBe(`${window.innerHeight}px`);
			expect(style.backgroundColor).not.toBe("rgb(255, 255, 255)");
			const [r, g, b] = style.backgroundColor.match(/\d+/g).map(Number);
			expect(r + g + b).toBeLessThan(150);
		});

		it("opens the clicked image in the viewer with its numbered pager and caption", () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[1].click();
			expect(viewerImage(gallery).alt).toBe("Library");
			expect(pager(gallery)).toBe("2 / 3");
			expect(caption(gallery).textContent).toBe("Sterling");
			expect(shadowOf(gallery).querySelectorAll(".viewer__stage [slot=caption]")).toHaveLength(0);
		});

		it("shows no caption area for an image without one", () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[0].click();
			expect(shadowOf(gallery).querySelector(".viewer__caption").hidden).toBe(true);
		});

		it("shows a caption heading as an h2 with its id and tabindex", () => {
			const gallery = mount(rich());
			triggers(gallery)[0].click();
			const heading = shadowOf(gallery).querySelector(".viewer__caption h2");
			expect(heading.textContent).toBe("Sterling Library");
			expect(heading.id).toBe("sterling");
			expect(heading.getAttribute("tabindex")).toBe("-1");
			expect(shadowOf(gallery).querySelectorAll(".viewer__stage [slot=caption-heading]")).toHaveLength(0);
		});

		it("copies caption markup, keeping links and formatting", () => {
			const gallery = mount(rich());
			triggers(gallery)[0].click();
			const link = caption(gallery).querySelector("a");
			expect(link.getAttribute("href")).toBe("https://example.com");
			expect(caption(gallery).querySelector("strong").textContent).toBe("bold");
			expect(caption(gallery).querySelector("script")).toBeNull();
			expect(caption(gallery).querySelector("div")).toBeNull();
			expect(caption(gallery).textContent).toContain("inner text");
		});

		it("sets no id on the heading when the author gives none, and shows nothing for a bare photo", () => {
			const gallery = mount(rich());
			triggers(gallery)[1].click();
			const heading = shadowOf(gallery).querySelector(".viewer__caption h2");
			expect(heading.textContent).toBe("No id");
			expect(heading.hasAttribute("id")).toBe(false);
			triggers(gallery)[2].click();
			expect(shadowOf(gallery).querySelector(".viewer__caption").hidden).toBe(true);
			expect(shadowOf(gallery).querySelector(".viewer__caption h2")).toBeNull();
		});

		it("keeps Show more working when the caption has a heading and links", () => {
			const gallery = mount(rich(long));
			triggers(gallery)[0].click();
			expect(toggle(gallery).hidden).toBe(false);
			toggle(gallery).click();
			expect(caption(gallery).classList.contains("is-expanded")).toBe(true);
			expect(shadowOf(gallery).querySelector(".viewer__caption h2")).not.toBeNull();
		});

		it("expands a collapsed caption when keyboard focus reaches a link in it", async () => {
			const gallery = mount(rich(long));
			triggers(gallery)[0].click();
			expect(caption(gallery).classList.contains("is-expanded")).toBe(false);
			const link = caption(gallery).querySelector("a");
			for (let i = 0; i < 10 && shadowOf(gallery).activeElement !== link; i++) await userEvent.keyboard("{Tab}");
			expect(shadowOf(gallery).activeElement).toBe(link);
			expect(caption(gallery).classList.contains("is-expanded")).toBe(true);
			expect(toggle(gallery).getAttribute("aria-expanded")).toBe("true");
			expect(toggle(gallery).textContent).toBe("Show less");
		});

		it("leaves a collapsed caption alone when a mouse click focuses a link in it", () => {
			const gallery = mount(rich(long));
			triggers(gallery)[0].click();
			const link = caption(gallery).querySelector("a");
			// What a mouse press does: focus the link without the keyboard focus ring.
			link.focus({ focusVisible: false });
			expect(link.matches(":focus-visible")).toBe(false);
			expect(caption(gallery).classList.contains("is-expanded")).toBe(false);
		});

		it("keeps focus in the viewer when the photo changes while a caption link has focus", () => {
			const gallery = mount(rich());
			triggers(gallery)[0].click();
			caption(gallery).querySelector("a").focus();
			key(caption(gallery).querySelector("a"), "ArrowRight");
			expect(shadowOf(gallery).activeElement).toBe(next(gallery));
			key(next(gallery), "ArrowRight");
			expect(pager(gallery)).toBe("3 / 3");
			expect(shadowOf(gallery).activeElement).toBe(next(gallery));
		});

		it("keeps focus in the viewer when the photo changes while the caption heading has focus", () => {
			const gallery = mount(rich());
			triggers(gallery)[0].click();
			const heading = shadowOf(gallery).querySelector(".viewer__caption-heading h2");
			heading.focus();
			expect(shadowOf(gallery).activeElement).toBe(heading);
			key(heading, "ArrowRight");
			expect(shadowOf(gallery).activeElement).toBe(next(gallery));
			key(next(gallery), "ArrowRight");
			expect(pager(gallery)).toBe("3 / 3");
		});

		it("wraps around at both ends", () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[2].click();
			expect(next(gallery).hasAttribute("disabled")).toBe(false);
			next(gallery).click();
			expect(viewerImage(gallery).alt).toBe("Quad");
			expect(pager(gallery)).toBe("1 / 3");
			expect(previous(gallery).hasAttribute("disabled")).toBe(false);
			previous(gallery).click();
			expect(viewerImage(gallery).alt).toBe("Gate");
			expect(pager(gallery)).toBe("3 / 3");
		});

		it("steps with the arrow keys, wrapping", () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[2].click();
			key(modal(gallery), "ArrowRight");
			expect(viewerImage(gallery).alt).toBe("Quad");
			key(modal(gallery), "ArrowLeft");
			expect(viewerImage(gallery).alt).toBe("Gate");
		});

		it("steps with the arrow keys while the close button has focus", () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[0].click();
			key(shadowOf(gallery).querySelector(".viewer__close"), "ArrowRight");
			expect(viewerImage(gallery).alt).toBe("Library");
		});

		it("trims a long caption and expands it with a toggle", () => {
			const gallery = mount(markup("interactive").replace("Sterling", long));
			triggers(gallery)[1].click();
			expect(toggle(gallery).hidden).toBe(false);
			expect(toggle(gallery).getAttribute("aria-expanded")).toBe("false");
			expect(caption(gallery).classList.contains("is-expanded")).toBe(false);
			toggle(gallery).click();
			expect(toggle(gallery).getAttribute("aria-expanded")).toBe("true");
			expect(caption(gallery).classList.contains("is-expanded")).toBe(true);
		});

		it("offers no toggle for a short caption", () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[1].click();
			expect(toggle(gallery).hidden).toBe(true);
			expect(getComputedStyle(toggle(gallery)).display).toBe("none");
		});

		it("shows the toggle exactly when the two-line clamp hides text", () => {
			// Mid-length: whether it is cut depends on the viewer's width, so compare with what is measured.
			const mid = "A caption of middling length that may or may not wrap past two lines. ".repeat(2);
			const gallery = mount(markup("interactive").replace("Sterling", mid));
			triggers(gallery)[1].click();
			const cut = caption(gallery).scrollHeight > caption(gallery).clientHeight;
			expect(toggle(gallery).hidden).toBe(!cut);
		});

		it("shows no toggle for a caption that fits in two lines, even over 120 characters", async () => {
			const gallery = mount(markup("interactive").replace("Sterling", "W ".repeat(61)));
			triggers(gallery)[1].click();
			modal(gallery).style.width = "2000px";
			await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			expect(caption(gallery).scrollHeight).toBeLessThanOrEqual(caption(gallery).clientHeight);
			expect(toggle(gallery).hidden).toBe(true);
		});

		it("fits a photo of any shape inside the stage", async () => {
			const tall = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="3000"/>');
			const gallery = mount(markup("interactive", `<ycl-image><img src="${tall}" alt="Tall"></ycl-image><ycl-image><img src="${wide}" alt="Wide"></ycl-image>`));
			triggers(gallery)[3].click();
			for (const alt of ["Tall", "Wide"]) {
				while (viewerImage(gallery).alt !== alt) next(gallery).click();
				await settle();
				const box = viewerImage(gallery).getBoundingClientRect();
				const area = stage(gallery).getBoundingClientRect();
				expect(box.height).toBeLessThanOrEqual(area.height + 1);
				expect(box.width).toBeLessThanOrEqual(area.width + 1);
			}
		});

		it("centers a captioned photo in the stage", async () => {
			const gallery = mount(markup("interactive").replace(`src="${pixel}" alt="Library"`, `src="${wide}" alt="Library"`));
			triggers(gallery)[1].click();
			await settle();
			const box = viewerImage(gallery).getBoundingClientRect();
			const area = stage(gallery).getBoundingClientRect();
			expect(offCenter(box, area)).toBeLessThanOrEqual(1);
		});

		it("centers a captioned photo when the stage is wider than the Image Block content width", async () => {
			const shapes = {
				wide: '<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="400"/>',
				tall: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="3000"/>',
				small: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"/>',
			};
			for (const svg of Object.values(shapes)) {
				const src = "data:image/svg+xml," + encodeURIComponent(svg);
				const gallery = mount(markup("interactive").replace(`src="${pixel}" alt="Library"`, `src="${src}" alt="Library"`));
				triggers(gallery)[1].click();
				modal(gallery).style.width = "1440px";
				await settle();
				const box = viewerImage(gallery).getBoundingClientRect();
				const area = stage(gallery).getBoundingClientRect();
				expect(area.width).toBeGreaterThan(900);
				expect(offCenter(box, area)).toBeLessThanOrEqual(1);
			}
		});

		it("centers a left-aligned Image Block on a stage wider than the content width, as wide as other items", async () => {
			const openBlock = async (alignment) => {
				const gallery = mount(markup("interactive").replace(`src="${pixel}" alt="Library"`, `src="${wide}" alt="Library"`));
				if (alignment) gallery.querySelector("ycl-image-block").setAttribute("alignment", alignment);
				modal(gallery).style.width = "1440px";
				triggers(gallery)[1].click();
				await settle();
				return {
					box: viewerImage(gallery).getBoundingClientRect(),
					area: stage(gallery).getBoundingClientRect(),
				};
			};
			const left = await openBlock("left");
			const plain = await openBlock();
			expect(left.area.width).toBeGreaterThan(900);
			expect(offCenter(left.box, left.area)).toBeLessThanOrEqual(1);
			expect(Math.abs(left.box.width - plain.box.width)).toBeLessThanOrEqual(1);
		});

		it("collapses the caption again on the next image", () => {
			const gallery = mount(markup("interactive").replace("Sterling", long));
			triggers(gallery)[1].click();
			toggle(gallery).click();
			next(gallery).click();
			previous(gallery).click();
			expect(toggle(gallery).getAttribute("aria-expanded")).toBe("false");
		});

		it("announces the position change politely", () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[0].click();
			expect(shadowOf(gallery).querySelector(".viewer__pager").getAttribute("aria-live")).toBe("polite");
		});

		it("announces the alt text of the image now showing", () => {
			const gallery = mount(markup("interactive"));
			const announce = () => shadowOf(gallery).querySelector(".viewer__announce");
			triggers(gallery)[0].click();
			expect(announce().getAttribute("aria-live")).toBe("polite");
			expect(announce().textContent).toBe("Quad");
			next(gallery).click();
			expect(announce().textContent).toBe("Library");
		});

		it("returns focus to the image that was opened", async () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[2].focus();
			triggers(gallery)[2].click();
			const done = closed(modal(gallery));
			modal(gallery).close();
			await done;
			expect(shadowOf(gallery).activeElement).toBe(triggers(gallery)[2]);
		});

		it("clears the viewer image when closed so a hidden copy does not linger", async () => {
			const gallery = mount(markup("interactive"));
			triggers(gallery)[0].click();
			const done = closed(modal(gallery));
			modal(gallery).close();
			await done;
			expect(viewerImage(gallery)).toBeNull();
		});
	});

	describe("URL hash", () => {
		const two = (attrs = "interactive") => `
			<div>
				<ycl-image-gallery label="A" ${attrs}>
					<ycl-image-block><ycl-image><img src="${pixel}" alt="One"></ycl-image><span slot="caption-heading" id="one">One</span><span slot="caption">${long}</span></ycl-image-block>
					<ycl-image-block><ycl-image><img src="${pixel}" alt="Two"></ycl-image><span slot="caption-heading" id="two">Two</span></ycl-image-block>
				</ycl-image-gallery>
				<ycl-image-gallery label="B" interactive>
					<ycl-image-block><ycl-image><img src="${pixel}" alt="Three"></ycl-image><span slot="caption-heading" id="three">Three</span></ycl-image-block>
				</ycl-image-gallery>
			</div>`;
		const galleries = (root) => [...root.querySelectorAll("ycl-image-gallery")];
		const heading = (gallery) => shadowOf(gallery).querySelector(".viewer__caption-title");
		const reset = () => history.replaceState(null, "", location.pathname + location.search);
		const go = async (hash) => { location.hash = hash; await settle(); await settle(); };

		it("opens the viewer on the photo named by the hash at load", async () => {
			history.replaceState(null, "", "#two"); // no hashchange fires, so only the at-load check can open it
			const root = mount(two());
			await settle();
			const [a, b] = galleries(root);
			expect(modal(a).open).toBe(true);
			expect(pager(a)).toBe("2 / 2");
			expect(modal(b).open).toBe(false);
			reset();
		});

		it("does not reopen the viewer when the gallery is re-inserted with the hash still set", async () => {
			history.replaceState(null, "", "#two");
			const root = mount(two());
			await settle();
			const [a] = galleries(root);
			expect(modal(a).open).toBe(true);
			modal(a).close();
			a.remove();
			root.append(a);
			await settle();
			expect(modal(a).open).toBe(false);
			reset();
		});

		it("opens on a hash that arrives after load and switches photo if already open", async () => {
			const root = mount(two());
			const [a] = galleries(root);
			await go("one");
			expect(modal(a).open).toBe(true);
			expect(pager(a)).toBe("1 / 2");
			await go("two");
			expect(pager(a)).toBe("2 / 2");
			reset();
		});

		it("opens only the gallery that holds the heading", async () => {
			const root = mount(two());
			const [a, b] = galleries(root);
			await go("three");
			expect(modal(b).open).toBe(true);
			expect(modal(a).open).toBe(false);
			reset();
		});

		it("closes another gallery's open viewer before opening its own", async () => {
			document.body.style.overflow = "";
			const root = mount(two());
			const [a, b] = galleries(root);
			await go("one");
			expect(modal(a).open).toBe(true);
			await go("three");
			expect(modal(b).open).toBe(true);
			expect(modal(a).open).toBe(false);
			// Only one viewer holds the page's scroll lock, and closing it gives the page its scroll back.
			expect(document.body.style.overflow).toBe("hidden");
			const done = closed(modal(b));
			modal(b).close();
			await done;
			await settle();
			expect(modal(a).open).toBe(false);
			expect(document.body.style.overflow).toBe("");
			// Focus goes back to B's trigger, not to A's behind it.
			expect(shadowOf(b).activeElement).toBe(shadowOf(b).querySelector(".gallery__trigger"));
			expect(shadowOf(a).activeElement).toBeNull();
			reset();
		});

		it("keeps the page locked when a removed gallery's late close event follows another viewer opening", async () => {
			document.body.style.overflow = "";
			const root = mount(two());
			const [a, b] = galleries(root);
			await go("one");
			const done = closed(modal(a));
			a.remove(); // closes A's viewer; its close event fires a task later
			shadowOf(b).querySelector(".gallery__trigger").click();
			await done;
			expect(modal(b).open).toBe(true);
			expect(document.body.style.overflow).toBe("hidden");
			reset();
		});

		it("focuses the caption heading and opens the caption fully", async () => {
			const root = mount(two());
			const [a] = galleries(root);
			await go("one");
			expect(shadowOf(a).activeElement).toBe(heading(a));
			expect(caption(a).classList.contains("is-expanded")).toBe(true);
			reset();
		});

		it("scrolls the gallery into view first, without smooth scrolling for reduced motion", async () => {
			const root = mount(two());
			const [a] = galleries(root);
			const spy = vi.spyOn(a, "scrollIntoView");
			const reduce = vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true });
			await go("one");
			expect(spy).toHaveBeenCalledWith(expect.objectContaining({ behavior: "auto" }));
			reduce.mockRestore();
			await go("two");
			expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: "smooth" }));
			reset();
		});

		it("does nothing for an unknown id or an id outside any gallery", async () => {
			const root = mount(two() + `<p id="outside">x</p>`);
			const [a, b] = galleries(root);
			await go("nope");
			await go("outside");
			expect(modal(a).open).toBe(false);
			expect(modal(b).open).toBe(false);
			reset();
		});

		it("ignores the hash without interactive", async () => {
			const root = mount(two(""));
			const [a] = galleries(root);
			await go("one");
			expect(modal(a)).toBeNull();
			reset();
		});

		it("never writes or clears the hash", async () => {
			const root = mount(two());
			const [a] = galleries(root);
			await go("one");
			const done = closed(modal(a));
			modal(a).close();
			await done;
			expect(location.hash).toBe("#one");
			reset();
		});
	});
});
