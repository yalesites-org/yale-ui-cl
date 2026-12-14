import { describe, expect, it } from "vitest";
import { addVariant, assignOrHide, hideWhenEmpty, listOrHide, setHostRole, slotEachInListItem, slotHasContent, slotHasVisibleContent, updateLinkIcon, watchSlot } from "./utility.js";
import { mount, settle } from "../test/helpers.js";

describe("setHostRole", () => {
	it("sets the role attribute on the host", () => {
		const host = document.createElement("div");
		setHostRole(host, "region");
		expect(host.getAttribute("role")).toBe("region");
	});

	it("leaves a role the author set", () => {
		const host = document.createElement("div");
		host.setAttribute("role", "complementary");
		setHostRole(host, "region");
		expect(host.getAttribute("role")).toBe("complementary");
	});
});

describe("slotHasContent", () => {
	// A host whose open shadow root holds a named and a default slot, so tests can assign to either.
	const slotted = (html) => {
		const host = mount(`<div>${html}</div>`);
		host.attachShadow({ mode: "open" }).innerHTML = '<slot name="part"></slot><slot></slot>';
		return {
			named: host.shadowRoot.querySelector('slot[name="part"]'),
			unnamed: host.shadowRoot.querySelector("slot:not([name])"),
		};
	};

	it("is false with no assigned nodes", () => {
		expect(slotHasContent(slotted("").named)).toBe(false);
	});

	it("is false for whitespace-only text", () => {
		expect(slotHasContent(slotted("  \n\t ").unnamed)).toBe(false);
	});

	it("is true for real text", () => {
		expect(slotHasContent(slotted(" hello ").unnamed)).toBe(true);
	});

	it("is true for an element, even an empty one", () => {
		expect(slotHasContent(slotted('<span slot="part"></span>').named)).toBe(true);
	});

	// A component that wraps another and forwards its own slot into the inner one assigns a <slot>
	// element; only what that slot carries counts.
	const forwarded = (html) => {
		const outer = mount(`<div>${html}</div>`);
		const inner = document.createElement("div");
		inner.attachShadow({ mode: "open" }).innerHTML = '<slot name="part"></slot>';
		// inner's light DOM is outer's forwarding slot, assigned to inner's own "part" slot.
		inner.innerHTML = '<slot name="part" slot="part"></slot>';
		outer.attachShadow({ mode: "open" }).append(inner);
		return inner.shadowRoot.querySelector("slot");
	};

	it("is false for a forwarded slot with nothing in it", () => {
		expect(slotHasContent(forwarded(""))).toBe(false);
	});

	it("is true for a forwarded slot carrying content", () => {
		expect(slotHasContent(forwarded('<em slot="part">x</em>'))).toBe(true);
	});

	// Flattening an unassigned slot returns its fallback children, which are the component's own
	// default, not content the page provided.
	it("ignores a slot's own fallback content", () => {
		const host = mount("<div></div>");
		host.attachShadow({ mode: "open" }).innerHTML = "<slot>Copy</slot>";
		expect(slotHasContent(host.shadowRoot.querySelector("slot"))).toBe(false);
	});
});

describe("slotHasVisibleContent", () => {
	const slotted = (html) => {
		const host = mount(`<div>${html}</div>`);
		host.attachShadow({ mode: "open" }).innerHTML = "<slot></slot>";
		return host.shadowRoot.querySelector("slot");
	};

	it("is false with no assigned nodes or whitespace-only text", () => {
		expect(slotHasVisibleContent(slotted(""))).toBe(false);
		expect(slotHasVisibleContent(slotted("  \n\t "))).toBe(false);
	});

	it("is true for real text, bare or inside an element", () => {
		expect(slotHasVisibleContent(slotted(" hello "))).toBe(true);
		expect(slotHasVisibleContent(slotted("<span>hello</span>"))).toBe(true);
	});

	// Unlike slotHasContent: CMS templates often print a wrapper whose field is empty.
	it("is false for an element with no text", () => {
		expect(slotHasVisibleContent(slotted("<span></span>"))).toBe(false);
		expect(slotHasVisibleContent(slotted("<span> </span>"))).toBe(false);
	});

	it("is true for media, which has no text", () => {
		expect(slotHasVisibleContent(slotted('<img alt="">'))).toBe(true);
		expect(slotHasVisibleContent(slotted("<svg></svg>"))).toBe(true);
		expect(slotHasVisibleContent(slotted("<picture></picture>"))).toBe(true);
		expect(slotHasVisibleContent(slotted('<span><img alt=""></span>'))).toBe(true);
	});

	it("ignores a slot's own fallback content", () => {
		const host = mount("<div></div>");
		host.attachShadow({ mode: "open" }).innerHTML = "<slot>Copy</slot>";
		expect(slotHasVisibleContent(host.shadowRoot.querySelector("slot"))).toBe(false);
	});
});

