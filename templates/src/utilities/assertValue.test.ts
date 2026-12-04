import { describe, expect, it } from "vitest";

import { assertValue } from "./assertValue";

describe("assertValue()", () => {
	describe("with a value", () => {
		it("returns the value", () => {
			expect(assertValue("sandwich", "Sandwich missing")).toBe("sandwich");
		});
	});

	describe("with a falsy value", () => {
		it("returns the value", () => {
			expect(assertValue(0, "Count missing")).toBe(0);
		});
	});

	describe("without a value", () => {
		it("throws an error with the message", () => {
			expect(() => assertValue(undefined, "Sandwich missing")).toThrow(
				"Sandwich missing",
			);
		});
	});
});
