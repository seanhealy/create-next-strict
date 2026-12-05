#!/usr/bin/env node

/**
 * Next.js Setup Script Configuration
 *
 * Edit this config to customize what changes the script makes
 */

// create-next-app scaffolding command
const CREATE_NEXT_APP_CMD =
	"npx --yes create-next-app@latest . --ts --biome --react-compiler --no-tailwind --src-dir --app --import-alias @/*";

// Shell convention for a process ended by Ctrl-C: 128 + signal number 2
const SIGINT_EXIT_CODE = 130;

// File name convention: files containing this marker get appended to the target
// e.g. "README.append.md" → append to "README.md"
// e.g. ".gitignore.append" → append to ".gitignore"
const APPEND_MARKER = ".append";

// Node major the project runs on; mise.toml pins its newest release, looked up
// at scaffold time.
const NODE_MAJOR = 26;

// Node.js release index, the list mise's Node plugin reads versions from.
const NODE_RELEASES_URL = "https://nodejs.org/dist/index.json";

// Packages at this dist-tag go through resolveReleaseCandidate.
const RELEASE_CANDIDATE_TAG = "rc";

const STANDALONE_SVG_FILES = "**/*.svg";

// The only files allowed to import the database client: the database itself
// and the console, which preloads it.
const DATABASE_FILES = ["src/db/**", "scripts/console.ts"];

// Import paths that reach the database client: the @/db alias and any relative
// path to it. Biome matches the import text, not the file it resolves to.
const DATABASE_CLIENT_IMPORTS = [
	"@/db",
	"@/db/index",
	"./db",
	"./db/index",
	"../**/db",
	"../**/db/index",
];

const AGENTS_FILES = "**/AGENTS.md";

const PACKAGE_JSON = "package.json";

// Writes the namshub block into AGENTS.md and the shared ns-* skills into
// .claude/skills/.
const NAMSHUB_SYNC_CMD = "npx --yes github:seanhealy/namshub";

// Paths namshub and Claude Code write, which the project doesn't own: the
// synced ns-* skills and Claude's worktrees.
const UNOWNED_CLAUDE_PATHS = [".claude/worktrees", ".claude/skills/ns-*"];

