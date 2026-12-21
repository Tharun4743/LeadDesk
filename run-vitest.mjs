// Workaround for vitest-dev/vitest#11872 (Windows drive-letter casing bug).
//
// On Windows, when the shell cwd starts with a lowercase drive letter
// (e.g. `c:\...`), vitest can load two copies of its own runtime because
// Node.js caches ESM modules by URL string and `file:///c:/...` !== `file:///C:/...`.
// Every test suite then fails at collection with:
//   TypeError: Cannot read properties of undefined (reading 'config')
//
// This wrapper resolves vitest's CLI entry through its canonical (real) path
// so the runtime is always loaded with a single, consistent casing.
// Usage: node run-vitest.mjs [vitest args...]  (e.g. `npm test -- tests/csv.test.ts`)
import { realpathSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const cli = fileURLToPath(
  new URL("./node_modules/vitest/vitest.mjs", import.meta.url),
);

await import(pathToFileURL(realpathSync.native(cli)).href);