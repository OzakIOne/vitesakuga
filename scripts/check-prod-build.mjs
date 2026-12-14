#!/usr/bin/env node
import { existsSync } from "node:fs";

const NITRO_JSON = new URL("../.output/nitro.json", import.meta.url);
const SERVER_ENTRY = new URL("../.output/server/index.mjs", import.meta.url);

const missing = [
  [NITRO_JSON, ".output/nitro.json"],
  [SERVER_ENTRY, ".output/server/index.mjs"],
]
  .filter(([url]) => !existsSync(url))
  .map(([, label]) => label);

if (missing.length > 0) {
  console.error(
    `✘ Refusing to deploy: build output is missing (${missing.join(", ")}).`,
  );
  process.exit(1);
}

console.log("✔ Deployment guard passed: Nitro/Sigil SSR bundle present.");
