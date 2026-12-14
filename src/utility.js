export function addVariant(classNames, componentObject, componentName) {
	// Clear previous variants so a changed or removed class doesn't leave stale modifiers behind
	[...componentObject.classList]
		.filter((c) => c.startsWith(componentName + "--"))
		.forEach((c) => componentObject.classList.remove(c));
	let variants = (classNames ?? "").split(/\s+/).filter(Boolean);
	variants.forEach((c) => {componentObject.classList.add(componentName + "--" + c)});
};

// Gives a host its default role as a role attribute, where axe can see it (a role set only through
// ElementInternals is invisible to the a11y checks). A role the author set is left alone. Call it
// from connectedCallback or later: a constructor may not add attributes.
export function setHostRole(host, role) {
	if (!host.hasAttribute("role")) host.setAttribute("role", role);
}

// Whether a slot has real content. Flattened, so a slot forwarded from a wrapping component counts
// only for what it carries, and whitespace-only text (template formatting) doesn't count. A slot's
// own fallback children don't count either: flattening an unassigned slot would return them.
export function slotHasContent(slot) {
	return assignedContent(slot).some(
		(node) => node.nodeType === Node.ELEMENT_NODE || node.textContent.trim() !== ""
	);
}

// The flattened nodes assigned to a slot, or none when nothing is assigned (flattening an
// unassigned slot would return its fallback children).
function assignedContent(slot) {
	return slot.assignedNodes().length === 0 ? [] : slot.assignedNodes({ flatten: true });
}

const MEDIA = "img, svg, picture";

// Stricter than slotHasContent, for parts that should hide when a CMS template prints an empty
// wrapper: an element counts only when it has text or is or holds media (img, svg, picture).
export function slotHasVisibleContent(slot) {
	return assignedContent(slot).some((node) =>
		node.textContent.trim() !== ""
		|| (node.nodeType === Node.ELEMENT_NODE && (node.matches(MEDIA) || node.querySelector(MEDIA) !== null))
	);
}

// Runs onChange(filled) now and whenever the slot gains or loses content, so empty optional parts
// can be hidden instead of leaving stray spacing.
export function watchSlot(slot, onChange) {
	const update = () => onChange(slotHasContent(slot));
	slot.addEventListener("slotchange", update);
	update();
}

// Hides an optional part (the slot's parent by default) whenever its slot has no content.
export function hideWhenEmpty(slot, wrapper = slot.parentElement) {
	watchSlot(slot, (filled) => { wrapper.hidden = !filled; });
}

// CTA options shared by ycl-cta-link and ycl-button. Each maps to a cta.css modifier:
// variant="outline" -> cta--outline, outline-weight="4" -> cta--outline-weight-4,
// animate="wipe" -> cta--animate-wipe, radius="pill" -> cta--radius-pill. Values cta.css doesn't
// define add no modifier, so an unknown variant falls back to the filled default and an unknown
// weight to the 2px border. Fade is the default animation, so it needs no attribute.
export const ctaAttributes = ["variant", "outline-weight", "animate", "radius"];

const ctaVariantValues = ["filled", "outline"];
const ctaOutlineWeights = ["1", "2", "4"];

export function ctaVariants(host) {
	const modifier = (name, prefix = "", allowed = null) => {
		const value = host.getAttribute(name);
		if (!value || (allowed && !allowed.includes(value))) return null;
		return prefix + value;
	};
	return [
		modifier("variant", "", ctaVariantValues),
		modifier("outline-weight", "outline-weight-", ctaOutlineWeights),
		modifier("animate", "animate-"),
		modifier("radius", "radius-"),
	]
		.filter(Boolean)
		.join(" ");
}

// A group option copied onto a group's items (ycl-tiles, ycl-facts-and-figures). A null value
// removes it from the items. Unchanged items are skipped so they don't rerun attributeChangedCallback.
export function forwardAttribute(targets, name, value) {
	targets.forEach((target) => {
		if (target.getAttribute(name) === value) return;
		if (value === null) target.removeAttribute(name);
		else target.setAttribute(name, value);
	});
}

// Copies each of the named options the host has onto its items.
export function forwardAttributes(host, names, targets) {
	names.forEach((name) => {
		if (host.hasAttribute(name)) forwardAttribute(targets, name, host.getAttribute(name));
	});
}

// Lists each node in its own <li> in a manual-slotAssignment shadow root, so assistive tech gets
// real list markup (a named slot can only project into one place).
export function slotEachInListItem(list, nodes, className) {
	const slots = nodes.map(() => document.createElement("slot"));
	list.replaceChildren(...slots.map((slot) => {
		const item = document.createElement("li");
		item.className = className;
		item.appendChild(slot);
		return item;
	}));
	// Assign once the slots are in the shadow root, rather than relying on assignment surviving insertion.
	slots.forEach((slot, i) => slot.assign(nodes[i]));
}

// Hides a wrapper in a manual-slotAssignment shadow root when there are no nodes for it, and assigns
// the nodes to its one slot otherwise. It always (re)assigns, so nodes that are gone drop out too.
export function assignOrHide(wrapper, nodes) {
	wrapper.hidden = nodes.length === 0;
	wrapper.querySelector("slot").assign(...nodes);
}

// The list form of assignOrHide: hides the list when there are no nodes, and otherwise gives each
// node its own list item (see slotEachInListItem).
export function listOrHide(list, nodes, className) {
	list.hidden = nodes.length === 0;
	slotEachInListItem(list, nodes, className);
}

