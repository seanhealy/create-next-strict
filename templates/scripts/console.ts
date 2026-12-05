import repl from "node:repl";

import type { PoolClient } from "@neondatabase/serverless";
import { loadEnvConfig } from "@next/env";

// src/env.ts reads process.env when it loads, so the environment files load
// before anything from src is imported.
loadEnvConfig(process.cwd());

async function main() {
	// Database preload: the globals the console starts with.
	const { db, pool } = await import("@/db");
	const repositories = await import("@/db/repositories");

	// A guard against accidents, not a security boundary: a session can still
	// run SET default_transaction_read_only = off. It is a handler on the pool
	// because Neon's pooler rejects startup options.
	const writable = process.argv.includes("--write");
	if (!writable) {
		pool.on("connect", (client: PoolClient) => {
			// Fail closed: a connection that missed the SET would be writable
			// while the banner says read-only.
			client
				.query("SET default_transaction_read_only = on")
				.catch((error: Error) => {
					console.error(`Console: read-only setup failed: ${error.message}`);
					process.exit(1);
				});
		});
	}
	console.log(
		writable
			? "Console: writes enabled."
			: "Console: read-only. Use `npm run console -- --write` for write access.",
	);

	const session = repl.start({ prompt: "> " });
	Object.assign(session.context, { db, ...repositories });
	session.on("exit", () => process.exit());
}

main();
