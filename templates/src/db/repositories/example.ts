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
 * Every method awaits `io()` before touching the database: the Neon
 * driver generates random bytes while connecting, which Cache
 * Components rejects during prerendering. Inside `"use cache"` it
 * resolves immediately, so callers can still cache the result.
 */
export const ExampleRepository = {
	/** Verify the database connection is working. */
	async healthCheck(): Promise<{ now: Date }> {
		await io();
		const result = await db.execute(sql`SELECT NOW() as now`);
		return { now: result.rows[0].now as Date };
	},
};
