import fs from "node:fs";
import path from "node:path";

import { nitro } from "nitro/vite";
import { defineConfig, type Plugin, type ViteDevServer } from "vite";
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

const copyFilePlugin = (): Plugin => ({
  buildStart() {
    syncWasmIfNeeded();
  },
  configureServer() {
    syncWasmIfNeeded();
  },
  name: "copy-file-plugin",
});

const TEMPLATE_VIRTUAL_ID = "virtual:sigil/template";
const TEMPLATE_RESOLVED_ID = `\0${TEMPLATE_VIRTUAL_ID}`;

const sigilTemplatePlugin = (): Plugin => {
  let root = import.meta.dirname;
  let devServer: ViteDevServer | undefined;

  return {
    configResolved(config) {
      root = config.root;
    },
    configureServer(server) {
      devServer = server;
    },
    async load(id) {
      if (id !== TEMPLATE_RESOLVED_ID) {
        return undefined;
      }
      const builtPath = path.resolve(root, ".output/public/index.html");
      const sourcePath = path.resolve(root, "index.html");
      const templatePath =
        devServer === undefined && fs.existsSync(builtPath)
          ? builtPath
          : sourcePath;
      const raw = fs.readFileSync(templatePath, "utf8");
      const html =
        devServer === undefined
          ? raw
          : await devServer.transformIndexHtml("/", raw);
      return `export default ${JSON.stringify(html)};`;
    },
    name: "vitesakuga-sigil-template",
    resolveId(source) {
      if (source === TEMPLATE_VIRTUAL_ID) {
        return TEMPLATE_RESOLVED_ID;
      }
      return undefined;
    },
  };
};

const clientScopedYumcssPlugin = (): Plugin => {
  const base = yumcssExtractVite(css);
  const baseGenerateBundle = base.generateBundle;
  return {
    ...base,
    generateBundle(options, bundle) {
      if (
        this.environment?.name !== "client" ||
        baseGenerateBundle === undefined
      ) {
        return;
      }
      if ("handler" in baseGenerateBundle) {
        return baseGenerateBundle.handler.call(this, options, bundle);
      }
    },
  };
};

export default defineConfig({
  oxc: {
    jsx: {
      importSource: "@sigil/jsx",
      runtime: "automatic",
    },
  },
  plugins: [
    copyFilePlugin(),
    sigilTemplatePlugin(),
    clientScopedYumcssPlugin(),
    nitro(),
  ],
  resolve: {
    dedupe: ["effect"],
    tsconfigPaths: true,
  },
  server: {
    port: 3000,
  },
});
