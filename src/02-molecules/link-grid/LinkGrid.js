import { baseSheet, componentSheet } from "../../styles/shadow.js";
import { slotEachInListItem } from "../../utility.js";
import componentStyles from "./link-grid.css?inline";

const columns = ["one", "two", "three", "four"];

// Columns are built in #render(), straight after the heading, so only columns with links exist.
const linkGridTemplate = document.createElement("template");
linkGridTemplate.innerHTML = `
	<div class="link-grid">
		<div class="link-grid__inner">
			<div class="link-grid__heading" hidden><slot></slot></div>
		</div>
	</div>
`;

// Slots are assigned by hand so every slotted link can get its own <li>: named slots can only
// project into a single place, which would leave the links without real list markup.
/**
 * A heading over up to four columns of links. Each child goes to the column named by its slot attribute.
 * @attr {"primary"|"secondary"|"tertiary"|"accent-1"|"accent-2"} theme - Color option, from the page palette. Defaults to primary.
 * @attr {"default"|"all-strong-lines"|"all-light-lines"|"no-lines"} line-treatment - Lines between links.
 * @slot heading - The grid heading.
 * @slot heading-one - Heading of column one. Also heading-two, heading-three and heading-four.
 * @slot heading-two - Heading of column two.
 * @slot heading-three - Heading of column three.
 * @slot heading-four - Heading of column four.
 * @slot links-one - Links in column one; one element per link. Also links-two, links-three and links-four.
 * @slot links-two - Links in column two.
 * @slot links-three - Links in column three.
 * @slot links-four - Links in column four.
 */
export class LinkGrid extends HTMLElement {
	#shadow;
	#observer;

	constructor() {
		super();
		this.#shadow = this.attachShadow({ mode: "closed", slotAssignment: "manual" });
		this.#shadow.adoptedStyleSheets = [baseSheet, componentSheet(componentStyles, "link-grid")];
		this.#shadow.appendChild(document.importNode(linkGridTemplate.content, true));
		this.#observer = new MutationObserver((records) => {
			// Only direct children matter; changes inside a link (e.g. its text) don't need a re-render.
			if (records.some((r) => r.target === this || r.target.parentElement === this)) this.#render();
		});
	}

	connectedCallback() {
		this.#observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["slot"] });
		this.#render();
	}

	disconnectedCallback() {
		this.#observer.disconnect();
	}

	#render() {
		const children = [...this.children];
		const bySlot = (name) => children.filter((child) => child.slot === name);
		const inner = this.#shadow.querySelector(".link-grid__inner");

		const heading = inner.querySelector(".link-grid__heading");
		const headingNodes = bySlot("heading");
		heading.hidden = headingNodes.length === 0;
		heading.querySelector("slot").assign(...headingNodes);

		inner.querySelectorAll(".link-grid__column-wrapper").forEach((column) => column.remove());
		columns.forEach((column) => {
			const links = bySlot(`links-${column}`);
			if (!links.length) return;
			const columnHeading = bySlot(`heading-${column}`);

			const wrapper = document.createElement("div");
			wrapper.className = `link-grid__column-wrapper link-grid__column-wrapper--${column}`;
			let headingSlot;
			if (columnHeading.length) {
				const headingWrapper = document.createElement("div");
				headingWrapper.className = "link-grid__column-heading";
				headingSlot = headingWrapper.appendChild(document.createElement("slot"));
				wrapper.appendChild(headingWrapper);
				wrapper.classList.add("link-grid__column-wrapper--has-heading");
			}
			const list = document.createElement("ul");
			list.className = `link-grid__links-column link-grid__links-column--${column}`;
			wrapper.appendChild(list);
			inner.appendChild(wrapper);

			// Assign once the slots are in the shadow root, as slotEachInListItem does.
			headingSlot?.assign(...columnHeading);
			slotEachInListItem(list, links, "link-grid__list-item");
		});
	}
}

if (!customElements.get("ycl-link-grid")) customElements.define("ycl-link-grid", LinkGrid);
