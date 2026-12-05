import { defineCommand } from "citty";

export const command = defineCommand({
	meta: {
		description: "Check the environment variables and list their names",
	},
	run: async () => {
		const { env } = await import("@/env");
		console.log(`Environment is valid: ${Object.keys(env).join(", ")}`);
	},
});
