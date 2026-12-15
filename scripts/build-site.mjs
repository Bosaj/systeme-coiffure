// Builds the static site in dist/: the web/ files (with the vendored face model) plus the engine as engine.mjs.
import fs from "node:fs";
import path from "node:path";

const out = path.resolve("dist");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync("web", out, { recursive: true });
fs.copyFileSync("src/index.mjs", path.join(out, "engine.mjs"));
console.log(`site built in dist/ (${fs.readdirSync(out).length} files)`);
