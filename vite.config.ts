import fs from "fs";
import path from "node:path";

import { DevToolsVite } from "@effect/ui-devtools/node";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, type Plugin } from "vite";
import { yumcssExtractVite } from "yumcss/vite";

import { css } from "./src/styles/css.ts";

const wasmPath = path.resolve(
  import.meta.dirname,
  "node_modules/mediainfo.js/dist/MediaInfoModule.wasm",
);

const syncWasmIfNeeded = () => {
  const src = path.resolve(wasmPath);
  const dest = path.resolve(import.meta.dirname, "public/MediaInfoModule.wasm");
  if (fs.existsSync(dest)) {
    const srcStat = fs.statSync(src);
    const destStat = fs.statSync(dest);
    if (srcStat.size === destStat.size && destStat.mtimeMs >= srcStat.mtimeMs) {
      return;
    }
  }
  fs.copyFileSync(src, dest);
};

function copyFilePlugin(): Plugin {
  return {
    name: "copy-file-plugin",
    buildStart() {
      syncWasmIfNeeded();
    },
    configureServer() {
      syncWasmIfNeeded();
    },
  };
}

const effectUiSandboxPlugin = (): Plugin => ({
  name: "effect-ui-sandbox",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      const pathname = new URL(request.url ?? "", "http://vite.local").pathname;

      if (pathname !== "/effect-ui-sandbox.html") {
        next();
        return;
      }

      response.statusCode = 200;
      response.setHeader("Content-Type", "text/html");
      response.end(
        fs.readFileSync(
          path.resolve(import.meta.dirname, "effect-ui-sandbox.html"),
          "utf8",
        ),
      );
    });
  },
});

const SERVICE_FILE_PATTERN = /\/src\/lib\/.*\.service\.ts$/;

/**
 * TanStack Start replaces `.handler(...)` bodies with client RPC stubs in
 * `*.service.ts`, but the top-level Effect `Context.Service` classes and
 * `Layer.effect` definitions remain in the module and prevent Rolldown from
 * tree-shaking server-only dependencies (Kysely, domain services) out of
 * client chunks. Client code only imports server functions from `*.service.ts`
 * (enforced by `service-import-boundary.test.ts`), so stripping those
 * unreferenced service/layer exports in the client environment lets Rolldown
 * drop all server-only code from the browser bundle.
 */
const stripServerServicesClientPlugin = (): Plugin => ({
  name: "strip-server-services-client",
  enforce: "post",
  transform(code, id) {
    if (this.environment?.name !== "client" || !SERVICE_FILE_PATTERN.test(id)) {
      return null;
    }

    const ast = this.parse(code);

    const replacements: Array<{
      readonly end: number;
      readonly replacement: string;
      readonly start: number;
    }> = [];

    for (const node of ast.body) {
      if (node.type !== "ExportNamedDeclaration" || !node.declaration) {
        continue;
      }
      const decl = node.declaration;
      if (
        decl.type === "ClassDeclaration" &&
        decl.id?.name.endsWith("Service")
      ) {
        replacements.push({
          end: node.end,
          replacement: `export const ${decl.id.name} = undefined;`,
          start: node.start,
        });
        continue;
      }
      if (
        decl.type === "VariableDeclaration" &&
        decl.declarations.length > 0 &&
        decl.declarations.every((item) => {
          const name = item.id.type === "Identifier" ? item.id.name : "";
          return name.endsWith("ServiceLive") || name.endsWith("ServiceLayer");
        })
      ) {
        const names = decl.declarations.flatMap((item) =>
          item.id.type === "Identifier" ? [item.id.name] : [],
        );
        replacements.push({
          end: node.end,
          replacement: names
            .map((name) => `export const ${name} = undefined;`)
            .join(" "),
          start: node.start,
        });
      }
    }

    if (replacements.length === 0) {
      return null;
    }

    let output = "";
    let cursor = 0;
    for (const item of replacements) {
      output += code.slice(cursor, item.start);
      output += item.replacement;
      cursor = item.end;
    }
    output += code.slice(cursor);

    return { code: output, map: null };
  },
});

export default defineConfig(({ command }) => ({
  plugins: [
    effectUiSandboxPlugin(),
    devtools(),
    ...(command === "serve"
      ? [DevToolsVite.plugin({ dispatch: true, port: 4775 })]
      : []),
    copyFilePlugin(),
    yumcssExtractVite(css),
    tanstackStart({
      // TanStack Start's dev-styles middleware is skipped in `--mode test`
      // (see dev-server-plugin `isTest` gate) while SSR still emits the
      // `/@tanstack-start/styles.css` link, causing 404s on every page.
      // The app loads CSS via `?url` imports, so this collection is unused.
      dev: { ssrStyles: { enabled: false } },
      router: { routeFileIgnorePattern: "\\.test\\.tsx?$" },
    }),
    stripServerServicesClientPlugin(),
    nitro(),
    viteReact(),
  ],
  resolve: {
    tsconfigPaths: true,
  },
  server: {
    port: 3000,
  },
}));