const SETUP_CONFIG = {
	// NPM packages to install (production dependencies)
	packages: {
		"drizzle-orm": RELEASE_CANDIDATE_TAG,
		"@neondatabase/serverless": "latest",
		"@next/env": "latest",
		zod: "latest",
	},

	// NPM packages to install (dev dependencies)
	devPackages: {
		"drizzle-kit": RELEASE_CANDIDATE_TAG,
		vitest: "latest",
		jsdom: "latest",
		"@vitejs/plugin-react": "latest",
		"@testing-library/react": "latest",
		"@testing-library/user-event": "latest",
		"@testing-library/jest-dom": "latest",
		fishery: "latest",
		"@types/node": `^${NODE_MAJOR}`,
		tsx: "latest",
		citty: "latest",
		"@biomejs/biome": "latest",
	},

	// Directory containing template files to copy into the project.
	// The directory structure mirrors the output paths.
	templatesDir: "templates",

	// JSON file modifications
	jsonModifications: {
		"biome.json": (config) => {
			// Update formatter settings
			config.formatter = {
				...config.formatter,
				indentStyle: "tab",
				lineWidth: 80,
			};

			// Skills and rules under .claude open with YAML frontmatter, which
			// the formatter would otherwise reflow as prose.
			config.markdown = {
				parser: { frontmatter: true },
				formatter: { proseWrap: "always" },
			};

			// AGENTS.md keeps its line breaks as written, so blocks other tools
			// write into it stay as they wrote them.
			addOverride(config, {
				includes: [AGENTS_FILES],
				markdown: { formatter: { proseWrap: "preserve" } },
			});

			// Older scaffolds excluded all of .claude.
			config.files.includes = config.files.includes.filter(
				(glob) => glob !== "!.claude",
			);
			UNOWNED_CLAUDE_PATHS.map((unownedPath) => `!${unownedPath}`)
				.filter((glob) => !config.files.includes.includes(glob))
				.forEach((glob) => {
					config.files.includes.push(glob);
				});

			// Everything outside src/db reaches the database through a
			// repository (see AGENTS.md).
			config.linter.rules.style = {
				...(config.linter.rules.style ?? {}),
				noRestrictedImports: {
					level: "error",
					options: {
						patterns: [
							{
								group: DATABASE_CLIENT_IMPORTS,
								message:
									"Only src/db may import the database client. Use a repository from @/db/repositories.",
							},
						],
					},
				},
			};
			addOverride(config, {
				includes: DATABASE_FILES,
				linter: { rules: { style: { noRestrictedImports: "off" } } },
			});

			// Allow multiple beforeEach/afterEach hooks per describe so each
			// hook can stay single-concern (see the ns-testing skill).
			config.linter.rules.suspicious = {
				...(config.linter.rules.suspicious ?? {}),
				noDuplicateTestHooks: "off",
			};

			// Biome lints standalone .svg files too. Those load through <img>,
			// whose alt text names them, so a <title> inside the file is never
			// read; inline SVG in components is still checked.
			addOverride(config, {
				includes: [STANDALONE_SVG_FILES],
				linter: { rules: { a11y: { noSvgWithoutTitle: "off" } } },
			});

			config.assist.actions.source.useSortedProperties = "on";

			return config;
		},

		// Package.json modifications
		[PACKAGE_JSON]: (packageJson) => {
			// Update scripts
			if (!packageJson.scripts) packageJson.scripts = {};
			packageJson.scripts.lint = "biome check";
			packageJson.scripts.format = "biome check --write";
			packageJson.scripts["lint:fix"] = "biome check --write";
			packageJson.scripts["db:generate"] = "drizzle-kit generate";
			packageJson.scripts["db:migrate"] = "drizzle-kit migrate";
			packageJson.scripts["db:push"] = "drizzle-kit push";
			packageJson.scripts["db:studio"] = "drizzle-kit studio";
			packageJson.scripts.test = "vitest run";
			packageJson.scripts["test:watch"] = "vitest";
			packageJson.scripts.cli = "tsx scripts/cli/cli.ts";
			packageJson.scripts.console = "tsx scripts/console.ts";
			packageJson.scripts.typecheck = "next typegen && tsc --noEmit";
			packageJson.scripts.verify =
				"npm run test && npm run lint:fix && npm run typecheck";

			// ES modules, so Vite loads vitest.config.ts as ESM instead of warning
			// that it is ESM syntax in a CommonJS file.
			packageJson.type = "module";

			packageJson.engines = { ...packageJson.engines, node: `^${NODE_MAJOR}` };

			// esbuild's install script checks the platform binary and falls back
			// to fetching it when the optional dependency is missing.
			packageJson.allowScripts = { ...packageJson.allowScripts, esbuild: true };

			// mise.toml replaces Volta; drop the block older scaffolds carry.
			delete packageJson.volta;

			return packageJson;
		},
	},

	// Plain-text file modifications: source in, source out. create-next-app has
	// no flag for typed routes, and an append lands after `export default`, so
	// the config object is edited in place. The placeholder comment goes too,
	// since it would sit below a real option.
	textModifications: {
		"next.config.ts": (source) => {
			if (/\btypedRoutes\s*:/.test(source)) return source;
			const configStart = /const nextConfig: NextConfig = \{/;
			if (!configStart.test(source)) {
				throw new Error('no "const nextConfig: NextConfig = {" to edit');
			}
			return source
				.replace(/\n[ \t]*\/\* config options here \*\//, "")
				.replace(configStart, (match) => `${match}\ntypedRoutes: true,`);
		},
	},

	// Symlinks to create (target -> link path)
	// These are relative symlinks so they work in any checkout location
	symlinks: {
		"AGENTS.md": ["CLAUDE.md", ".github/copilot-instructions.md"],
	},
};

import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Resolve the templates directory relative to the script location
const scriptDir = path.dirname(new URL(import.meta.url).pathname);
const templatesDir = path.join(scriptDir, SETUP_CONFIG.templatesDir);

// Recursively walk a directory and return all file paths (relative to root)
function walkDir(dir, root = dir) {
	const entries = fs.readdirSync(dir, { withFileTypes: true });
	const files = [];
	for (const entry of entries) {
		const fullPath = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			files.push(...walkDir(fullPath, root));
		} else {
			files.push(path.relative(root, fullPath));
		}
	}
	return files;
}

// Add a biome.json override unless one for the same files is already there,
// so running setup again on a project doesn't stack duplicates.
function addOverride(config, override) {
	config.overrides ??= [];
	const exists = config.overrides.some((existing) =>
		override.includes.every((glob) => existing.includes?.includes(glob)),
	);
	if (!exists) config.overrides.push(override);
}

// Find the newest release of NODE_MAJOR. The index lists releases newest
// version first.
async function resolveNodeVersion() {
	const response = await fetch(NODE_RELEASES_URL);
	if (!response.ok) {
		throw new Error(`the server answered ${response.status}`);
	}

	const releases = await response.json();
	if (!Array.isArray(releases)) {
		throw new Error("the response is not a list of releases");
	}

	const stableVersionPattern = new RegExp(`^v${NODE_MAJOR}\\.\\d+\\.\\d+$`);
	const release = releases.find((entry) =>
		stableVersionPattern.test(entry?.version),
	);
	if (!release) {
		throw new Error(`no Node ${NODE_MAJOR} release is listed`);
	}

	return release.version.slice(1);
}

// Install latest once it is a stable release at or above the rc's major. Until
// then pin the rc exact: a caret range would let npm update to a snapshot build,
// since semver ranks `1.0.0-rc.5-ab785fc` above `1.0.0-rc.6`.
function resolveReleaseCandidate(packageName) {
	const tags = JSON.parse(
		execSync(`npm view ${packageName} dist-tags --json`, { encoding: "utf8" }),
	);
	const releaseCandidate = tags[RELEASE_CANDIDATE_TAG];
	const stableVersionPattern = /^\d+\.\d+\.\d+$/;
	const latest = stableVersionPattern.test(tags.latest)
		? tags.latest
		: undefined;
	function major(version) {
		return Number(version.split(".")[0]);
	}

	if (
		releaseCandidate &&
		(!latest || major(releaseCandidate) > major(latest))
	) {
		return releaseCandidate;
	}
	if (latest) return "latest";

	throw new Error(
		`${packageName} has no stable release and no ${RELEASE_CANDIDATE_TAG} tag`,
	);
}

// Look up every package at the release candidate tag. Returns each one's
// version to install: "latest", or the rc version to save exact.
function resolveReleaseCandidates() {
	const versions = {};
	Object.entries({
		...SETUP_CONFIG.packages,
		...SETUP_CONFIG.devPackages,
	})
		.filter(([, version]) => version === RELEASE_CANDIDATE_TAG)
		.forEach(([packageName]) => {
			versions[packageName] = resolveReleaseCandidate(packageName);
			console.log(`🟢 Installing ${packageName}@${versions[packageName]}\n`);
		});
	return versions;
}

// --save-exact applies to every package in a command, so the exact ones get
// their own.
function installCommands(packages, baseCommand, releaseCandidates) {
	const caretSpecs = [];
	const exactSpecs = [];
	Object.entries(packages).forEach(([packageName, version]) => {
		const resolved = releaseCandidates[packageName];
		const spec = `${packageName}@${resolved ?? version}`;
		const exact = resolved !== undefined && resolved !== "latest";
		(exact ? exactSpecs : caretSpecs).push(spec);
	});

	const commands = [];
	if (caretSpecs.length > 0) {
		commands.push(`${baseCommand} ${caretSpecs.join(" ")}`);
	}
	if (exactSpecs.length > 0) {
		commands.push(`${baseCommand} --save-exact ${exactSpecs.join(" ")}`);
	}
	return commands;
}

// Parse command line arguments
const args = process.argv.slice(2);
const isDryRun = args.includes("--dry-run") || args.includes("-d");
const showHelp = args.includes("--help") || args.includes("-h");

// Auto-detect: scaffold if no package.json exists
const initMode = !fs.existsSync(PACKAGE_JSON);

if (showHelp) {
	console.log(`Next.js Setup Script

Sets up a new Next.js project with opinionated strict defaults.

Automatically detects context:
- Empty directory (no package.json) → scaffolds with create-next-app, then
  applies strict defaults
- Existing project (has package.json) → applies strict defaults only

What it does:
- Scaffolds a Next.js project: TypeScript, Biome, React Compiler,
  Cache Components, CSS Modules, src/ directory, App Router
- Installs Vitest + Testing Library for unit/component testing, and Fishery
  for test-data factories
- Installs Drizzle ORM + Neon PostgreSQL with repository pattern
- Validates environment variables with a zod schema when the app launches
- Updates biome.json to use tabs, format Markdown and add CSS property sorting
- Adds mise to pin the Node version
- Creates Zed editor settings for Biome integration
- Syncs namshub: shared agent rules in AGENTS.md and ns-* skills in
  .claude/skills/

Usage:
  create-next-strict              Run setup (scaffold if needed + apply defaults)
  create-next-strict --dry-run    Preview changes without applying
  create-next-strict --help       Show this help

Options:
  --dry-run, -d    Show what would be changed without making changes
  --help, -h       Show this help message

Examples:
  # Full setup: scaffold a new project in the current directory, then customize
  mkdir my-app && cd my-app
  npx create-next-strict

  # Just apply customizations to an existing Next.js project
  cd existing-app
  npx create-next-strict

  # Preview what would happen
  npx create-next-strict --dry-run`);
	process.exit(0);
}

if (isDryRun) {
	console.log("🔍 DRY RUN MODE - No changes will be made\n");
}

console.log("🚀 Starting Next.js setup...\n");

const runningNodeMajor = Number(process.versions.node.split(".")[0]);
if (runningNodeMajor !== NODE_MAJOR) {
	console.warn(
		`⚠️  Running on Node ${process.versions.node}, but generated projects pin Node ${NODE_MAJOR}.\n   The lockfile will be written by this Node's npm and may churn when\n   reinstalled on Node ${NODE_MAJOR}.\n`,
	);
}

// Resolve the Node version and release candidate versions before anything
// changes. A dry run skips the lookups so it stays offline.
let nodeVersion;
let releaseCandidates = {};
if (!isDryRun) {
	try {
		nodeVersion = await resolveNodeVersion();
		console.log(`🟢 Newest Node ${NODE_MAJOR}.x is ${nodeVersion}\n`);
	} catch (error) {
		console.error(
			`❌ Could not look up the newest Node ${NODE_MAJOR}.x from ${NODE_RELEASES_URL}:`,
			error.cause?.message ?? error.message,
		);
		process.exit(1);
	}

	try {
		releaseCandidates = resolveReleaseCandidates();
	} catch (error) {
		console.error(
			"❌ Could not look up the release candidate versions from npm:",
			error.stderr?.trim() || error.message,
		);
		process.exit(1);
	}
}

// create-next-app refuses a folder that already has a README.md, which a new
// GitHub repository has by default, and README.old.md would conflict just the
// same. So the README is held in a temporary directory while it scaffolds, then
// moved to README.old.md.
function takeReadme() {
	if (!fs.existsSync("README.md")) return undefined;

	if (fs.existsSync("README.old.md")) {
		console.error(
			"❌ README.md exists, but README.old.md is already there. Move or delete one of them and run again.",
		);
		process.exit(1);
	}

	if (isDryRun) {
		console.log("📝 Would move README.md to README.old.md");
		return undefined;
	}

	const stashPath = path.join(
		fs.mkdtempSync(path.join(os.tmpdir(), "create-next-strict-")),
		"README.md",
	);
	fs.copyFileSync("README.md", stashPath);
	fs.unlinkSync("README.md");
	console.log(`📦 Holding README.md in ${stashPath} while scaffolding`);
	return stashPath;
}

// Step 0: Scaffold project with create-next-app (if no package.json)
if (initMode) {
	console.log("🏗️  No package.json found — scaffolding Next.js project...");
	const stashedReadme = takeReadme();

	if (isDryRun) {
		console.log(`📝 Would run: ${CREATE_NEXT_APP_CMD}`);
	} else {
		// execSync blocks the event loop, so Node's default Ctrl-C handling would
		// kill this process before the restore below runs. With a listener set, the
		// child still gets the signal from the terminal and exits, execSync throws,
		// and the catch restores the README.
		const ignoreInterrupt = () => {};
		process.on("SIGINT", ignoreInterrupt);
		try {
			console.log(`🔧 Running: ${CREATE_NEXT_APP_CMD}`);
			execSync(CREATE_NEXT_APP_CMD, { stdio: "inherit" });
			console.log("✅ Next.js project scaffolded successfully");
		} catch (error) {
			console.error("❌ Failed to scaffold Next.js project:", error.message);
			if (stashedReadme) {
				fs.copyFileSync(stashedReadme, "README.md");
				fs.rmSync(path.dirname(stashedReadme), { recursive: true });
				console.error("📦 README.md restored");
			}
			const wasInterrupted =
				error.signal === "SIGINT" || error.status === SIGINT_EXIT_CODE;
			process.exit(wasInterrupted ? SIGINT_EXIT_CODE : 1);
		} finally {
			process.off("SIGINT", ignoreInterrupt);
		}

		if (stashedReadme) {
			fs.copyFileSync(stashedReadme, "README.old.md");
			fs.rmSync(path.dirname(stashedReadme), { recursive: true });
			console.log("📦 Moved README.md to README.old.md");
		}
	}

	console.log();
} else {
	console.log("📦 Found existing package.json — applying strict defaults...\n");
}

console.log("🔧 Applying modifications...\n");

// Helper function to show what would be changed
function showDiff(filePath, oldContent, newContent) {
	const verb = isDryRun ? "Would modify" : "Modified";
	console.log(`📝 ${verb} ${filePath}:`);

	const oldLines = oldContent.split("\n");
	const newLines = newContent.split("\n");

	// Simple line-by-line diff
	const maxLines = Math.max(oldLines.length, newLines.length);

	for (let i = 0; i < maxLines; i++) {
		const oldLine = oldLines[i] || "";
		const newLine = newLines[i] || "";

		if (oldLine !== newLine) {
			if (oldLine && !newLine) {
				console.log(`\x1b[31m- ${oldLine}\x1b[0m`);
			} else if (!oldLine && newLine) {
				console.log(`\x1b[32m+ ${newLine}\x1b[0m`);
			} else {
				console.log(`\x1b[31m- ${oldLine}\x1b[0m`);
				console.log(`\x1b[32m+ ${newLine}\x1b[0m`);
			}
		} else if (oldLine) {
			console.log(`  ${oldLine}`);
		}
	}

	console.log("---\n");
}

// Helper function to show JSON diffs more meaningfully
function showJsonDiff(filePath, oldJson, newJson) {
	const verb = isDryRun ? "Would modify" : "Modified";
	console.log(`📝 ${verb} ${filePath}:`);

	// Show only the meaningful changes
	showJsonChanges("", oldJson, newJson);

	console.log("---\n");
}

// Recursive function to show JSON changes
function showJsonChanges(path, oldObj, newObj) {
	const oldKeys = new Set(Object.keys(oldObj || {}));
	const newKeys = new Set(Object.keys(newObj || {}));
	const allKeys = new Set([...oldKeys, ...newKeys]);

	for (const key of allKeys) {
		const currentPath = path ? `${path}.${key}` : key;
		const oldValue = oldObj?.[key];
		const newValue = newObj?.[key];

		if (!oldKeys.has(key)) {
			// Added
			console.log(
				`\x1b[32m+ ${currentPath}: ${JSON.stringify(newValue)}\x1b[0m`,
			);
		} else if (!newKeys.has(key)) {
			// Removed
			console.log(
				`\x1b[31m- ${currentPath}: ${JSON.stringify(oldValue)}\x1b[0m`,
			);
		} else if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
			// Changed
			if (
				typeof oldValue === "object" &&
				typeof newValue === "object" &&
				!Array.isArray(oldValue) &&
				!Array.isArray(newValue)
			) {
				// Recurse for nested objects
				showJsonChanges(currentPath, oldValue, newValue);
			} else {
				console.log(
					`\x1b[31m- ${currentPath}: ${JSON.stringify(oldValue)}\x1b[0m`,
				);
				console.log(
					`\x1b[32m+ ${currentPath}: ${JSON.stringify(newValue)}\x1b[0m`,
				);
			}
		}
	}
}