describe("watchSlot", () => {
	it("reports the current state at once and again whenever the slot changes", async () => {
		const host = mount("<div></div>");
		host.attachShadow({ mode: "open" }).innerHTML = '<slot name="part"></slot>';
		const seen = [];
		watchSlot(host.shadowRoot.querySelector("slot"), (filled) => seen.push(filled));
		expect(seen).toEqual([false]);
		host.innerHTML = '<b slot="part">x</b>';
		await settle();
		expect(seen).toEqual([false, true]);
		host.innerHTML = "";
		await settle();
		expect(seen).toEqual([false, true, false]);
	});
});

describe("hideWhenEmpty", () => {
	// A host whose open shadow root wraps a named slot in a div, plus a separate element to hide.
	const wrapped = () => {
		const host = mount("<div></div>");
		host.attachShadow({ mode: "open" }).innerHTML = '<div class="wrapper"><slot name="part"></slot></div><p class="other"></p>';
		return { host, slot: host.shadowRoot.querySelector("slot"), other: host.shadowRoot.querySelector(".other") };
	};

	it("hides the slot's parent at once when the slot is empty, and toggles it as content comes and goes", async () => {
		const { host, slot } = wrapped();
		hideWhenEmpty(slot);
		expect(slot.parentElement.hidden).toBe(true);
		host.innerHTML = '<b slot="part">x</b>';
		await settle();
		expect(slot.parentElement.hidden).toBe(false);
		host.innerHTML = "";
		await settle();
		expect(slot.parentElement.hidden).toBe(true);
	});

	it("hides a given wrapper instead of the slot's parent", async () => {
		const { host, slot, other } = wrapped();
		hideWhenEmpty(slot, other);
		expect(other.hidden).toBe(true);
		expect(slot.parentElement.hidden).toBe(false);
		host.innerHTML = '<b slot="part">x</b>';
		await settle();
		expect(other.hidden).toBe(false);
	});

	it("treats whitespace-only text as empty", () => {
		const host = mount("<div>  \n  </div>");
		host.attachShadow({ mode: "open" }).innerHTML = "<div><slot></slot></div>";
		const slot = host.shadowRoot.querySelector("slot");
		hideWhenEmpty(slot);
		expect(slot.parentElement.hidden).toBe(true);
	});
});

describe("addVariant", () => {
	it("adds a BEM modifier per class name", () => {
		const element = document.createElement("a");
		addVariant("filled  radius-pill", element, "cta");
		expect([...element.classList]).toEqual(["cta--filled", "cta--radius-pill"]);
	});

	it("replaces previous modifiers but keeps other classes", () => {
		const element = document.createElement("a");
		element.className = "cta cta--filled";
		addVariant("outline", element, "cta");
		expect(element.className).toBe("cta cta--outline");
	});

	it("clears modifiers when given null", () => {
		const element = document.createElement("a");
		element.className = "cta cta--filled";
		addVariant(null, element, "cta");
		expect(element.className).toBe("cta");
	});
});

