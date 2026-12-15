// Checks that the engine works without Node-only APIs (it ships to the
// browser as engine.mjs) and that the static site builds.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import {
  createBarberCardBrief,
  decodeBarberCardShareToken,
  fromBase64Url,
  toBase64Url,
  DEFAULT_SHARE_BASE,
} from "../src/index.mjs";

test("engine source has no Node-only Buffer calls", () => {
  const src = fs.readFileSync(new URL("../src/index.mjs", import.meta.url), "utf8");
  assert.ok(!/Buffer\./.test(src));
});

test("base64url helpers round-trip accents and Arabic", () => {
  const text = "Amine é ç — حلاق";
  const enc = toBase64Url(text);
  assert.match(enc, /^[A-Za-z0-9_-]+$/);
  assert.equal(fromBase64Url(enc), text);
});

test("share links open on the site and decode, including old bare tokens", () => {
  const { shareUrl, encodedToken } = createBarberCardBrief({ clientName: "Salma", styleId: "low-taper-curls", notes: "Garder le volume" });
  assert.ok(shareUrl.startsWith(`${DEFAULT_SHARE_BASE}#card=`));
  assert.equal(decodeBarberCardShareToken(shareUrl).clientName, "Salma");
  assert.equal(decodeBarberCardShareToken(encodedToken).notes, "Garder le volume");
  const custom = createBarberCardBrief({ clientName: "Z", styleId: "low-taper-curls", shareBase: "http://localhost:3000/" });
  assert.ok(custom.shareUrl.startsWith("http://localhost:3000/#card="));
});

test("site build copies the page and the engine", () => {
  execFileSync(process.execPath, ["scripts/build-site.mjs"], { stdio: "pipe" });
  for (const f of ["index.html", "app.js", "styles.css", "engine.mjs"]) {
    assert.ok(fs.existsSync(`dist/${f}`), f);
  }
});

test("the site has the same texts in Arabic, French, Darija and English", async () => {
  execFileSync(process.execPath, ["scripts/build-site.mjs"], { stdio: "ignore" });
  const { UI } = await import(new URL("../dist/i18n.js", import.meta.url));
  const keys = (o) => Object.keys(o).sort();
  for (const loc of ["ar", "ary", "en"]) assert.deepEqual(keys(UI[loc]), keys(UI.fr), loc);
  for (const loc of ["ar", "fr", "ary", "en"]) assert.match(UI[loc].measureDone("X"), /X/);
});

test("the engine has Arabic labels for every French one", async () => {
  const { LOCALIZATION } = await import("../src/index.mjs");
  assert.deepEqual(Object.keys(LOCALIZATION.ar).sort(), Object.keys(LOCALIZATION.fr).sort());
});