// Helper function to safely write file
function safeWriteFile(filePath, content, description, originalContent = null) {
	// Show diffs for modifications
	if (originalContent) {
		// For JSON files, do a more meaningful comparison
		if (filePath.endsWith(".json")) {
			try {
				const oldJson = JSON.parse(originalContent);
				const newJson = JSON.parse(content);
				showJsonDiff(filePath, oldJson, newJson);
			} catch (_e) {
				showDiff(filePath, originalContent, content);
			}
		} else {
			showDiff(filePath, originalContent, content);
		}
	} else if (isDryRun) {
		console.log(
			`📝 Would ${description.toLowerCase().replace("created", "create").replace("updated", "update")}`,
		);
	}

	if (isDryRun) {
		return;
	}

	try {
		// Create parent directories if they don't exist
		const dir = path.dirname(filePath);
		if (dir !== "." && !fs.existsSync(dir)) {
			fs.mkdirSync(dir, { recursive: true });
		}

		// Ensure content ends with a newline
		const contentWithNewline = content.endsWith("\n")
			? content
			: `${content}\n`;
		fs.writeFileSync(filePath, contentWithNewline);
		console.log(`✅ ${description}`);
	} catch (error) {
		console.error(`❌ Failed to write ${filePath}:`, error.message);
		throw error;
	}
}

