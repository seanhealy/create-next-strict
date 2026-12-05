import { z } from "zod";

const environmentSchema = z.object({
	DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
	throw new Error(
		`Invalid environment variables:\n${z.prettifyError(result.error)}`,
	);
}

export const env = result.data;
