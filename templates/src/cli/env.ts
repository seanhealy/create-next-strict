import { defineCommand } from "citty";

import { env } from "@/env";

export const command = defineCommand({
	meta: {
		description: "Check the environment variables and list their names",
	},
	run: () => {
		console.log(`Environment is valid: ${Object.keys(env).join(", ")}`);
	},
});
