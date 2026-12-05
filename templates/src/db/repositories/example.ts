import { sql } from "drizzle-orm";
import { io } from "next/cache";

import { db } from "@/db";

/**
 * Example repository demonstrating the repository pattern.
 *
 * Each repository encapsulates all database interactions for a
 * specific domain. Replace this with real repositories as you
 * build out your schema.
 *
 * Every method awaits `io()` before touching the database: opening a
 * Neon connection creates a WebSocket, which generates random bytes,
 * and Cache Components rejects that during prerendering
 * (https://nextjs.org/docs/messages/blocking-prerender-crypto). Inside
 * `"use cache"` it resolves immediately, so callers can still cache the
 * result.
 */
export const ExampleRepository = {
	/** Verify the database connection is working. */
	async healthCheck(): Promise<{ now: Date }> {
		await io();
		const [row] = await db.execute<{ now: Date }>(
			sql`SELECT NOW() as now`,
			"objects",
		);
		return row;
	},
};
