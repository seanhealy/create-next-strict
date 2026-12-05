import { loadEnvConfig } from "@next/env";
import { runMain } from "citty";

import { cli } from "./runCommand";

// Commands import src/env.ts, which reads process.env when it loads, so the
// environment files load before any command is imported.
loadEnvConfig(process.cwd());

runMain(cli);
