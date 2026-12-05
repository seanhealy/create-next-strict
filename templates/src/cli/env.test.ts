import { runCommand } from "citty";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { command } from "./env";

describe("env command", () => {
	beforeEach(() => {
		vi.spyOn(console, "log").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("when it runs", () => {
		beforeEach(async () => {
			await runCommand(command, { rawArgs: [] });
		});

		it("lists the names of the environment variables", () => {
			expect(console.log).toHaveBeenCalledWith(
				"Environment is valid: DATABASE_URL",
			);
		});
	});
});