export function createErrorIcon() {
		const errorIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		const errorIconPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
		errorIconPath.setAttribute("d", "M256 0C114.6 0 0 114.6 0 256s114.6 256 256 256s256-114.6 256-256S397.4 0 256 0zM256 464c-114.7 0-208-93.31-208-208S141.3 48 256 48s208 93.31 208 208S370.7 464 256 464zM256 304c13.25 0 24-10.75 24-24v-128C280 138.8 269.3 128 256 128S232 138.8 232 152v128C232 293.3 242.8 304 256 304zM256 337.1c-17.36 0-31.44 14.08-31.44 31.44C224.6 385.9 238.6 400 256 400s31.44-14.08 31.44-31.44C287.4 351.2 273.4 337.1 256 337.1z");
		errorIcon.appendChild(errorIconPath);
		errorIcon.setAttribute("viewBox", "0 0 512 512");
		errorIcon.classList.add("form-item__error_icon__icon");
		errorIcon.ariaHidden = true;
		return errorIcon;
};

export function createListDivider() {
	const listDivider = document.createElement("li");
        listDivider.classList.add("taxonomy-list__divider");
        listDivider.ariaHidden = true;
        listDivider.innerHTML = "|";
        return listDivider;
};



export function createIconSvg(icon, label) {
	const createdIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	const createdIconPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
	createdIcon.setAttribute("viewBox", "0 0 512 512");
	createdIcon.setAttribute("style", "padding-left: .2rem")
	createdIcon.classList.add("fa-icon");
	createdIcon.role = "img";
	createdIcon.ariaLabel = label;

	switch(icon) {
	case "circle-arrow-down":		
		createdIconPath.setAttribute("d", "M344 240h-56L287.1 152c0-13.25-10.75-24-24-24h-16C234.7 128 223.1 138.8 223.1 152L224 240h-56c-9.531 0-18.16 5.656-22 14.38C142.2 263.1 143.9 273.3 150.4 280.3l88.75 96C243.7 381.2 250.1 384 256.8 384c7.781-.3125 13.25-2.875 17.75-7.844l87.25-96c6.406-7.031 8.031-17.19 4.188-25.88S353.5 240 344 240zM256 0C114.6 0 0 114.6 0 256s114.6 256 256 256s256-114.6 256-256S397.4 0 256 0zM256 464c-114.7 0-208-93.31-208-208S141.3 48 256 48s208 93.31 208 208S370.7 464 256 464z");
		createdIcon.appendChild(createdIconPath);
		return createdIcon;
	case "arrow-up-right":
		createdIconPath.setAttribute("d", "M384 96c0-17.7-14.3-32-32-32L128 64c-17.7 0-32 14.3-32 32s14.3 32 32 32L274.7 128 9.4 393.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L320 173.3 320 320c0 17.7 14.3 32 32 32s32-14.3 32-32l0-224z");
		createdIcon.appendChild(createdIconPath);
		return createdIcon;
	case "fa-arrow-up-right-from-square":
		createdIconPath.setAttribute("d", "M320 0c-17.7 0-32 14.3-32 32s14.3 32 32 32l82.7 0-201.4 201.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L448 109.3 448 192c0 17.7 14.3 32 32 32s32-14.3 32-32l0-160c0-17.7-14.3-32-32-32L320 0zM80 96C35.8 96 0 131.8 0 176L0 432c0 44.2 35.8 80 80 80l256 0c44.2 0 80-35.8 80-80l0-80c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 80c0 8.8-7.2 16-16 16L80 448c-8.8 0-16-7.2-16-16l0-256c0-8.8 7.2-16 16-16l80 0c17.7 0 32-14.3 32-32s-14.3-32-32-32L80 96z");
		createdIcon.appendChild(createdIconPath);
		return createdIcon;
	}
}

// Wraps a link icon so it can't wrap onto a line of its own. A line can always break before an
// atomic inline like an <svg>, so the icon sits in a nowrap span behind a word joiner (U+2060),
// which forbids a break between the link's last word and the span. The joiner is hidden from
// assistive tech so the link's accessible name is unchanged.
export function linkIconWrapper(svg) {
	const wrapper = document.createElement("span");
	wrapper.classList.add("link-icon");
	wrapper.style.whiteSpace = "nowrap";
	const joiner = document.createElement("span");
	joiner.ariaHidden = "true";
	joiner.textContent = "\u2060";
	wrapper.append(joiner, svg);
	return wrapper;
}

// Removes a link's icon along with its .link-icon wrapper, plus any stray wrapper left in the link.
export function removeLinkIcon(icon, link) {
	if (icon) (icon.closest(".link-icon") ?? icon).remove();
	link.querySelectorAll(":scope > .link-icon").forEach((wrapper) => wrapper.remove());
}

export function updateLinkIcon(icon, link, currentURL) {
	// pathname excludes the query string and hash, so "file.pdf?x=1#page=2" still reads as "pdf"
	const extension = link.pathname.split(".").pop().toLowerCase();
	const downloadExts = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'csv', 'xml', 'rtf'];
	// mailto:, tel:, etc. have an origin of "null", so only http(s) links can be external
	const isWebLink = link.protocol === "http:" || link.protocol === "https:";

	removeLinkIcon(icon, link);

	let svg;
	if (isWebLink && downloadExts.includes(extension)) { // Download link
		svg = createIconSvg("circle-arrow-down", "(link is a download)");
	} else if (link.target === "_blank") { // New window link, external or not
		svg = createIconSvg("fa-arrow-up-right-from-square", "(opens in new window)");
	} else if (isWebLink && link.origin !== currentURL) { // External link
		svg = createIconSvg("arrow-up-right", "(link is external)");
	}
	if (svg) link.insertAdjacentElement("beforeend", linkIconWrapper(svg));
}