// Helper function to safely run command
function safeExecCommand(command, description) {
	console.log(`🔧 Running: ${command}`);

	if (isDryRun) {
		console.log(`📝 Would run: ${command}`);
		return;
	}

	try {
		execSync(command, { stdio: "inherit" });
		console.log(`✅ ${description}`);
	} catch (error) {
		console.error(`❌ Failed to run command: ${command}`);
		throw error;
	}
}

// Helper function to safely modify a file: transform takes its content and
// returns the new content
function safeModifyFile(filePath, transform, description) {
	if (!fs.existsSync(filePath)) {
		console.log(`⚠️  ${filePath} not found, skipping ${description}`);
		return;
	}

	try {
		const originalContent = fs.readFileSync(filePath, "utf8");
		const newContent = transform(originalContent);

		safeWriteFile(filePath, newContent, description, originalContent);
	} catch (error) {
		console.error(`❌ Failed to modify ${filePath}:`, error.message);
		if (!isDryRun) process.exit(1);
	}
}

function safeModifyJsonFile(filePath, modifyFn, description) {
	safeModifyFile(
		filePath,
		(content) => JSON.stringify(modifyFn(JSON.parse(content)), null, 2),
		description,
	);
}

// Step 1: Install packages. package.json is modified first so its
// allowScripts approvals are in place before npm reviews install scripts.
console.log("📦 Installing packages...");
safeModifyJsonFile(
	PACKAGE_JSON,
	SETUP_CONFIG.jsonModifications[PACKAGE_JSON],
	`Updated ${PACKAGE_JSON}`,
);
installCommands(SETUP_CONFIG.packages, "npm i", releaseCandidates).forEach(
	(command) => {
		safeExecCommand(command, "Dependencies installed successfully");
	},
);
installCommands(
	SETUP_CONFIG.devPackages,
	"npm i -D",
	releaseCandidates,
).forEach((command) => {
	safeExecCommand(command, "Dev dependencies installed successfully");
});
console.log();

