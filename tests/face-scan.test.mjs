// Face scan: MediaPipe landmarks -> measurements -> face shape.
import test from "node:test";
import assert from "node:assert/strict";
import { CANONICAL_FACE, analyzeFaceShape, averageMetrics, metricsFromLandmarks } from "../src/index.mjs";

// A 468-point list with the canonical face placed in a 640x480 image (y flipped, as in MediaPipe).
function face({ sx = 1, sy = 1, jaw = 1, forehead = 1, shiftNose = 0 } = {}) {
  const pts = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5 }));
  for (const [i, [x, y]] of Object.entries(CANONICAL_FACE)) {
    let X = x * sx;
    if (["58", "288"].includes(i)) X *= jaw;
    if (["54", "284"].includes(i)) X *= forehead;
    if (i === "1") X += shiftNose;
    pts[i] = { x: 0.5 + X / 64, y: 0.5 - (y * sy) / 48 };
  }
  return pts;
}

test("MediaPipe's canonical face reads as oval, facing the camera", () => {
  const { metrics, turn } = metricsFromLandmarks(face(), 640, 480);
  const r = analyzeFaceShape(metrics);
  assert.equal(r.shape, "oval");
  assert.deepEqual(r.ratios, { lengthToWidth: 1.38, foreheadToJaw: 1.05, cheekToJaw: 1.08 });
  assert.equal(turn, 0);
});

test("longer, rounder and heart-shaped faces are told apart", () => {
  assert.equal(analyzeFaceShape(metricsFromLandmarks(face({ sy: 1.15 }), 640, 480).metrics).shape, "oblong");
  assert.equal(analyzeFaceShape(metricsFromLandmarks(face({ sy: 0.82 }), 640, 480).metrics).shape, "round");
  assert.equal(analyzeFaceShape(metricsFromLandmarks(face({ jaw: 0.85 }), 640, 480).metrics).shape, "heart");
});

test("a turned head is reported, and frames average", () => {
  assert.ok(metricsFromLandmarks(face({ shiftNose: 2 }), 640, 480).turn > 0.1);
  const a = metricsFromLandmarks(face(), 640, 480).metrics;
  const b = metricsFromLandmarks(face({ sy: 1.1 }), 640, 480).metrics;
  const avg = averageMetrics([a, b]);
  assert.ok(avg.faceLength > a.faceLength && avg.faceLength < b.faceLength);
  assert.throws(() => metricsFromLandmarks([], 640, 480));
  assert.throws(() => averageMetrics([]));
});

test("every catalog style and face shape has a drawing, and the page ships its icons", async () => {
  const fs = await import("node:fs");
  const { HAIRSTYLE_CATALOG } = await import("../src/index.mjs");
  const src = fs.readFileSync(new URL("../web/drawings.js", import.meta.url), "utf8");
  for (const s of HAIRSTYLE_CATALOG) assert.ok(src.includes(`'${s.id}'`), s.id);
  for (const shape of ["oval", "round", "square", "oblong", "heart", "diamond"]) assert.match(src, new RegExp(`\\n  ${shape}: '`), shape);
  const html = fs.readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
  for (const f of ["favicon.svg", "favicon.ico", "apple-touch-icon.png", "manifest.webmanifest", "logo.svg"]) {
    assert.ok(html.includes(f), `index.html links ${f}`);
    assert.ok(fs.existsSync(new URL(`../web/${f}`, import.meta.url)), f);
  }
  assert.ok(fs.existsSync(new URL("../web/models/face_landmarker.task", import.meta.url)));
});
