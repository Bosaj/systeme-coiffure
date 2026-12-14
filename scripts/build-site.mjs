// Builds the static site in dist/: the web/ files plus the engine as engine.mjs.
import fs from "node:fs";
import path from "node:path";

const out = path.resolve("dist");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync("web")) fs.copyFileSync(path.join("web", f), path.join(out, f));
fs.copyFileSync("src/index.mjs", path.join(out, "engine.mjs"));
console.log(`site built in dist/ (${fs.readdirSync(out).length} files)`);