// Step 2: Apply template files
console.log("📝 Applying template files...");
const templateFiles = walkDir(templatesDir);
for (const filePath of templateFiles) {
	const content = fs.readFileSync(path.join(templatesDir, filePath), "utf8");

	if (filePath.includes(APPEND_MARKER)) {
		const targetPath = filePath.replace(APPEND_MARKER, "");
		const targetExists = fs.existsSync(targetPath);

		if (isDryRun) {
			if (targetExists || initMode) {
				console.log(`📝 Would append to ${targetPath}`);
			} else {
				console.log(`📝 Would create ${targetPath}`);
			}
		} else if (targetExists) {
			const originalContent = fs.readFileSync(targetPath, "utf8");
			const newContent = `${originalContent.trimEnd()}\n\n${content}`;
			safeWriteFile(targetPath, newContent, `Appended to ${targetPath}`);
		} else {
			safeWriteFile(targetPath, content, `Created ${targetPath}`);
		}
	} else {
		safeWriteFile(filePath, content, `Created ${filePath}`);
	}
}
if (isDryRun) {
	console.log(
		`📝 Would create mise.toml pinning the newest Node ${NODE_MAJOR}.x`,
	);
} else {
	safeWriteFile(
		"mise.toml",
		`[tools]\nnode = "${nodeVersion}"\n`,
		`Created mise.toml pinning Node ${nodeVersion}`,
	);
}
console.log();

