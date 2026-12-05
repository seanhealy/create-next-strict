import { runCommand as runCittyCommand } from "citty";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cli, listCommands } from "./runCommand";

describe("runCommand", () => {
	describe("listCommands()", () => {
		it("lists the commands in src/cli by path", async () => {
			expect(await listCommands()).toContain("env");
		});

		it("leaves out tests", async () => {
			expect(await listCommands()).not.toContain("env.test");
		});
	});

	describe("cli", () => {
		beforeEach(() => {
			vi.spyOn(console, "log").mockImplementation(() => {});
		});

		afterEach(() => {
			vi.restoreAllMocks();
		});

		describe("with a command's name", () => {
			beforeEach(async () => {
				await runCittyCommand(cli, { rawArgs: ["env"] });
			});

			it("runs the command", () => {
				expect(console.log).toHaveBeenCalledWith(
					expect.stringContaining("Environment is valid"),
				);
			});
		});

		describe.each([
			["an unknown command", "nothing"],
			["a path out of src/cli", "../db/index"],
			["a name on every object", "toString"],
		])("with %s", (_description, name) => {
			it("refuses to run it, naming the command", async () => {
				await expect(
					runCittyCommand(cli, { rawArgs: [name] }),
				).rejects.toThrowError(name);
			});
		});
	});
});
