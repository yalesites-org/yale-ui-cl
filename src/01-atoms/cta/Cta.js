import { baseSheet, componentSheet } from '../../styles/shadow.js';
import componentStyles from './cta.css?inline';
import * as Util from '../../utility.js';
const ctaTemplate = document.createElement('template');
// No whitespace around the <a>: the host is inline, so it would render as a stray space.
ctaTemplate.innerHTML = `<a class="cta" href="#"><slot>Default Link</slot></a>`;

const currentURL = window.location.origin;

/**
 * A call-to-action link styled as a button.
 * @attr {string} href - The link URL.
 * @attr {"filled"|"outline"} variant - Visual style. Without it the CTA is filled.
 * @attr {"1"|"2"|"4"} outline-weight - Border thickness of an outline CTA. Leave it off for the default 2px.
 * @attr {"none"|"rise"|"wipe"} animate - Hover animation. Leave it off for the default fade; none turns animation off.
 * @attr {"soft"|"pill"} radius - Corner rounding. Leave it off for square corners.
 * @slot - The link text.
 */
export class Cta extends HTMLElement { #shadow;
  static get observedAttributes() {
    return ["href", ...Util.ctaAttributes];
  }

  constructor() {
    super();
    this.#shadow = this.attachShadow({ mode: 'closed' });
	   this.#shadow.appendChild(document.importNode(ctaTemplate.content, true));
    this.#shadow.adoptedStyleSheets = [baseSheet, componentSheet(componentStyles, 'cta')];
	   this.link = this.#shadow.querySelector("a");
  }

  attributeChangedCallback(name, oldValue, newValue) {
    this.icon = this.#shadow.querySelector(".fa-icon");
	if (oldValue === newValue) return;
	if (name === "href") {
		if (newValue === null) this.link.removeAttribute("href");
		else this.link.href = newValue;
	}
	if (Util.ctaAttributes.includes(name)) Util.addVariant(Util.ctaVariants(this), this.link, "cta");
  Util.updateLinkIcon(this.icon, this.link, currentURL);
  }
  
  get href() { return this.getAttribute("href"); }
  
  set href(value) {
    if (value === null) this.removeAttribute("href");
    else this.setAttribute("href", value);
  }
}

 
if (!customElements.get("ycl-cta-link")) customElements.define("ycl-cta-link", Cta);