// Step 3: Modify JSON config files. biome.json is first migrated to the
// installed Biome, since create-next-app writes it for the older one it pins.
// package.json was already modified in Step 1.
console.log("⚙️  Modifying JSON config files...");
if (fs.existsSync("biome.json")) {
	safeExecCommand("npx biome migrate --write", "Migrated biome.json");
} else {
	console.log("⚠️  biome.json not found, skipping migration");
}
Object.entries(SETUP_CONFIG.jsonModifications)
	.filter(([filePath]) => filePath !== PACKAGE_JSON)
	.forEach(([filePath, modifyFn]) => {
		const fileName = filePath.split("/").pop();
		safeModifyJsonFile(filePath, modifyFn, `Updated ${fileName}`);
	});
Object.entries(SETUP_CONFIG.textModifications).forEach(
	([filePath, modifyFn]) => {
		safeModifyFile(filePath, modifyFn, `Updated ${filePath}`);
	},
);
console.log();

// Step 5: Create symlinks
if (SETUP_CONFIG.symlinks) {
	console.log("🔗 Creating symlinks...");
	Object.entries(SETUP_CONFIG.symlinks).forEach(([target, links]) => {
		for (const link of links) {
			if (isDryRun) {
				console.log(`📝 Would symlink ${link} -> ${target}`);
			} else {
				try {
					// Create parent directories if they don't exist
					const dir = path.dirname(link);
					if (dir !== "." && !fs.existsSync(dir)) {
						fs.mkdirSync(dir, { recursive: true });
					}

					// Remove existing file/symlink if it exists
					if (fs.existsSync(link)) {
						fs.unlinkSync(link);
					}

					// Compute relative path from link location to target
					const relativePath = path.relative(path.dirname(link), target);
					fs.symlinkSync(relativePath, link);
					console.log(`✅ Symlinked ${link} -> ${target}`);
				} catch (error) {
					console.error(
						`❌ Failed to symlink ${link} -> ${target}:`,
						error.message,
					);
				}
			}
		}
	});
	console.log();
}

