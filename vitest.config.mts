import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    // Tests live in /tests and run in a plain Node environment.
    // They only touch pure logic (validation, rate limit, lead service with a
    // mocked model), so no jsdom / browser environment is needed.
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
});