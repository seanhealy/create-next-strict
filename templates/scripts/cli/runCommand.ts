import { glob } from "node:fs/promises";
import path from "node:path";

import { type CommandDef, defineCommand, type SubCommandsDef } from "citty";

const COMMANDS_DIRECTORY = path.join(process.cwd(), "src/cli");

export const cli = defineCommand({
	meta: {
		name: "cli",
		description: "Run a command from src/cli",
	},
	subCommands: loadCommands,
});

/** Command names: the paths under src/cli, without the extension. */
export async function listCommands(): Promise<string[]> {
	const files = await Array.fromAsync(
		glob("**/*.ts", {
			cwd: COMMANDS_DIRECTORY,
			exclude: (file) => file.endsWith(".test.ts"),
		}),
	);
	return files.map((file) => file.slice(0, -".ts".length)).sort();
}

// The listed names are the only ones citty can run, so a name like
// `../db/index` or `toString` is refused as an unknown command. The record has
// no prototype, so citty's `in` lookup can't match inherited names like
// `toString`.
async function loadCommands(): Promise<SubCommandsDef> {
	const names = await listCommands();
	return Object.assign(
		Object.create(null),
		Object.fromEntries(names.map((name) => [name, () => importCommand(name)])),
	);
}

async function importCommand(name: string): Promise<CommandDef> {
	const { command } = await import(`@/cli/${name}`);
	if (command === undefined) {
		throw new Error(`src/cli/${name}.ts must export \`command\``);
	}
	// citty names a command in its --help from meta.name, so default it to
	// the path the command is run by.
	const meta =
		typeof command.meta === "function" ? command.meta() : command.meta;
	return { ...command, meta: { name, ...(await meta) } };
}
