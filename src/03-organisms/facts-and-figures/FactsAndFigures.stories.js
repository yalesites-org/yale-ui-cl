import "./FactsAndFigures";
import "../../01-atoms/headings/Heading";
import "../../01-atoms/text-link/Link";
import "../../01-atoms/icons/Icon";
import "../../01-atoms/image/ResponsiveImage";
import backgroundImage from "../../assets/avif-test-image.avif";
import { attrs, attributeArg, slotArg } from "../../../.storybook/story-helpers.js";
import { COLOR_OPTION_DESCRIPTION, colorOptionLabels } from "../../00-tokens/theme/color-options.js";

// Decorative, so unlabelled; an inline SVG can also go in the icon slot.
const icon = (name) => `<ycl-icon slot="icon" name="${name}"></ycl-icon>`;

// Alignment and presentation are set once on ycl-facts-and-figures, which copies them
// onto every stat. Stats have no color of their own inside the group: the group's Color Option
// colors them. The first stat takes the Statistic and Content controls.
const stats = (args) => [
	{ stat: args.stat, content: args.content, icon: "hand-holding-dollar-solid" },
	{ stat: "6:1", content: "Student to faculty ratio", icon: "chalkboard-user-solid" },
	{ stat: "14", content: "Residential colleges", icon: "building-columns-solid" },
].map((item) => `
	<ycl-facts-and-figures-item>
		${args.withIcon ? icon(item.icon) : ""}
		<span slot="stat">${item.stat}</span>
		${item.content ?? ""}
	</ycl-facts-and-figures-item>`).join("");

export default {
	title: "Organisms/Facts and Figures",
	component: "ycl-facts-and-figures",
	subcomponents: { FactsAndFiguresItem: "ycl-facts-and-figures-item" },
	argTypes: {
		theme: attributeArg(COLOR_OPTION_DESCRIPTION, {
			name: "Color Option",
			options: ["primary", "secondary", "tertiary", "accent-1", "accent-2"],
			control: { type: "select", labels: colorOptionLabels("ycl-facts-and-figures") },
		}),
		alignment: attributeArg("Set on the group, which copies it onto every stat. Center or left-align the content.", {
			control: "select",
			options: ["center", "left"],
		}),
		presentation: attributeArg("Set on the group, which copies it onto every stat. basic draws a rule above each stat; plain leaves it out.", {
			name: "Presentation Style",
			control: "select",
			options: ["basic", "plain"],
		}),
		heading: slotArg("Group heading (slot=\"heading\").", { name: "Group Heading", control: "text" }),
		intro: slotArg("Group intro text (slot=\"intro\").", { name: "Group Intro Text", control: "text" }),
		linkText: slotArg("Text of the group link (slot=\"link\").", { name: "Group Link Text", control: "text" }),
		linkUrl: slotArg("URL of the group link.", { name: "Group Link URL", control: "text" }),
		withImage: slotArg("Fill the background image slot (slot=\"image\").", { name: "Group Background Image", control: "boolean" }),
		stat: slotArg("The first stat's figure (slot=\"stat\" on the item).", { name: "Statistic", control: "text" }),
		content: slotArg("The first stat's description (the item's default slot).", { control: "text" }),
		withIcon: slotArg("Decorative icon on each stat (slot=\"icon\" on the item).", { name: "With Icon", control: "boolean" }),
	},
	args: {
		heading: "Facts and Figures",
		intro: "A few numbers that describe the undergraduate experience.",
		linkText: "Explore more facts",
		linkUrl: "https://www.yale.edu",
		withImage: false,
		theme: "primary",
		stat: "$52,000",
		content: "Annual grant of Undergraduate students",
		alignment: "center",
		presentation: "basic",
		withIcon: false,
	},

	render: (args) => `
			<ycl-facts-and-figures${attrs({ theme: args.theme, alignment: args.alignment, presentation: args.presentation })}>
				${args.heading ? `<ycl-heading level="2" slot="heading">${args.heading}</ycl-heading>` : ""}
				${args.intro ? `<p slot="intro">${args.intro}</p>` : ""}
				${args.withImage ? `<ycl-image slot="image"><img src="${backgroundImage}" alt=""></ycl-image>` : ""}
				${stats(args)}
				${args.linkText && args.linkUrl ? `<ycl-text-link slot="link" href="${args.linkUrl}">${args.linkText}</ycl-text-link>` : ""}
			</ycl-facts-and-figures>`,
};

export const Default = {};
