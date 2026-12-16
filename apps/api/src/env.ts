// Loads the repo-root .env file into process.env before anything else runs.
// Imported first in index.ts. Values already set in the environment (for example
// in CI) win, because process.loadEnvFile does not overwrite existing variables.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const envPath = fileURLToPath(new URL("../../../.env", import.meta.url));

if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}
