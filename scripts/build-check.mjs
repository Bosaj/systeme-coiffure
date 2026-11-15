import fs from "node:fs";
import path from "node:path";
import * as engine from "../src/index.mjs";

const requiredFiles = ["README.md", "package.json", "src/index.mjs", "web/index.html"];
for (const rel of requiredFiles) {
  if (!fs.existsSync(path.resolve(rel))) {
    throw new Error(`Missing required build asset: ${rel}`);
  }
}
if (!Array.isArray(engine.HAIRSTYLE_CATALOG) || engine.HAIRSTYLE_CATALOG.length < 3) {
  throw new Error("Catalog export sanity check failed.");
}
console.log("systeme-coiffure build check passed.");
