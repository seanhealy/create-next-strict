import { describe, expect, it } from "vitest";

import { taskFactory } from "./taskFactory";

describe("taskFactory", () => {
	it("keeps the values a test sets", () => {
		expect(taskFactory.build({ done: true }).done).toBe(true);
	});

	it("gives each task its own id", () => {
		const [first, second] = taskFactory.buildList(2);

		expect(first.id).not.toBe(second.id);
	});
});
