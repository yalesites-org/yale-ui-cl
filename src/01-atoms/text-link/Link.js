import { baseSheet, componentSheet } from '../../styles/shadow.js';
import componentStyles from './link.css?inline';
import * as Util from '../../utility.js'
import { iconSvg } from '../icons/icons.js';

const linkTemplate = document.createElement('template');
// No whitespace around the <a>: the host is inline, so it would render as a stray space.
linkTemplate.innerHTML = `<a class="link" href="#" data-link-style="underline"><slot></slot></a>`;
// link-style values, as in the YaleSites text link; anything else falls back to underline.
const LINK_STYLES = ["underline", "no-underline", "no-animation"];
const currentURL = window.location.origin;

/**
 * An inline text link. Links to other sites get an external-link icon.
 * @attr {string} href - The link URL.
 * @attr {string} target - Where to open the link, as on `<a>`.
 * @slot - The link text.
 */
export class TextLink extends HTMLElement {
	#shadow;
	static get observedAttributes() {
		return ["href", "target", "link-style", "chevron"];
	}

	constructor() {
		super();
		this.#shadow = this.attachShadow({
			mode: 'closed'
		});
		this.#shadow.adoptedStyleSheets = [baseSheet, componentSheet(componentStyles, 'text-link')];
		this.#shadow.appendChild(document.importNode(linkTemplate.content, true));
		this.link = this.#shadow.querySelector("a");
		
	}

	attributeChangedCallback(name, oldValue, newValue) {
		if (oldValue === newValue) return;
		// A removed attribute arrives as null; the property setters would turn it into the string "null".
		if (name === "href" || name === "target") {
			if (newValue === null) this.link.removeAttribute(name);
			else this.link.setAttribute(name, newValue);
		}
		if (name === "link-style") this.link.dataset.linkStyle = this.linkStyle;
		this.#updateIcon();
	}

	// One icon at most. A chevron outranks the external/download/new-window icon, as it does in
	// the YaleSites link treatment, and is decorative: it adds nothing to the link's name.
	#updateIcon() {
		const icon = this.#shadow.querySelector(".fa-icon");
		if (this.chevron) {
			Util.removeLinkIcon(icon, this.link);
			this.link.insertAdjacentHTML("beforeend", iconSvg("angle-right", "fa-icon link__chevron"));
			// The same nowrap wrapper as the link-type icons, so the chevron never sits on a line alone.
			this.link.append(Util.linkIconWrapper(this.link.lastElementChild));
		} else {
			Util.updateLinkIcon(icon, this.link, currentURL);
		}
	}

	get href() {
		return this.getAttribute("href");
	}
	get target() {
		return this.getAttribute("target");
	}

	set href(value) {
		if (value == null) this.removeAttribute("href");
		else this.setAttribute("href", value);
	}
	set target(value) {
		if (value == null) this.removeAttribute("target");
		else this.setAttribute("target", value);
	}

	get linkStyle() {
		const style = this.getAttribute("link-style");
		return LINK_STYLES.includes(style) ? style : "underline";
	}
	set linkStyle(value) {
		this.setAttribute("link-style", value);
	}

	get chevron() {
		return this.hasAttribute("chevron");
	}
	set chevron(value) {
		if (value) this.setAttribute("chevron", "");
		else this.removeAttribute("chevron");
	}

}


if (!customElements.get("ycl-text-link")) customElements.define("ycl-text-link", TextLink);
