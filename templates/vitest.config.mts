import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [react()],
	resolve: {
		tsconfigPaths: true,
	},
	test: {
		environment: "jsdom",
		setupFiles: ["./vitest.setup.ts"],
		exclude: [
			...configDefaults.exclude,
			".claude/worktrees/**",
			".claude/skills/ns-*/**",
		],
		env: {
			DATABASE_URL: "postgresql://tests@localhost/never-used",
		},
	},
});
