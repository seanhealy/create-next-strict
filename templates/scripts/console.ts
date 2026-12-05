import repl from "node:repl";

import { loadEnvConfig } from "@next/env";

// src/env.ts reads process.env when it loads, so the environment files load
// before anything from src is imported.
loadEnvConfig(process.cwd());

async function main() {
	// Database preload: the globals the console starts with.
	const { db } = await import("@/db");
	const repositories = await import("@/db/repositories");

	const session = repl.start({ prompt: "> " });
	Object.assign(session.context, { db, ...repositories });
	session.on("exit", () => process.exit());
}

main();
