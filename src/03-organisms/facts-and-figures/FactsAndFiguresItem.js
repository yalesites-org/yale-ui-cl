import { baseSheet, componentSheet } from "../../styles/shadow.js";
import componentStyles from "./facts-and-figures-item.css?inline";
import { watchSlot } from "../../utility.js";

const factsAndFiguresItemTemplate = document.createElement("template");
factsAndFiguresItemTemplate.innerHTML = `
	<div class="facts-and-figures-item">
		<div class="facts-and-figures-item__inner">
			<div class="facts-and-figures-item__icon"><slot name="icon"></slot></div>
			<div class="facts-and-figures-item__stat"><slot name="stat"></slot></div>
			<div class="facts-and-figures-item__content"><slot></slot></div>
		</div>
	</div>
`;

/**
 * A statistic with supporting text and an optional icon. Place several in a ycl-facts-and-figures group.
 * @attr {"default"|"primary"|"secondary"|"tertiary"|"accent-1"|"accent-2"} theme - Color option, from the page palette. Defaults to primary. Ignored inside a ycl-facts-and-figures group, which colors its stats.
 * @attr {"center"|"left"} alignment - Text alignment. Defaults to center.
 * @attr {"basic"|"plain"} presentation - basic draws a rule above the statistic. Defaults to basic.
 * @attr {boolean} padded - Adds horizontal padding to a stat with no background (theme default, or inside a group).
 * @slot icon - A decorative icon, such as a ycl-icon.
 * @slot stat - The statistic.
 * @slot - Supporting text.
 */
export class FactsAndFiguresItem extends HTMLElement {
	#shadow;

	constructor() {
		super();
		this.#shadow = this.attachShadow({ mode: "closed" });
		this.#shadow.adoptedStyleSheets = [baseSheet, componentSheet(componentStyles, "facts-and-figures-item")];
		this.#shadow.appendChild(document.importNode(factsAndFiguresItemTemplate.content, true));

		this.#shadow.querySelectorAll("slot").forEach((slot) => {
			watchSlot(slot, (filled) => { slot.parentElement.hidden = !filled; });
		});
	}

	get theme() { return this.getAttribute("theme") ?? "primary"; }
	set theme(value) { this.setAttribute("theme", value); }

	get alignment() { return this.getAttribute("alignment") ?? "center"; }
	set alignment(value) { this.setAttribute("alignment", value); }
}

if (!customElements.get("ycl-facts-and-figures-item")) customElements.define("ycl-facts-and-figures-item", FactsAndFiguresItem);