describe("updateLinkIcon", () => {
	const origin = "https://example.yale.edu";
	const linkTo = (href, target) => {
		const link = document.createElement("a");
		link.href = href;
		if (target) link.target = target;
		updateLinkIcon(null, link, origin);
		return link.querySelector(".fa-icon")?.ariaLabel ?? null;
	};

	it.each([
		["https://example.yale.edu/file.pdf?x=1#page=2", "(link is a download)"],
		["https://other.edu/page", "(link is external)"],
		["https://example.yale.edu/page", null],
		["mailto:someone@yale.edu", null],
	])("%s -> %s", (href, label) => {
		expect(linkTo(href)).toBe(label);
	});

	it("marks same-origin links that open a new window", () => {
		expect(linkTo("https://example.yale.edu/page", "_blank")).toBe("(opens in new window)");
	});

	it("marks external links that open a new window as opening a new window", () => {
		expect(linkTo("https://other.edu/page", "_blank")).toBe("(opens in new window)");
	});

	it("keeps the download icon on downloads that open a new window", () => {
		expect(linkTo("https://other.edu/file.pdf", "_blank")).toBe("(link is a download)");
	});

	it("keeps the icon on the same line as the last word", () => {
		const container = document.createElement("div");
		container.style.width = "0";
		const link = document.createElement("a");
		link.href = "https://other.edu/";
		link.textContent = "Alpha Beta";
		container.append(link);
		document.body.append(container);
		updateLinkIcon(null, link, origin);
		const range = document.createRange();
		range.setStart(link.firstChild, 6);
		range.setEnd(link.firstChild, 10);
		const word = range.getBoundingClientRect();
		const icon = link.querySelector(".fa-icon").getBoundingClientRect();
		expect(icon.top).toBeLessThan(word.bottom);
		expect(icon.bottom).toBeGreaterThan(word.top);
		// The text itself is untouched; only the hidden word joiner sits before the icon.
		expect(link.firstChild.data).toBe("Alpha Beta");
		expect(link.textContent).toBe("Alpha Beta\u2060");
		expect(link.querySelector("[aria-hidden]").textContent).toBe("\u2060");
		expect(link.querySelector(".fa-icon").closest("a")).toBe(link);
	});

	it("leaves one icon and no stray wrappers when run again", () => {
		const link = document.createElement("a");
		link.href = "https://other.edu/";
		link.textContent = "Out";
		for (let i = 0; i < 3; i++) updateLinkIcon(link.querySelector(".fa-icon"), link, origin);
		link.href = "https://example.yale.edu/page";
		updateLinkIcon(link.querySelector(".fa-icon"), link, origin);
		expect(link.children).toHaveLength(0);
		link.href = "https://other.edu/";
		updateLinkIcon(null, link, origin);
		expect(link.querySelectorAll(".fa-icon")).toHaveLength(1);
		expect(link.children).toHaveLength(1);
	});

	it("replaces the existing icon", () => {
		const link = document.createElement("a");
		link.href = "https://other.edu/";
		updateLinkIcon(null, link, origin);
		link.href = "https://example.yale.edu/report.docx";
		updateLinkIcon(link.querySelector(".fa-icon"), link, origin);
		expect(link.querySelectorAll(".fa-icon")).toHaveLength(1);
		expect(link.querySelector(".fa-icon").ariaLabel).toBe("(link is a download)");
	});
});

// A manual-assignment shadow root on a host holding `lightHtml`; returns the host and the root's first element.
const manualShadow = (lightHtml, shadowHtml) => {
	const host = mount(`<div>${lightHtml}</div>`);
	const shadow = host.attachShadow({ mode: "open", slotAssignment: "manual" });
	shadow.innerHTML = shadowHtml;
	return { host, root: shadow.firstElementChild };
};

describe("assignOrHide", () => {
	const setup = (html) => manualShadow(html, '<div class="wrapper"><slot></slot></div>');

	it("shows the wrapper and assigns the nodes to its slot", () => {
		const { host, root: wrapper } = setup("<span>a</span><span>b</span>");
		wrapper.hidden = true;
		assignOrHide(wrapper, [...host.children]);
		expect(wrapper.hidden).toBe(false);
		expect(wrapper.querySelector("slot").assignedNodes()).toEqual([...host.children]);
	});

	it("unassigns nodes that are gone and hides the wrapper again", () => {
		const { host, root: wrapper } = setup("<span>a</span>");
		assignOrHide(wrapper, [...host.children]);
		assignOrHide(wrapper, []);
		expect(wrapper.hidden).toBe(true);
		expect(wrapper.querySelector("slot").assignedNodes()).toEqual([]);
	});
});

describe("listOrHide", () => {
	const setup = (html) => manualShadow(html, '<ul class="list"></ul>');

	it("lists each node in its own list item", () => {
		const { host, root: list } = setup("<a>a</a><a>b</a>");
		listOrHide(list, [...host.children], "item");
		expect(list.hidden).toBe(false);
		expect([...list.children].map((li) => li.className)).toEqual(["item", "item"]);
		expect([...list.querySelectorAll("slot")].map((slot) => slot.assignedNodes()[0])).toEqual([...host.children]);
	});

	it("hides and empties the list when there are no nodes", () => {
		const { host, root: list } = setup("<a>a</a>");
		listOrHide(list, [...host.children], "item");
		listOrHide(list, [], "item");
		expect(list.hidden).toBe(true);
		expect(list.children).toHaveLength(0);
	});
});

describe("slotEachInListItem", () => {
	it("replaces the list with one classed item per node, each slotting its node", () => {
		const host = mount(`<div><a href="#a">A</a><a href="#b">B</a></div>`);
		const root = host.attachShadow({ mode: "open", slotAssignment: "manual" });
		const list = root.appendChild(document.createElement("ul"));
		list.append(document.createElement("li"));
		const nodes = [...host.children];
		slotEachInListItem(list, nodes, "thing__item");
		expect([...list.children].map((li) => li.className)).toEqual(["thing__item", "thing__item"]);
		expect([...list.children].map((li) => li.querySelector("slot").assignedNodes()[0])).toEqual(nodes);
	});

	it("empties the list when there are no nodes", () => {
		const list = document.createElement("ul");
		list.append(document.createElement("li"));
		slotEachInListItem(list, [], "thing__item");
		expect(list.children).toHaveLength(0);
	});
});
