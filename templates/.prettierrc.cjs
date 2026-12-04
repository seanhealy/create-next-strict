/** @type {import("prettier").Config} */
const config = {
	useTabs: true,
	proseWrap: "always",
	printWidth: 80,
	overrides: [
		{
			// `next dev` puts back its unwrapped copy of its managed blocks
			// whenever they differ (next/dist/server/lib/generate-agent-files.js),
			// so rewrapping them never settles.
			files: "AGENTS.md",
			options: { proseWrap: "preserve" },
		},
	],
};

module.exports = config;
