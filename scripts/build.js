import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");

async function main() {
  fs.mkdirSync(DIST_DIR, { recursive: true });

  // 1. Bundled ESM module (npm & native browser <script type="module">)
  await esbuild.build({
    entryPoints: [path.join(ROOT, "src", "index.js")],
    outfile: path.join(DIST_DIR, "input-emoji.esm.js"),
    bundle: true,
    format: "esm",
    target: ["es2020"],
    minify: true,
    sourcemap: true,
  });

  // 2. Bundled minified IIFE browser build (exposes window.InputEmoji + registers <input-emoji>)
  await esbuild.build({
    entryPoints: [path.join(ROOT, "src", "index.js")],
    outfile: path.join(DIST_DIR, "input-emoji.min.js"),
    bundle: true,
    format: "iife",
    globalName: "InputEmoji",
    target: ["es2020"],
    minify: true,
    sourcemap: true,
  });

  // 3. Copy TypeScript declarations
  fs.copyFileSync(
    path.join(ROOT, "src", "index.d.ts"),
    path.join(DIST_DIR, "index.d.ts")
  );

  const esmSize = (fs.statSync(path.join(DIST_DIR, "input-emoji.esm.js")).size / 1024).toFixed(1);
  const iifeSize = (fs.statSync(path.join(DIST_DIR, "input-emoji.min.js")).size / 1024).toFixed(1);
  console.log(`Built dist/input-emoji.esm.js (${esmSize} KB) & dist/input-emoji.min.js (${iifeSize} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
