import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("env", () => {
	beforeEach(() => {
		vi.resetModules();
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	describe("with a valid DATABASE_URL", () => {
		beforeEach(() => {
			vi.stubEnv("DATABASE_URL", "postgresql://user:password@host/database");
		});

		it("exposes the database URL", async () => {
			const { env } = await import("./env");

			expect(env.DATABASE_URL).toBe("postgresql://user:password@host/database");
		});
	});

	describe("without DATABASE_URL", () => {
		beforeEach(() => {
			vi.stubEnv("DATABASE_URL", undefined);
		});

		it("refuses to load, naming the missing variable", async () => {
			await expect(import("./env")).rejects.toThrowError(/DATABASE_URL/);
		});
	});

	describe("with a blank DATABASE_URL", () => {
		beforeEach(() => {
			vi.stubEnv("DATABASE_URL", "");
		});

		it("refuses to load, naming the invalid variable", async () => {
			await expect(import("./env")).rejects.toThrowError(/DATABASE_URL/);
		});
	});

	describe("with a DATABASE_URL that isn't a URL", () => {
		beforeEach(() => {
			vi.stubEnv("DATABASE_URL", "not-a-url");
		});

		it("refuses to load, naming the invalid variable", async () => {
			await expect(import("./env")).rejects.toThrowError(/DATABASE_URL/);
		});
	});

	describe("with a DATABASE_URL that isn't a Postgres URL", () => {
		beforeEach(() => {
			vi.stubEnv("DATABASE_URL", "https://example.com");
		});

		it("refuses to load, naming the invalid variable", async () => {
			await expect(import("./env")).rejects.toThrowError(/DATABASE_URL/);
		});
	});
});
