import { beforeEach, describe, expect, it } from "vitest";

import type { User } from "@/db/schema";
import { userFactory } from "./userFactory";

describe("userFactory", () => {
	describe("when it builds two users", () => {
		let first: User;
		let second: User;

		beforeEach(() => {
			[first, second] = userFactory.buildList(2);
		});

		it("gives each user their own id", () => {
			expect(first.id).not.toBe(second.id);
		});

		it("gives each user their own email", () => {
			expect(first.email).not.toBe(second.email);
		});
	});
});
