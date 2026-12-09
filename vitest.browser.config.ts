/// <reference types="@vitest/browser/matchers" />

import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import { yumcssExtractVite } from "yumcss/vite";

import { css } from "./src/styles/css.ts";

export default defineConfig({
  optimizeDeps: {
    include: [
      "@ark-ui/react",
      "@effect/ui-kit",
      "@better-auth/passkey/client",
      "@tanstack/markdown/react",
      "@tanstack/react-query",
      "@tanstack/react-router",
      "@tanstack/react-start",
      "better-auth/client/plugins",
      "better-auth/react",
      "drizzle-orm/pg-core",
      "effect",
      "kysely",
      "react-icons/lu",
      "vitest-browser-react",
    ],
  },
  plugins: [
    yumcssExtractVite(css),
    tanstackStart({
      dev: { ssrStyles: { enabled: false } },
      router: { routeFileIgnorePattern: "\\.test\\.tsx?$" },
    }),
    viteReact(),
  ],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    exclude: ["e2e/**", "node_modules/**", "dist/**"],
    include: ["src/**/*.browser.test.tsx"],
    name: "browser",
    setupFiles: ["src/test/browser-setup.ts"],
    browser: {
      enabled: true,
      headless: true,
      instances: [{ browser: "chromium" }],
      provider: playwright(),
    },
  },
});
