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

const isString = (value: string | Uint8Array): value is string =>
  typeof value === "string";

let builtTemplateHtml: string | undefined;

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
    enforce: "post",
    generateBundle(_options, bundle) {
      if (this.environment?.name !== "client") {
        return;
      }
      const indexAsset = bundle["index.html"];
      if (
        indexAsset !== undefined &&
        indexAsset.type === "asset" &&
        isString(indexAsset.source)
      ) {
        builtTemplateHtml = indexAsset.source;
      }
    },
    async load(id) {
      if (id !== TEMPLATE_RESOLVED_ID) {
        return undefined;
      }
      if (devServer === undefined && builtTemplateHtml !== undefined) {
        return `export default ${JSON.stringify(builtTemplateHtml)};`;
      }
      const sourcePath = path.resolve(root, "index.html");
      const raw = fs.readFileSync(sourcePath, "utf8");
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
    sharedDuringBuild: true,
  };
};

const YUMCSS_VIRTUAL_STYLESHEET_ID = "\0yumcss:css.css";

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
    load(id) {
      const stylesheetId = id.startsWith(`${YUMCSS_VIRTUAL_STYLESHEET_ID}?`)
        ? YUMCSS_VIRTUAL_STYLESHEET_ID
        : id;
      return base.load.call(this, stylesheetId);
    },
  };
};

const devStylesheetLinksPlugin = (): Plugin => ({
  apply: "serve",
  name: "vitesakuga-dev-stylesheet-links",
  transformIndexHtml: {
    order: "post",
    handler: () => [
      {
        tag: "link",
        attrs: { rel: "stylesheet", href: "/src/styles/app.css" },
        injectTo: "head",
      },
      {
        tag: "link",
        attrs: {
          rel: "stylesheet",
          href: "/@id/__x00__yumcss:css.css",
        },
        injectTo: "head",
      },
    ],
  },
});

const SIGIL_LIVE_PATTERN = /sigil\/src\/live\/live\.ts$/;
const SIGIL_ORIGIN_PATTERN =
  /export const origin(?::\s*string)?\s*=\s*SecureRandom\.uuidV4Unsafe\(\)/;

const sigilWorkerCompatPlugin = (): Plugin => ({
  enforce: "pre",
  name: "vitesakuga-sigil-worker-compat",
  transform(code, id) {
    if (this.environment?.name === "client" || !SIGIL_LIVE_PATTERN.test(id)) {
      return null;
    }
    return code.replace(
      SIGIL_ORIGIN_PATTERN,
      'export const origin: string = "sigil-server"',
    );
  },
});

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
    sigilWorkerCompatPlugin(),
    clientScopedYumcssPlugin(),
    devStylesheetLinksPlugin(),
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
