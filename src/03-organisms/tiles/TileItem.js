import { baseSheet, componentSheet } from "../../styles/shadow.js";
import componentStyles from "./tile-item.css?inline";
import { updateLinkIcon, watchSlot } from "../../utility.js";

// The Twig presentation styles (heading, icon, text-only) fall out of what's slotted: the icon
// and heading wrappers hide themselves when empty, and a presentation attribute shows only its
// area. With an href the content becomes a link whose ::after stretches over the tile, making the
// whole tile clickable.
const tileItemTemplate = document.createElement("template");
tileItemTemplate.innerHTML = `
	<div class="tile__item" data-component-has-image="false">
		<div class="tile__item__inner">
			<div class="tile__item__icon"><slot name="icon"></slot></div>
			<div class="tile__item__heading"><slot name="heading"></slot></div>
			<a class="tile__item__content"><slot></slot></a>
			<div class="tile__item__image"><slot name="image"></slot></div>
		</div>
	</div>
`;

/**
 * A colored tile with an icon or heading, text and optional image. With an href, the whole tile is a link.
 * Place tiles in a ycl-tiles group, which lays them out and sets alignment, vertical-alignment and presentation on every tile.
 * @attr {string} href - URL the tile links to.
 * @attr {"primary"|"secondary"|"tertiary"|"accent-1"|"accent-2"} theme - Color option, from the page palette. Defaults to primary.
 * @attr {"left"|"center"|"right"} alignment - Text alignment. Defaults to left.
 * @attr {"top"|"bottom"} vertical-alignment - Where the content sits. Defaults to bottom.
 * @attr {"heading"|"icon"|"text-only"} presentation - Shows only the heading, only the icon, or neither. Without it, each shows when its slot has content.
 * @attr {boolean} animated - Animates the tile on hover.
 * @slot icon - A decorative icon, such as a ycl-icon.
 * @slot heading - The heading.
 * @slot - The text.
 * @slot image - A background image.
 */
export class TileItem extends HTMLElement {
	#shadow;
	static get observedAttributes() {
		return ["href"];
	}

	constructor() {
		super();
		this.#shadow = this.attachShadow({ mode: "closed" });
		this.#shadow.adoptedStyleSheets = [baseSheet, componentSheet(componentStyles, "tile-item")];
		this.#shadow.appendChild(document.importNode(tileItemTemplate.content, true));
		this.tile = this.#shadow.querySelector(".tile__item");
		this.content = this.#shadow.querySelector(".tile__item__content");

		this.#shadow.querySelectorAll("slot").forEach((slot) => {
			watchSlot(slot, (filled) => {
				slot.parentElement.hidden = !filled;
				if (slot.name === "image") this.tile.dataset.componentHasImage = String(filled);
			});
		});
	}

	attributeChangedCallback(name, oldValue, newValue) {
		if (oldValue === newValue) return;
		if (name === "href") {
			// An <a> without href isn't a link, so the content renders as plain text.
			this.content.classList.toggle("tile__item__link", newValue !== null);
			if (newValue === null) this.content.removeAttribute("href");
			else this.content.setAttribute("href", newValue);
			// Same external/download/new-window icon as ycl-cta-link and ycl-text-link. Without an
			// href the old icon is just removed: the <a> isn't a web link, so none is added.
			updateLinkIcon(this.content.querySelector(".fa-icon"), this.content, window.location.origin);
		}
	}

	get href() { return this.getAttribute("href"); }
	set href(value) { this.setAttribute("href", value); }

	get presentation() { return this.getAttribute("presentation"); }
	set presentation(value) { this.setAttribute("presentation", value); }

	// Bottom unless the attribute is top, matching the CSS.
	get verticalAlignment() { return this.getAttribute("vertical-alignment") === "top" ? "top" : "bottom"; }
	set verticalAlignment(value) { this.setAttribute("vertical-alignment", value); }

	get theme() { return this.getAttribute("theme") ?? "primary"; }
	set theme(value) { this.setAttribute("theme", value); }

	get animated() { return this.hasAttribute("animated"); }
	set animated(value) {
		if (value) this.setAttribute("animated", "");
		else this.removeAttribute("animated");
	}
}

if (!customElements.get("ycl-tile-item")) customElements.define("ycl-tile-item", TileItem);
