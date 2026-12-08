// Font Awesome Pro icons are under a commercial license, so the public package must not ship
// them. Pro SVGs and CSS carry a "Font Awesome Pro" license comment, which survives into data
// URIs either as is or URL-encoded. This Rollup/Vite plugin fails the build if any emitted file
// (chunks, CSS, source maps) contains it. It is a tripwire for pasted Pro artwork, not proof:
// a Pro path with its comment stripped would pass. Use Font Awesome Free shapes instead
// (see src/01-atoms/icons/icons.js).
export const PRO_ARTWORK = /Font(?:\s|%20|\+)Awesome(?:\s|%20|\+)Pro/i;

const decoder = new TextDecoder();

export default function noProArtwork() {
	return {
		name: "no-pro-artwork",
		generateBundle(_options, bundle) {
			for (const [fileName, output] of Object.entries(bundle)) {
				const content = output.type === "chunk" ? output.code : output.source;
				const text = typeof content === "string" ? content : decoder.decode(content);
				if (PRO_ARTWORK.test(text)) this.error(`${fileName} contains Font Awesome Pro artwork, which the public package may not ship.`);
			}
		},
	};
}
