import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "happy-dom",
    exclude: ["e2e/**", "node_modules/**", "src/**/*.browser.test.tsx"],
    globals: false,
    include: ["src/features/effect-ui/**/*.test.ts"],
    name: "effect-ui",
    setupFiles: [],
    testTimeout: 20_000,
  },
});
