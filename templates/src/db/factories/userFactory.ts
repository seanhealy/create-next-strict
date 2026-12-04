import { Factory } from "fishery";

import type { User } from "@/db/schema";

export const userFactory = Factory.define<User>(({ sequence }) => ({
	id: `00000000-0000-4000-8000-${String(sequence).padStart(12, "0")}`,
	name: `User ${sequence}`,
	email: `user${sequence}@example.com`,
	createdAt: new Date("2026-01-01T00:00:00Z"),
}));
