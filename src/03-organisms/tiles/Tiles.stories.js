import "./Tiles";
import "../../01-atoms/icons/Icon";
import "../../01-atoms/image/ResponsiveImage";
import { attrs, attributeArg, slotArg, placeholder } from "../../../.storybook/story-helpers.js";
import { COLOR_OPTION_DESCRIPTION, colorOptionLabels } from "../../00-tokens/theme/color-options.js";

// Decorative, so unlabelled; an inline SVG can also go in the icon slot.
const icon = `<ycl-icon slot="icon" name="lightbulb-solid"></ycl-icon>`;

// Alignment, vertical alignment and presentation are set once on ycl-tiles, which copies them
// onto every tile. Every tile gets a heading and an icon; presentation shows one, or neither. The
// rest is per tile.
const tile = (args, heading) => `
	<ycl-tile-item${attrs({ theme: args.theme, href: args.href, animated: args.animated })}>
		${icon}
		<span slot="heading">${heading}</span>
		${args.withImage ? `<ycl-image slot="image"><img src="${placeholder(600, 600)}" alt=""></ycl-image>` : ""}
		${args.content ?? ""}
	</ycl-tile-item>`;

export default {
	title: "Organisms/Tiles",
	component: "ycl-tiles",
	subcomponents: { TileItem: "ycl-tile-item" },
	argTypes: {
		href: attributeArg("Makes the content a link to this URL.", { name: "Content Link", control: "text" }),
		alignment: attributeArg("Set on ycl-tiles, which copies it onto every tile. Horizontal alignment; left is the default.", {
			control: "select",
			options: ["left", "center", "right"],
			mapping: { left: undefined },
		}),
		verticalAlignment: attributeArg("vertical-alignment, set on ycl-tiles, which copies it onto every tile: where the content sits in the tile; bottom is the default.", {
			name: "Vertical Alignment",
			control: "select",
			options: ["top", "bottom"],
			mapping: { bottom: undefined },
		}),
		theme: attributeArg(COLOR_OPTION_DESCRIPTION, {
			name: "Color Option",
			options: ["primary", "secondary", "tertiary", "accent-1", "accent-2"],
			control: { type: "select", labels: colorOptionLabels("ycl-tile-item") },
		}),
		animated: attributeArg("Adds a hover animation.", { name: "With Animation", control: "boolean" }),
		presentation: attributeArg("Set on ycl-tiles, which copies it onto every tile. What fills the top of the tile: the heading slot, the icon slot (an icon or inline SVG), or nothing.", {
			name: "Presentation Style",
			control: "select",
			options: ["heading", "icon", "text-only"],
		}),
		heading: slotArg("Heading of the first tile (slot=\"heading\"), used when Presentation Style is heading.", { control: "text" }),
		content: slotArg("Tile text (default slot).", { control: "text" }),
		withImage: slotArg("Fill the image slot (slot=\"image\").", { name: "With Image", control: "boolean" }),
	},
	args: {
		heading: "01",
		content: "This is a tile item with content!",
		href: "https://www.yale.edu",
		presentation: "heading",
		alignment: "left",
		verticalAlignment: "bottom",
		theme: "primary",
		withImage: false,
		animated: false,
	},

	render: (args) => `
			<ycl-tiles${attrs({
				alignment: args.alignment,
				"vertical-alignment": args.verticalAlignment,
				presentation: args.presentation,
			})}>
				${tile(args, args.heading)}
				${tile(args, "02")}
				${tile(args, "03")}
			</ycl-tiles>`,
};

export const Default = {};
