import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

const isWatch = process.argv.includes("--watch");

function serveDistInWatchMode(): Plugin {
  let server: http.Server | undefined;

  return {
    name: "serve-dist-in-watch",
    buildStart() {
      if (!this.meta.watchMode || server) return;

      const distDir = path.resolve(process.cwd(), "dist");
      server = http.createServer((req, res) => {
        const urlPath = (req.url || "/").split("?")[0].replace(/^\/+/, "");
        const filePath = path.resolve(distDir, urlPath);

        res.setHeader("Access-Control-Allow-Origin", "*");

        if (!filePath.startsWith(distDir + path.sep) || !fs.existsSync(filePath)) {
          res.writeHead(404, { "Content-Type": "text/plain" });
          res.end("Not Found");
          return;
        }

        const contentType = filePath.endsWith(".map")
          ? "application/json; charset=utf-8"
          : "application/javascript; charset=utf-8";
        res.writeHead(200, { "Content-Type": contentType });
        fs.createReadStream(filePath).pipe(res);
      });

      server.listen(4000, "0.0.0.0", () => {
        console.log("Serving dist/ on http://0.0.0.0:4000 (CORS enabled)");
      });
    },
    closeWatcher() {
      server?.close();
      server = undefined;
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [serveDistInWatchMode()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2017",
    sourcemap: mode !== "production" || isWatch,
    minify: !isWatch,
    lib: {
      entry: path.resolve(process.cwd(), "src/main.ts"),
      formats: ["es"],
      fileName: () => "climate-tile-ext-card.js",
    },
    rolldownOptions: {
      output: {
        codeSplitting: false,
      },
    },
  },
  test: {
    environment: "happy-dom",
    include: ["tests/unit/**/*.test.ts"],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/types.ts", "src/main.ts"],
    },
  },
}));