// Step 6: Sync namshub
console.log("📜 Syncing namshub...");
safeExecCommand(NAMSHUB_SYNC_CMD, "Synced namshub");
console.log();

// Step 7: Run lint:fix to ensure clean state
if (!isDryRun) {
	console.log("🧹 Running lint:fix to ensure clean state...");
	try {
		execSync("npm run lint:fix", { stdio: "inherit" });
		console.log("✅ Project is in a clean lint state");
	} catch (_error) {
		console.warn("⚠️  lint:fix completed with warnings — review output above");
	}
	console.log();
} else {
	console.log("🧹 Would run: npm run lint:fix\n");
}

// Step 8: Run tests to verify setup
if (!isDryRun) {
	console.log("🧪 Running tests to verify setup...");
	try {
		execSync("npm run test", { stdio: "inherit" });
		console.log("✅ All tests pass");
	} catch (_error) {
		console.warn("⚠️  Tests completed with failures — review output above");
	}
	console.log();
} else {
	console.log("🧪 Would run: npm run test\n");
}

// Step 9: Summary
if (isDryRun) {
	console.log("🔍 PREVIEW COMPLETED - No actual changes were made\n");
	console.log("📝 Would make these changes:");
} else {
	console.log("🎉 All modifications completed successfully!\n");
	console.log("📝 Summary of changes:");
}

// Generate summary from config
const packageNames = [
	...Object.keys(SETUP_CONFIG.packages),
	...Object.keys(SETUP_CONFIG.devPackages),
];
const fileNames = templateFiles.filter((f) => !f.includes(APPEND_MARKER));
const modifiedFiles = [
	...Object.keys(SETUP_CONFIG.jsonModifications),
	...Object.keys(SETUP_CONFIG.textModifications),
];

if (initMode) {
	console.log(
		"  • Scaffolded Next.js project (TS, Biome, CSS Modules, React Compiler, Cache Components, App Router, src/)",
	);
}
console.log(`  • Installed ${packageNames.join(", ")}`);
fileNames.forEach((file) => {
	console.log(`  • Created ${file}`);
});
console.log(
	`  • Created mise.toml pinning Node ${nodeVersion ?? `${NODE_MAJOR}.x`}`,
);
modifiedFiles.forEach((file) => {
	console.log(`  • Updated ${file}`);
});
templateFiles
	.filter((f) => f.includes(APPEND_MARKER))
	.forEach((f) => {
		console.log(`  • Appended to ${f.replace(APPEND_MARKER, "")}`);
	});
if (SETUP_CONFIG.symlinks) {
	Object.entries(SETUP_CONFIG.symlinks).forEach(([target, links]) => {
		for (const link of links) {
			console.log(`  • Symlinked ${link} -> ${target}`);
		}
	});
}

console.log("  • Synced the namshub block into AGENTS.md and the ns-* skills");

if (!isDryRun) {
	console.log("\n💡 You can now run:");
	console.log("  • cp .env.example .env.local (then fill in the values)");
	console.log("  • npm run dev (start dev server)");
} else {
	console.log("\n💡 To apply these changes, run:");
	console.log("  npx create-next-strict");
}
